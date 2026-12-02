import { classify } from './weather.js';

const STORAGE_KEY = 'bora:state';
const MOODS = ['neutral', 'happy', 'grumpy', 'scared', 'sad', 'sleepy', 'warm', 'cold', 'windy', 'hot', 'stormy'];

const LINES = {
  rainStart: [
    'Дощ?! Ні-ні-ні. Ховаюся!',
    'Небо, я тобі що зробив? Іду в укриття.',
    'Вода згори. Хто це дозволив?',
    'Шерсть, тримайся. Ховаємось.',
  ],
  heavyRain: [
    'Ливень! Ну все, я в укритті.',
    'Ого, як ллє. Сиджу тихо.',
    'Вода відрами. Не вилізу.',
  ],
  storm: [
    'Гроза! Я під ліжком.',
    'Грім — це найгірше. Не дивіться на мене.',
    'Блискавка! Ховаюся вже!',
  ],
  rainStill: [
    'Я ще в укритті. Сухо, але нудно.',
    'Дощ іде, а я пережидаю.',
    'Ненавиджу воду. Але тут хоча б сухо.',
  ],
  rainEnd: [
    'Дощ пішов! Вилажу.',
    'Нарешті сонечко. Пішли гуляти, тільки по сухому.',
  ],
  rainEndGrumpy: [
    'Ну нарешті. Тепер я мокрий і злий.',
    'Дощ пішов, але я цього не забуду.',
    'Ага, тепер можна. Сушитися буду довго.',
  ],
  rainPreview: ['Завтра дощ. Я вже заздалегідь ховаюся.'],
  stormPreview: ['Завтра гроза. Я вже під ліжком.'],
  sun: ['Солнишко! Мур.', 'Сьогодні тепло. Люблю таку погоду.'],
  warm: ['Сонечко! Лягаю грітися.', 'Ох, як приємно пригріває.'],
  warming: ['Тепліше стає! Іду на сонце.'],
  cold: ['Брр, холодно. Я зараз замерзну.', 'Сніг? Ні, ну це вже занадто.'],
  cooling: ['Холодає... шерсть стає дибки.', 'Ой, похолодало. Де мій плед?'],
  wind: ['Ого, вітер! Тримай шапку.', 'Вуха злітають, рятуйте!', 'Листя летить, а я ні.'],
  hot: ['Ух, спека. Язик на плечі.', 'Асфальт пече лапи.'],
  memory: [
    'Ти знову дивишся погоду? Я пам’ятаю про дощі.',
    'Сухо, кажеш? Я цьому небу не довіряю.',
  ],
  poke: ['Ой! Не тицяй.', 'Мяу?! Я ж думав.', 'Ну що ти тицяєш?', 'Тю, ну ти даєш.'],
};

// Репліки для настрю
const MOOD_LINES = {
  warm: LINES.sun,
  cold: LINES.cold,
  windy: LINES.wind,
  hot: LINES.hot,
  stormy: LINES.storm,
};

let root = null;
let bubble = null;
let bubbleTimer = null;
let talkTimer = null;
let lastPointerAt = 0;

function rand(min, max) {
  return min + Math.random() * (max - min);
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function restart(node, className) {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}

// Стан Бори зберігається між візитами
function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === 'object') {
      return { raining: false, grudge: 0, rainHides: 0, lastGreet: '', lastTemp: null, ...saved };
    }
  } catch {
  }
  return { raining: false, grudge: 0, rainHides: 0, lastGreet: '', lastTemp: null };
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
  }
}

// Очі
function eyeSVG(side, x) {
  return `
    <g class="eye eye-${side}">
      <g class="eye-inner">
        <ellipse class="sclera" cx="${x}" cy="54" rx="7.5" ry="8.5" fill="#f4e51a" stroke="#111" stroke-width="1"/>
        <g class="iris-wrap">
          <ellipse class="iris" cx="${x}" cy="54" rx="4.2" ry="5.2" fill="#000"/>
          <circle class="glint" cx="${x + 1.6}" cy="50.5" r="1.4" fill="#fff"/>
        </g>
        <path class="arc" d="M${x - 6} 56 Q${x} 46 ${x + 6} 56" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
      </g>
      <rect class="lid" x="${x - 10}" y="38" width="20" height="24" rx="2" fill="#2b2b2b"/>
    </g>`;
}

function faceSVG() {
  return `
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <path class="bora-tail" d="M88 100 C116 98 118 70 100 66" fill="none" stroke="#2b2b2b" stroke-width="8" stroke-linecap="round"/>
      <ellipse cx="60" cy="90" rx="34" ry="24" fill="#2b2b2b"/>
      <polygon class="ear ear-l" points="36,40 40,10 62,32" fill="#2b2b2b"/>
      <polygon class="ear ear-r" points="84,40 80,10 58,32" fill="#2b2b2b"/>
      <ellipse cx="60" cy="58" rx="34" ry="28" fill="#2b2b2b"/>

      <path class="brow brow-l" d="M38 40 L54 46" stroke="#e5e7eb" stroke-width="3" stroke-linecap="round"/>
      <path class="brow brow-r" d="M82 40 L66 46" stroke="#e5e7eb" stroke-width="3" stroke-linecap="round"/>

      ${eyeSVG('l', 48)}
      ${eyeSVG('r', 72)}

      <path class="tear" d="M46 64 Q43 73 46 76 Q49 73 46 64Z" fill="#7dd3fc"/>

      <path class="mouth-smile" d="M52 68 Q60 78 68 68" fill="none" stroke="#e5e7eb" stroke-width="2.5" stroke-linecap="round"/>
      <path class="mouth-flat" d="M54 70 H66" stroke="#e5e7eb" stroke-width="2.5" stroke-linecap="round"/>
      <path class="mouth-frown" d="M53 74 Q60 67 67 74" fill="none" stroke="#e5e7eb" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse class="mouth-open" cx="60" cy="72" rx="4" ry="5" fill="#000"/>

      <g class="sparkles">
        <circle cx="104" cy="26" r="2.5" fill="#fde68a"/>
        <circle cx="14" cy="34" r="2" fill="#fde68a"/>
        <circle cx="108" cy="50" r="1.8" fill="#fde68a"/>
      </g>

      <g class="zzz">
        <text x="92" y="34" font-size="14" font-weight="700" fill="#e5e7eb">z</text>
        <text x="102" y="20" font-size="10" font-weight="700" fill="#e5e7eb">z</text>
      </g>
    </svg>`;
}

function setMood(mood) {
  if (root.dataset.mood === mood) return;
  root.dataset.mood = mood;
  MOODS.forEach((m) => root.classList.remove(`mood-${m}`));
  root.classList.add(`mood-${mood}`);
}

function lookAt(px, py) {
  root.style.setProperty('--px', `${px.toFixed(2)}px`);
  root.style.setProperty('--py', `${py.toFixed(2)}px`);
}

// Зіниці дивляться за курсором поки він рухається
function onPointerMove(event) {
  lastPointerAt = Date.now();
  const rect = root.getBoundingClientRect();
  const dx = event.clientX - (rect.left + rect.width / 2);
  const dy = event.clientY - (rect.top + rect.height / 2);
  const len = Math.hypot(dx, dy) || 1;
  const strength = Math.min(len / 220, 1) * 3;
  lookAt((dx / len) * strength, (dy / len) * strength);
}

function blinkOnce() {
  root.classList.add('blink');
  setTimeout(() => root.classList.remove('blink'), 140);
}

function scheduleBlink() {
  setTimeout(() => {
    blinkOnce();
    if (Math.random() < 0.25) setTimeout(blinkOnce, 260);
    scheduleBlink();
  }, rand(2000, 5500));
}

// Коли курсор не рухається, очі пробігають по сторонах
function scheduleIdleLook() {
  setTimeout(() => {
    if (Date.now() - lastPointerAt > 3000) {
      lookAt(rand(-3, 3), rand(-2, 2));
      setTimeout(() => {
        if (Date.now() - lastPointerAt > 3000) lookAt(0, 0);
      }, rand(900, 1600));
    }
    scheduleIdleLook();
  }, rand(2200, 4800));
}

function scheduleTwitch() {
  setTimeout(() => {
    const ear = root.querySelector(Math.random() < 0.5 ? '.ear-l' : '.ear-r');
    restart(ear, 'twitch');
    scheduleTwitch();
  }, rand(3500, 8000));
}

// Позіхає лише коли спокійна і видима
function scheduleYawn() {
  setTimeout(() => {
    const calm = !root.classList.contains('is-hidden')
      && !root.classList.contains('talking')
      && root.dataset.mood === 'neutral';
    if (calm) {
      restart(root, 'yawning');
      setTimeout(() => root.classList.remove('yawning'), 1800);
    }
    scheduleYawn();
  }, rand(40000, 80000));
}

// Пара з рота
function spawnPuff() {
  if (root.dataset.mood !== 'cold' || root.classList.contains('is-hidden')) return;
  const puff = document.createElement('span');
  puff.className = 'puff';
  puff.style.setProperty('--drift', `${rand(-8, 8).toFixed(1)}px`);
  puff.addEventListener('animationend', () => puff.remove());
  root.appendChild(puff);
}

function onPoke() {
  if (root.classList.contains('is-hidden')) return;
  restart(root, 'poke');
  setTimeout(() => root.classList.remove('poke'), 500);
  restart(root, 'dilate');
  setTimeout(() => root.classList.remove('dilate'), 1400);
  root.querySelectorAll('.ear').forEach((ear) => restart(ear, 'twitch'));
  say(pick(LINES.poke));
}

function ensureDom() {
  if (root) return;

  bubble = document.createElement('div');
  bubble.className = 'bora-bubble';
  bubble.setAttribute('role', 'status');

  root = document.createElement('div');
  root.className = 'bora';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = faceSVG();
  root.insertAdjacentHTML('beforeend', '<span class="sweat">💧</span>');

  document.body.append(bubble, root);
  setMood('neutral');

  root.addEventListener('click', onPoke);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  scheduleBlink();
  scheduleIdleLook();
  scheduleTwitch();
  scheduleYawn();
  setInterval(spawnPuff, 900);
}

function say(text, duration = 4200) {
  if (!text) return;
  clearTimeout(bubbleTimer);
  clearTimeout(talkTimer);
  bubble.textContent = text;
  bubble.classList.add('is-visible');
  root.classList.add('talking');
  bubbleTimer = setTimeout(() => bubble.classList.remove('is-visible'), duration);
  talkTimer = setTimeout(() => root.classList.remove('talking'), duration);
}

// show повертає Бору на екран, hide ховає її за межі екрана
function show(mood, text) {
  const wasHidden = root.classList.contains('is-hidden');
  setMood(mood);
  root.classList.remove('is-hidden');
  if (wasHidden) restart(root, 'arrive');
  say(text);
}

function hide(mood, text) {
  setMood(mood);
  root.classList.add('is-hidden');
  say(text);
}

function idleMood() {
  const hour = new Date().getHours();
  return hour >= 23 || hour < 6 ? 'sleepy' : 'neutral';
}

function rainMood(c) {
  return c.storm ? 'stormy' : 'scared';
}

// Настрій за погодою
function comfortMood(info) {
  const c = classify(info);
  if (c.storm) return 'stormy';
  if (c.gust) return 'windy';
  if (c.hot) return 'hot';
  if (c.snowing || c.frost || info.temp <= 0) return 'cold';
  if (info.condition === 'Clear' && info.temp >= 15) return 'warm';
  return idleMood();
}

// Реакції з пам'яттю: дощі, зміни температури, щоденне вітання
function rememberWeather(info) {
  const state = loadState();
  const c = classify(info);

  // Дощ почався: ховаємось і запамятовуємо це
  if (c.raining && !state.raining) {
    state.raining = true;
    state.rainHides += 1;
    state.grudge = Math.min(state.grudge + 1, 5);
    saveState(state);
    const lines = c.storm ? LINES.storm : c.heavyRain ? LINES.heavyRain : LINES.rainStart;
    hide(rainMood(c), pick(lines));
    return;
  }

  if (c.raining) {
    hide(c.storm ? 'stormy' : 'neutral', pick(c.storm ? LINES.storm : LINES.rainStill));
    return;
  }

  // злиться якщо дощів було багато тобто злива 
  if (state.raining) {
    state.raining = false;
    saveState(state);
    const grumpy = state.grudge >= 2;
    show(grumpy ? 'grumpy' : 'happy', pick(grumpy ? LINES.rainEndGrumpy : LINES.rainEnd));
    return;
  }

  // Порівнюємо з температурою під час попереднього оновлення
  const hasTemp = typeof info.temp === 'number';
  const delta = hasTemp && typeof state.lastTemp === 'number' ? info.temp - state.lastTemp : 0;
  if (hasTemp) state.lastTemp = info.temp;

  if (delta <= -3) {
    saveState(state);
    show('cold', pick(LINES.cooling));
    return;
  }
  if (delta >= 3) {
    saveState(state);
    show('warm', pick(LINES.warming));
    return;
  }

  const today = new Date().toDateString();
  const comfort = comfortMood(info);

  if (state.lastGreet === today) {
    saveState(state);
    show(comfort);
    return;
  }

  const grudge = state.grudge;
  state.lastGreet = today;
  state.grudge = Math.max(0, grudge - 1);
  saveState(state);

  if (grudge >= 3) show('grumpy', pick(LINES.memory));
  else show(comfort, MOOD_LINES[comfort] ? pick(MOOD_LINES[comfort]) : null);
}

function previewWeather(info) {
  const c = classify(info);
  if (c.raining) {
    hide(rainMood(c), pick(c.storm ? LINES.stormPreview : LINES.rainPreview));
    return;
  }
  const comfort = comfortMood(info);
  show(comfort, MOOD_LINES[comfort] ? pick(MOOD_LINES[comfort]) : null);
}

// при зміні погоди
export function reactToWeather(info, { remember = true } = {}) {
  if (!info) return;
  ensureDom();

  if (remember) rememberWeather(info);
  else previewWeather(info);
}