'use strict';
/* Kraft – Trainingslogbuch. Alle Daten bleiben lokal auf dem Gerät (localStorage). */

const KEY = 'kraft.v1';
const APP_VERSION = '1.6.0';
const PEOPLE = ['Daniel', 'Martin'];
/* Diese Pool-Übungen hatten früher Fontainebleau-Grade (Art „boulder“): Bouldern bis 1.4, Klettern bis 1.5 */
const NEW_SCALE = { bouldern: 'hall', klettern: 'uiaa' };
const oldScale = e => e.type === 'boulder' && Object.keys(NEW_SCALE).includes(e.poolId);
const keepOldScale = e => Object.assign(e, { name: `${e.poolId === 'bouldern' ? 'Bouldern' : 'Klettern'} (Fontainebleau)`, poolId: null });

/* ================= Icons ================= */
const I = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  crown: '<svg viewBox="0 0 24 24"><path d="M4 8l4.2 3.8L12 5.5l3.8 6.3L20 8l-1.6 10.5H5.6z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 11v6M14 11v6M6.5 7l1 13h9l1-13M9.5 7V4h5v3"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  dumbbell: '<svg viewBox="0 0 24 24"><path d="M3.5 12h2M18.5 12h2M6 8.5v7M18 8.5v7M8.5 6.5v11M15.5 6.5v11M8.5 12h7"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  upload: '<svg viewBox="0 0 24 24"><path d="M12 15V4M7 9l5-5 5 5M5 20h14"/></svg>',
  share: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.3 10.8l6.4-3.5M8.3 13.2l6.4 3.5"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/></svg>',
  brain: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></svg>',
};

/* ================= Helpers ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const isoDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => isoDate(new Date());
const parseISO = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
const dayDiff = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
const NF = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
const fmtN = n => NF.format(Math.round((Number(n) || 0) * 100) / 100);
const fmtSec = s => { s = Math.max(0, Math.round(Number(s) || 0)); return `${Math.floor(s / 60)}:${pad(s % 60)}`; };
const parseNum = v => { const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
/* Zeit: "1:30", "1,30", "1.30" → 90 s · "45" → 45 s · "90" → 90 s · "130" → 1:30 · "200" → 2:00 */
const parseTime = v => {
  const t = String(v).trim();
  const m = t.match(/^(\d+)\s*[:.,]\s*(\d{1,2})$/);
  if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  const n = parseInt(t.replace(/\D/g, ''), 10);
  if (!isFinite(n)) return 0;
  if (n >= 100) return Math.floor(n / 100) * 60 + (n % 100);
  return n;
};
const fmtDate = (iso, opts) => parseISO(iso).toLocaleDateString('de-DE', opts || { weekday: 'short', day: 'numeric', month: 'short' });
const relDate = iso => {
  const d = dayDiff(iso, today());
  if (d === 0) return 'heute';
  if (d === 1) return 'gestern';
  if (d > 1 && d < 7) return `vor ${d} Tagen`;
  return fmtDate(iso, { day: 'numeric', month: 'short' });
};
const clone = o => JSON.parse(JSON.stringify(o));
const maxOf = (arr, fn) => arr.length ? Math.max(...arr.map(fn)) : 0;
const sumOf = (arr, fn) => arr.reduce((a, x) => a + (fn(x) || 0), 0);
const secLabel = s => s < 60 ? `${s} s` : (s % 60 === 0 ? `${s / 60} Min` : fmtSec(s));

/* ================= Daten ================= */
function freshDB() {
  return { v: 1, people: [], exercises: [], logs: [], templates: [], workout: null, neuro: [], tests: [], top: {}, gone: {}, settings: { planStart: '', lastBackup: '', lastSent: 0 } };
}
function normalizeDB(d) {
  const f = freshDB();
  const n = Object.assign(f, d, { settings: Object.assign(f.settings, d.settings || {}) });
  n.people = PEOPLE.filter(p => (n.people || []).includes(p));
  /* alte Skala: ohne Einträge umstellen, mit Einträgen unverändert als eigene Übung behalten */
  n.exercises.filter(oldScale).forEach(e => {
    if (n.logs.some(l => l.exId === e.id)) keepOldScale(e);
    else { e.type = NEW_SCALE[e.poolId]; e.desc = POOL.find(p => p.id === e.poolId).desc; }
  });
  return n;
}
let raw = null;   // zuletzt bekannter Speicherstand
function loadDB() {
  try {
    raw = localStorage.getItem(KEY);
    const d = JSON.parse(raw);
    if (d && d.v === 1) return normalizeDB(d);
  } catch (e) { /* ignore */ }
  return freshDB();
}
let db = loadDB();
let persistAsked = false;
function save() {
  try { const s = JSON.stringify(db); localStorage.setItem(KEY, s); raw = s; }
  catch (e) { toast('Speichern fehlgeschlagen – bitte Backup machen'); }
  if (!persistAsked && navigator.storage && navigator.storage.persist) {
    persistAsked = true;
    navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {});
  }
}

/* Personen: db.people = wer gerade angehakt ist, jeder Eintrag trägt „who“ */
const both = () => db.people.length > 1;
const curWho = () => db.people.includes(ui.who) ? ui.who : db.people[0];
const topKey = name => `${curWho()}|${name}`;
const topOwned = k => PEOPLE.some(p => k.startsWith(p + '|'));
const needsOwner = () => [...db.logs, ...db.neuro, ...db.tests].some(x => !x.who) || Object.keys(db.top).some(k => !topOwned(k));

const exById = id => db.exercises.find(e => e.id === id);
const logsOf = (exId, who = curWho()) => db.logs.filter(l => l.exId === exId && l.who === who).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts);
const lastLog = (exId, who) => { const l = logsOf(exId, who); return l[l.length - 1] || null; };

/* ================= Übungsarten ================= */
const TYPES = {
  kg: { label: 'Gewicht × Wiederholungen', fields: ['kg', 'reps'] },
  bw: { label: 'Körpergewicht (+ Zusatz-kg)', fields: ['reps', 'add'] },
  reps: { label: 'Nur Wiederholungen', fields: ['reps'] },
  time: { label: 'Zeit halten', fields: ['sec'] },
  cardio: { label: 'Strecke + Zeit (Rudern)', fields: ['m', 'sec'] },
  carry: { label: 'Gewicht × Strecke', fields: ['kg', 'm'] },
  hall: { label: 'Route + Grad 1–8', fields: [] },
  uiaa: { label: 'Route + UIAA-Grad', fields: [] },
  boulder: { label: 'Route + Fontainebleau-Grad', fields: [] },
};
/* Bouldern und Klettern: ein „Satz“ = eine Route { route, grade, res }. Skalen von leicht nach schwer */
const SCALES = {
  hall: ['1', '2', '3', '4', '5', '6', '7', '8'],
  uiaa: [...[3, 4, 5, 6, 7, 8, 9, 10].flatMap(n => [`${n}−`, `${n}`, `${n}+`]), '11−', '11'],
  boulder: ['3', '4', '4+', '5', '5+', '6A', '6A+', '6B', '6B+', '6C', '6C+', '7A', '7A+', '7B', '7B+', '7C', '7C+', '8A', '8A+', '8B'],
};
const isRoute = type => ['hall', 'uiaa', 'boulder'].includes(type);
const RESULTS = { flash: 'Flash', top: 'Geschafft', proj: 'Projekt' };
const gradeNo = (type, g) => SCALES[type].indexOf(g) + 1;
const gradeText = (type, g) => type === 'hall' && g ? `Grad ${g}` : g || '';
const climbed = s => s.res !== 'proj';
/* Alle benannten Routen einer Übung, zuletzt gekletterte zuerst; ohne „who“ von beiden */
function routesOf(exId, who) {
  const map = new Map();
  db.logs.filter(l => l.exId === exId && (!who || l.who === who)).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.ts - a.ts)
    .forEach(l => l.sets.forEach(s => {
      if (!s.route) return;
      const k = `${s.route.toLowerCase()}|${s.grade}`;
      const r = map.get(k) || { route: s.route, grade: s.grade, res: 'proj', days: new Set(), last: l.date };
      if (s.res === 'flash' || (s.res === 'top' && r.res === 'proj')) r.res = s.res;
      r.days.add(l.date);
      map.set(k, r);
    }));
  return [...map.values()];
}
const FIELD = {
  kg: { label: 'kg', unit: 'kg', mode: 'decimal' },
  reps: { label: 'Wdh.', unit: 'Wdh.', mode: 'numeric' },
  add: { label: 'Zusatz-kg', unit: '± kg', mode: 'decimal' },
  sec: { label: 'Zeit (min:s)', unit: 'min:s', mode: 'decimal' },
  m: { label: 'Meter', unit: 'm', mode: 'numeric' },
};
function stepFor(ex, f) {
  if (f === 'kg' || f === 'add') return ex.step || 2.5;
  if (f === 'reps') return 1;
  if (f === 'sec') return ex.type === 'cardio' ? 1 : 5;
  if (f === 'm') return ex.type === 'carry' ? 5 : 50;
  return 1;
}
const fmtField = (f, v) => f === 'sec' ? fmtSec(v) : fmtN(v);
const parseField = (f, v) => f === 'sec' ? parseTime(v) : (f === 'reps' || f === 'm') ? Math.max(0, Math.round(parseNum(v))) : parseNum(v);
const addText = a => !a ? '' : a > 0 ? ` +${fmtN(a)} kg` : ` · ${fmtN(Math.abs(a))} kg Hilfe`;

function setText(ex, s) {
  switch (ex.type) {
    case 'kg': return `${fmtN(s.kg)} kg × ${s.reps}`;
    case 'bw': return `${s.reps} Wdh.${addText(s.add)}`;
    case 'reps': return `${s.reps} Wdh.`;
    case 'time': return fmtSec(s.sec);
    case 'cardio': return [s.m ? `${fmtN(s.m)} m` : '', s.sec ? fmtSec(s.sec) : ''].filter(Boolean).join(' in ') || '–';
    case 'carry': return `${fmtN(s.kg)} kg × ${fmtN(s.m)} m`;
    case 'hall':
    case 'uiaa':
    case 'boulder': return `${s.route ? s.route + ', ' : ''}${gradeText(ex.type, s.grade)}${s.res === 'top' ? '' : ` (${RESULTS[s.res]})`}`;
  }
  return '';
}
const sameSet = (a, b) => ['kg', 'reps', 'add', 'sec', 'm', 'route', 'grade', 'res'].every(k => (a[k] || 0) === (b[k] || 0));
function logSummary(ex, log) {
  const s = log.sets;
  if (!s.length) return '–';
  if (isRoute(ex.type)) {
    const n = {};
    s.map(x => setText(ex, x)).forEach(t => { n[' ' + t] = (n[' ' + t] || 0) + 1; });
    return Object.entries(n).map(([t, c]) => (c > 1 ? `${c} ×` : '') + t).map(t => t.trim()).join(' · ');
  }
  if (s.every(x => sameSet(x, s[0]))) {
    if (ex.type === 'kg') return `${s.length} × ${s[0].reps} @ ${fmtN(s[0].kg)} kg`;
    return (s.length > 1 ? `${s.length} × ` : '') + setText(ex, s[0]);
  }
  if (ex.type === 'kg' && s.every(x => x.reps === s[0].reps)) return `${s.map(x => fmtN(x.kg)).join(' · ')} kg × ${s[0].reps}`;
  if (ex.type === 'kg' && s.every(x => x.kg === s[0].kg)) return `${fmtN(s[0].kg)} kg × ${s.map(x => x.reps).join(' · ')}`;
  return s.map(x => setText(ex, x)).join(' · ');
}
function cleanSet(ex, s) {
  if (isRoute(ex.type)) return {
    route: String(s.route ?? '').trim().slice(0, 40), grade: SCALES[ex.type].includes(s.grade) ? s.grade : '', res: Object.keys(RESULTS).includes(s.res) ? s.res : 'top',
  };
  const o = {};
  TYPES[ex.type].fields.forEach(f => { o[f] = Number(s[f]) || 0; });
  return o;
}

/* ================= Kennzahlen ================= */
const e1rm = s => !s.reps ? 0 : s.reps === 1 ? s.kg : s.kg * (1 + s.reps / 30);
const cardioPace = l => { const m = sumOf(l.sets, s => s.m), t = sumOf(l.sets, s => s.sec); return m > 0 && t > 0 ? t / m * 500 : null; };
const routeMetrics = type => {
  const best = (l, ok) => maxOf(l.sets.filter(ok), s => gradeNo(type, s.grade)), fmt = n => gradeText(type, SCALES[type][Math.round(n) - 1]);
  return [
    { id: 'grade', label: 'Top-Grad', grade: true, fn: l => best(l, climbed), fmt },
    { id: 'flash', label: 'Bester Flash', grade: true, fn: l => best(l, s => s.res === 'flash'), fmt },
    { id: 'count', label: 'Geschafft', fn: l => l.sets.filter(climbed).length, fmt: fmtN },
  ];
};
const METRICS = {
  kg: [
    { id: 'top', label: 'Top-Gewicht', fn: l => maxOf(l.sets.filter(s => s.reps > 0), s => s.kg), fmt: v => `${fmtN(v)} kg` },
    { id: 'e1rm', label: '1RM geschätzt', fn: l => maxOf(l.sets, e1rm), fmt: v => `${fmtN(Math.round(v * 2) / 2)} kg` },
    { id: 'vol', label: 'Volumen', fn: l => sumOf(l.sets, s => s.kg * s.reps), fmt: v => `${fmtN(Math.round(v))} kg` },
  ],
  bw: [
    { id: 'maxr', label: 'Beste Wdh.', fn: l => maxOf(l.sets, s => s.reps), fmt: v => `${v} Wdh.` },
    { id: 'totr', label: 'Wdh. gesamt', fn: l => sumOf(l.sets, s => s.reps), fmt: v => `${v} Wdh.` },
    { id: 'add', label: 'Zusatz-kg', fn: l => maxOf(l.sets, s => s.add || 0), fmt: v => `${v > 0 ? '+' : ''}${fmtN(v)} kg`, any: true },
  ],
  reps: [
    { id: 'maxr', label: 'Beste Wdh.', fn: l => maxOf(l.sets, s => s.reps), fmt: v => `${v} Wdh.` },
    { id: 'totr', label: 'Wdh. gesamt', fn: l => sumOf(l.sets, s => s.reps), fmt: v => `${v} Wdh.` },
  ],
  time: [
    { id: 'maxs', label: 'Längster Satz', fn: l => maxOf(l.sets, s => s.sec), fmt: fmtSec },
    { id: 'tots', label: 'Zeit gesamt', fn: l => sumOf(l.sets, s => s.sec), fmt: fmtSec },
  ],
  cardio: [
    { id: 'pace', label: 'Pace /500 m', low: true, fn: cardioPace, fmt: fmtSec },
    { id: 'dist', label: 'Strecke', fn: l => sumOf(l.sets, s => s.m), fmt: v => `${fmtN(v)} m` },
    { id: 'dur', label: 'Zeit', fn: l => sumOf(l.sets, s => s.sec), fmt: fmtSec },
  ],
  carry: [
    { id: 'top', label: 'Top-Gewicht', fn: l => maxOf(l.sets, s => s.kg), fmt: v => `${fmtN(v)} kg` },
    { id: 'dist', label: 'Längste Strecke', fn: l => maxOf(l.sets, s => s.m), fmt: v => `${fmtN(v)} m` },
  ],
  hall: routeMetrics('hall'),
  uiaa: routeMetrics('uiaa'),
  boulder: routeMetrics('boulder'),
};
const PR_METRIC = { kg: 'e1rm', bw: 'maxr', reps: 'maxr', time: 'maxs', cardio: 'pace', carry: 'top', hall: 'grade', uiaa: 'grade', boulder: 'grade' };
const metricsFor = ex => METRICS[ex.type];
const prMetric = ex => METRICS[ex.type].find(m => m.id === PR_METRIC[ex.type]);

function prFlags(ex, logs) {
  const m = prMetric(ex);
  let best = null;
  return logs.map(l => {
    const v = m.fn(l);
    if (v == null || (!m.low && v <= 0)) return false;
    const better = best !== null && (m.low ? v < best : v > best);
    if (best === null || (m.low ? v < best : v > best)) best = v;
    return better;
  });
}

function readyInfo(ex, log) {
  if (!log || !log.sets.length) return null;
  const S = log.sets;
  const enough = S.length >= (ex.sets || 1);
  if (ex.type === 'kg' && ex.repMax) {
    const top = Math.max(...S.map(s => s.kg));
    const atTop = S.filter(s => s.kg === top);
    if (top > 0 && (ex.pyramid || enough) && atTop.every(s => s.reps >= ex.repMax)) {
      const st = stepFor(ex, 'kg');
      return { text: `Bereit: +${fmtN(st)} kg`, short: `+${fmtN(st)} kg`, kg: top + st };
    }
  }
  if ((ex.type === 'bw' || ex.type === 'reps') && ex.repMax && enough && S.every(s => s.reps >= ex.repMax)) {
    return ex.type === 'bw' ? { text: 'Bereit: Zusatzgewicht oder mehr Wdh.', short: 'steigern' } : { text: 'Bereit: steigern', short: 'steigern' };
  }
  if (ex.type === 'time' && ex.secMax && enough && S.every(s => s.sec >= ex.secMax)) {
    const t = ex.readyText || 'Bereit: länger halten';
    return { text: t, short: t.replace('Bereit: ', '') };
  }
  return null;
}

function headline(ex, log) {
  const S = log.sets;
  switch (ex.type) {
    case 'kg': { const b = S.reduce((a, s) => e1rm(s) > e1rm(a) ? s : a, S[0]); return { big: fmtN(b.kg), unit: `kg × ${b.reps}` }; }
    case 'bw': { const b = S.reduce((a, s) => s.reps > a.reps ? s : a, S[0]); return { big: String(b.reps), unit: `Wdh.${addText(b.add)}` }; }
    case 'reps': return { big: String(maxOf(S, s => s.reps)), unit: S.length > 1 ? `Wdh. · ${S.length} Sätze` : 'Wdh.' };
    case 'time': return { big: fmtSec(maxOf(S, s => s.sec)), unit: S.length > 1 ? `· ${S.length} Sätze` : '' };
    case 'cardio': {
      const m = sumOf(S, s => s.m), t = sumOf(S, s => s.sec);
      if (S.length === 1) return t ? { big: fmtSec(t), unit: m ? `· ${fmtN(m)} m` : '' } : { big: fmtN(m), unit: 'm' };
      return m ? { big: fmtN(m), unit: t ? `m · ${fmtSec(t)}` : 'm' } : { big: fmtSec(t), unit: '' };
    }
    case 'carry': { const b = S.reduce((a, s) => s.kg > a.kg ? s : a, S[0]); return { big: fmtN(b.kg), unit: `kg × ${fmtN(b.m)} m` }; }
    case 'hall':
    case 'uiaa':
    case 'boulder': {
      const no = s => gradeNo(ex.type, s.grade), done = S.filter(climbed), b = (done.length ? done : S).reduce((a, s) => no(s) > no(a) ? s : a);
      return { big: b.grade, unit: done.length ? `· ${plural(S.length, 'Route', 'Routen')}` : 'Projekt' };
    }
  }
  return { big: '–', unit: '' };
}

function targetText(ex) {
  const p = [];
  if (ex.sets) {
    let r = '';
    if (ex.max) r = 'max';
    else if (ex.repMin || ex.repMax) { const a = ex.repMin || ex.repMax, b = ex.repMax || ex.repMin; r = a === b ? `${a}` : `${a}–${b}`; }
    else if (ex.secMin || ex.secMax) {
      const a = ex.secMin || ex.secMax, b = ex.secMax || ex.secMin;
      r = a === b ? secLabel(a) : (a < 60 && b < 60 ? `${a}–${b} s` : `${secLabel(a)}–${secLabel(b)}`);
    }
    p.push(r ? `${ex.sets} × ${r}${ex.side ? ' / Seite' : ''}` : `${ex.sets} Sätze`);
  }
  if (ex.rpe) p.push(/^zone/i.test(ex.rpe) ? ex.rpe : `RPE ${ex.rpe}`);
  if (ex.hint) p.push(ex.hint);
  return p.join(' · ');
}

/* ================= Charts ================= */
function sparkline(ex, logs) {
  const m = metricsFor(ex)[0];
  const vals = logs.slice(-12).map(l => m.fn(l)).filter(v => v != null && (m.low || v > 0));
  if (!vals.length) return '';
  const W = 150, H = 30;
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi === lo) { lo -= 1; hi += 1; }
  const pts = vals.map((v, i) => {
    const x = vals.length === 1 ? W / 2 : (i / (vals.length - 1)) * W;
    let y = (v - lo) / (hi - lo);
    if (m.low) y = 1 - y;
    return [x, H - 3 - y * (H - 6)];
  });
  const line = pts.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ');
  const last = pts[pts.length - 1];
  return `<svg viewBox="-4 0 158 ${H}" width="100%" aria-hidden="true">
    ${pts.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${line}"/>` : ''}
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.4" fill="var(--accent)"/></svg>`;
}

function niceStep(raw) {
  if (!(raw > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
let chartPoints = [];
function lineChart(ex, logs, m) {
  const data = logs.map(l => ({ date: l.date, v: m.fn(l) })).filter(d => d.v != null && (m.low || d.v > 0 || m.id === 'add'));
  chartPoints = data.map(d => ({ date: d.date, label: m.fmt(d.v) }));
  if (!data.length) return '<p class="muted small">Noch keine Daten für diese Ansicht.</p>';
  const W = 340, H = 180, L = 44, R = 12, T = 14, B = 26;
  let lo = Math.min(...data.map(d => d.v)), hi = Math.max(...data.map(d => d.v));
  if (hi === lo) { const pad0 = Math.abs(hi) * 0.1 || 1; lo -= pad0; hi += pad0; }
  const step = niceStep((hi - lo) / 2);
  lo = Math.floor((lo - step * 0.25) / step) * step;
  hi = Math.ceil((hi + step * 0.25) / step) * step;
  if (hi - lo < 2 * step) hi = lo + 2 * step;
  if (lo < 0 && Math.min(...data.map(d => d.v)) >= 0) { lo = 0; }
  if (m.grade) {   // Achse nur mit ganzen Graden
    lo = Math.min(...data.map(d => d.v)) - 1; hi = Math.max(...data.map(d => d.v)) + 1;
    if ((hi - lo) % 2) hi++;
  }
  const X = i => data.length === 1 ? L + (W - L - R) / 2 : L + i * (W - L - R) / (data.length - 1);
  const Y = v => { let t = (v - lo) / (hi - lo); if (m.low) t = 1 - t; return T + (1 - t) * (H - T - B); };
  const grid = [0, 0.5, 1].map(f => {
    const v = m.low ? hi - f * (hi - lo) : lo + f * (hi - lo);
    const y = Y(v);
    return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="1"/>
      <text x="${L - 8}" y="${y + 4}" text-anchor="end" font-size="10.5" fill="var(--ink-3)">${esc(m.fmt(v))}</text>`;
  }).join('');
  const pts = data.map((d, i) => [X(i), Y(d.v)]);
  const line = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = data.length > 1 ? `<polygon points="${pts[0][0]},${H - B} ${line} ${pts[pts.length - 1][0]},${H - B}" fill="var(--accent)" opacity="0.08"/>` : '';
  const dots = pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === pts.length - 1 ? 5.5 : 4}" fill="${i === pts.length - 1 ? 'var(--accent)' : 'var(--card)'}" stroke="var(--accent)" stroke-width="2"/>
      <circle cx="${p[0]}" cy="${p[1]}" r="16" fill="transparent" data-action="pt" data-i="${i}" style="cursor:pointer"/>`).join('');
  const xl = `<text x="${X(0)}" y="${H - 6}" font-size="10.5" fill="var(--ink-3)" text-anchor="${data.length === 1 ? 'middle' : 'start'}">${esc(fmtDate(data[0].date, { day: 'numeric', month: 'short' }))}</text>` +
    (data.length > 1 ? `<text x="${X(data.length - 1)}" y="${H - 6}" font-size="10.5" fill="var(--ink-3)" text-anchor="end">${esc(fmtDate(data[data.length - 1].date, { day: 'numeric', month: 'short' }))}</text>` : '');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Verlauf ${esc(m.label)}">${grid}${area}
    ${data.length > 1 ? `<polyline points="${line}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>` : ''}${dots}${xl}</svg>`;
}

/* ================= UI-Bausteine ================= */
function toast(msg, icon) {
  const t = $('#toast');
  t.innerHTML = (icon ? I[icon] : '') + `<span>${esc(msg)}</span>`;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2600);
}
function celebrate() {
  const c = $('#confetti');
  const colors = ['#2F5BEA', '#8FA9FF', '#F5C842', '#1F8A5B', '#16181D'];
  c.innerHTML = Array.from({ length: 46 }, () => {
    const l = Math.random() * 100, d = Math.random() * 0.5, s = 0.7 + Math.random() * 0.6, col = colors[Math.floor(Math.random() * colors.length)];
    return `<i style="left:${l}%;background:${col};animation-delay:${d}s;transform:scale(${s})"></i>`;
  }).join('');
  if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
  setTimeout(() => { c.innerHTML = ''; }, 2400);
}

/* Bottom-Sheet mit Android-Zurück-Taste */
let sheetOpen = false, pendingClose = null;
function openSheet(html) {
  $('#sheet-body').innerHTML = html;
  $('#sheet').hidden = false;
  document.body.style.overflow = 'hidden';
  if (!sheetOpen) history.pushState({ sheet: true }, '', location.href);
  sheetOpen = true;
}
function hideSheet() {
  $('#sheet').hidden = true;
  $('#sheet-body').innerHTML = '';
  document.body.style.overflow = '';
  sheetOpen = false;
}
function closeSheet() {
  return new Promise(res => {
    if (!sheetOpen) return res();
    if (history.state && history.state.sheet) { pendingClose = res; history.back(); }
    else { hideSheet(); res(); }
  });
}
window.addEventListener('popstate', () => {
  if (sheetOpen) { hideSheet(); if (pendingClose) { const r = pendingClose; pendingClose = null; r(); } }
});

/* ================= Navigation ================= */
let navDepth = 0;
let currentRoute = '';
const view = () => $('#view');
const go = path => { location.hash = '#' + path; };
function goBack(fallback) {
  if (navDepth > 0) { navDepth -= 2; history.back(); }
  else location.replace('#' + fallback);
}
function routeParts() { return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); }

/* Zustand der Ansichten */
const ui = { homeCat: 'Alle', poolFilter: 'Alle', poolQuery: '', neuroTab: 'log', chartMetric: {}, who: null, gate: null };
let form = null;
let drafts = {};                              // angefangene Eingaben je Person
let pass = { done: new Set(), first: null };  // ein Durchgang „Eintragen“ für beide
let pick = null;
let deferredInstall = null;

function render(keepScroll) {
  const y = window.scrollY;
  const [p, a, b] = routeParts();
  let html = '', tab = 'home';
  const gate = !db.people.length || needsOwner();
  document.body.classList.toggle('gate', gate);
  if (p === 'empfang') {
    if (a) { openInbox(a, true); return; }
    if (!inbox) { location.replace('#/'); return; }
    view().innerHTML = viewInbox(); window.scrollTo(0, 0); return;
  }
  if (gate) { view().innerHTML = viewWho(); window.scrollTo(0, 0); return; }
  switch (p || '') {
    case '': html = viewHome(); tab = 'home'; break;
    case 'ex': html = viewExercise(a); tab = 'home'; break;
    case 'log': html = viewLog(a, b); tab = db.workout ? 'training' : 'home'; break;
    case 'training': html = viewTraining(); tab = 'training'; break;
    case 'pool': html = viewPool(); tab = 'pool'; break;
    case 'neuro': html = viewNeuro(); tab = 'neuro'; break;
    default: location.replace('#/'); return;
  }
  if (html == null) return;
  view().innerHTML = html;
  $$('.tabbar a').forEach(x => x.classList.toggle('on', x.dataset.tab === tab));
  window.scrollTo(0, keepScroll ? y : 0);
}
const rerender = () => render(true);

window.addEventListener('hashchange', () => {
  navDepth++;
  if (sheetOpen) hideSheet();
  const r = location.hash;
  form = null;
  currentRoute = r;
  startPass();
  render(false);
});

/* ================= Personen: Daniel / Martin ================= */
const whoBtn = (p, on, action) => `<button class="who-btn ${on ? 'on' : ''}" role="checkbox" aria-checked="${on}" data-action="${action}" data-v="${p}"><span class="box">${I.check}</span>${p}</button>`;
function whoBar() {
  return `<div class="who" role="group" aria-label="Wer trainiert?"><span class="who-lbl">Wer trainiert?</span>
    <div class="who-row">${PEOPLE.map(p => whoBtn(p, db.people.includes(p), 'who')).join('')}</div></div>`;
}
function personSeg(doneFor) {
  if (!both()) return '';
  return `<div class="seg" role="group" aria-label="Person">${db.people.map(p => `<button class="${p === curWho() ? 'on' : ''}" aria-pressed="${p === curWho()}" data-action="person" data-v="${p}">${doneFor && doneFor(p) ? '✓ ' : ''}${p}</button>`).join('')}</div>`;
}
function viewWho() {
  const g = ui.gate = ui.gate || { people: [...db.people], owner: null };
  const n = [...db.logs, ...db.neuro, ...db.tests].filter(x => !x.who).length;
  return `<header class="top"><div style="flex:1"><p class="brand">Kraft</p><h1>Wer trainiert?</h1></div></header>
    <p class="small muted" style="margin:0 4px 14px;line-height:1.5">Trainiert ihr gemeinsam, setzt beide Häkchen. Trainierst du allein, nur deins. Du kannst das jederzeit oben auf der Startseite ändern.</p>
    <div class="who"><div class="who-row">${PEOPLE.map(p => whoBtn(p, g.people.includes(p), 'gate-who')).join('')}</div></div>
    ${needsOwner() ? `<div class="card"><h2>Wem gehören die bisherigen Einträge?</h2>
      <p class="small muted" style="margin:0 0 10px">${n ? `${n} ${n === 1 ? 'Eintrag ist' : 'Einträge sind'} noch keiner Person zugeordnet.` : 'Die Top-Liste ist noch keiner Person zugeordnet.'}</p>
      <div class="seg" style="margin:0">${PEOPLE.map(p => `<button class="${g.owner === p ? 'on' : ''}" aria-pressed="${g.owner === p}" data-action="gate-owner" data-v="${p}">${p}</button>`).join('')}</div></div>` : ''}
    <button class="btn primary block" data-action="gate-done" style="min-height:56px;margin-top:6px">Weiter</button>
    ${isFirefox ? '<p class="small muted" style="margin:14px 4px 0;line-height:1.5">Fragt Firefox, ob Kraft Daten dauerhaft speichern darf, tippe auf „Erlauben“.</p>' : ''}`;
}
const isFirefox = /Firefox\//.test(navigator.userAgent);

/* Beim Öffnen von „Eintragen“: mit der Person beginnen, die in diesem Training noch fehlt */
function startPass() {
  drafts = {};
  pass = { done: new Set(), first: curWho() };
  const [p, exId, logId] = routeParts();
  if (p !== 'log' || logId || !both() || !db.workout) return;
  const missing = db.people.filter(x => !doneLog(exId, x));
  if (missing.length && !missing.includes(curWho())) ui.who = missing[0];
}

/* ================= Ansicht: Meine Übungen ================= */
function planWeek() {
  const s = db.settings.planStart;
  if (!s) return null;
  const d = dayDiff(s, today());
  return { week: Math.floor(d / 7) + 1, start: s };
}
function isStandalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone; }

function viewHome() {
  const ex = db.exercises;
  const cats = ['Alle', ...CATS.filter(c => ex.some(e => e.cat === c))];
  if (!cats.includes(ui.homeCat)) ui.homeCat = 'Alle';
  const lastDate = id => db.people.map(p => { const l = lastLog(id, p); return l ? l.date + String(l.ts).padStart(15, '0') : ''; }).sort().pop();
  const list = ex.filter(e => ui.homeCat === 'Alle' || e.cat === ui.homeCat)
    .sort((a, b) => { const la = lastDate(a.id), lb = lastDate(b.id); if (la !== lb) return la < lb ? 1 : -1; return a.name.localeCompare(b.name, 'de'); });

  let banners = '';
  const pw = planWeek();
  if (pw && pw.week >= 1 && pw.week <= 24) {
    const w = PLAN_WEEKS[pw.week];
    banners += `<a class="banner" href="#/neuro"><div class="grow"><b>Woche ${pw.week} von 24${w.deload ? ' · Deload' : ''}</b>${esc(w.focus)}${w.deload ? ' · Volumen 60–70 %' : ''}</div><span class="chev">${I.chev}</span></a>`;
  }
  if (deferredInstall && !isStandalone()) {
    banners += `<div class="banner plain"><span class="row-ic">${I.phone}</span><div class="grow"><b>Als App installieren</b><span class="small muted">Startet wie eine normale App, auch offline.</span></div><button class="btn sm primary" data-action="install">Installieren</button></div>`;
  } else if (isFirefox && /Android/.test(navigator.userAgent) && !isStandalone() && !db.settings.hideInstall) {
    banners += `<div class="banner plain"><span class="row-ic">${I.phone}</span><div class="grow"><b>Als App installieren</b><span class="small muted">Firefox-Menü ⋮ → „Installieren“ oder „Zum Startbildschirm hinzufügen“.</span></div><button class="icon-btn" data-action="hide-install" aria-label="Hinweis ausblenden">${I.x}</button></div>`;
  }
  if (db.logs.length >= 5) {
    const lb = db.settings.lastBackup;
    const age = lb ? dayDiff(lb.slice(0, 10), today()) : null;
    if (age === null || age > 21) banners += `<button class="banner warn" style="width:100%;border:0;text-align:left" data-action="settings"><div class="grow"><b>Zeit für ein Backup</b>${age === null ? 'Du hast noch nie gesichert.' : `Letztes Backup vor ${age} Tagen.`} Deine Daten liegen nur auf diesem Handy.</div></button>`;
  }

  let start;
  if (db.workout) {
    const done = db.workout.exIds.filter(id => doneInWorkout(id)).length;
    start = `<a class="banner" href="#/training" style="background:var(--accent);color:#fff"><div class="grow"><b>Training läuft</b>${done} von ${db.workout.exIds.length} Übungen erledigt</div><span class="chev">${I.chev}</span></a>`;
  } else {
    start = ex.length ? `<a class="start-btn" href="#/training">${I.play}Training starten</a>` : '';
  }

  const body = !ex.length ? `
    <div class="empty-state">
      <div class="big-ic">${I.dumbbell}</div>
      <h2>Starte mit deinen Übungen</h2>
      <p>Hol dir Übungen aus dem Übungspool oder lege eigene an. Jede Übung wird hier zur Kachel.</p>
      <a class="btn primary block" href="#/pool">Zum Übungspool</a>
      <button class="btn block" style="margin-top:10px" data-action="new-exercise">Eigene Übung anlegen</button>
    </div>` : `
    ${cats.length > 2 ? `<div class="chips">${cats.map(c => `<button class="chip ${c === ui.homeCat ? 'on' : ''}" data-action="home-cat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    <div class="grid">${list.map(tileHTML).join('')}
      <a class="tile empty" href="#/pool" style="align-items:center;justify-content:center;border-style:dashed;color:var(--accent)">
        <svg class="ic" viewBox="0 0 24 24" style="width:26px;height:26px"><path d="M12 5v14M5 12h14"/></svg>
        <span style="font-weight:700;font-size:14px;margin-top:6px">Übung hinzufügen</span></a>
    </div>`;
  const share = shareCard();

  return `
    <header class="top">
      <div style="flex:1"><p class="brand">Kraft</p><h1>Meine Übungen</h1></div>
      <button class="icon-btn" data-action="settings" aria-label="Einstellungen und Backup">${I.gear}</button>
    </header>
    ${whoBar()}${banners}${start}${body}${share}`;
}

function tileDuo(ex) {
  const lasts = db.people.map(p => lastLog(ex.id, p));
  const dates = lasts.filter(Boolean).map(l => l.date).sort();
  return `<a class="tile" href="#/ex/${ex.id}">
    <div class="t-name" style="margin-right:0">${esc(ex.name)}</div>
    ${db.people.map((p, i) => {
      const l = lasts[i], h = l && headline(ex, l), ready = readyInfo(ex, l);
      return `<div class="t-duo"><div class="p"><span>${p}</span>${ready ? `<span class="ready">${esc(ready.short)}</span>` : ''}</div>
        <div class="v num">${h ? `${esc(h.big)}<span class="t-unit">${esc(h.unit)}</span>` : '–'}</div></div>`;
    }).join('')}
    <div class="t-foot" style="margin-top:auto;padding-top:6px"><span>${dates.length ? relDate(dates[dates.length - 1]) : 'Noch kein Eintrag'}</span></div></a>`;
}

function tileHTML(ex) {
  if (both()) return tileDuo(ex);
  const logs = logsOf(ex.id);
  const last = logs[logs.length - 1];
  if (!last) {
    return `<a class="tile" href="#/ex/${ex.id}">
      <div class="t-name">${esc(ex.name)}</div>
      <div class="t-val" style="font-size:15px;color:var(--ink-3)">Noch kein Eintrag</div>
      <div class="t-spark"></div>
      <div class="t-foot"><span>${esc(ex.cat)}</span><span class="pill">${I.plus}Start</span></div></a>`;
  }
  const h = headline(ex, last);
  const flags = prFlags(ex, logs);
  const ready = readyInfo(ex, last);
  return `<a class="tile" href="#/ex/${ex.id}">
    ${flags[flags.length - 1] ? `<span class="t-crown" aria-label="Neuer Rekord">${I.crown}</span>` : ''}
    <div class="t-name">${esc(ex.name)}</div>
    <div class="t-val num">${esc(h.big)}<span class="t-unit">${esc(h.unit)}</span></div>
    <div class="t-spark">${sparkline(ex, logs)}</div>
    <div class="t-foot"><span>${relDate(last.date)}</span>${ready ? `<span class="ready">${esc(ready.short)}</span>` : ''}</div></a>`;
}

/* ================= Ansicht: Übung ================= */
function viewExercise(id) {
  const ex = exById(id);
  if (!ex) { location.replace('#/'); return null; }
  const persons = PEOPLE.filter(p => db.people.includes(p) || db.logs.some(l => l.exId === ex.id && l.who === p));
  const who = persons.includes(ui.see) ? ui.see : curWho();
  const logs = logsOf(ex.id, who);
  const last = logs[logs.length - 1];
  const flags = prFlags(ex, logs);
  const ms = metricsFor(ex).filter(m => !m.any || logs.some(l => m.fn(l) !== 0));
  let mid = ui.chartMetric[ex.id];
  if (!ms.find(m => m.id === mid)) mid = ms[0].id;
  const m = ms.find(x => x.id === mid);
  const ready = readyInfo(ex, last);

  const hero = last ? (() => {
    const h = headline(ex, last);
    return `<div class="card">
      <div class="small muted">Zuletzt · ${esc(fmtDate(last.date))}</div>
      <div class="hero"><span class="big num">${esc(h.big)}</span><span class="unit">${esc(h.unit)}</span></div>
      <div class="small">${esc(logSummary(ex, last))}${last.rpe ? ` · RPE ${last.rpe}` : ''}</div>
      ${ready ? `<div style="margin-top:10px"><span class="pill">${esc(ready.text)}</span></div>` : ''}
    </div>`;
  })() : `<div class="card"><h2>Noch kein Eintrag</h2><p class="small muted" style="margin:0">Trag dein erstes Training ein – danach siehst du hier deinen Stand und den Verlauf.</p></div>`;

  const records = logs.length ? `<div class="card"><h2>Bestwerte</h2><div class="kv">${ms.map(mm => {
    let best = null, bd = '';
    logs.forEach(l => { const v = mm.fn(l); if (v == null || (!mm.low && v <= 0 && mm.id !== 'add')) return; if (best === null || (mm.low ? v < best : v > best)) { best = v; bd = l.date; } });
    return `<div><b class="num">${best === null ? '–' : esc(mm.fmt(best))}</b><span>${esc(mm.label)}${bd ? ` · ${esc(fmtDate(bd, { day: 'numeric', month: 'short' }))}` : ''}</span></div>`;
  }).join('')}</div></div>` : '';

  const chart = logs.length ? `<div class="card">
      <div class="seg">${ms.map(x => `<button class="${x.id === mid ? 'on' : ''}" data-action="metric" data-ex="${ex.id}" data-v="${x.id}">${esc(x.label)}</button>`).join('')}</div>
      <div class="chart-read" id="chart-read">${logs.length > 1 ? 'Tippe auf einen Punkt für Details.' : ''}</div>
      <div class="chart">${lineChart(ex, logs, m)}</div>
    </div>` : '';

  const hist = logs.length ? `<p class="section-title">Verlauf</p><div class="list">${logs.map((l, i) => ({ l, pr: flags[i] })).reverse().map(({ l, pr }) => `
      <a class="row" href="#/log/${ex.id}/${l.id}">
        <span class="row-ic ${pr ? 'gold' : ''}">${pr ? I.crown : esc(String(parseISO(l.date).getDate()))}</span>
        <div class="grow"><div class="ttl num">${esc(logSummary(ex, l))}</div>
          <div class="meta">${esc(fmtDate(l.date))}${l.rpe ? ` · RPE ${l.rpe}` : ''}${l.note ? ` · ${esc(l.note)}` : ''}</div></div>
        <span class="chev">${I.edit}</span></a>`).join('')}</div>` : '';

  const routes = isRoute(ex.type) ? routesOf(ex.id, who) : [];
  const routeList = routes.length ? `<p class="section-title">Routen</p><div class="list">${routes.slice(0, 15).map(r => `<div class="row">
        <span class="row-ic">${esc(r.grade)}</span>
        <div class="grow"><div class="ttl">${esc(r.route)}</div><div class="meta">${plural(r.days.size, 'Tag', 'Tage')} · zuletzt ${esc(relDate(r.last))}</div></div>
        <span class="pill ${{ flash: 'good', top: '', proj: 'warn' }[r.res]}">${RESULTS[r.res]}</span></div>`).join('')}</div>` : '';

  const info = (ex.desc || targetText(ex)) ? `<div class="card">
      ${targetText(ex) ? `<div class="small"><b>Ziel:</b> ${esc(targetText(ex))}</div>` : ''}
      ${ex.desc ? `<details class="howto"><summary>Ausführung anzeigen</summary><p>${esc(ex.desc)}</p></details>` : ''}
    </div>` : '';

  return `
    <header class="top">
      <button class="icon-btn" data-action="back" data-fallback="/" aria-label="Zurück">${I.back}</button>
      <h1 class="sm">${esc(ex.name)}<span class="sub">${esc(ex.cat)} · ${esc(TYPES[ex.type].label)}</span></h1>
      <button class="icon-btn" data-action="edit-exercise" data-id="${ex.id}" aria-label="Übung bearbeiten">${I.edit}</button>
    </header>
    ${persons.length > 1 ? `<div class="seg" role="group" aria-label="Person">${persons.map(p => `<button class="${p === who ? 'on' : ''}" aria-pressed="${p === who}" data-action="see" data-v="${p}">${p}</button>`).join('')}</div>` : ''}${hero}
    ${db.people.includes(who) ? `<a class="btn primary block" href="#/log/${ex.id}" style="margin-bottom:12px">${I.plus}Eintrag für heute</a>` : ''}
    ${chart}${records}${routeList}${info}${hist}`;
}

/* ================= Ansicht: Eintragen ================= */
function defaultSet(ex) {
  if (isRoute(ex.type)) return { route: '', grade: '', res: 'top' };
  return { kg: 0, reps: ex.repMax || ex.repMin || (ex.type === 'bw' ? 5 : 8), add: 0, sec: ex.type === 'time' ? (ex.secMin || 30) : 0, m: 0 };
}
function initForm(ex, log, who, key) {
  let sets, rpe = null, note = '', date = pass.date || today();
  if (log) { sets = clone(log.sets); rpe = log.rpe || null; note = log.note || ''; date = log.date; }
  else {
    const last = lastLog(ex.id, who);
    if (isRoute(ex.type)) sets = [];
    else if (last) sets = clone(last.sets);
    else if (ex.presetSets) sets = clone(ex.presetSets);
    else sets = Array.from({ length: ex.sets || 3 }, () => defaultSet(ex));
  }
  sets = sets.map(s => Object.assign(defaultSet(ex), s));
  if (!sets.length) sets = [defaultSet(ex)];
  const same = sets.every(s => sameSet(s, sets[0]));
  form = drafts[key] = { key, who, exId: ex.id, logId: log ? log.id : null, mode: same && !isRoute(ex.type) ? 'quick' : 'sets', n: sets.length, sets, rpe, note, date };
}

/* Bouldern: eine Karte je Route, bekannte Routen zum Antippen */
function routeEditor(ex) {
  const used = r => form.sets.some(s => s.route.trim().toLowerCase() === r.route.toLowerCase() && s.grade === r.grade);
  const known = routesOf(ex.id).filter(r => !used(r)).slice(0, 12);
  return form.sets.map((s, i) => `<div class="route">
      <div class="r1"><input type="text" data-b="route" data-i="${i}" maxlength="40" value="${esc(s.route)}" placeholder="Route, z. B. Blau 12" aria-label="Route ${i + 1}" autocomplete="off">
        <select data-b="grade" data-i="${i}" aria-label="Schwierigkeitsgrad Route ${i + 1}"><option value="">Grad</option>${SCALES[ex.type].map(g => `<option ${g === s.grade ? 'selected' : ''}>${g}</option>`).join('')}</select>
        <button class="del" data-action="del-set" data-i="${i}" aria-label="Route ${i + 1} entfernen">${I.x}</button></div>
      <div class="seg" role="group" aria-label="Ergebnis Route ${i + 1}">${Object.entries(RESULTS).map(([k, l]) => `<button class="${k === s.res ? 'on' : ''}" aria-pressed="${k === s.res}" data-action="route-res" data-i="${i}" data-v="${k}">${l}</button>`).join('')}</div></div>`).join('') +
    `<button class="btn block soft" data-action="add-route" style="margin-bottom:10px">${I.plus}Route hinzufügen</button>
    ${known.length ? `<p class="small muted" style="margin:4px 4px 6px;font-weight:600">Bekannte Route auswählen</p>
      <div class="chips">${known.map(r => `<button class="chip" data-action="use-route" data-route="${esc(r.route)}" data-grade="${esc(r.grade)}">${esc(r.route)} · ${esc(gradeText(ex.type, r.grade))}</button>`).join('')}</div>` : ''}
    <p class="tiny muted" style="margin:0 4px 12px;line-height:1.5">Flash = im ersten Versuch geschafft. Projekt = noch nicht geschafft.</p>`;
}

const savedFor = (exId, p) => pass.done.has(p) || (inWorkout(exId) && !!doneLog(exId, p));
const nextPerson = (exId, who) => db.people.find(p => p !== who && !savedFor(exId, p)) || null;

function viewLog(exId, logId) {
  const ex = exById(exId);
  if (!ex) { location.replace('#/'); return null; }
  let log = logId ? db.logs.find(l => l.id === logId) : null;
  if (logId && !log) { location.replace('#/ex/' + exId); return null; }
  const who = log ? log.who : curWho();
  if (!log && inWorkout(ex.id)) log = doneLog(ex.id, who);
  const key = `${ex.id}/${who}/${log ? log.id : ''}`;
  if (drafts[key]) form = drafts[key]; else initForm(ex, log, who, key);
  const next = logId ? null : nextPerson(ex.id, who);
  const last = lastLog(ex.id, who);
  const ready = !log ? readyInfo(ex, last) : null;
  const fields = TYPES[ex.type].fields;

  const lastBox = last && (!log || last.id !== log.id) ? `<div class="last-box"><div class="lbl">Letztes Mal · ${esc(fmtDate(last.date))}</div>
      <div class="num" style="font-weight:600">${esc(logSummary(ex, last))}${last.rpe ? ` · RPE ${last.rpe}` : ''}</div>
      ${last.note ? `<div class="small muted" style="margin-top:2px">${esc(last.note)}</div>` : ''}</div>` : '';

  const suggest = !ready ? '' : ready.kg ? (Math.max(...form.sets.map(s => s.kg)) !== ready.kg ? `<div class="suggest"><div class="grow"><b>${esc(ready.text)}</b><br><span class="small">Letztes Mal alle Wiederholungen geschafft. Vorschlag: ${fmtN(ready.kg)} kg</span></div>
      <button class="btn sm primary" data-action="apply-suggest" data-kg="${ready.kg}">Übernehmen</button></div>` : '') :
    `<div class="suggest"><div class="grow"><b>${esc(ready.text)}</b><br><span class="small">Letztes Mal hast du das Ziel in allen Sätzen erreicht.</span></div></div>`;

  const stepper = (f, i, val, label) => `<div class="stepper">
      <button class="pm" data-action="step" data-f="${f}" data-i="${i}" data-d="-1" aria-label="weniger">−</button>
      <div class="mid"><input data-f="${f}" data-i="${i}" inputmode="${f === 'n' ? 'numeric' : FIELD[f].mode}" value="${esc(f === 'n' ? String(val) : fmtField(f, val))}" aria-label="${esc(label)}">
        <div class="lbl">${esc(label)}</div></div>
      <button class="pm" data-action="step" data-f="${f}" data-i="${i}" data-d="1" aria-label="mehr">+</button></div>`;

  let editor;
  const boulder = isRoute(ex.type);
  if (boulder) editor = routeEditor(ex);
  else if (form.mode === 'quick') {
    editor = stepper('n', 'q', form.n, 'Sätze') + fields.map(f => {
      const st = stepFor(ex, f);
      const lbl = f === 'kg' || f === 'add' ? `${FIELD[f].label} · Schritt ${fmtN(st)}` : f === 'add' ? FIELD[f].label : FIELD[f].label;
      return stepper(f, 'q', form.sets[0][f], f === 'add' ? 'Zusatz-kg (Hilfe = minus)' : lbl);
    }).join('');
  } else {
    editor = form.sets.map((s, i) => `<div class="setrow"><span class="n">${i + 1}</span>
        ${fields.map(f => `<div class="f"><input data-f="${f}" data-i="${i}" inputmode="${FIELD[f].mode}" value="${esc(fmtField(f, s[f]))}" aria-label="Satz ${i + 1} ${esc(FIELD[f].label)}"><span class="u">${esc(FIELD[f].unit)}</span></div>`).join('')}
        <button class="del" data-action="del-set" data-i="${i}" aria-label="Satz ${i + 1} löschen">${I.x}</button></div>`).join('') +
      `<button class="btn block soft" data-action="add-set" style="margin-bottom:10px">${I.plus}Satz hinzufügen</button>`;
  }

  return `
    <header class="top">
      <button class="icon-btn" data-action="back" data-fallback="/ex/${ex.id}" aria-label="Zurück">${I.back}</button>
      <h1 class="sm">${esc(ex.name)}<span class="sub">${logId || !both() ? who + ' · ' : ''}${log ? 'Eintrag bearbeiten' : esc(targetText(ex) || TYPES[ex.type].label)}</span></h1>
    </header>
    ${logId ? '' : personSeg(p => savedFor(ex.id, p))}
    ${lastBox}${suggest}
    ${boulder ? '' : `<div class="seg"><button class="${form.mode === 'quick' ? 'on' : ''}" data-action="mode" data-v="quick">Schnell</button><button class="${form.mode === 'sets' ? 'on' : ''}" data-action="mode" data-v="sets">Satz für Satz</button></div>`}
    <div id="editor">${editor}</div>
    <div class="field" style="margin-top:6px"><span class="lbl">Anstrengung (RPE, optional)</span>
      <div class="rpe">${[6, 7, 8, 9, 10].map(r => `<button class="${form.rpe === r ? 'on' : ''}" data-action="rpe" data-v="${r}">${r}</button>`).join('')}</div></div>
    <div class="two">
      <div class="field"><label for="f-date">Datum</label><input type="date" id="f-date" value="${esc(form.date)}" max="${today()}"></div>
      <div class="field"><label for="f-note">Notiz</label><input type="text" id="f-note" value="${esc(form.note)}" placeholder="z. B. ${boulder ? 'Name der Halle' : 'Band grün'}"></div>
    </div>
    <button class="btn primary block" data-action="save-log" style="min-height:56px;font-size:16px">${I.check}${next ? `Speichern · weiter zu ${next}` : 'Speichern'}</button>
    ${log ? `<button class="btn block danger" data-action="delete-log" style="margin-top:10px">${I.trash}Eintrag löschen</button>` : ''}`;
}

function syncFormInputs() {
  const d = $('#f-date'), n = $('#f-note');
  if (form && d) form.date = d.value || today();
  if (form && n) form.note = n.value;
}

/* ================= Ansicht: Training ================= */
function doneLog(id, who = curWho()) {
  const w = db.workout;
  if (!w) return null;
  return db.logs.filter(l => l.exId === id && l.who === who && l.date === w.date && l.ts >= w.startedAt).sort((a, b) => b.ts - a.ts)[0] || null;
}
const doneInWorkout = id => db.people.every(p => doneLog(id, p));
const inWorkout = id => !!db.workout && db.workout.exIds.includes(id);

function viewTraining() {
  const w = db.workout;
  if (w) {
    w.exIds = w.exIds.filter(id => exById(id));
    const done = w.exIds.filter(doneInWorkout).length;
    const pct = w.exIds.length ? Math.round(done / w.exIds.length * 100) : 0;
    const started = new Date(w.startedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
    return `
      <header class="top"><h1>${esc(w.name || 'Training')}<span class="sub">Gestartet um ${started} Uhr · ${done} von ${w.exIds.length} erledigt</span></h1></header>
      ${whoBar()}
      <div style="height:6px;background:var(--line);border-radius:9px;overflow:hidden;margin:0 0 16px"><div style="height:100%;width:${pct}%;background:var(--accent);border-radius:9px;transition:width .3s"></div></div>
      <div class="list">${w.exIds.map((id, i) => {
        const ex = exById(id), all = doneInWorkout(id);
        return `<a class="row" href="#/log/${id}">
          <span class="row-ic ${all ? 'done' : ''}">${all ? I.check : i + 1}</span>
          <div class="grow"><div class="ttl">${esc(ex.name)}</div>
            ${db.people.map(p => {
              const dl = doneLog(id, p), last = lastLog(id, p);
              const txt = dl ? logSummary(ex, dl) : last ? 'Zuletzt: ' + logSummary(ex, last) : targetText(ex) || 'Noch kein Eintrag';
              return `<div class="meta num">${both() ? `<b class="${dl ? 'ok' : ''}">${dl ? '✓ ' : ''}${p}</b> · ` : ''}${esc(txt)}</div>`;
            }).join('')}</div>
          <span class="chev">${all ? I.edit : I.chev}</span></a>`;
      }).join('') || '<div class="row"><span class="muted small">Keine Übungen ausgewählt.</span></div>'}</div>
      <button class="btn block soft" data-action="pick" data-mode="add">${I.plus}Übung hinzufügen</button>
      <button class="btn block primary" data-action="finish-workout" style="margin-top:10px;min-height:56px">${I.check}Training beenden</button>
      <button class="link-btn" data-action="cancel-workout" style="display:block;margin:12px auto 0;color:var(--ink-2)">Training abbrechen</button>`;
  }

  const tpl = db.templates;
  const byDate = {};
  db.logs.forEach(l => { (byDate[l.date] = byDate[l.date] || []).push(l); });
  const dates = Object.keys(byDate).sort().reverse().slice(0, 12);

  return `
    <header class="top"><h1>Training</h1></header>
    ${whoBar()}
    <p class="section-title" style="display:flex;align-items:center;justify-content:space-between;margin-top:4px">Meine Trainingstage
      <button class="btn sm soft" data-action="pick" data-mode="tpl">${I.plus}Neuer Tag</button></p>
    ${tpl.length ? `<div class="list">${tpl.map(t => {
      const names = t.exIds.map(id => exById(id)).filter(Boolean).map(e => e.name);
      return `<div class="row"><button class="grow" data-action="start-template" data-id="${t.id}" style="border:0;background:none;text-align:left;padding:0">
          <div class="ttl">${esc(t.name)}</div><div class="meta">${names.length} Übungen · ${esc(names.slice(0, 4).join(', '))}${names.length > 4 ? ' …' : ''}</div></button>
        <button class="icon-btn" data-action="pick" data-mode="edit" data-id="${t.id}" aria-label="Trainingstag bearbeiten" style="width:38px;height:38px">${I.edit}</button>
        <button class="icon-btn" data-action="start-template" data-id="${t.id}" aria-label="Trainingstag starten" style="width:38px;height:38px;background:var(--accent);color:#fff;border-color:var(--accent)">${I.play.replace('<svg', '<svg style="fill:currentColor;stroke:none"')}</button></div>`;
    }).join('')}</div>` : `<button class="card" data-action="pick" data-mode="tpl" style="display:block;width:100%;text-align:left;border-style:dashed;cursor:pointer">
      <b>Lege deinen ersten Trainingstag an</b>
      <p class="small muted" style="margin:4px 0 0">Gib ihm einen Namen, z. B. „Push-Tag“ oder „Montag Gym“, und wähle die Übungen in deiner Reihenfolge. Danach startest du ihn mit einem Tipp.</p></button>`}
    <button class="btn block" data-action="pick" data-mode="new" style="margin-top:4px">${I.play}Spontanes Training ohne Plan</button>
    ${dates.length ? `<p class="section-title">Letzte Trainingstage</p><div class="list">${dates.map(d => {
      const names = p => [...new Set(byDate[d].filter(l => l.who === p).map(l => l.exId))].map(exById).filter(Boolean).map(e => e.name).join(', ');
      return `<div class="row"><span class="row-ic">${parseISO(d).getDate()}</span><div class="grow"><div class="ttl">${esc(fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long' }))}</div>${PEOPLE.filter(names).map(p => `<div class="meta"><b>${p}</b> · ${esc(names(p))}</div>`).join('')}</div></div>`;
    }).join('')}</div>` : ''}`;
}

/* Auswahl im Picker: eigene Übungen (id) und noch nicht hinzugefügte Pool-Übungen ('pool:' + id) */
function pickItems() {
  const mine = db.exercises.map(e => ({ key: e.id, name: e.name, cat: e.cat, meta: targetText(e) || TYPES[e.type].label, pool: false }));
  const fromPool = POOL.filter(p => !inMine(p.id)).map(p => ({ key: 'pool:' + p.id, name: p.name, cat: p.cat, meta: TYPES[p.type].label, pool: true }));
  return [...mine, ...fromPool].sort((a, b) => CATS.indexOf(a.cat) - CATS.indexOf(b.cat) || a.pool - b.pool || a.name.localeCompare(b.name, 'de'));
}
function pickName(key) {
  if (key.startsWith('pool:')) { const p = POOL.find(x => x.id === key.slice(5)); return p ? p.name : ''; }
  const e = exById(key); return e ? e.name : '';
}
function pickList() {
  const q = (pick.q || '').trim().toLowerCase();
  const items = pickItems().filter(it => !q || it.name.toLowerCase().includes(q) || it.cat.toLowerCase().includes(q));
  if (!items.length) return '<p class="muted small" style="text-align:center;padding:16px">Nichts gefunden. Eigene Übungen legst du im Pool an.</p>';
  let cat = '';
  return items.map(it => {
    const idx = pick.ids.indexOf(it.key);
    const head = it.cat !== cat ? (cat = it.cat, `<div class="section-title" style="margin:14px 4px 6px">${esc(it.cat)}</div>`) : '';
    return `${head}<button class="pick ${idx >= 0 ? 'on' : ''}" data-action="pick-toggle" data-id="${esc(it.key)}" style="background:var(--card);border:1px solid var(--line);border-radius:14px;margin-bottom:6px">
      <span class="ord">${idx >= 0 ? idx + 1 : ''}</span><div class="grow"><div class="nm">${esc(it.name)}</div><div class="meta">${esc(it.meta)}${it.pool ? ' · aus dem Pool' : ''}</div></div></button>`;
  }).join('');
}
function pickOrder() {
  if (!pick.ids.length) return '';
  return `<div class="small" style="margin:0 0 12px;line-height:1.6"><b>Reihenfolge:</b> ${pick.ids.map((k, i) => `${i + 1}. ${esc(pickName(k))}`).join(' · ')}</div>`;
}
function pickSheet() {
  const m = pick.mode, isTpl = m === 'tpl' || m === 'edit';
  const title = m === 'new' ? 'Spontanes Training' : m === 'tpl' ? 'Neuer Trainingstag' : m === 'edit' ? 'Trainingstag bearbeiten' : 'Übungen hinzufügen';
  const topName = isTpl ? `<div class="field"><label for="p-name">Name des Trainingstags</label>
      <input type="text" id="p-name" value="${esc(pick.name || '')}" placeholder="z. B. Push-Tag oder Montag Gym" autocomplete="off"></div>` : '';
  const footName = m === 'new' ? `<div class="field"><label for="p-name">Name (optional)</label>
      <input type="text" id="p-name" value="${esc(pick.name || '')}" placeholder="z. B. Oberkörper" autocomplete="off"></div>
    <label style="display:flex;gap:10px;align-items:center;margin:-4px 0 14px;font-size:14px"><input type="checkbox" id="p-save" ${pick.saveTpl ? 'checked' : ''} style="width:20px;height:20px"> Als Trainingstag speichern</label>` : '';
  const cnt = pick.ids.length ? ` (${pick.ids.length})` : '';
  const play = I.play.replace('<svg', '<svg style="fill:currentColor;stroke:none"');
  const btn = m === 'new' ? `${play}Training starten${cnt}` : isTpl ? `Trainingstag speichern${cnt}` : `Hinzufügen${cnt}`;
  return `<h2>${title}</h2>
    ${topName}
    <p class="small muted" style="margin:-4px 0 10px">Tippe die Übungen in der Reihenfolge an, in der du sie machen willst. Nochmal tippen entfernt sie.</p>
    <div class="search" style="margin-bottom:4px">${I.search}<input type="search" id="p-q" placeholder="Übung suchen" value="${esc(pick.q || '')}" autocomplete="off"></div>
    <div id="pick-list">${pickList()}</div>
    <div class="sheet-foot"><div id="pick-order">${pickOrder()}</div>${footName}
      <button class="btn primary block" data-action="pick-done" style="min-height:54px">${btn}</button>
      ${m === 'edit' ? `<button class="btn block danger" data-action="delete-template" style="margin-top:10px">${I.trash}Trainingstag löschen</button>` : ''}
    </div>`;
}
/* Pool-Schlüssel beim Speichern in echte Übungen umwandeln */
function resolvePick(keys) {
  return keys.map(k => {
    if (!k.startsWith('pool:')) return k;
    const p = POOL.find(x => x.id === k.slice(5));
    if (!p) return null;
    const ex = inMine(p.id) || addFromPool(p);
    return ex.id;
  }).filter(Boolean);
}

function startWorkout(exIds, name, templateId) {
  db.workout = { startedAt: Date.now(), date: today(), exIds: [...exIds], name: name || '', templateId: templateId || null };
  save();
}

function finishSheet() {
  const w = db.workout;
  const mins = Math.max(1, Math.round((Date.now() - w.startedAt) / 60000));
  return `<h2>Stark gemacht!</h2>
    ${db.people.map(p => finishPart(w, p, mins)).join('')}
    ${!w.templateId && w.exIds.length ? `<div class="field"><label for="fin-name">Als Trainingstag speichern (optional)</label><input type="text" id="fin-name" value="${esc(w.name || '')}" placeholder="Name, z. B. Freitag Gym"></div>` : ''}
    <button class="btn primary block" data-action="finish-confirm" style="min-height:54px">Training abschließen</button>
    <button class="btn block" data-action="close-sheet" style="margin-top:10px">Weiter trainieren</button>`;
}
function finishPart(w, who, mins) {
  const logs = db.logs.filter(l => l.who === who && l.date === w.date && l.ts >= w.startedAt);
  const isB = l => isRoute((exById(l.exId) || {}).type);
  const routes = logs.filter(isB).flatMap(l => l.sets);
  const sets = sumOf(logs.filter(l => !isB(l)), l => l.sets.length);
  const vol = sumOf(logs, l => { const ex = exById(l.exId); return ex && ex.type === 'kg' ? sumOf(l.sets, s => s.kg * s.reps) : 0; });
  const prs = logs.filter(l => { const ex = exById(l.exId); if (!ex) return false; const all = logsOf(ex.id, who); const f = prFlags(ex, all); return f[all.findIndex(x => x.id === l.id)]; }).map(l => exById(l.exId).name);
  return `${both() ? `<p class="section-title" style="margin-top:0">${who}</p>` : ''}
    <div class="sum-grid">
      <div><b class="num">${new Set(logs.map(l => l.exId)).size}</b><span>Übungen</span></div>
      ${sets || !routes.length ? `<div><b class="num">${sets}</b><span>Sätze</span></div>` : ''}
      <div><b class="num">${mins} Min</b><span>Dauer</span></div>
      ${vol > 0 ? `<div><b class="num">${fmtN(Math.round(vol))} kg</b><span>bewegtes Gewicht</span></div>` : sets || !routes.length ? `<div><b class="num">${sumOf(logs, l => sumOf(l.sets, s => s.reps || 0))}</b><span>Wiederholungen</span></div>` : ''}
      ${routes.length ? `<div><b class="num">${routes.filter(climbed).length} von ${routes.length}</b><span>Routen geschafft</span></div>` : ''}
    </div>
    ${prs.length ? `<div class="suggest" style="background:#FBF3DA;color:#7A5B00"><span style="color:var(--gold)">${I.crown.replace('<svg', '<svg width="22" height="22" style="fill:none;stroke:currentColor;stroke-width:1.8"')}</span><div class="grow"><b>Neue Rekorde</b><br><span class="small">${esc(prs.join(', '))}</span></div></div>` : ''}`;
}

/* ================= Ansicht: Übungspool ================= */
const inMine = poolId => db.exercises.find(e => e.poolId === poolId);

function poolList() {
  const q = ui.poolQuery.trim().toLowerCase();
  const f = ui.poolFilter;
  const items = POOL.filter(p => (f === 'Alle' || p.cat === f) &&
    (!q || p.name.toLowerCase().includes(q) || p.cat.toLowerCase().includes(q)));
  if (!items.length) return '<p class="muted small" style="text-align:center;padding:20px">Nichts gefunden. Leg die Übung einfach selbst an.</p>';
  return items.map(p => {
    const mine = inMine(p.id);
    return `<div class="pool-item"><div class="head"><div class="grow">
        <div class="nm">${esc(p.name)}</div>
        <div class="days"><span class="pill gray">${esc(p.cat)}</span><span class="pill">${esc(TYPES[p.type].label)}</span></div></div>
      <button class="add-btn ${mine ? 'on' : ''}" data-action="${mine ? 'pool-open' : 'pool-add'}" data-id="${p.id}" aria-label="${mine ? 'Übung öffnen' : 'Zu meinen Übungen hinzufügen'}">${mine ? I.check : I.plus}</button></div>
      <details class="howto"><summary>Ausführung</summary><p>${esc(p.desc)}</p></details></div>`;
  }).join('');
}

function viewPool() {
  const chips = ['Alle', ...CATS.filter(c => POOL.some(p => p.cat === c))];
  return `
    <header class="top"><h1>Übungspool<span class="sub">${POOL.length} Übungen</span></h1>
      <button class="btn sm soft" data-action="new-exercise">${I.plus}Eigene</button></header>
    <div class="search">${I.search}<input type="search" id="pool-q" placeholder="Übung suchen" value="${esc(ui.poolQuery)}" autocomplete="off"></div>
    <div class="chips">${chips.map(c => `<button class="chip ${c === ui.poolFilter ? 'on' : ''}" data-action="pool-filter" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div id="pool-list">${poolList()}</div>`;
}

function addFromPool(p) {
  if (inMine(p.id)) return null;
  const ex = {
    id: uid(), poolId: p.id, name: p.name, cat: p.cat, type: p.type, sets: p.sets || 0, repMin: p.repMin || 0, repMax: p.repMax || 0,
    secMin: p.secMin || 0, secMax: p.secMax || 0, rpe: p.rpe || '', hint: p.hint || '', side: !!p.side, max: !!p.max, pyramid: !!p.pyramid,
    readyText: p.readyText || '', presetSets: p.presetSets ? clone(p.presetSets) : null, desc: p.desc || '', step: 2.5, createdAt: Date.now(),
  };
  db.exercises.push(ex);
  return ex;
}

function exerciseSheet(ex) {
  const e = ex || { name: '', cat: 'Push', type: 'kg', sets: 3, repMin: 8, repMax: 10, secMin: 30, secMax: 45, step: 2.5, hint: '', rpe: '' };
  const hasLogs = ex && db.logs.some(l => l.exId === ex.id);
  return `<h2>${ex ? 'Übung bearbeiten' : 'Eigene Übung'}</h2>
    <div class="field"><label for="e-name">Name</label><input type="text" id="e-name" value="${esc(e.name)}" placeholder="z. B. Latzug"></div>
    <div class="two">
      <div class="field"><label for="e-cat">Kategorie</label><select id="e-cat">${CATS.map(c => `<option ${c === e.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
      <div class="field"><label for="e-type">Was wird erfasst?</label><select id="e-type" ${hasLogs ? 'disabled' : ''}>${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select></div>
    </div>
    ${hasLogs ? '<p class="tiny muted" style="margin:-8px 0 12px">Die Art lässt sich nicht mehr ändern, weil es schon Einträge gibt.</p>' : ''}
    <p class="section-title" data-for="goal" style="margin-top:6px">Ziel (optional, für den Progressions-Hinweis)</p>
    <div class="three">
      <div class="field" data-for="goal"><label for="e-sets">Sätze</label><input type="number" id="e-sets" inputmode="numeric" min="0" value="${e.sets || ''}"></div>
      <div class="field" data-for="reps"><label for="e-rmin">Wdh. von</label><input type="number" id="e-rmin" inputmode="numeric" min="0" value="${e.repMin || ''}"></div>
      <div class="field" data-for="reps"><label for="e-rmax">bis</label><input type="number" id="e-rmax" inputmode="numeric" min="0" value="${e.repMax || ''}"></div>
      <div class="field" data-for="time"><label for="e-smin">Sek. von</label><input type="number" id="e-smin" inputmode="numeric" min="0" value="${e.secMin || ''}"></div>
      <div class="field" data-for="time"><label for="e-smax">bis</label><input type="number" id="e-smax" inputmode="numeric" min="0" value="${e.secMax || ''}"></div>
    </div>
    <div class="two">
      <div class="field" data-for="kg"><label for="e-step">kg-Schritte</label><select id="e-step">${[1, 1.25, 2, 2.5, 5].map(s => `<option value="${s}" ${s === (e.step || 2.5) ? 'selected' : ''}>${fmtN(s)} kg</option>`).join('')}</select></div>
      <div class="field" data-for="goal"><label for="e-rpe">RPE / Zone</label><input type="text" id="e-rpe" value="${esc(e.rpe || '')}" placeholder="z. B. 8"></div>
    </div>
    <div class="field" data-for="goal"><label for="e-hint">Hinweis</label><input type="text" id="e-hint" value="${esc(e.hint || '')}" placeholder="z. B. 90 s Pause"></div>
    <div class="err" id="e-err" hidden></div>
    <button class="btn primary block" data-action="save-exercise" data-id="${ex ? ex.id : ''}" style="min-height:54px">Speichern</button>
    ${ex ? `<button class="btn block danger" data-action="delete-exercise" data-id="${ex.id}" style="margin-top:10px">${I.trash}Übung entfernen</button>` : ''}`;
}
function syncExerciseSheet() {
  const t = $('#e-type');
  if (!t) return;
  const type = t.value;
  $$('[data-for]').forEach(el => {
    const f = el.dataset.for;
    el.hidden = !(f === 'goal' ? !isRoute(type) : f === 'reps' ? ['kg', 'bw', 'reps'].includes(type) : f === 'time' ? type === 'time' : ['kg', 'bw', 'carry'].includes(type));
  });
}

/* ================= Ansicht: Neuro ================= */
function viewNeuro() {
  const pw = planWeek();
  let phase;
  if (!pw) {
    phase = `<button class="banner plain" data-action="settings" style="width:100%;text-align:left"><span class="row-ic">${I.brain}</span><div class="grow"><b>Planstart festlegen</b><span class="small muted">Dann zeigt Kraft dir Woche, Phase und Neuro-Schwerpunkt deines 24-Wochen-Plans.</span></div></button>`;
  } else if (pw.week < 1) {
    phase = `<div class="phase-card"><div class="wk">Plan startet bald</div><div class="fc">Start am ${esc(fmtDate(pw.start, { weekday: 'long', day: 'numeric', month: 'long' }))}</div></div>`;
  } else if (pw.week > 24) {
    phase = `<div class="phase-card"><div class="wk">24 Wochen geschafft</div><div class="fc">Plan abgeschlossen</div><div class="pg">Zeit für einen Neutest und einen neuen Plan.</div></div>`;
  } else {
    const w = PLAN_WEEKS[pw.week];
    const tags = [`Phase ${w.phase}`, w.deload ? 'Deload' : '', w.retest ? 'Neutest Top-Liste' : ''].filter(Boolean);
    phase = `<div class="phase-card"><div class="wk">Woche ${pw.week} von 24</div><div class="fc">${esc(w.focus)}</div>
      ${w.pages ? `<div class="pg">${esc(w.pages)}</div>` : w.phase === 2 ? '<div class="pg">8-Minuten-Routine an Ruhetagen: Propriozeption · Gleichgewicht · Augen · Joker</div>' : ''}
      <div class="tags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>
      <div class="bar"><i style="width:${Math.round(pw.week / 24 * 100)}%"></i></div></div>`;
  }
  const tabs = [['log', 'Protokoll'], ['top', 'Top-Liste'], ['tests', 'Tests'], ['lex', 'Übungen']];
  let body = '';
  if (ui.neuroTab === 'log') body = neuroLog();
  else if (ui.neuroTab === 'top') body = neuroTop();
  else if (ui.neuroTab === 'tests') body = neuroTests();
  else body = neuroLex();
  return `<header class="top"><h1>Neuro<span class="sub">nach Lars Lienhard · Test – Übung – Retest</span></h1></header>
    ${phase}
    <div class="seg">${tabs.map(([k, l]) => `<button class="${ui.neuroTab === k ? 'on' : ''}" data-action="neuro-tab" data-v="${k}">${l}</button>`).join('')}</div>
    ${personSeg()}${body}`;
}
const VCLS = { '+': 'plus', '0': 'zero', '-': 'minus' };
const VTXT = { '+': '+', '0': '0', '-': '–' };

function neuroLog() {
  const items = db.neuro.filter(n => n.who === curWho()).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.ts - a.ts);
  return `<button class="btn primary block" data-action="neuro-new" style="margin-bottom:12px;min-height:52px">${I.plus}Neuer Protokoll-Eintrag</button>
    ${items.length ? `<div class="list">${items.map(n => `<button class="row" data-action="neuro-edit" data-id="${n.id}">
        <span class="vbadge ${VCLS[n.verdict]}">${VTXT[n.verdict]}</span>
        <div class="grow"><div class="ttl">${esc(n.exercise)}</div>
          <div class="meta">${esc(fmtDate(n.date, { day: 'numeric', month: 'short' }))} · ${esc(n.system)}${n.test ? ` · ${esc(n.test)}` : ''}${n.before || n.after ? `: ${esc(n.before || '–')} → ${esc(n.after || '–')}` : ''}</div></div>
        <span class="chev">${I.chev}</span></button>`).join('')}</div>` :
      `<div class="empty-state"><div class="big-ic">${I.brain}</div><h2>Erstes Screening</h2><p>Test machen, Übung ausführen, Retest. Dann hier eintragen, ob es besser (+), gleich (0) oder schlechter (–) war.</p></div>`}`;
}

function neuroStats() {
  const map = {};
  db.neuro.filter(n => n.who === curWho()).forEach(n => {
    const k = n.exercise.trim();
    if (!k) return;
    const s = map[k] = map[k] || { name: k, system: n.system, page: n.page, plus: 0, zero: 0, minus: 0, dates: new Set() };
    s.system = n.system || s.system;
    if (n.page) s.page = n.page;
    if (n.verdict === '+') { s.plus++; s.dates.add(n.date); }
    if (n.verdict === '0') s.zero++;
    if (n.verdict === '-') s.minus++;
  });
  return Object.values(map);
}
function neuroStatus(s) {
  if (s.minus > 0) return { cls: 'bad', txt: 'raus' };
  if (s.dates.size >= 2) return { cls: 'good', txt: 'bestätigt' };
  if (s.plus >= 1) return { cls: 'warn', txt: 'Kandidat' };
  return { cls: 'gray', txt: 'kein Effekt' };
}
function neuroTop() {
  const stats = neuroStats();
  if (!stats.length) return `<div class="card"><p class="small muted" style="margin:0">Sobald du Übungen im Protokoll bewertet hast, erscheinen sie hier. Regel aus deinem Plan: <b>an zwei Tagen ein +, nie ein –</b> → Top-Liste.</p></div>`;
  const pinned = stats.filter(s => db.top[topKey(s.name)]);
  const routine = { Propriozeption: '2–3 Min', Gleichgewicht: '2 Min', Augen: '2 Min', Kraft: 'ab Phase 3' };
  const mine = pinned.length ? `<div class="card" style="border-color:var(--accent)"><h2>Meine Top-Liste</h2>
      ${NEURO_SYSTEMS.map(sys => { const p = pinned.filter(s => s.system === sys); return p.length ? `<div style="margin-bottom:8px"><div class="tiny muted" style="font-weight:700">${esc(sys)} · ${routine[sys]}</div>${p.map(s => `<div style="font-weight:600">${esc(s.name)}${s.page ? ` <span class="small muted">(${esc(s.page)})</span>` : ''}</div>`).join('')}</div>` : ''; }).join('')}
      <p class="tiny muted" style="margin:6px 0 0">Joker: die Übung mit dem größten Effekt beim heutigen Test.</p></div>` : '';
  return `${mine}<p class="small muted" style="margin:0 4px 10px">Regel: an zwei Tagen ein +, nie ein – → bestätigt. Mit dem Stern nimmst du eine Übung in deine Top-Liste.</p>
    ${NEURO_SYSTEMS.map(sys => {
      const list = stats.filter(s => s.system === sys).sort((a, b) => (b.dates.size - b.minus * 5) - (a.dates.size - a.minus * 5));
      if (!list.length) return '';
      return `<p class="section-title">${esc(sys)}</p><div class="list">${list.map(s => { const st = neuroStatus(s); return `<div class="row">
          <button class="star ${db.top[topKey(s.name)] ? 'on' : ''}" data-action="neuro-pin" data-name="${esc(s.name)}" aria-label="In Top-Liste">${I.star}</button>
          <div class="grow"><div class="ttl">${esc(s.name)}</div><div class="meta">${s.plus}× + · ${s.zero}× 0 · ${s.minus}× –</div></div>
          <span class="pill ${st.cls}">${st.txt}</span></div>`; }).join('')}</div>`;
    }).join('')}`;
}

function neuroTests() {
  const t = db.tests.filter(x => x.who === curWho()).sort((a, b) => a.date < b.date ? -1 : 1);
  const first = t[0];
  const delta = (v, f, higherBetter) => {
    if (!first || v === '' || v == null || first[f] === '' || first[f] == null || first === undefined) return '';
    const d = Number(v) - Number(first[f]);
    if (!d) return '';
    const good = higherBetter ? d > 0 : d < 0;
    return ` <span style="color:${good ? 'var(--good)' : 'var(--bad)'};font-size:11px">${d > 0 ? '+' : ''}${fmtN(d)}</span>`;
  };
  return `<button class="btn primary block" data-action="test-new" style="margin-bottom:12px;min-height:52px">${I.plus}Test-Batterie eintragen</button>
    <p class="small muted" style="margin:0 4px 10px">Start in Woche 1, Neutest alle 4 Wochen (Wochen 8, 12, 16, 20, 24).</p>
    ${t.length ? `<div class="card" style="padding:8px 10px;overflow-x:auto"><table class="tbl num"><thead><tr><th>Datum</th><th>Vorbeuge</th><th>Einbein L / R</th><th>Rotation</th><th>Kraft</th></tr></thead><tbody>
      ${t.slice().reverse().map(x => `<tr data-action="test-edit" data-id="${x.id}" style="cursor:pointer">
        <td>${esc(fmtDate(x.date, { day: 'numeric', month: 'short', year: '2-digit' }))}</td>
        <td>${x.vorbeuge !== '' && x.vorbeuge != null ? fmtN(x.vorbeuge) + ' cm' : '–'}${x !== first ? delta(x.vorbeuge, 'vorbeuge', false) : ''}</td>
        <td>${x.einL !== '' && x.einL != null ? fmtN(x.einL) : '–'} / ${x.einR !== '' && x.einR != null ? fmtN(x.einR) : '–'} s</td>
        <td>${esc(x.rotation || '–')}</td><td>${esc(x.kraft || '–')}</td></tr>`).join('')}
    </tbody></table></div><p class="tiny muted" style="margin:0 4px">Vorbeuge: Abstand Fingerspitzen–Boden, kleiner ist besser. Zeile antippen zum Bearbeiten.</p>` : ''}
    <p class="section-title">So funktionieren die Tests</p>
    ${NEURO_TESTS.map(x => `<div class="card"><h3>${esc(x.name)} <span class="small muted" style="font-weight:500">· ${esc(x.checks)}</span></h3><p class="small muted" style="margin:0;line-height:1.5">${esc(x.desc)}</p></div>`).join('')}`;
}

function neuroLex() {
  return NEURO_SYSTEMS.map(sys => `<p class="section-title">${esc(sys)}</p>${NEURO_POOL.filter(n => n.system === sys).map(n => `
    <div class="pool-item"><div class="nm">${esc(n.name)}</div>${n.page ? `<div class="tg">${esc(n.page)}</div>` : ''}
      <details class="howto"><summary>Ausführung</summary><p>${esc(n.desc)}</p></details></div>`).join('')}`).join('') +
    `<p class="section-title">Hinweise</p><div class="card small muted" style="line-height:1.55">
      Bei Schwindel, Kopfschmerz, Übelkeit oder Augenbeschwerden die Neuro-Übung abbrechen; halten die Beschwerden an, ärztlich abklären lassen.
      Neuroathletik ist in kontrollierten Studien noch wenig untersucht – der Test-Retest ist dein eigenes Kontrollinstrument. Bei Zeitmangel hat die Krafteinheit Vorrang.</div>`;
}

function neuroSheet(n) {
  const e = n || { date: today(), system: 'Propriozeption', exercise: '', page: '', test: '', before: '', after: '', verdict: '' };
  return `<h2>${n ? 'Eintrag bearbeiten' : 'Protokoll-Eintrag'} · ${curWho()}</h2>
    <div class="two">
      <div class="field"><label for="n-date">Datum</label><input type="date" id="n-date" value="${esc(e.date)}"></div>
      <div class="field"><label for="n-sys">System</label><select id="n-sys">${NEURO_SYSTEMS.map(s => `<option ${s === e.system ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label for="n-ex">Übung</label><input type="text" id="n-ex" list="n-ex-list" value="${esc(e.exercise)}" placeholder="z. B. Sakkaden" autocomplete="off">
      <datalist id="n-ex-list">${[...new Set([...NEURO_POOL.map(x => x.name), ...db.neuro.map(x => x.exercise)])].map(x => `<option value="${esc(x)}">`).join('')}</datalist></div>
    <div class="two">
      <div class="field"><label for="n-page">Buchseite</label><input type="text" id="n-page" value="${esc(e.page)}" placeholder="S. 180"></div>
      <div class="field"><label for="n-test">Test</label><select id="n-test"><option value=""></option>${NEURO_TESTS.map(t => `<option ${t.name === e.test ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}<option ${e.test === 'anderer' ? 'selected' : ''}>anderer</option></select></div>
    </div>
    <div class="two">
      <div class="field"><label for="n-before">Vorher</label><input type="text" id="n-before" value="${esc(e.before)}" placeholder="z. B. 12 cm"></div>
      <div class="field"><label for="n-after">Nachher</label><input type="text" id="n-after" value="${esc(e.after)}" placeholder="z. B. 8 cm"></div>
    </div>
    <div class="field"><span class="lbl">Urteil</span><div class="verdict">
      ${['+', '0', '-'].map(v => `<button class="${VCLS[v]} ${e.verdict === v ? 'on' : ''}" data-action="verdict" data-v="${v}" aria-label="${v === '+' ? 'besser' : v === '0' ? 'gleich' : 'schlechter'}">${VTXT[v]}</button>`).join('')}</div>
      <div class="tiny muted" style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;margin-top:4px"><span>besser</span><span>gleich</span><span>schlechter</span></div></div>
    <div class="err" id="n-err" hidden></div>
    <button class="btn primary block" data-action="neuro-save" data-id="${n ? n.id : ''}" style="min-height:54px">Speichern</button>
    ${n ? `<button class="btn block danger" data-action="neuro-delete" data-id="${n.id}" style="margin-top:10px">${I.trash}Eintrag löschen</button>` : ''}`;
}

function testSheet(t) {
  const e = t || { date: today(), vorbeuge: '', einL: '', einR: '', rotation: '', kraft: '', note: '' };
  return `<h2>${t ? 'Test bearbeiten' : 'Test-Batterie'} · ${curWho()}</h2>
    <div class="field"><label for="t-date">Datum</label><input type="date" id="t-date" value="${esc(e.date)}"></div>
    <div class="field"><label for="t-vb">Rumpfvorbeuge: Fingerspitzen–Boden (cm)</label><input type="number" id="t-vb" inputmode="decimal" value="${esc(e.vorbeuge)}" placeholder="0 = Boden berührt"></div>
    <div class="two">
      <div class="field"><label for="t-l">Einbeinstand links (s)</label><input type="number" id="t-l" inputmode="numeric" max="30" value="${esc(e.einL)}"></div>
      <div class="field"><label for="t-r">rechts (s)</label><input type="number" id="t-r" inputmode="numeric" max="30" value="${esc(e.einR)}"></div>
    </div>
    <div class="field"><label for="t-rot">Rumpfrotation: sichtbarer Punkt</label><input type="text" id="t-rot" value="${esc(e.rotation)}" placeholder="z. B. Fensterrahmen"></div>
    <div class="field"><label for="t-k">Kraft-Check</label><select id="t-k">${['', 'leichter', 'gleich', 'schwerer'].map(o => `<option ${o === e.kraft ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
    <div class="field"><label for="t-note">Notiz</label><input type="text" id="t-note" value="${esc(e.note || '')}"></div>
    <button class="btn primary block" data-action="test-save" data-id="${t ? t.id : ''}" style="min-height:54px">Speichern</button>
    ${t ? `<button class="btn block danger" data-action="test-delete" data-id="${t.id}" style="margin-top:10px">${I.trash}Test löschen</button>` : ''}`;
}

/* ================= Austausch zwischen den Handys =================
   Einträge reisen als Link/Text („k1.…“ = komprimiert, „k0.…“ = roh) oder als Datei. Zusammengeführt wird über die id:
   neuere Fassung (upd) gewinnt, rx = vom anderen Handy empfangen, db.gone = gelöschte Einträge. */
const updOf = x => x.upd || x.ts || 1;
function bury(x) { if (x.rx || !(x.ts > (db.settings.lastSent || 0))) db.gone[x.id] = { ts: Date.now() }; }

function outgoing(all) {
  const since = db.settings.lastSent || 0;
  const want = x => all || (!x.rx && updOf(x) > since);
  const logs = db.logs.filter(l => want(l) && exById(l.exId)), neuro = db.neuro.filter(want), tests = db.tests.filter(want);
  const gone = Object.entries(db.gone).filter(([, g]) => all || (!g.rx && g.ts > since)).map(([id, g]) => [id, g.ts]);
  return { logs, neuro, tests, gone, n: logs.length + neuro.length + tests.length + gone.length };
}
function buildPayload(o) {
  const ids = [...new Set(o.logs.map(l => l.exId))];
  const strip = ({ rx, ...x }) => x;
  return {
    k: 1, at: Date.now(),
    ex: ids.map(id => { const e = exById(id); return { id, poolId: e.poolId, name: e.name, cat: e.cat, type: e.type, step: e.step, side: e.side || undefined }; }),
    logs: o.logs.map(l => ({ ...strip(l), exId: ids.indexOf(l.exId) })), neuro: o.neuro.map(strip), tests: o.tests.map(strip), gone: o.gone,
  };
}
const pipeBytes = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function encodePayload(p) {
  let bytes = new TextEncoder().encode(JSON.stringify(p)), tag = 'k0.';
  if (window.CompressionStream) { bytes = await pipeBytes(bytes, new CompressionStream('deflate-raw')); tag = 'k1.'; }
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return tag + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function decodePayload(text) {
  const t = String(text);
  if (/^\s*\{/.test(t)) return cleanPayload(JSON.parse(t));
  const m = t.match(/k([01])\.([A-Za-z0-9_-]{20,})/);
  if (!m) throw new Error('format');
  let bytes = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  if (m[1] === '1') bytes = await pipeBytes(bytes, new DecompressionStream('deflate-raw'));
  return cleanPayload(JSON.parse(new TextDecoder().decode(bytes)));
}

/* Empfangene Daten kommen von außen: nur bekannte Felder in gültiger Form übernehmen */
function cleanPayload(p) {
  if (!p || p.k !== 1 || !Array.isArray(p.logs)) throw new Error('format');
  const arr = x => Array.isArray(x) ? x.filter(Boolean) : [];
  const okId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(s);
  const okBase = x => okId(x.id) && PEOPLE.includes(x.who) && /^\d{4}-\d{2}-\d{2}$/.test(x.date);
  const str = (s, n = 200) => String(s ?? '').slice(0, n);
  const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const numOr = v => v === '' || v == null ? '' : num(v);
  const base = x => ({ id: x.id, who: x.who, date: x.date, ts: num(x.ts) || num(x.upd) || 1, upd: num(x.upd) || num(x.ts) || 1 });
  const ex = (Array.isArray(p.ex) ? p.ex : []).map(e => e && okId(e.id) && Object.keys(TYPES).includes(e.type) ? {
    id: e.id, poolId: POOL.some(x => x.id === e.poolId) ? e.poolId : null, name: str(e.name, 80).trim() || 'Übung',
    cat: CATS.includes(e.cat) ? e.cat : 'Sonstiges', type: e.type, step: num(e.step) || 2.5, side: !!e.side,
  } : null);
  ex.filter(e => e && oldScale(e)).forEach(keepOldScale);   // gesendet von einer älteren Version
  return {
    logs: arr(p.logs).filter(l => okBase(l) && ex[l.exId] && Array.isArray(l.sets) && l.sets.length).map(l => ({
      ...base(l), ex: ex[l.exId], sets: l.sets.slice(0, 30).filter(Boolean).map(s => cleanSet(ex[l.exId], s)).filter(s => !isRoute(ex[l.exId].type) || s.grade), rpe: num(l.rpe) || null, note: str(l.note),
    })).filter(l => l.sets.length),
    neuro: arr(p.neuro).filter(n => okBase(n) && ['+', '0', '-'].includes(n.verdict) && NEURO_SYSTEMS.includes(n.system)).map(n => ({
      ...base(n), system: n.system, exercise: str(n.exercise, 80), page: str(n.page, 40), test: str(n.test, 80), before: str(n.before, 60), after: str(n.after, 60), verdict: n.verdict,
    })),
    tests: arr(p.tests).filter(okBase).map(t => ({
      ...base(t), vorbeuge: numOr(t.vorbeuge), einL: numOr(t.einL), einR: numOr(t.einR), rotation: str(t.rotation, 80), kraft: str(t.kraft, 20), note: str(t.note),
    })),
    gone: arr(p.gone).filter(g => okId(g[0])).map(g => [g[0], num(g[1])]),
  };
}

const sameExercise = e => {
  const c = db.exercises.filter(x => x.type === e.type);
  return c.find(x => x.id === e.id) || (e.poolId && c.find(x => x.poolId === e.poolId)) || c.find(x => x.name.trim().toLowerCase() === e.name.trim().toLowerCase()) || null;
};
function mergePlan(p) {
  const plan = { add: [], upd: [], del: [], dup: 0 };
  const incoming = new Set(p.logs.map(l => l.id));
  ['logs', 'neuro', 'tests'].forEach(c => p[c].forEach(x => {
    const loc = db[c].find(y => y.id === x.id);
    if (loc) { if (x.upd > updOf(loc)) plan.upd.push([c, x]); return; }
    const g = db.gone[x.id];
    if (g && g.ts >= x.upd) return;
    if (c === 'logs') {   // beide Handys haben dasselbe Training mitgeschrieben
      const e = sameExercise(x.ex);
      if (e && db.logs.some(l => !incoming.has(l.id) && l.exId === e.id && l.who === x.who && l.date === x.date && l.sets.length === x.sets.length && l.sets.every((s, i) => sameSet(s, x.sets[i])))) { plan.dup++; return; }
    }
    plan.add.push([c, x]);
  }));
  p.gone.forEach(([id, ts]) => ['logs', 'neuro', 'tests'].forEach(c => { const loc = db[c].find(y => y.id === id); if (loc && updOf(loc) <= ts) plan.del.push([c, id]); }));
  return plan;
}
function applyMerge(p) {
  const plan = mergePlan(p);
  const local = ([c, x]) => {
    if (c !== 'logs') return { ...x, rx: true };
    let e = sameExercise(x.ex);
    if (!e) {
      const pool = x.ex.poolId && !inMine(x.ex.poolId) && POOL.find(y => y.id === x.ex.poolId);
      if (pool && pool.type === x.ex.type) e = addFromPool(pool);
      else { e = { sets: 0, repMin: 0, repMax: 0, secMin: 0, secMax: 0, rpe: '', hint: '', desc: '', createdAt: Date.now(), ...x.ex, poolId: null }; db.exercises.push(e); }
      e.id = db.exercises.some(y => y !== e && y.id === x.ex.id) ? uid() : x.ex.id;
      e.step = x.ex.step;
    }
    const { ex, ...rest } = x;
    return { ...rest, exId: e.id, rx: true };
  };
  plan.add.forEach(a => db[a[0]].push(local(a)));
  plan.upd.forEach(a => Object.assign(db[a[0]].find(y => y.id === a[1].id), local(a)));
  plan.del.forEach(([c, id]) => { db[c] = db[c].filter(y => y.id !== id); });
  p.gone.forEach(([id, ts]) => { if (!db.gone[id]) db.gone[id] = { ts, rx: true }; });
  save();
  return plan;
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function shareCard() {
  const n = outgoing(false).n;
  return `<div class="card" style="margin-top:14px"><h2>Mit dem anderen Handy teilen</h2>
    <p class="small muted" style="margin:0">${n ? `<b style="color:var(--accent)">${plural(n, 'neuer Eintrag', 'neue Einträge')}</b> noch nicht gesendet.` : 'Alles gesendet.'}</p>
    <div class="btn-row"><button class="btn ${n ? 'primary' : 'soft'}" data-action="send">${I.share}Senden</button><button class="btn soft" data-action="receive">${I.download}Empfangen</button></div></div>`;
}
let out = null;   // vorbereitete Sendung
async function openSend(all) {
  const o = outgoing(all);
  out = { all, n: o.n };
  if (o.n) {
    const p = buildPayload(o);
    out.at = p.at; out.json = JSON.stringify(p);
    const code = await encodePayload(p);
    const cnt = PEOPLE.map(w => [w, [...o.logs, ...o.neuro, ...o.tests].filter(x => x.who === w).length]).filter(x => x[1]).map(([w, n]) => `${w} ${n}`).join(', ');
    out.info = [cnt, o.gone.length ? `${plural(o.gone.length, 'Löschung', 'Löschungen')}` : ''].filter(Boolean).join(' · ');
    out.text = `Kraft – neue Einträge (${out.info}). Link antippen und übernehmen:\n${location.origin}${location.pathname.replace(/index\.html$/, '')}#/empfang/${code}`;
    out.big = out.text.length > 8000;
  }
  openSheet(sendSheet());
}
function sendSheet() {
  return `<h2>Einträge senden</h2>
    <div class="seg"><button class="${out.all ? '' : 'on'}" data-action="send-scope" data-v="new">Neue</button><button class="${out.all ? 'on' : ''}" data-action="send-scope" data-v="all">Alle</button></div>
    ${!out.n ? `<p class="small muted" style="margin:0 4px 14px">${out.all ? 'Es gibt noch keine Einträge.' : 'Seit dem letzten Senden gibt es nichts Neues. Kam etwas nicht an, sende „Alle“. Doppelt wird dabei nichts.'}</p>` : `
    <p class="small muted" style="margin:0 4px 14px;line-height:1.5"><b style="color:var(--ink)">${esc(out.info)}</b><br>${out.big ? 'Das ist viel für eine Nachricht. Schick es besser als Datei.' : 'Die Einträge stecken im Link der Nachricht. Schick sie z. B. per Messenger.'}</p>
    ${navigator.share && !out.big ? `<button class="btn primary block" data-action="send-share" style="min-height:54px">${I.share}Nachricht senden</button>` : ''}
    <div class="btn-row">${out.big ? '' : '<button class="btn soft" data-action="send-copy">Kopieren</button>'}<button class="btn ${out.big ? 'primary' : 'soft'}" data-action="send-file">${I.download}Als Datei</button></div>`}
    <button class="btn block" data-action="close-sheet" style="margin-top:10px">${out.n ? 'Später' : 'Schließen'}</button>`;
}
async function markSent(msg) { db.settings.lastSent = out.at; save(); await closeSheet(); rerender(); toast(msg, 'check'); }

function receiveSheet() {
  return `<h2>Einträge empfangen</h2>
    <p class="small muted" style="margin:0 4px 12px;line-height:1.5">Am einfachsten tippst du den Link in der Nachricht an. Öffnet er sich nicht in Firefox, kopiere die ganze Nachricht und füge sie hier ein.</p>
    <div class="field"><label for="r-text">Nachricht</label><textarea id="r-text" rows="3" placeholder="Hier einfügen"></textarea></div>
    <button class="btn primary block" data-action="receive-text" style="min-height:54px">Weiter</button>
    <button class="btn block soft" data-action="receive-file" style="margin-top:10px">${I.upload}Datei öffnen</button>
    <input type="file" id="receive-file" accept="application/json,.json" hidden>`;
}
let inbox = null;  // geprüfte, noch nicht übernommene Einträge
async function openInbox(text, replace) {
  try { inbox = { data: await decodePayload(text) }; } catch (e) { inbox = { error: true }; }
  if (sheetOpen) await closeSheet();
  if (replace) location.replace('#/empfang'); else go('/empfang');
}
function viewInbox() {
  const head = '<header class="top"><h1>Einträge empfangen</h1></header>';
  const home = '<button class="btn block" data-action="inbox-close" style="margin-top:10px">Zur Startseite</button>';
  if (inbox.error) return `${head}<div class="card"><h2>Das ließ sich nicht lesen</h2><p class="small muted" style="margin:0;line-height:1.5">Vielleicht wurde die Nachricht gekürzt. Lass sie dir noch einmal schicken, am besten als Datei.</p></div>${home}`;
  const plan = mergePlan(inbox.data), items = [...plan.add, ...plan.upd], n = items.length + plan.del.length;
  const strange = !db.people.length ? `<div class="banner warn"><div class="grow"><b>Hier gibt es noch keine Kraft-Daten</b>Nutzt du Kraft schon in einem anderen Browser? Dann übernimm hier nichts. Kopiere die Nachricht und füge sie dort unter „Empfangen“ ein.</div></div>` : '';
  if (!n) return `${head}<div class="card"><h2>Alles schon da</h2><p class="small muted" style="margin:0">Diese Einträge sind auf diesem Handy bereits gespeichert.</p></div>${home}`;
  const line = ([c, x]) => c === 'logs' ? `${esc(x.ex.name)} · ${esc(logSummary(x.ex, x))}` : c === 'neuro' ? `Neuro: ${esc(x.exercise)} (${VTXT[x.verdict]})` : 'Neuro-Test';
  const sorted = items.slice().sort((a, b) => a[1].date < b[1].date ? 1 : a[1].date > b[1].date ? -1 : 0);
  return `${head}${strange}
    <p class="small muted" style="margin:0 4px 12px">${[plan.add.length && `${plan.add.length} neu`, plan.upd.length && `${plan.upd.length} geändert`, plan.del.length && `${plan.del.length} gelöscht`].filter(Boolean).join(' · ')}. Deine eigenen Einträge bleiben erhalten.</p>
    ${sorted.length ? `<div class="list">${sorted.slice(0, 20).map(i => `<div class="row"><div class="grow"><div class="ttl">${line(i)}</div><div class="meta"><b>${i[1].who}</b> · ${esc(fmtDate(i[1].date))}</div></div></div>`).join('')}${sorted.length > 20 ? `<div class="row"><span class="small muted">und ${sorted.length - 20} weitere</span></div>` : ''}</div>` : ''}
    <button class="btn primary block" data-action="inbox-apply" style="min-height:56px">${I.check}Übernehmen</button>
    <button class="btn block" data-action="inbox-close" style="margin-top:10px">Verwerfen</button>`;
}

/* ================= Einstellungen & Backup ================= */
function settingsSheet() {
  const lb = db.settings.lastBackup;
  const canShare = !!(navigator.canShare && window.File && (() => { try { return navigator.canShare({ files: [new File(['{}'], 'x.json', { type: 'application/json' })] }); } catch (e) { return false; } })());
  return `<h2>Einstellungen</h2>
    <p class="section-title" style="margin-top:0">24-Wochen-Plan</p>
    <div class="field"><label for="s-start">Planstart (Montag von Woche 1)</label><input type="date" id="s-start" value="${esc(db.settings.planStart)}"></div>
    <p class="section-title">Backup</p>
    <p class="small muted" style="margin:0 0 10px;line-height:1.5">Deine Daten liegen nur auf diesem Handy. Sichere sie ab und zu als Datei – dann kannst du sie bei einem Handywechsel wieder laden.${lb ? `<br>Letztes Backup: <b>${esc(fmtDate(lb.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }))}</b>` : ''}</p>
    <div class="btn-row" style="margin-top:0">
      ${canShare ? `<button class="btn soft" data-action="backup-share">${I.share}Teilen</button>` : ''}
      <button class="btn soft" data-action="backup-download">${I.download}Speichern</button>
    </div>
    <button class="btn block" data-action="backup-load" style="margin-top:10px">${I.upload}Backup laden</button>
    <input type="file" id="backup-file" accept="application/json,.json" hidden>
    <p class="section-title">App</p>
    ${deferredInstall && !isStandalone() ? `<button class="btn primary block" data-action="install">${I.phone}Als App installieren</button>` :
      isStandalone() ? '<p class="small muted" style="margin:0">Kraft ist als App installiert.</p>' :
      '<p class="small muted" style="margin:0;line-height:1.5">In Firefox: Menü ⋮ → „Installieren“ oder „Zum Startbildschirm hinzufügen“.</p>'}
    <p class="tiny muted" id="persist-info" style="margin:8px 0 0"></p>
    <p class="section-title">Daten</p>
    <p class="small muted" style="margin:0 0 10px">${db.exercises.length} Übungen · ${PEOPLE.map(p => `${p}: ${db.logs.filter(l => l.who === p).length} Einträge, ${db.neuro.filter(l => l.who === p).length} Neuro`).join(' · ')}<br>Alles liegt im Firefox- bzw. Browser-Speicher dieses Handys. Übertragen wird nur, was du selbst über „Senden“ verschickst.</p>
    <button class="btn block danger" data-action="wipe">${I.trash}Alle Daten löschen</button>
    <p class="tiny muted" style="text-align:center;margin:18px 0 0">Kraft ${APP_VERSION}</p>`;
}
function backupBlob() {
  const payload = { app: 'kraft', exported: new Date().toISOString(), data: db };
  return new Blob([JSON.stringify(payload, null, 1)], { type: 'application/json' });
}
const backupName = () => `kraft-backup-${today()}.json`;
function markBackup() { db.settings.lastBackup = new Date().toISOString(); save(); }

/* ================= Aktionen ================= */
const A = {
  back: t => goBack(t.dataset.fallback || '/'),
  'close-sheet': () => closeSheet(),
  settings: () => {
    openSheet(settingsSheet());
    if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(p => { const el = $('#persist-info'); if (el) el.textContent = p ? 'Speicher ist dauerhaft geschützt.' : ''; }).catch(() => {});
  },
  install: async () => {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    try { await deferredInstall.userChoice; } catch (e) { /* ignore */ }
    deferredInstall = null;
    if (sheetOpen) await closeSheet();
    rerender();
  },
  'hide-install': () => { db.settings.hideInstall = true; save(); rerender(); },

  /* Austausch */
  send: () => openSend(false),
  'send-scope': t => openSend(t.dataset.v === 'all'),
  'send-share': async () => {
    try { await navigator.share({ title: 'Kraft', text: out.text }); }
    catch (e) { if (e && e.name !== 'AbortError') toast('Teilen nicht möglich – nutze „Kopieren“'); return; }
    markSent('Einträge geteilt');
  },
  'send-copy': async () => {
    try { await navigator.clipboard.writeText(out.text); } catch (e) { toast('Kopieren nicht möglich – nutze „Als Datei“'); return; }
    markSent('Kopiert – jetzt im Messenger einfügen');
  },
  'send-file': () => {
    const url = URL.createObjectURL(new Blob([out.json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `kraft-eintraege-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    markSent('Datei liegt in den Downloads – jetzt verschicken');
  },
  receive: () => openSheet(receiveSheet()),
  'receive-text': () => { const v = $('#r-text').value; if (!v.trim()) { toast('Füge zuerst die Nachricht ein'); return; } openInbox(v); },
  'receive-file': () => $('#receive-file').click(),
  'inbox-apply': () => {
    const plan = applyMerge(inbox.data);
    inbox = null;
    location.replace('#/');
    toast(`${plural(plan.add.length + plan.upd.length + plan.del.length, 'Eintrag', 'Einträge')} übernommen`, 'check');
  },
  'inbox-close': () => { inbox = null; location.replace('#/'); },

  /* Personen */
  who: t => {
    const p = t.dataset.v, on = db.people.includes(p);
    if (on && !both()) { toast('Mindestens ein Häkchen muss gesetzt sein'); return; }
    db.people = PEOPLE.filter(x => x === p ? !on : db.people.includes(x));
    save(); rerender();
  },
  see: t => { ui.see = t.dataset.v; if (db.people.includes(ui.see)) ui.who = ui.see; rerender(); },
  person: t => { if (form) syncFormInputs(); ui.who = t.dataset.v; rerender(); },
  'gate-who': t => {
    const p = t.dataset.v, g = ui.gate;
    g.people = PEOPLE.filter(x => x === p ? !g.people.includes(p) : g.people.includes(x));
    rerender();
  },
  'gate-owner': t => { ui.gate.owner = t.dataset.v; rerender(); },
  'gate-done': () => {
    const g = ui.gate;
    if (!g.people.length) { toast('Setze mindestens ein Häkchen'); return; }
    if (needsOwner()) {
      if (!g.owner) { toast('Wem gehören die bisherigen Einträge?'); return; }
      [...db.logs, ...db.neuro, ...db.tests].forEach(x => { if (!x.who) x.who = g.owner; });
      Object.keys(db.top).filter(k => !topOwned(k)).forEach(k => { db.top[`${g.owner}|${k}`] = db.top[k]; delete db.top[k]; });
    }
    db.people = g.people; ui.gate = null;
    save(); startPass(); render(false);
  },
  'home-cat': t => { ui.homeCat = t.dataset.v; rerender(); },

  /* Übung */
  metric: t => { ui.chartMetric[t.dataset.ex] = t.dataset.v; rerender(); },
  pt: t => {
    const p = chartPoints[+t.dataset.i];
    const el = $('#chart-read');
    if (p && el) el.innerHTML = `<b>${esc(p.label)}</b> · ${esc(fmtDate(p.date, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }))}`;
  },
  'new-exercise': () => { openSheet(exerciseSheet(null)); syncExerciseSheet(); },
  'edit-exercise': t => { openSheet(exerciseSheet(exById(t.dataset.id))); syncExerciseSheet(); },
  'save-exercise': async t => {
    const name = $('#e-name').value.trim();
    const err = $('#e-err');
    if (!name) { err.textContent = 'Gib der Übung einen Namen.'; err.hidden = false; return; }
    const id = t.dataset.id;
    const ex = id ? exById(id) : { id: uid(), createdAt: Date.now(), desc: '' };
    const num = sel => Math.max(0, Math.round(parseNum($(sel).value)));
    Object.assign(ex, {
      name, cat: $('#e-cat').value, sets: num('#e-sets'),
      repMin: num('#e-rmin'), repMax: num('#e-rmax'), secMin: num('#e-smin'), secMax: num('#e-smax'),
      step: parseNum($('#e-step').value) || 2.5, rpe: $('#e-rpe').value.trim(), hint: $('#e-hint').value.trim(),
    });
    if (!$('#e-type').disabled) ex.type = $('#e-type').value;
    if (isRoute(ex.type)) Object.assign(ex, { sets: 0, repMin: 0, repMax: 0, secMin: 0, secMax: 0, rpe: '', hint: '' });
    if (ex.repMin && ex.repMax && ex.repMin > ex.repMax) [ex.repMin, ex.repMax] = [ex.repMax, ex.repMin];
    if (ex.secMin && ex.secMax && ex.secMin > ex.secMax) [ex.secMin, ex.secMax] = [ex.secMax, ex.secMin];
    if (!id) db.exercises.push(ex);
    save();
    await closeSheet();
    toast(id ? 'Übung gespeichert' : `${name} angelegt`, 'check');
    if (!id) go('/ex/' + ex.id); else rerender();
  },
  'delete-exercise': async t => {
    const ex = exById(t.dataset.id);
    const n = db.logs.filter(l => l.exId === ex.id).length;
    if (!confirm(n ? `„${ex.name}“ und ${n} Einträge (Daniel und Martin) endgültig löschen?` : `„${ex.name}“ entfernen?`)) return;
    db.exercises = db.exercises.filter(e => e.id !== ex.id);
    db.logs = db.logs.filter(l => l.exId !== ex.id);
    db.templates.forEach(tp => { tp.exIds = tp.exIds.filter(i => i !== ex.id); });
    if (db.workout) db.workout.exIds = db.workout.exIds.filter(i => i !== ex.id);
    save();
    await closeSheet();
    toast('Übung entfernt');
    location.replace('#/');
  },

  /* Eintragen */
  mode: t => {
    syncFormInputs();
    const m = t.dataset.v;
    if (m === form.mode) return;
    if (m === 'sets') form.sets = Array.from({ length: form.n }, () => ({ ...form.sets[0] }));
    else { form.n = form.sets.length; }
    form.mode = m;
    rerender();
  },
  step: t => {
    const ex = exById(form.exId);
    const f = t.dataset.f, d = +t.dataset.d;
    if (f === 'n') form.n = Math.max(1, Math.min(20, form.n + d));
    else {
      const s = form.sets[0];
      const st = stepFor(ex, f);
      let v = (s[f] || 0) + d * st;
      if (f !== 'add') v = Math.max(0, v);
      s[f] = Math.round(v * 100) / 100;
    }
    const inp = t.parentElement.querySelector('input');
    if (inp) inp.value = f === 'n' ? String(form.n) : fmtField(f, form.sets[0][f]);
    if (navigator.vibrate) navigator.vibrate(8);
  },
  'add-set': () => {
    syncFormInputs();
    const ex = exById(form.exId);
    form.sets.push({ ...(form.sets[form.sets.length - 1] || defaultSet(ex)) });
    rerender();
  },
  'del-set': t => {
    syncFormInputs();
    const ex = exById(form.exId);
    if (form.sets.length <= 1 && !isRoute(ex.type)) { toast('Mindestens ein Satz'); return; }
    form.sets.splice(+t.dataset.i, 1);
    if (!form.sets.length) form.sets.push(defaultSet(ex));
    rerender();
  },
  'add-route': () => { syncFormInputs(); form.sets.push(defaultSet(exById(form.exId))); rerender(); },
  'use-route': t => {
    syncFormInputs();
    const free = form.sets.find(s => !s.route.trim() && !s.grade);
    const r = free || defaultSet(exById(form.exId));
    r.route = t.dataset.route; r.grade = t.dataset.grade;
    if (!free) form.sets.push(r);
    rerender();
  },
  'route-res': t => {
    form.sets[+t.dataset.i].res = t.dataset.v;
    $$('button', t.parentElement).forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', b === t); });
  },
  rpe: t => { const v = +t.dataset.v; form.rpe = form.rpe === v ? null : v; $$('.rpe button').forEach(b => b.classList.toggle('on', +b.dataset.v === form.rpe)); },
  'apply-suggest': t => {
    syncFormInputs();
    const kg = parseNum(t.dataset.kg);
    const top = Math.max(...form.sets.map(s => s.kg));
    if (form.mode === 'quick') form.sets[0].kg = kg;
    else form.sets.forEach(s => { if (s.kg === top) s.kg = kg; });
    rerender();
  },
  'save-log': () => {
    syncFormInputs();
    const ex = exById(form.exId), who = form.who;
    let sets = form.mode === 'quick' ? Array.from({ length: form.n }, () => ({ ...form.sets[0] })) : form.sets.map(s => ({ ...s }));
    sets = sets.map(s => cleanSet(ex, s));
    if (isRoute(ex.type)) {
      const open = sets.find(s => s.route && !s.grade);
      if (open) { toast(`Wähle den Grad für „${open.route}“`); return; }
    }
    const valid = s => isRoute(ex.type) ? !!s.grade : ex.type === 'time' ? s.sec > 0 : ex.type === 'cardio' ? (s.m > 0 || s.sec > 0) : ex.type === 'carry' ? (s.kg > 0 || s.m > 0) : s.reps > 0;
    sets = sets.filter(valid);
    if (!sets.length) { toast(isRoute(ex.type) ? 'Trag eine Route oder einen Grad ein' : ex.type === 'time' ? 'Trag eine Zeit ein' : ex.type === 'cardio' ? 'Trag Meter oder Zeit ein' : 'Trag Wiederholungen ein'); return; }
    const editing = !!form.logId && db.logs.some(l => l.id === form.logId);
    let log;
    if (editing) {
      log = db.logs.find(l => l.id === form.logId);
      Object.assign(log, { sets, rpe: form.rpe, note: form.note.trim(), date: form.date, upd: Date.now() });
      delete log.rx;
    } else {
      log = { id: uid(), who, exId: ex.id, date: form.date || today(), ts: Date.now(), sets, rpe: form.rpe, note: form.note.trim() };
      db.logs.push(log);
    }
    save();
    const all = logsOf(ex.id, who);
    const isPR = prFlags(ex, all)[all.findIndex(l => l.id === log.id)];
    if (isPR && !editing) { celebrate(); toast(both() ? `Neuer Rekord für ${who}!` : `Neuer Rekord: ${ex.name}!`, 'crown'); }
    else toast((both() ? who + ': ' : '') + (editing ? 'Eintrag aktualisiert' : 'Gespeichert'), 'check');
    delete drafts[form.key];
    form = null;
    if (!routeParts()[2]) {
      pass.done.add(who);
      const next = nextPerson(ex.id, who);
      if (next) { pass.date = log.date; ui.who = next; render(false); return; }
      ui.who = pass.first;
    }
    goBack(db.workout && db.workout.exIds.includes(ex.id) ? '/training' : '/ex/' + ex.id);
  },
  'delete-log': () => {
    if (!confirm('Diesen Eintrag löschen?')) return;
    const exId = form.exId;
    db.logs.filter(l => l.id === form.logId).forEach(bury);
    db.logs = db.logs.filter(l => l.id !== form.logId);
    save();
    form = null;
    toast('Eintrag gelöscht');
    goBack('/ex/' + exId);
  },

  /* Training */
  pick: t => {
    const mode = t.dataset.mode;
    if (mode === 'edit') { const tp = db.templates.find(x => x.id === t.dataset.id); pick = { mode, id: tp.id, ids: tp.exIds.filter(id => exById(id)), name: tp.name }; }
    else if (mode === 'add') pick = { mode, ids: [] };
    else pick = { mode, ids: [], name: '', saveTpl: false };
    openSheet(pickSheet());
  },
  'pick-toggle': t => {
    const id = t.dataset.id;
    const nm = $('#p-name'), sv = $('#p-save');
    if (nm) pick.name = nm.value;
    if (sv) pick.saveTpl = sv.checked;
    const i = pick.ids.indexOf(id);
    if (i >= 0) pick.ids.splice(i, 1); else pick.ids.push(id);
    const sc = $('.sheet-panel').scrollTop;
    $('#sheet-body').innerHTML = pickSheet();
    $('.sheet-panel').scrollTop = sc;
  },
  'pick-done': async () => {
    const nm = $('#p-name'), sv = $('#p-save');
    const name = nm ? nm.value.trim() : '';
    if (!pick.ids.length) { toast('Wähle mindestens eine Übung'); return; }
    if (pick.mode === 'edit' || pick.mode === 'tpl') {
      if (!name) { toast('Gib dem Trainingstag einen Namen'); if (nm) nm.focus(); return; }
      const ids = resolvePick(pick.ids);
      if (pick.mode === 'edit') { const tp = db.templates.find(x => x.id === pick.id); tp.name = name; tp.exIds = ids; }
      else db.templates.push({ id: uid(), name, exIds: ids });
      save(); await closeSheet(); toast('Trainingstag gespeichert', 'check'); rerender(); return;
    }
    if (pick.mode === 'add') {
      resolvePick(pick.ids).forEach(id => { if (!db.workout.exIds.includes(id)) db.workout.exIds.push(id); });
      save(); await closeSheet(); rerender(); return;
    }
    let tplId = null;
    if (sv && sv.checked && !name) { toast('Gib dem Trainingstag einen Namen'); if (nm) nm.focus(); return; }
    const ids = resolvePick(pick.ids);
    if (sv && sv.checked) {
      tplId = uid();
      db.templates.push({ id: tplId, name, exIds: [...ids] });
    }
    startWorkout(ids, name, tplId);
    await closeSheet();
    rerender();
  },
  'delete-template': async () => {
    if (!confirm('Trainingstag löschen? Deine Einträge bleiben erhalten.')) return;
    db.templates = db.templates.filter(x => x.id !== pick.id);
    save(); await closeSheet(); rerender();
  },
  'start-template': t => {
    const tp = db.templates.find(x => x.id === t.dataset.id);
    const ids = tp.exIds.filter(id => exById(id));
    if (!ids.length) { toast('Der Trainingstag enthält keine Übungen mehr'); return; }
    startWorkout(ids, tp.name, tp.id);
    rerender();
  },
  'finish-workout': () => openSheet(finishSheet()),
  'finish-confirm': async () => {
    const nm = $('#fin-name');
    if (nm && nm.value.trim()) db.templates.push({ id: uid(), name: nm.value.trim(), exIds: [...db.workout.exIds] });
    const hadLogs = db.logs.some(l => l.ts >= db.workout.startedAt);
    db.workout = null;
    save();
    await closeSheet();
    toast(hadLogs ? 'Training gespeichert' : 'Training beendet', 'check');
    rerender();
    if (hadLogs && outgoing(false).n) openSend(false);
  },
  'cancel-workout': () => {
    if (!confirm('Training abbrechen? Schon gespeicherte Einträge bleiben erhalten.')) return;
    db.workout = null; save(); rerender();
  },

  /* Pool */
  'pool-filter': t => { ui.poolFilter = t.dataset.v; rerender(); },
  'pool-add': t => {
    const p = POOL.find(x => x.id === t.dataset.id);
    if (addFromPool(p)) { save(); toast(`${p.name} hinzugefügt`, 'check'); }
    $('#pool-list').innerHTML = poolList();
  },
  'pool-open': t => { const ex = inMine(t.dataset.id); if (ex) go('/ex/' + ex.id); },

  /* Neuro */
  'neuro-tab': t => { ui.neuroTab = t.dataset.v; rerender(); },
  'neuro-new': () => openSheet(neuroSheet(null)),
  'neuro-edit': t => openSheet(neuroSheet(db.neuro.find(n => n.id === t.dataset.id))),
  verdict: t => { $$('.verdict button').forEach(b => b.classList.toggle('on', b === t)); },
  'neuro-save': async t => {
    const v = $('.verdict button.on');
    const exercise = $('#n-ex').value.trim();
    const err = $('#n-err');
    if (!exercise) { err.textContent = 'Welche Übung hast du getestet?'; err.hidden = false; return; }
    if (!v) { err.textContent = 'Wähle ein Urteil: +, 0 oder –.'; err.hidden = false; return; }
    const id = t.dataset.id;
    const n = id ? db.neuro.find(x => x.id === id) : { id: uid(), who: curWho(), ts: Date.now() };
    Object.assign(n, {
      date: $('#n-date').value || today(), system: $('#n-sys').value, exercise, page: $('#n-page').value.trim(),
      test: $('#n-test').value, before: $('#n-before').value.trim(), after: $('#n-after').value.trim(), verdict: v.dataset.v, upd: Date.now(),
    });
    delete n.rx;
    if (!id) db.neuro.push(n);
    save(); await closeSheet(); toast('Eingetragen', 'check'); rerender();
  },
  'neuro-delete': async t => {
    if (!confirm('Eintrag löschen?')) return;
    db.neuro.filter(x => x.id === t.dataset.id).forEach(bury);
    db.neuro = db.neuro.filter(x => x.id !== t.dataset.id);
    save(); await closeSheet(); rerender();
  },
  'neuro-pin': t => {
    const k = topKey(t.dataset.name);
    if (db.top[k]) delete db.top[k]; else db.top[k] = true;
    save(); rerender();
  },
  'test-new': () => openSheet(testSheet(null)),
  'test-edit': t => openSheet(testSheet(db.tests.find(x => x.id === t.dataset.id))),
  'test-save': async t => {
    const id = t.dataset.id;
    const x = id ? db.tests.find(y => y.id === id) : { id: uid(), who: curWho(), ts: Date.now() };
    const numOrEmpty = sel => { const v = $(sel).value.trim(); return v === '' ? '' : parseNum(v); };
    Object.assign(x, {
      date: $('#t-date').value || today(), vorbeuge: numOrEmpty('#t-vb'), einL: numOrEmpty('#t-l'), einR: numOrEmpty('#t-r'),
      rotation: $('#t-rot').value.trim(), kraft: $('#t-k').value, note: $('#t-note').value.trim(), upd: Date.now(),
    });
    delete x.rx;
    if (!id) db.tests.push(x);
    save(); await closeSheet(); toast('Test gespeichert', 'check'); rerender();
  },
  'test-delete': async t => {
    if (!confirm('Test löschen?')) return;
    db.tests.filter(x => x.id === t.dataset.id).forEach(bury);
    db.tests = db.tests.filter(x => x.id !== t.dataset.id);
    save(); await closeSheet(); rerender();
  },

  /* Backup */
  'backup-download': () => {
    const url = URL.createObjectURL(backupBlob());
    const a = document.createElement('a');
    a.href = url; a.download = backupName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    markBackup();
    toast('Backup gespeichert (Downloads)', 'check');
  },
  'backup-share': async () => {
    try {
      const file = new File([backupBlob()], backupName(), { type: 'application/json' });
      await navigator.share({ files: [file], title: 'Kraft Backup' });
      markBackup();
      toast('Backup geteilt', 'check');
    } catch (e) { if (e && e.name !== 'AbortError') toast('Teilen nicht möglich – nutze „Speichern“'); }
  },
  'backup-load': () => { const f = $('#backup-file'); if (f) f.click(); },
  wipe: async () => {
    if (!confirm('Wirklich ALLE Übungen, Einträge und Neuro-Daten löschen? Das lässt sich nicht rückgängig machen.')) return;
    if (!confirm('Letzte Sicherheitsfrage: Hast du ein Backup? Jetzt endgültig löschen?')) return;
    db = freshDB(); save();
    await closeSheet();
    location.replace('#/');
    rerender();
  },
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-action]');
  if (!t) return;
  const fn = A[t.dataset.action];
  if (!fn) return;
  e.preventDefault();
  fn(t, e);
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'pool-q') { ui.poolQuery = t.value; $('#pool-list').innerHTML = poolList(); return; }
  if (t.id === 'p-q') { pick.q = t.value; $('#pick-list').innerHTML = pickList(); return; }
  if (t.id === 'p-name') { pick.name = t.value; return; }
  if (t.id === 'n-ex') {
    const hit = NEURO_POOL.find(n => n.name.toLowerCase() === t.value.trim().toLowerCase());
    if (hit) { $('#n-sys').value = hit.system; if (!$('#n-page').value.trim() && hit.page) $('#n-page').value = hit.page; }
    return;
  }
  if (t.dataset.b && form) { const s = form.sets[+t.dataset.i]; if (s) s[t.dataset.b] = t.value; return; }
  if (t.dataset.f && form) {
    const f = t.dataset.f, i = t.dataset.i;
    if (f === 'n') { const n = Math.round(parseNum(t.value)); if (n >= 1) form.n = Math.min(20, n); return; }
    const v = parseField(f, t.value);
    if (i === 'q') form.sets[0][f] = v; else if (form.sets[+i]) form.sets[+i][f] = v;
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.f && form) {
    const f = t.dataset.f, i = t.dataset.i;
    if (f === 'n') { t.value = String(form.n); return; }
    const s = i === 'q' ? form.sets[0] : form.sets[+i];
    if (s) t.value = fmtField(f, s[f]);
  }
  if (t.id === 'e-cat' && ['Bouldern', 'Klettern'].includes(t.value) && !$('#e-type').disabled) { $('#e-type').value = NEW_SCALE[t.value.toLowerCase()]; syncExerciseSheet(); }
  if (t.id === 'e-type') syncExerciseSheet();
  if (t.id === 's-start') { db.settings.planStart = t.value; save(); toast(t.value ? 'Planstart gespeichert' : 'Planstart entfernt', 'check'); rerender(); }
  if (t.id === 'receive-file' && t.files && t.files[0]) { t.files[0].text().then(x => openInbox(x)); return; }
  if (t.id === 'backup-file' && t.files && t.files[0]) {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const p = JSON.parse(reader.result);
        const d = p && p.data ? p.data : p;
        if (!d || d.v !== 1 || !Array.isArray(d.exercises) || !Array.isArray(d.logs)) throw new Error('format');
        if (!confirm(`Backup vom ${p.exported ? new Date(p.exported).toLocaleDateString('de-DE') : '?'} laden? Es ersetzt alle aktuellen Daten (${d.exercises.length} Übungen, ${d.logs.length} Einträge).`)) return;
        db = normalizeDB(d);
        save();
        await closeSheet();
        toast('Backup geladen', 'check');
        location.replace('#/');
        rerender();
      } catch (err) { toast('Das ist keine gültige Kraft-Backup-Datei'); }
    };
    reader.readAsText(t.files[0]);
  }
});
document.addEventListener('focusin', e => {
  const t = e.target;
  if (t.matches && t.matches('input[data-f]')) setTimeout(() => { try { t.select(); } catch (x) { /* ignore */ } }, 0);
});

/* Kraft kann zweimal offen sein (App und Link im Browser): fremde Änderungen nachladen statt überschreiben */
function syncStorage() {
  if (localStorage.getItem(KEY) === raw) return;
  db = loadDB();
  if (!sheetOpen && !form) rerender();
}
window.addEventListener('storage', e => { if (e.key === KEY || e.key === null) syncStorage(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncStorage(); });

/* ================= Start ================= */
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; if (!routeParts().length) rerender(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; toast('Kraft ist installiert', 'check'); });

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
currentRoute = location.hash;
startPass();
render(false);
