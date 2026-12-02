import { findCity, getForecast } from './api.js';
import {
  $,
  savePlace,
  loadPlace,
  showLoading,
  showError,
  renderForecast,
  setBackground,
} from './ui.js';

const form = $('#search-form');
const input = $('#city-input');
const result = $('#result');

async function loadForecast(place) {
  showLoading(result);
  try {
    const data = await getForecast(place);
    renderForecast(result, data, place);
  } catch (err) {
    console.error(err);
    showError(result, err.message);
    setBackground();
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
    await loadForecast(place);
  } catch (err) {
    console.error(err);
    showError(result, err.message);
    setBackground();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  searchCity(input.value);
});

const saved = loadPlace();
input.value = saved.name;
loadForecast(saved);