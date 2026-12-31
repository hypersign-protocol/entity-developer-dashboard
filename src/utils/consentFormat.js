// Pure helpers for the consent pages: dates, notice versions, the notice form and the daily chart.

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const UTC = '+00:00';

// ---- Dates. An offset is the API's utcOffset, e.g. "+05:30" ----

const pad = number => String(number).padStart(2, '0');

export function browserUtcOffset(date = new Date()) {
  const minutes = -date.getTimezoneOffset();
  const size = Math.abs(minutes);
  return `${minutes < 0 ? '-' : '+'}${pad(Math.floor(size / 60))}:${pad(size % 60)}`;
}

export function zoneLabel(offset) {
  return offset === UTC ? 'UTC' : `UTC${offset}`;
}

// The same moment, moved so that its UTC fields read as the clock at `offset`
function clockAt(value, offset) {
  const time = value === null || value === undefined ? NaN : new Date(value).getTime();
  if (Number.isNaN(time)) return null;
  const [hours, minutes] = offset.slice(1).split(':').map(Number);
  const shift = (hours * 60 + minutes) * 60000;
  return new Date(time + (offset[0] === '-' ? -shift : shift));
}

export function dayKey(value, offset) {
  const clock = clockAt(value, offset);
  return clock ? clock.toISOString().slice(0, 10) : '';
}

export function formatDay(day) {
  const [year, month, date] = String(day || '').split('-').map(Number);
  return year && month && date ? `${date} ${MONTHS[month - 1]} ${year}` : '-';
}

export function formatShortDay(day) {
  return formatDay(day).replace(/ \d{4}$/, '');
}

export function formatDate(value, offset) {
  return formatDay(dayKey(value, offset));
}

export function formatDateTime(value, offset, { seconds = false } = {}) {
  const clock = clockAt(value, offset);
  if (!clock) return '-';
  return `${formatDay(clock.toISOString().slice(0, 10))}, ${clock.toISOString().slice(11, seconds ? 19 : 16)}`;
}

export function addDays(day, count) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + count * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
}

// The last `count` days, today included
export function lastDays(count, offset, now = new Date()) {
  const to = dayKey(now, offset);
  return { from: addDays(to, 1 - count), to };
}

export const MAX_PERIOD_DAYS = 366;

export function periodProblem({ from, to }) {
  if (!from || !to) return 'Choose both dates.';
  const days = daysBetween(from, to);
  if (days < 1) return 'The start date must not be after the end date.';
  if (days > MAX_PERIOD_DAYS) return `Choose at most ${MAX_PERIOD_DAYS} days.`;
  return '';
}

export function formatDuration(from, to) {
  const seconds = Math.round((new Date(to) - new Date(from)) / 1000);
  if (!from || !to || Number.isNaN(seconds) || seconds < 0) return '';
  const plural = (count, unit) => `${count} ${unit}${count === 1 ? '' : 's'}`;
  if (seconds < 60) return plural(seconds, 'second');
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return [plural(minutes, 'minute'), seconds % 60 && plural(seconds % 60, 'second')].filter(Boolean).join(' ');
  return [plural(Math.floor(minutes / 60), 'hour'), minutes % 60 && plural(minutes % 60, 'minute')].filter(Boolean).join(' ');
}

// ---- Numbers and IDs ----

export function formatCount(value) {
  return Number(value || 0).toLocaleString('en-US');
}

export function percent(part, whole) {
  if (!whole) return '-';
  const value = (part / whole) * 100;
  // Never round to a full 100% or 0% that isn't one
  if (part < whole && value > 99.9) return '99.9%';
  if (part > 0 && value < 0.1) return '0.1%';
  return `${Number(value.toFixed(1))}%`;
}

export function shortId(value, head = 10, tail = 4) {
  const text = String(value || '');
  return text.length > head + tail + 1 ? `${text.slice(0, head)}…${text.slice(-tail)}` : text;
}

// ---- Status labels ----

const PROOF = {
  anchored: { label: 'Fully anchored', tone: 'success', icon: 'mdi-check-circle-outline' },
  pending: { label: 'Audit anchor pending', tone: 'warning', icon: 'mdi-clock-outline' },
  failed: { label: 'Failed', tone: 'error', icon: 'mdi-alert-circle-outline' },
};

export function proofStatus(status) {
  return PROOF[status] || { label: status || 'Unknown', tone: 'neutral', icon: 'mdi-help-circle-outline' };
}

const REQUEST = {
  open: { label: 'Waiting for the user', tone: 'info', icon: 'mdi-clock-outline' },
  used: { label: 'Agreed', tone: 'success', icon: 'mdi-check-circle-outline' },
  expired: { label: 'Expired', tone: 'neutral', icon: 'mdi-timer-off-outline' },
};

// Expired only means that time ran out: whether the user refused is not known.
// agreedAt without a record: the user agreed, but the agreement was not sent to the verify API
export function requestStatus({ status, agreedAt }) {
  if (status === 'open' && agreedAt) return { label: 'Agreed, not verified yet', tone: 'warning', icon: 'mdi-progress-alert' };
  return REQUEST[status] || { label: status || 'Unknown', tone: 'neutral', icon: 'mdi-help-circle-outline' };
}

// The line under the status
export function requestStatusNote({ status, agreedAt, usedAt, validUntil }, offset) {
  if (status === 'used') return formatDateTime(agreedAt || usedAt, offset);
  if (status === 'open') return `Until ${formatDateTime(validUntil, offset)}`;
  return agreedAt ? 'The user agreed, but it was not verified in time' : formatDateTime(validUntil, offset);
}

// What the list's status filter offers. query: the filter as GET /consent/requests takes it
export const REQUEST_FILTERS = [
  { value: 'open', label: 'Waiting for the user', query: { status: 'open' } },
  { value: 'used', label: 'Agreed', query: { status: 'used' } },
  { value: 'expired', label: 'Expired', query: { status: 'expired' } },
  { value: 'proof-pending', label: 'Agreed, audit anchor pending', query: { status: 'used', proofStatus: 'pending' } },
  { value: 'proof-failed', label: 'Agreed, audit anchor failed', query: { status: 'used', proofStatus: 'failed' } },
];

export function requestFilterQuery(value) {
  const filter = REQUEST_FILTERS.find(item => item.value === value);
  return filter ? filter.query : {};
}

export function versionStatus(version) {
  if (version.archivedAt) return { label: 'Archived', tone: 'neutral' };
  return version.inUse ? { label: 'In use', tone: 'success' } : { label: 'Replaced', tone: 'neutral' };
}

// ---- Notices ----

// The list API returns versions. Groups them by notice: active notices first, newest first
export function groupNotices(versions) {
  const byId = new Map();
  versions.forEach(version => {
    if (!byId.has(version.noticeId)) byId.set(version.noticeId, []);
    byId.get(version.noticeId).push(version);
  });
  return [...byId.entries()]
    .map(([noticeId, items]) => {
      const sorted = [...items].sort((a, b) => b.version - a.version);
      const latest = sorted[0];
      return {
        noticeId,
        latest,
        latestVersion: latest.version,
        versions: sorted.map(item => item.version),
        purpose: latest.purpose,
        archived: Boolean(latest.archivedAt),
        consents: sorted.reduce((sum, item) => sum + (item.consents || 0), 0),
      };
    })
    .sort((a, b) => a.archived - b.archived || new Date(b.latest.publishedAt) - new Date(a.latest.publishedAt));
}

export function noticeLabel(notice) {
  const purpose = notice.purpose.length > 70 ? `${notice.purpose.slice(0, 69)}…` : notice.purpose;
  return notice.archived ? `${purpose} (archived)` : purpose;
}

const LIMITS = {
  companyName: 256, domain: 253, contact: 256, language: 35, purpose: 5000, keptUntil: 1000,
  withdraw: 2000, complain: 2000, agreeStatement: 2000, displayedText: 50000, whatChanged: 2000,
};
const MAX_ITEMS = 100;
const MAX_ITEM_LENGTH = 500;
const HOST = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]*[a-z0-9])?(:\d{1,5})?$/i;

export function emptyNoticeForm() {
  return {
    companyName: '', domain: '', contact: '', language: 'en', purpose: '', dataItems: '', sharedWith: '',
    keptUntil: '', withdraw: '', complain: '', agreeStatement: '', displayedText: '', whatChanged: '',
  };
}

// The host of a website saved as an address or as a bare host; '' when there is none in it
export function hostOf(website) {
  const text = String(website || '').trim();
  if (!text) return '';
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`).host;
  } catch (error) {
    return '';
  }
}

// What a new notice starts with. The name comes from the organisation's details and the website from
// this app's config. An app name is not a company name, so it is never used. The last notice fills
// the gaps; the contact is only ever taken from there, because the organisation's email is personal.
export function noticeCompany({ organisation, app, lastCompany }) {
  const last = lastCompany || {};
  return {
    name: organisation?.companyName || last.name || '',
    domain: hostOf(app?.domain) || last.domain || hostOf(organisation?.domain),
    contact: last.contact || '',
  };
}

// Lists are edited as text, one item per line
export function toNoticeForm(content) {
  return {
    companyName: content.company.name,
    domain: content.company.domain,
    contact: content.company.contact,
    language: content.language,
    purpose: content.purpose,
    dataItems: content.dataItems.join('\n'),
    sharedWith: content.sharedWith.join('\n'),
    keptUntil: content.keptUntil,
    withdraw: content.rights.withdraw,
    complain: content.rights.complain,
    agreeStatement: content.agreeStatement,
    displayedText: content.displayedText,
    whatChanged: '',
  };
}

export function toLines(text) {
  return String(text || '').split('\n').map(line => line.trim()).filter(Boolean);
}

export function toNoticeBody(form) {
  const whatChanged = form.whatChanged.trim();
  return {
    language: form.language.trim(),
    company: { name: form.companyName.trim(), domain: form.domain.trim(), contact: form.contact.trim() },
    purpose: form.purpose.trim(),
    dataItems: toLines(form.dataItems),
    sharedWith: toLines(form.sharedWith),
    keptUntil: form.keptUntil.trim(),
    rights: { withdraw: form.withdraw.trim(), complain: form.complain.trim() },
    agreeStatement: form.agreeStatement.trim(),
    // Kept as typed: this is the exact text the user is shown
    displayedText: form.displayedText,
    ...(whatChanged && { whatChanged }),
  };
}

function listProblem(text) {
  const items = toLines(text);
  if (!items.length) return 'Add at least one item.';
  if (items.length > MAX_ITEMS) return `Use at most ${MAX_ITEMS} items.`;
  if (items.some(item => item.includes(';'))) return 'Items must not contain ";". Put each item on its own line.';
  if (items.some(item => item.length > MAX_ITEM_LENGTH)) return `Keep each item under ${MAX_ITEM_LENGTH} characters.`;
  return '';
}

// Field name → problem, for the fields that have one
export function noticeProblems(form) {
  const problems = {};
  Object.entries(LIMITS).forEach(([field, limit]) => {
    const value = form[field].trim();
    if (!value && field !== 'whatChanged') problems[field] = 'This is required.';
    else if (form[field].length > limit) problems[field] = `Use at most ${formatCount(limit)} characters.`;
  });
  if (!problems.domain && !HOST.test(form.domain.trim())) {
    problems.domain = 'Enter the host name only, for example eventco.example.';
  }
  ['dataItems', 'sharedWith'].forEach(field => {
    const problem = listProblem(form[field]);
    if (problem) problems[field] = problem;
  });
  return problems;
}

// A starting point for the text shown to the user, from the other fields
export function composeNoticeText(form) {
  const bullets = text => toLines(text).map(item => `- ${item}`).join('\n');
  return [
    `${form.companyName.trim()} asks for your consent.`,
    `Why we need your data\n${form.purpose.trim()}`,
    `What we use\n${bullets(form.dataItems)}`,
    `Who we share it with\n${bullets(form.sharedWith)}`,
    `How long we keep it\n${form.keptUntil.trim()}`,
    `How to withdraw your consent\n${form.withdraw.trim()}`,
    `How to complain to the Data Protection Board of India\n${form.complain.trim()}`,
    `To see, correct or erase your data, or to raise a grievance\n${form.contact.trim()}`,
    form.agreeStatement.trim(),
  ].join('\n\n');
}

// ---- Daily chart ----

// One blue, light (oldest) to dark (newest), by how many versions the notice has. Each ramp passes
// the dataviz ordinal check on white: even steps, and the lightest is over 2:1 against the page
const RAMPS = {
  1: ['#2563dc'],
  2: ['#7fa4ec', '#2563dc'],
  3: ['#7fa4ec', '#2563dc', '#143a8f'],
  4: ['#7fa4ec', '#5b86e5', '#2563dc', '#143a8f'],
};
const MAX_SERIES = 4;

// The bars' parts. With more than four versions the oldest share one part. Colours depend on how
// many versions the notice has, not on which ones have consents in the period.
export function chartSeries(latestVersion) {
  if (!latestVersion) return [{ key: 'all', label: 'All notices', color: RAMPS[1][0], includes: () => true }];
  const count = Math.min(latestVersion, MAX_SERIES);
  const oldestOwn = latestVersion - count + 1;
  return RAMPS[count].map((color, index) => {
    const version = oldestOwn + index;
    const shared = index === 0 && oldestOwn > 1;
    return {
      key: `v${version}`,
      label: shared ? `Versions 1 to ${version}` : `Version ${version}`,
      color,
      includes: shared ? item => item <= version : item => item === version,
    };
  });
}

// Every day of the period, including the ones the API leaves out because nobody agreed
export function chartDays({ from, to, agreedByDay }, series) {
  const byDay = new Map();
  agreedByDay.forEach(row => {
    if (!byDay.has(row.date)) byDay.set(row.date, []);
    byDay.get(row.date).push(row);
  });
  return Array.from({ length: daysBetween(from, to) }, (_, index) => {
    const date = addDays(from, index);
    const rows = byDay.get(date) || [];
    const values = series.map(({ includes }) =>
      rows.filter(row => includes(row.noticeVersion)).reduce((sum, row) => sum + row.agreed, 0));
    return { date, values, total: values.reduce((sum, value) => sum + value, 0) };
  });
}

// Whole-number axis ticks from 0 to just above the highest bar
export function axisTicks(max, steps = 4) {
  if (max <= 0) return [0, 1];
  const rough = max / steps;
  const power = 10 ** Math.floor(Math.log10(rough));
  const nice = [1, 2, 5, 10].find(step => step * power >= rough) * power;
  const step = Math.max(1, Math.round(nice));
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}

// Totals to read beside the chart. Today is not over, so it does not count towards the average
export function chartSummary(days, today) {
  const complete = days.filter(day => day.date < today);
  const busiest = days.reduce((best, day) => (day.total > (best ? best.total : 0) ? day : best), null);
  return {
    total: days.reduce((sum, day) => sum + day.total, 0),
    average: complete.length ? complete.reduce((sum, day) => sum + day.total, 0) / complete.length : null,
    completeDays: complete.length,
    busiest,
    includesToday: days.some(day => day.date === today),
  };
}
