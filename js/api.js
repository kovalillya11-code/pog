import { API_KEY, BASE_URL } from './config1.js';

const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const STATUS_MESSAGES = {
  401: 'Невірний API-ключ. Перевірте js/config.js або зачекайте, поки ключ активується.',
  404: 'Місто не знайдено. Спробуйте інше написання.',
};

async function request(url) {
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new ApiError(0, 'Немає інтернету або збій мережі. Перевірте з’єднання.');
  }

  if (!response.ok) {
    const message = STATUS_MESSAGES[response.status] ?? `Помилка сервера (${response.status}).`;
    throw new ApiError(response.status, message);
  }

  return response.json();
}

export async function findCity(query) {
  const params = new URLSearchParams({ q: query, limit: '1', appid: API_KEY });
  const list = await request(`${GEO_URL}?${params}`);

  if (!Array.isArray(list) || list.length === 0) {
    throw new ApiError(404, 'Місто не знайдено. Спробуйте інше написання.');
  }

  const place = list[0];
  return {
    name: place.local_names?.uk ?? place.name,
    country: place.country,
    lat: place.lat,
    lon: place.lon,
  };
}

function coordsParams(place) {
  return new URLSearchParams({
    lat: place.lat,
    lon: place.lon,
    units: 'metric',
    lang: 'ua',
    appid: API_KEY,
  });
}

export function getWeather(place) {
  return request(`${BASE_URL}/weather?${coordsParams(place)}`);
}

export function getForecast(place) {
  return request(`${BASE_URL}/forecast?${coordsParams(place)}`);
}