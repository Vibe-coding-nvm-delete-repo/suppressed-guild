import { initThemeToggle } from './theme-toggle.js';

const PT_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Los_Angeles',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});

let clockTimerId = null;

export function formatServerTimePT(now = new Date()) {
  return `${PT_FORMATTER.format(now)} PT`;
}

export function getWeeklyResetText(now = new Date()) {
  const daysAhead = (2 - now.getUTCDay() + 7) % 7;
  let targetMs = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + daysAhead,
    15,
    0,
    0,
    0
  );
  if (targetMs <= now.getTime()) {
    targetMs += 7 * 86400000;
  }
  const totalHours = Math.max(0, Math.floor((targetMs - now.getTime()) / 3600000));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `Reset in ${days}d ${hours}h`;
}

export function applyServerStatus(serverStatus) {
  const pill = document.getElementById('sgServerStatusPill');
  const labelEl = document.getElementById('sgServerStatusLabel');
  if (!pill || !labelEl || !serverStatus) return;
  const status = serverStatus.status === 'offline' || serverStatus.status === 'degraded'
    ? serverStatus.status
    : 'online';
  const realm = serverStatus.realm || 'US PvP';
  const label = serverStatus.label || 'Online';
  pill.dataset.status = status;
  labelEl.textContent = `${realm} · ${label}`;
}

export function tickShellClock() {
  const timeEl = document.getElementById('sgServerTime');
  const resetEl = document.getElementById('sgResetCountdown');
  const now = new Date();
  if (timeEl) timeEl.textContent = formatServerTimePT(now);
  if (resetEl) resetEl.textContent = getWeeklyResetText(now);
}

async function resolveNewsStatus() {
  const inline = document.getElementById('news-data-inline');
  if (inline?.textContent.trim()) {
    try {
      return JSON.parse(inline.textContent)?.serverStatus || null;
    } catch {
      return null;
    }
  }
  try {
    const res = await fetch('/data/news.json');
    if (!res.ok) return null;
    const data = await res.json();
    return data?.serverStatus || null;
  } catch {
    return null;
  }
}

export function initShellClock(newsData = null) {
  initThemeToggle();
  tickShellClock();
  if (!clockTimerId) {
    clockTimerId = setInterval(tickShellClock, 1000);
  }
  if (newsData?.serverStatus) {
    applyServerStatus(newsData.serverStatus);
  } else {
    resolveNewsStatus().then((status) => applyServerStatus(status));
  }
}

if (typeof document !== 'undefined' && document.body?.classList.contains('sg-hyjal-page')) {
  initShellClock();
}
