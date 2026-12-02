import { reactToWeather } from './bora.js';
import { classify } from './weather.js';

const PLACE_KEY = 'weather:place';
const DEFAULT_PLACE = { name: 'Київ', country: 'UA', lat: 50.4501, lon: 30.5234 };

const BG_CLASSES = [
  'bg-default', 'bg-clear', 'bg-heat', 'bg-clouds', 'bg-rain',
  'bg-snow', 'bg-thunder', 'bg-mist', 'bg-wind',
];

const MIST_CONDITIONS = ['Mist', 'Fog', 'Haze', 'Smoke', 'Dust', 'Sand', 'Ash'];

const GUIDE = {
  feels: 'Це температура, яку ви відчуваєте з урахуванням вітру та вологості. Вітер робить холод відчутнішим, а волога посилює і спеку, і холод. Одягайтеся за цим значенням, а не лише за термометром.',
  humidity: 'Це кількість водяної пари в повітрі у відсотках від максимально можливої. Висока вологість робить повітря «важким»: піт погано випаровується, і спека здається сильнішою. Низька вологість сушить шкіру та слизові.',
  wind: 'Це швидкість вітру в метрах за секунду. До 3 м/с вітер майже непомітний, 3–8 м/с помірний, 8–15 м/с сильний, понад 15 м/с небезпечний для парасольок, дерев і кабелів.',
  pressure: 'Це атмосферний тиск у гектопаскалях (гПа). Нормальний тиск близько 1013 гПа. Низький тиск зазвичай приносить хмари й опади, високий — ясну та суху погоду. Людей із гіпертонією чи мігренню зміни тиску можуть турбувати.',
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export const $ = (selector) => document.querySelector(selector);

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[char]));
}

export function iconUrl(icon) {
  return `https://openweathermap.org/img/wn/${icon}@2x.png`;
}

export function savePlace(place) {
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify(place));
  } catch {
  }
}

export function loadPlace() {
  try {
    const saved = JSON.parse(localStorage.getItem(PLACE_KEY));
    if (saved && typeof saved.lat === 'number' && typeof saved.lon === 'number') {
      return saved;
    }
  } catch {
  }
  return DEFAULT_PLACE;
}

export function weatherInfo(data) {
  return {
    condition: data.weather[0].main,
    temp: data.main.temp,
    wind: data.wind?.speed ?? 0,
    rain: data.rain?.['1h'] ?? 0,
    snow: data.snow?.['1h'] ?? 0,
  };
}

export function dayInfo(items) {
  const counts = {};
  let temp = 0;
  let wind = 0;
  let rain = 0;
  let snow = 0;

  items.forEach((item) => {
    const main = item.weather[0].main;
    counts[main] = (counts[main] || 0) + 1;
    temp += item.main.temp;
    wind = Math.max(wind, item.wind.speed);
    rain = Math.max(rain, (item.rain?.['3h'] ?? 0) / 3);
    snow = Math.max(snow, (item.snow?.['3h'] ?? 0) / 3);
  });

  const condition = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  return { condition, temp: temp / items.length, wind, rain, snow };
}

// Список ефектів які треба намалювати для погоди
function effectsFor(info) {
  const c = classify(info);
  const list = [];

  if (info.condition === 'Clear') list.push('sun');
  if (c.hot) list.push('heat');
  if (info.condition === 'Clouds') list.push('clouds');
  if (c.storm) list.push('lightning');
  if (c.raining) list.push(c.heavyRain ? 'rain-heavy' : 'rain');
  if (c.snowing) list.push(c.heavySnow ? 'snow-heavy' : 'snow');
  if (MIST_CONDITIONS.includes(info.condition)) list.push('fog');
  if (c.windy) list.push(c.gust ? 'gust' : 'wind');
  if (c.frost) list.push('frost');

  return list;
}

function backgroundFor(info) {
  const c = classify(info);
  if (c.storm) return 'bg-thunder';
  if (c.raining) return 'bg-rain';
  if (c.snowing) return 'bg-snow';
  if (MIST_CONDITIONS.includes(info.condition)) return 'bg-mist';
  if (info.condition === 'Clouds') return 'bg-clouds';
  if (info.condition === 'Clear') return c.hot ? 'bg-heat' : 'bg-clear';
  if (c.windy) return 'bg-wind';
  return 'bg-default';
}

export function setBackground(info, { remember = true } = {}) {
  document.body.classList.remove(...BG_CLASSES);

  if (!info) {
    document.body.classList.add('bg-default');
    renderEffects([]);
    return;
  }

  document.body.classList.add(backgroundFor(info));
  renderEffects(effectsFor(info));
  reactToWeather(info, { remember });
}

function particle(className, styles = {}) {
  const node = document.createElement('span');
  node.className = className;
  Object.assign(node.style, styles);
  return node;
}

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function randomDelay() {
  return `-${rand(0, 10).toFixed(2)}s`;
}

function renderEffects(effects) {
  const fx = document.getElementById('fx');
  if (!fx) return;

  fx.replaceChildren();
  if (reduceMotion.matches) return;

  const has = (name) => effects.includes(name);
  const add = (count, make) => {
    for (let i = 0; i < count; i++) fx.appendChild(make());
  };

  const drop = (heavy = false) => particle(heavy ? 'fx-drop heavy' : 'fx-drop', {
    left: `${rand(-5, 105).toFixed(1)}%`,
    animationDuration: `${(heavy ? rand(0.35, 0.6) : rand(0.6, 1.2)).toFixed(2)}s`,
    animationDelay: randomDelay(),
  });

  const splash = () => particle('fx-splash', {
    left: `${rand(0, 100).toFixed(1)}%`,
    animationDuration: `${rand(0.4, 0.8).toFixed(2)}s`,
    animationDelay: randomDelay(),
  });

  const flake = (layer) => {
    const far = layer === 'far';
    const size = far ? rand(2, 4) : rand(5, 9);
    const duration = far ? rand(14, 20) : rand(7, 11);
    return particle(`fx-flake ${layer}`, {
      left: `${rand(0, 100).toFixed(1)}%`,
      width: `${size.toFixed(1)}px`,
      height: `${size.toFixed(1)}px`,
      animationDuration: `${duration.toFixed(2)}s`,
      animationDelay: randomDelay(),
    });
  };

  const cloud = () => particle('fx-cloud', {
    top: `${rand(5, 60).toFixed(1)}%`,
    animationDuration: `${rand(30, 50).toFixed(1)}s`,
    animationDelay: randomDelay(),
  });

  const fog = () => particle('fx-fog', {
    top: `${rand(10, 90).toFixed(1)}%`,
    animationDuration: `${rand(18, 28).toFixed(1)}s`,
    animationDelay: randomDelay(),
  });

  const streak = () => particle('fx-streak', {
    top: `${rand(5, 95).toFixed(1)}%`,
    width: `${rand(60, 180).toFixed(0)}px`,
    animationDuration: `${rand(0.5, 1.2).toFixed(2)}s`,
    animationDelay: randomDelay(),
  });

  const leaf = () => {
    const node = particle('fx-leaf', {
      left: `${rand(0, 100).toFixed(1)}%`,
      animationDuration: `${rand(3, 6).toFixed(2)}s`,
      animationDelay: randomDelay(),
    });
    node.textContent = Math.random() < 0.5 ? '🍂' : '🍃';
    return node;
  };

  if (has('sun')) add(1, () => particle('fx-sun'));
  if (has('heat')) add(1, () => particle('fx-heat'));
  if (has('clouds')) add(4, cloud);
  if (has('fog')) add(4, fog);
  if (has('rain')) add(50, () => drop(false));
  if (has('rain-heavy')) {
    add(160, () => drop(true));
    add(16, splash);
  }
  if (has('lightning')) add(1, () => particle('fx-flash'));
  if (has('snow')) {
    add(70, () => flake('far'));
    add(30, () => flake('near'));
  }
  if (has('snow-heavy')) {
    add(120, () => flake('far'));
    add(80, () => flake('near'));
  }
  if (has('snow') || has('snow-heavy')) fx.appendChild(particle('fx-ground'));
  if (has('wind')) {
    add(14, streak);
    add(4, leaf);
  }
  if (has('gust')) {
    add(30, streak);
    add(12, leaf);
    fx.appendChild(particle('fx-dust'));
  }
  if (has('frost')) add(1, () => particle('fx-frost'));
}

// стани

export function showLoading(container) {
  container.innerHTML = `
    <div class="state" role="status">
      <div class="spinner" aria-hidden="true"></div>
      <p>Завантаження даних...</p>
    </div>`;
}

export function showError(container, message) {
  container.innerHTML = `
    <div class="state state--error" role="alert">
      <p>${escapeHtml(message)}</p>
    </div>`;
}

// Рівні показників для кнопок
function levelOf(data) {
  const { temp, feels_like: feels, humidity, pressure } = data.main;
  const wind = data.wind.speed;

  return {
    feels: {
      label: 'Відчувається як',
      value: `${Math.round(feels)}°C`,
      level: Math.abs(feels - temp) >= 3
        ? 'відрізняється від температури на термометрі'
        : 'близько до температури на термометрі',
    },
    humidity: {
      label: 'Вологість',
      value: `${humidity}%`,
      level: humidity < 30 ? 'низька, повітря сухе'
        : humidity < 70 ? 'комфортна'
        : 'висока, повітря вологе',
    },
    wind: {
      label: 'Вітер',
      value: `${wind} м/с`,
      level: wind < 3 ? 'слабкий'
        : wind < 8 ? 'помірний'
        : wind < 15 ? 'сильний'
        : 'дуже сильний, будьте обережні',
    },
    pressure: {
      label: 'Тиск',
      value: `${pressure} гПа`,
      level: pressure < 1000 ? 'низький'
        : pressure <= 1020 ? 'нормальний'
        : 'високий',
    },
  };
}

function bindGuide(container, metrics) {
  const guide = container.querySelector('#guide');
  const buttons = container.querySelectorAll('.metric');

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.metric;
      const isSame = !guide.hidden && guide.dataset.metric === key;

      buttons.forEach((b) => b.setAttribute('aria-expanded', 'false'));

      if (isSame) {
        guide.hidden = true;
        return;
      }

      const m = metrics[key];
      guide.dataset.metric = key;
      guide.innerHTML = `
        <h3>${m.label}: ${m.value}</h3>
        <p class="guide__level">Зараз: ${m.level}</p>
        <p>${GUIDE[key]}</p>`;
      guide.hidden = false;
      btn.setAttribute('aria-expanded', 'true');
    });
  });
}

export function renderWeather(container, data, place) {
  const weather = data.weather[0];
  const metrics = levelOf(data);

  container.innerHTML = `
    <article class="card current">
      <header>
        <h2>${escapeHtml(place.name)}, ${escapeHtml(data.sys.country)}</h2>
        <p class="desc">${escapeHtml(weather.description)}</p>
      </header>

      <div class="current__main">
        <img class="current__icon" src="${iconUrl(weather.icon)}" alt="${escapeHtml(weather.description)}" width="100" height="100">
        <p class="temp">${Math.round(data.main.temp)}°C</p>
      </div>

      <ul class="metrics">
        ${Object.entries(metrics).map(([key, m]) => `
          <li>
            <button type="button" class="metric" data-metric="${key}" aria-expanded="false" aria-controls="guide">
              <span class="metric__label">${m.label}</span>
              <span class="metric__value">${m.value}</span>
            </button>
          </li>`).join('')}
      </ul>

      <div id="guide" class="guide" role="region" aria-live="polite" hidden></div>
    </article>`;

  bindGuide(container, metrics);
}

// Прогноз

const hourOf = (time) => Number(time.slice(0, 2));

function formatDate(isoDate) {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString('uk-UA', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function groupByLocalDay(list, offset) {
  const groups = new Map();

  list.forEach((item) => {
    const local = new Date((item.dt + offset) * 1000);
    const iso = local.toISOString();
    const date = iso.slice(0, 10);
    const time = iso.slice(11, 16);

    if (!groups.has(date)) groups.set(date, []);
    groups.get(date).push({ ...item, time });
  });

  return [...groups];
}

// Іконка дня беремо з прогнозу ближче до полудня
function dayCard(date, items) {
  const min = Math.min(...items.map((i) => i.main.temp_min));
  const max = Math.max(...items.map((i) => i.main.temp_max));
  const humidity = Math.round(items.reduce((sum, i) => sum + i.main.humidity, 0) / items.length);
  const noon = items.reduce((best, i) =>
    Math.abs(hourOf(i.time) - 12) < Math.abs(hourOf(best.time) - 12) ? i : best
  );
  const weather = noon.weather[0];

  return `
    <button type="button" class="card day" data-date="${date}" aria-pressed="false">
      <h3>${formatDate(date)}</h3>
      <img src="${iconUrl(weather.icon)}" alt="${escapeHtml(weather.description)}" width="64" height="64">
      <p><span class="max">${Math.round(max)}°</span> / <span class="min">${Math.round(min)}°</span></p>
      <p class="muted">Вологість ${humidity}%</p>
    </button>`;
}

function hourCard(item, index) {
  const weather = item.weather[0];
  return `
    <article class="card hour" style="animation-delay: ${index * 60}ms">
      <p class="time">${item.time}</p>
      <img src="${iconUrl(weather.icon)}" alt="${escapeHtml(weather.description)}" width="48" height="48">
      <p class="temp">${Math.round(item.main.temp)}°C</p>
      <p class="muted">Вітер ${item.wind.speed} м/с</p>
      <p class="muted">Вологість ${item.main.humidity}%</p>
    </article>`;
}

function renderHourly(container, date, items) {
  container.innerHTML = `
    <h2 class="section-title">По годинах: ${formatDate(date)}</h2>
    <div class="grid hourly">
      ${items.map((item, index) => hourCard(item, index)).join('')}
    </div>`;
}

export function renderForecast(container, data, place) {
  const days = groupByLocalDay(data.list, data.city.timezone).slice(0, 5);

  container.innerHTML = `
    <h2 class="section-title">Прогноз для ${escapeHtml(place.name)}</h2>
    <p class="hint">Натисніть на день, щоб побачити погодинний прогноз.</p>
    <div class="grid daily">
      ${days.map(([date, items]) => dayCard(date, items)).join('')}
    </div>
    <div id="hourly"></div>`;

  const buttons = container.querySelectorAll('.day');
  const hourly = container.querySelector('#hourly');

  function select(date) {
    buttons.forEach((btn) => {
      const active = btn.dataset.date === date;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    const [, items] = days.find(([d]) => d === date);
    renderHourly(hourly, date, items);
    setBackground(dayInfo(items), { remember: false });
  }

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => select(btn.dataset.date));
  });

  if (days.length) select(days[0][0]);
}