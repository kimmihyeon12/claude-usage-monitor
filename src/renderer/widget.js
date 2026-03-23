const fiveHourLabelEl = document.getElementById('fiveHourLabel');
const ring5hCanvas = document.getElementById('ring5h');
const widgetEl = document.getElementById('widget');
const ringWrap = document.querySelector('.ring-wrap');

let locked = false;
let colorTheme = 'default';

const COLOR_THEMES = {
  default: { fg: '#059669', bg: 'rgba(5,150,105,0.25)' },
  purple:  { fg: '#7c3aed', bg: 'rgba(124,58,237,0.25)' },
  blue:    { fg: '#2563eb', bg: 'rgba(37,99,235,0.25)' },
  cyan:    { fg: '#0891b2', bg: 'rgba(8,145,178,0.25)' },
  pink:    { fg: '#db2777', bg: 'rgba(219,39,119,0.25)' },
  orange:  { fg: '#ea580c', bg: 'rgba(234,88,12,0.25)' },
};

const SIZE_MAP = {
  small:  { ring: 28, font: 8, lineW: 3, pad: 2 },
  medium: { ring: 36, font: 10, lineW: 4, pad: 3 },
  large:  { ring: 48, font: 13, lineW: 5, pad: 4 },
};

let currentSizeKey = 'medium';

function getColor(pct) {
  if (pct >= 80) return ['#dc2626', 'rgba(220,38,38,0.25)'];
  if (pct >= 50) return ['#eab308', 'rgba(234,179,8,0.25)'];
  const theme = COLOR_THEMES[colorTheme] || COLOR_THEMES.default;
  return [theme.fg, theme.bg];
}

function drawRing(canvas, pct) {
  const sizeInfo = SIZE_MAP[currentSizeKey] || SIZE_MAP.medium;
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  const w = rect.width;
  const h = rect.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = (Math.min(w, h) / 2) - sizeInfo.pad;
  const lineW = sizeInfo.lineW;

  const [fg, bg] = getColor(pct);

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.strokeStyle = bg;
  ctx.lineWidth = lineW;
  ctx.stroke();

  if (pct > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * Math.min(pct, 100) / 100);

    ctx.beginPath();
    ctx.arc(cx, cy, r, startAngle, endAngle);
    ctx.strokeStyle = fg;
    ctx.lineWidth = lineW;
    ctx.lineCap = 'round';
    ctx.stroke();
  }
}

function applySize(sizeKey) {
  currentSizeKey = sizeKey;
  const sizeInfo = SIZE_MAP[sizeKey] || SIZE_MAP.medium;
  ringWrap.style.width = sizeInfo.ring + 'px';
  ringWrap.style.height = sizeInfo.ring + 'px';
  fiveHourLabelEl.style.fontSize = sizeInfo.font + 'px';
}

function updateCursor() {
  widgetEl.style.cursor = locked ? 'default' : 'grab';
}

// --- Config ---
window.widgetApi.onConfig((cfg) => {
  if (cfg.colorTheme) colorTheme = cfg.colorTheme;
  if (cfg.size) applySize(cfg.size);
  // Re-draw with current data
  drawRing(ring5hCanvas, lastPct);
  fiveHourLabelEl.style.color = getColor(lastPct)[0];
});

let lastPct = 0;

// --- Lock state ---
window.widgetApi.onLockState((state) => {
  locked = state;
  updateCursor();
});
window.widgetApi.getLockState();

// --- Drag & Click ---
const DRAG_THRESHOLD = 5;
let drag = null;

widgetEl.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  drag = {
    mouseStartX: e.screenX,
    mouseStartY: e.screenY,
    offsetX: e.clientX,
    offsetY: e.clientY,
    moving: false,
  };
});

document.addEventListener('mousemove', (e) => {
  if (!drag || locked) return;

  if (!drag.moving) {
    const dx = Math.abs(e.screenX - drag.mouseStartX);
    const dy = Math.abs(e.screenY - drag.mouseStartY);
    if (dx < DRAG_THRESHOLD && dy < DRAG_THRESHOLD) return;
    drag.moving = true;
    widgetEl.style.cursor = 'grabbing';
    window.widgetApi.dragStart();
  }

  const newX = e.screenX - drag.offsetX;
  const newY = e.screenY - drag.offsetY;
  window.widgetApi.dragTo(newX, newY);
});

document.addEventListener('mouseup', (e) => {
  if (!drag) return;

  if (drag.moving) {
    window.widgetApi.dragEnd();
    updateCursor();
  } else if (e.button === 0) {
    window.widgetApi.togglePopup();
  }

  drag = null;
});

// Right-click
widgetEl.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  window.widgetApi.contextMenu();
});

// Mouse enter/leave for click-through
widgetEl.addEventListener('mouseenter', () => window.widgetApi.mouseEnter());
widgetEl.addEventListener('mouseleave', () => {
  if (!drag) window.widgetApi.mouseLeave();
});

// --- Data updates ---
window.widgetApi.onUpdate((data) => {
  if (!data || !data.rateLimits) return;

  const { fiveHour } = data.rateLimits;
  const pct5h = Math.round(fiveHour.utilization * 100);
  lastPct = pct5h;

  fiveHourLabelEl.textContent = pct5h;
  fiveHourLabelEl.style.color = getColor(pct5h)[0];

  drawRing(ring5hCanvas, pct5h);
});

drawRing(ring5hCanvas, 0);
