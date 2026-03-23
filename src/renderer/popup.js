let sResetTarget = 0;
let wResetTarget = 0;
let sResetTimestamp = 0;
let wResetTimestamp = 0;

let colorTheme = 'default';

const COLOR_THEMES = {
  default: { fg: '#059669', bg: 'rgba(5,150,105,0.25)', fill: '#059669' },
  purple:  { fg: '#7c3aed', bg: 'rgba(124,58,237,0.25)', fill: '#7c3aed' },
  blue:    { fg: '#2563eb', bg: 'rgba(37,99,235,0.25)', fill: '#2563eb' },
  cyan:    { fg: '#0891b2', bg: 'rgba(8,145,178,0.25)', fill: '#0891b2' },
  pink:    { fg: '#db2777', bg: 'rgba(219,39,119,0.25)', fill: '#db2777' },
  orange:  { fg: '#ea580c', bg: 'rgba(234,88,12,0.25)', fill: '#ea580c' },
};

function getThemeColor() {
  return COLOR_THEMES[colorTheme] || COLOR_THEMES.default;
}

function getPctClass(pct) {
  if (pct >= 80) return 'high';
  if (pct >= 50) return 'mid';
  return 'low';
}

function applyThemeStyles() {
  const theme = getThemeColor();
  // Update CSS custom properties for the "low" color class
  document.documentElement.style.setProperty('--theme-low-color', theme.fg);
  document.documentElement.style.setProperty('--theme-low-fill', theme.fill);
  // Update border accent
  const popup = document.querySelector('.popup');
  if (popup) {
    popup.style.borderColor = theme.bg.replace('0.25', '0.4');
  }
}

function updateSection(prefix, pct, resetMs, resetTimestamp, status) {
  const cls = getPctClass(pct);
  const pctEl = document.getElementById(`${prefix}-pct`);
  const barEl = document.getElementById(`${prefix}-bar`);
  const statusEl = document.getElementById(`${prefix}-status`);
  const resetTimeEl = document.getElementById(`${prefix}-reset-time`);

  pctEl.textContent = `${pct}%`;

  // Apply themed color
  if (cls === 'low') {
    const theme = getThemeColor();
    pctEl.className = 'section-pct';
    pctEl.style.color = theme.fg;
    barEl.className = 'progress-fill';
    barEl.style.background = theme.fill;
  } else {
    pctEl.className = `section-pct pct-${cls}`;
    pctEl.style.color = '';
    barEl.className = `progress-fill fill-${cls}`;
    barEl.style.background = '';
  }

  barEl.style.width = `${Math.min(100, pct)}%`;

  // Status
  const statusMap = { allowed: 'OK', limited: '제한됨', unknown: '--' };
  statusEl.textContent = statusMap[status] || status;
  if (status === 'allowed') {
    const theme = getThemeColor();
    statusEl.style.color = theme.fg;
  } else {
    statusEl.style.color = '#dc2626';
  }

  // Reset time
  if (resetTimestamp > 0) {
    const d = new Date(resetTimestamp * 1000);
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const h = String(d.getHours()).padStart(2, '0');
    const m = String(d.getMinutes()).padStart(2, '0');
    resetTimeEl.textContent = `${month}/${day} ${h}:${m}`;
  }
}

function formatCountdown(ms) {
  if (ms <= 0) return '00:00:00';
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  if (h >= 24) {
    const d = Math.floor(h / 24);
    const rh = h % 24;
    return `${d}일 ${rh}시간 ${String(m).padStart(2, '0')}분`;
  }
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updateTimers() {
  const now = Date.now();
  document.getElementById('s-reset').textContent = formatCountdown(Math.max(0, sResetTarget - now));
  document.getElementById('w-reset').textContent = formatCountdown(Math.max(0, wResetTarget - now));
}

// --- Config ---
window.popupApi.onConfig((cfg) => {
  if (cfg.colorTheme) {
    colorTheme = cfg.colorTheme;
    applyThemeStyles();
    // Re-render with stored data if available
    if (lastData) {
      const { fiveHour, sevenDay } = lastData;
      const pct5h = Math.round(fiveHour.utilization * 100);
      const pct7d = Math.round(sevenDay.utilization * 100);
      updateSection('s', pct5h, fiveHour.resetMs, fiveHour.resetTimestamp, fiveHour.status);
      updateSection('w', pct7d, sevenDay.resetMs, sevenDay.resetTimestamp, sevenDay.status);
    }
  }
});

let lastData = null;

window.popupApi.onUpdate((data) => {
  if (!data) return;
  lastData = data;

  const { fiveHour, sevenDay } = data;

  const pct5h = Math.round(fiveHour.utilization * 100);
  const pct7d = Math.round(sevenDay.utilization * 100);

  sResetTarget = Date.now() + fiveHour.resetMs;
  wResetTarget = Date.now() + sevenDay.resetMs;
  sResetTimestamp = fiveHour.resetTimestamp;
  wResetTimestamp = sevenDay.resetTimestamp;

  updateSection('s', pct5h, fiveHour.resetMs, fiveHour.resetTimestamp, fiveHour.status);
  updateSection('w', pct7d, sevenDay.resetMs, sevenDay.resetTimestamp, sevenDay.status);
});

setInterval(updateTimers, 1000);

// Refresh button
const refreshBtn = document.getElementById('refreshBtn');
refreshBtn.addEventListener('click', () => {
  refreshBtn.classList.add('spinning');
  window.popupApi.refresh();
  setTimeout(() => refreshBtn.classList.remove('spinning'), 600);
});
