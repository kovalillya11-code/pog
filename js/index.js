import { findCity, getWeather } from './api.js';
import {
  $,
  savePlace,
  loadPlace,
  showLoading,
  showError,
  renderWeather,
  setBackground,
  weatherInfo,
} from './ui.js';

const REFRESH_MS = 10 * 60 * 1000;

const form = $('#search-form');
const input = $('#city-input');
const result = $('#result');

let currentPlace = null;

async function loadWeather(place, { silent = false } = {}) {
  currentPlace = place;
  if (!silent) showLoading(result);

  try {
    const data = await getWeather(place);
    renderWeather(result, data, place);
    setBackground(weatherInfo(data));
  } catch (err) {
    console.error(err);
    if (!silent) {
      showError(result, err.message);
      setBackground(null);
    }
  }
}

async function searchCity(query) {
  const text = query.trim();

  if (!text) {
    showError(result, 'Введіть назву міста.');
    return;
  }

  try {
    showLoading(result);
    const place = await findCity(text);
    savePlace(place);
    input.value = place.name;
    await loadWeather(place);
  } catch (err) {
    console.error(err);
    showError(result, err.message);
    setBackground(null);
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  searchCity(input.value);
});

setInterval(() => {
  if (currentPlace) loadWeather(currentPlace, { silent: true });
}, REFRESH_MS);

const saved = loadPlace();
input.value = saved.name;
loadWeather(saved);