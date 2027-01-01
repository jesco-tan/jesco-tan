// Reads Singapore weather from NEA through data.gov.sg. No API key needed.
const API = 'https://api-open.data.gov.sg/v2/real-time/api';
const CITY = { latitude: 1.287, longitude: 103.855 };
const MAX_AGE_MS = 3 * 60 * 60 * 1000;

const conditions = [
  [/thunder/i, 'STORM'],
  [/rain|shower|drizzle/i, 'RAIN'],
  [/haz[ey]|smoke/i, 'HAZY'],
  [/wind/i, 'WINDY'],
  [/cloud|overcast|mist|fog/i, 'CLOUDY'],
  [/fair|sunny|warm|clear/i, 'SUNNY']
];

// Returns null for wording the scene does not know, so only the temperature is shown.
export function toCondition(forecast, day) {
  const match = conditions.find(([pattern]) => pattern.test(forecast ?? ''))?.[1] ?? null;
  return match === 'SUNNY' && !day ? 'CLEAR' : match;
}

export function toWeather(temperatureData, forecastData, now = new Date()) {
  const fresh = (timestamp) => Math.abs(now - new Date(timestamp)) < MAX_AGE_MS;
  const reading = temperatureData?.readings?.[0];
  if (!reading || !fresh(reading.timestamp)) return null;

  const values = new Map(reading.data.map(({ stationId, value }) => [stationId, value]));
  const distance = ({ location }) =>
    Math.hypot(location.latitude - CITY.latitude, location.longitude - CITY.longitude);
  const station = temperatureData.stations
    .filter(({ id }) => Number.isFinite(values.get(id)))
    .sort((a, b) => distance(a) - distance(b))[0];
  if (!station) return null;

  // Singapore is UTC+8 all year.
  const local = new Date(new Date(reading.timestamp).getTime() + 8 * 60 * 60 * 1000);
  const hour = local.getUTCHours();
  const day = hour >= 7 && hour < 19;
  const month = local.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();

  const item = forecastData?.items?.[0];
  const current = item && new Date(item.valid_period.end) > now && fresh(item.valid_period.start);
  const forecast = current ? item.forecasts.find(({ area }) => area === 'City')?.forecast : null;

  return {
    temperature: Math.round(values.get(station.id)),
    condition: toCondition(forecast, day),
    day,
    stamp: `${local.getUTCDate()} ${month} ${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`,
    station: station.name,
    forecast: forecast ?? null
  };
}

async function get(path) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${API}/${path}`, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return (await response.json()).data;
    } catch (error) {
      if (attempt === 3) {
        console.warn(`${path} failed: ${error.message}`);
        return null;
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * 5000));
    }
  }
}

export async function fetchWeather() {
  const [temperature, forecast] = await Promise.all([get('air-temperature'), get('two-hr-forecast')]);
  return toWeather(temperature, forecast);
}
