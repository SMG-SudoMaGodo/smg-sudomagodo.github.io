/* SMG – Sudo Ma Godo · interfaccia */
(function () {
'use strict';
const E = window.SMG;
const KEY = 'smg-v1';
const ENGINE_V = 1;
const APP_V = '1.97';
const ICU = 'https://intervals.icu/api/v1/athlete/';
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const today = () => E.ymd(new Date());

/* ------------------------------------------------------------------ */
/* Stato                                                               */
/* ------------------------------------------------------------------ */
function fresh() {
  return { profile: E.defaultProfile(today()), checkins: {}, plans: {}, activities: {}, extraDone: {},
           icu: { key: '', athlete: '0', auto: true, name: '', last: 0, ok: false }, loc: null, wx: null, welcome: true };
}
function load() {
  try {
    const x = JSON.parse(localStorage.getItem(KEY));
    if (x && x.profile) { const f = fresh(); return Object.assign(f, x, { icu: Object.assign(f.icu, x.icu || {}) }); }
  } catch (e) {}
  return fresh();
}
let S = load();
if (S.profile && (S.profile.indoorMax == null || S.profile.indoorMax === 90) && !S.profile.indoorMaxSet) S.profile.indoorMax = 70;
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

let view = 'oggi', weekOff = 0, editCI = false, busy = {};

/* ------------------------------------------------------------------ */
/* Icone                                                               */
/* ------------------------------------------------------------------ */
const I = {
  bike: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6.5l3 7.5M9 9l3 7.5h-6.5M12 16.5 15.5 9M14 6h2.5"/>',
  indoor: '<circle cx="6.5" cy="12.5" r="3.5"/><circle cx="17.5" cy="12.5" r="3.5"/><path d="M6.5 12.5 9.5 6h5.5l2.5 6.5M9.5 6l2.5 6.5h-5.5M12 12.5 15 6M13 3.5h2.5M3 21h18M17.5 16v5M6.5 16l-1.5 5"/>',
  mtb: '<circle cx="5.5" cy="17" r="3.5"/><circle cx="18.5" cy="17" r="3.5"/><path d="M5.5 17 9 10h6.5l3 7M9 10l3 7h-6.5M12 17l3.5-7M14 7h2.5M2 7l3-4 2.5 3 1.5-2"/>',
  road: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6.5l3 7.5M9 9l3 7.5h-6.5M12 16.5 15.5 9M14 6.5h3.5l-1 2"/>',
  run: '<circle cx="15" cy="4.5" r="2"/><path d="M7 21l3.5-6 3 2.5V22M9.5 11.5l3-3.5 3.5 3 3 1M12.5 8 9 9.5 7 12.5M13.5 17.5l-3-2.5 2-4"/>',
  strength: '<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11"/>',
  walk: '<circle cx="12.5" cy="4.5" r="2"/><path d="M10 21l2-6 2.5 2.5V21M12 15l.5-5.5M12.5 9.5l3 2.5M12.5 9.5 9 12M18.5 10v11"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  send: '<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
  coach: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  flag: '<path d="M4 22V4M4 4h13l-2 4 2 4H4"/>',
  batt: '<rect x="2" y="7" width="18" height="10" rx="2"/><path d="M22 11v2M6 10v4"/>',
  key: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  sync: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16M3 12a9 9 0 0 1 15.5-6.2L21 8M21 3v5h-5M3 21v-5h5"/>',
  pin: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
  undo: '<path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  user: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.6c2.6.2 4.6 2 5.5 5"/>'
};
const ico = (k, cls) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"' + (cls ? ' class="' + cls + '"' : '') + '>' + I[k] + '</svg>';
const face = n => {
  const m = ['M8 17q4-4 8 0', 'M8 16.5q4-2 8 0', 'M8 16h8', 'M8 15.5q4 2 8 0', 'M7.5 14.5q4.5 5 9 0'][n - 1];
  const eyes = n === 1 ? '<path d="M7.5 9.5l2 1M16.5 9.5l-2 1"/>' : '<circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/>';
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/>' + eyes + '<path d="' + m + '"/></svg>';
};
function wxIcon(code) {
  const sun = '<circle cx="12" cy="12" r="4" fill="#FFC940" stroke="none"/><path stroke="#FFC940" d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>';
  const cloud = c => '<path fill="' + c + '" stroke="none" d="M7 19a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 9.5 4.5 4.5 0 0 1 17.5 19z"/>';
  let s;
  if (code <= 1) s = sun;
  else if (code === 2) s = '<g transform="translate(-4 -4) scale(.8)">' + sun + '</g><g transform="translate(3 3) scale(.8)">' + cloud('#B9BECC') + '</g>';
  else if (code <= 48) s = cloud('#B9BECC');
  else if (code <= 67 || (code >= 80 && code <= 82)) s = cloud('#8B93A8') + '<path stroke="#3FD4FF" d="M8 21l1-2M12 22l1-2M16 21l1-2"/>';
  else if (code <= 77 || code === 85 || code === 86) s = cloud('#B9BECC') + '<path stroke="#fff" d="M9 21h.01M13 22h.01M16 21h.01"/>';
  else s = cloud('#6E7690') + '<path stroke="#FFC940" d="M12 15l-2 4h3l-2 4"/>';
  return '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round">' + s + '</svg>';
}
const SC = { indoor: 'var(--indoor)', mtb: 'var(--mtb)', road: 'var(--road)', run: 'var(--run)', walk: 'var(--walk)', strength: 'var(--strength)' };
const ZC = { WALK: '#4A5368', Z1: '#5E6A82', Z2: '#3FD4FF', Z3: '#C4FF45', SS: '#E6EE3A', Z4: '#FFC940', O4: '#FFA41C', Z5: '#FF6A3D', Z6: '#FF3D6E', Z7: '#D24BFF', TEST: '#FF3D3D', MIX: '#8FA0B8' };
const LC = { green: 'var(--green)', yellow: 'var(--yellow)', red: 'var(--red)' };
const SH = { indoor: '#A994FF', mtb: '#B8F04A', road: '#FFB547', run: '#FF7BA9', walk: '#7BD88F', strength: '#3FE0C5' };
const sportIcon = s => '<div class="sporticon" style="background:' + SH[s] + '24;color:' + SH[s] + '">' + ico(s) + '</div>';

/* ------------------------------------------------------------------ */
/* Formattazione                                                       */
/* ------------------------------------------------------------------ */
const GG = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MM = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function shortDate(d) { const x = E.parse(d); return GG[x.getDay()].slice(0, 3) + ' ' + x.getDate() + '/' + (x.getMonth() + 1); }
function longDate(d) { const x = E.parse(d); return cap(GG[x.getDay()]) + ' ' + x.getDate() + ' ' + MM[x.getMonth()]; }
function fmtMin(m) { m = Math.round(m); if (m < 60) return m + "'"; const h = Math.floor(m / 60), r = m % 60; return h + 'h' + (r ? String(r).padStart(2, '0') : ''); }
function fmtStep(s) { const m = Math.floor(s / 60), r = s % 60; if (!m) return r + '"'; return m + "'" + (r ? String(r).padStart(2, '0') + '"' : ''); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600); }

/* ------------------------------------------------------------------ */
/* Meteo (Open-Meteo, senza account)                                   */
/* ------------------------------------------------------------------ */
function wxFor(d) { return S.wx && S.wx.days && S.wx.days[d] || null; }
/* ---------- Località: casa o trasferta ---------- */
// S.trip = { name, lat, lon, from, to } (date comprese): in quei giorni meteo, luce e proposta usano la trasferta
const onTrip = d => !!(S.trip && S.trip.lat != null && S.trip.from <= d && d <= S.trip.to);
const wxLoc = d => onTrip(d || today()) ? S.trip : S.loc;
const locKey = L => L ? L.lat + ',' + L.lon : '';
function tripCheck() {
  if (S.trip && S.trip.to < today()) { const n = S.trip.name; delete S.trip; save(); setTimeout(() => toast('Trasferta a ' + n + ' finita: meteo di nuovo di casa'), 800); }
}
async function fetchWeather(force) {
  tripCheck();
  if (!S.loc && !S.trip) return false;
  const need = [0, 1, 2].map(i => E.addDays(today(), i)).filter(d => wxLoc(d));
  if (!need.length) return false;
  const sig = need.map(d => locKey(wxLoc(d))).join('|');
  const t = S.wx && S.wx.days && S.wx.days[today()];
  // si riscarica se i dati sono vecchi, se è cambiata la località o se mancano campi aggiunti in una versione nuova
  if (!force && S.wx && S.wx.sig === sig && Date.now() - S.wx.at < 3600e3 && t && t.hd && 'pol' in t && t.hw && 'mix' in t) return false;
  const locs = []; need.forEach(d => { const L = wxLoc(d); if (!locs.some(x => locKey(x) === locKey(L))) locs.push(L); });
  const res = await Promise.all(locs.map(fetchFor));
  if (res.some(x => !x)) return false;
  const days = {};
  locs.forEach((L, i) => Object.keys(res[i]).forEach(d => {
    const want = d <= need[need.length - 1] ? wxLoc(d) : wxLoc(need[need.length - 1]);
    if (want && locKey(want) === locKey(L)) days[d] = Object.assign(res[i][d], { loc: L.name });
  }));
  S.wx = { at: Date.now(), days, sig }; save(); return true;
}
// modelli gratuiti ad alta risoluzione per il mix (Open-Meteo). Chi non copre il punto o non risponde viene ignorato.
const WX_MODELS = [
  { id: 'italia_meteo_arpae_icon_2i', name: 'ICON-2I Italia (2 km)' },
  { id: 'meteoswiss_icon_ch1', name: 'MeteoSwiss ICON-CH1 (1 km)' },
  { id: 'meteoswiss_icon_ch2', name: 'MeteoSwiss ICON-CH2 (2 km)' },
  { id: 'dwd_icon_d2', name: 'DWD ICON-D2 (2 km)' },
  { id: 'ecmwf_ifs', name: 'ECMWF IFS (9 km)' }
];
const median = a => { const v = a.filter(x => x != null && isFinite(x)).sort((x, y) => x - y); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
// codice meteo dalla nuvolosità (quando non piove e non c'è nebbia)
const cloudCode = c => c == null ? null : c <= 10 ? 0 : c <= 35 ? 1 : c <= 70 ? 2 : 3;
function wxMix(j, list) {
  const H = j.hourly; if (!H || !H.time) return;
  const ok = list.filter(x => x && x.hourly && x.hourly.time && x.hourly.temperature_2m && x.hourly.temperature_2m.some(v => v != null));
  if (!ok.length) return;
  const idx = ok.map(x => { const o = {}; x.hourly.time.forEach((t, i) => o[t] = i); return o; });
  const val = (k, t) => ok.map((x, n) => { const i = idx[n][t]; return i == null || !x.hourly[k] ? null : x.hourly[k][i]; });
  H.time.forEach((t, i) => {
    // membri: i modelli ad alta risoluzione più il modello automatico
    const base = {}; ['temperature_2m', 'dew_point_2m', 'precipitation', 'wind_speed_10m', 'wind_gusts_10m', 'cloud_cover', 'weather_code'].forEach(k => base[k] = H[k] ? H[k][i] : null);
    const col = k => val(k, t).concat([base[k]]);   // valori originali del modello automatico, prima di sovrascriverli
    ['temperature_2m', 'dew_point_2m', 'precipitation', 'wind_speed_10m', 'wind_gusts_10m', 'cloud_cover'].forEach(k => {
      if (!H[k]) H[k] = H.time.map(() => null); const m = median(col(k)); if (m != null) H[k][i] = Math.round(m * 10) / 10; });
    const codes = col('weather_code').filter(c => c != null);
    if (!codes.length) return;
    const wet = codes.filter(c => c >= 51), fog = codes.filter(c => c === 45 || c === 48);
    if (wet.length * 2 > codes.length) {                 // la maggioranza dà precipitazioni: il codice più frequente tra quelli
      const f = {}; wet.forEach(c => f[c] = (f[c] || 0) + 1); H.weather_code[i] = +Object.keys(f).sort((a, b) => f[b] - f[a] || b - a)[0];
    } else if (fog.length * 2 > codes.length) H.weather_code[i] = 45;
    else { const cc = cloudCode(H.cloud_cover[i]); if (cc != null) H.weather_code[i] = cc; }
    // probabilità di pioggia: media tra il modello automatico e la quota di modelli con almeno 0,2 mm
    // ogni modello ad alta risoluzione vota sì/no (almeno 0,2 mm), il modello automatico vota con la sua probabilità
    const mmHi = val('precipitation', t).filter(v => v != null);
    if (mmHi.length && H.precipitation_probability) {
      H.precipitation_probability[i] = Math.round(100 * (mmHi.filter(v => v >= 0.2).length + (H.precipitation_probability[i] || 0) / 100) / (mmHi.length + 1));
    }
  });
  // giornalieri ricalcolati dalle ore combinate
  const D = j.daily; D.time.forEach((d, n) => {
    const hs = []; H.time.forEach((t, i) => { if (t.slice(0, 10) === d) hs.push(i); }); if (!hs.length) return;
    const pick = k => hs.map(i => H[k][i]).filter(v => v != null);
    const tp = pick('temperature_2m'); if (tp.length) { D.temperature_2m_max[n] = Math.max(...tp); D.temperature_2m_min[n] = Math.min(...tp); }
    D.precipitation_sum[n] = Math.round(pick('precipitation').reduce((x, y) => x + y, 0) * 10) / 10;
    const ws = pick('wind_speed_10m'); if (ws.length) D.wind_speed_10m_max[n] = Math.max(...ws);
    D.precipitation_probability_max[n] = Math.max(0, ...pick('precipitation_probability'));
    // tempo del giorno: ore 8-17; se piove in almeno 2 ore, il codice di pioggia più frequente, se no la nuvolosità mediana
    const day = hs.filter(i => { const h = +H.time[i].slice(11, 13); return h >= 8 && h <= 17; });
    const wetH = day.map(i => H.weather_code[i]).filter(c => c >= 51);
    if (wetH.length >= 2) { const f = {}; wetH.forEach(c => f[c] = (f[c] || 0) + 1); D.weather_code[n] = +Object.keys(f).sort((a, b) => f[b] - f[a] || b - a)[0]; }
    else if (day.filter(i => H.weather_code[i] === 45).length >= 5) D.weather_code[n] = 45;
    else { const cc = cloudCode(median(day.map(i => H.cloud_cover[i]))); if (cc != null) D.weather_code[n] = cc; }
  });
  j.mix = ok.map(x => x._m);
}
async function fetchFor(L) {
  const u = 'https://api.open-meteo.com/v1/forecast?latitude=' + L.lat + '&longitude=' + L.lon +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,sunrise,sunset&hourly=precipitation_probability,temperature_2m,dew_point_2m,precipitation,wind_speed_10m,wind_gusts_10m,weather_code,cloud_cover&timezone=auto&forecast_days=3';
  try {
    const r = await fetch(u); if (!r.ok) throw 0; const j = await r.json(); const days = {};
    // Mix di modelli: oltre al modello automatico di Open-Meteo, i modelli ad alta risoluzione gratuiti che coprono la zona.
    // Una richiesta per modello (se un modello non risponde o non copre il punto, dà valori vuoti e non conta).
    // Per ogni ora: mediana di temperatura, rugiada, pioggia in mm, vento, raffiche e nuvolosità; tempo (pioggia/neve/nebbia/cielo)
    // dalla maggioranza; probabilità di pioggia = voto dei modelli (pioggia sì/no) insieme alla probabilità del modello automatico.
    try { wxMix(j, await Promise.all(WX_MODELS.map(m => fetch('https://api.open-meteo.com/v1/forecast?latitude=' + L.lat + '&longitude=' + L.lon + '&models=' + m.id +
      '&hourly=temperature_2m,dew_point_2m,precipitation,wind_speed_10m,wind_gusts_10m,weather_code,cloud_cover&timezone=auto&forecast_days=3')
      .then(r => r.ok ? r.json() : null).then(x => x && Object.assign(x, { _m: m.name })).catch(() => null)))); } catch (e) { /* resta il modello automatico */ }
    j.daily.time.forEach((d, i) => days[d] = { code: j.daily.weather_code[i], tmax: j.daily.temperature_2m_max[i], tmin: j.daily.temperature_2m_min[i],
      rain: j.daily.precipitation_probability_max[i] || 0, mm: j.daily.precipitation_sum[i] || 0, wind: j.daily.wind_speed_10m_max[i] || 0,
      sunrise: j.daily.sunrise ? j.daily.sunrise[i] : null, sunset: j.daily.sunset ? j.daily.sunset[i] : null, mix: j.mix || [] });
    // finestra di 3 ore più asciutta tra le 7 e le 19
    if (j.hourly && j.hourly.time) Object.keys(days).forEach(d => {
      const pr = [], tp = [], dp = []; j.hourly.time.forEach((h, i) => { if (h.slice(0, 10) === d) { const hh = +h.slice(11, 13); pr[hh] = j.hourly.precipitation_probability[i] || 0; if (j.hourly.temperature_2m) tp[hh] = Math.round(j.hourly.temperature_2m[i]); if (j.hourly.dew_point_2m && j.hourly.dew_point_2m[i] != null) dp[hh] = Math.round(j.hourly.dew_point_2m[i]); } });
      if (dp.length) days[d].hd = Array.from({ length: 24 }, (_, h) => dp[h] == null ? null : dp[h]);
      // per la schermata meteo: pioggia in mm, vento, raffiche e tempo ora per ora
      const hv = k => { const a = []; j.hourly.time.forEach((h, i) => { if (h.slice(0, 10) === d && j.hourly[k]) a[+h.slice(11, 13)] = j.hourly[k][i]; }); return Array.from({ length: 24 }, (_, h) => a[h] == null ? null : +a[h]); };
      days[d].hm = hv('precipitation'); days[d].hw = hv('wind_speed_10m'); days[d].hg = hv('wind_gusts_10m'); days[d].hc = hv('weather_code');
      days[d].hp = Array.from({ length: 24 }, (_, h) => pr[h] || 0); if (tp.length) days[d].ht = Array.from({ length: 24 }, (_, h) => tp[h] == null ? null : tp[h]);
      let best = null;
      for (let h = 7; h <= 16; h++) { const v = Math.max(pr[h] || 0, pr[h + 1] || 0, pr[h + 2] || 0); if (best == null || v < best.v) best = { h, v }; }
      if (best) days[d].win = best;
    });
    // pollini (CAMS Europa via Open-Meteo): media giornaliera per tipo, in granuli/m³
    try {
      const pr = await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + L.lat + '&longitude=' + L.lon + '&hourly=' + POL_KEYS.map(k => k + '_pollen').join(',') + '&timezone=auto&forecast_days=3');
      if (!pr.ok) throw 0; const pj = await pr.json();
      Object.keys(days).forEach(d => {
        const pol = {}; let any = false;
        POL_KEYS.forEach(k => {
          const arr = (pj.hourly && pj.hourly[k + '_pollen']) || [], v = [];
          pj.hourly.time.forEach((h, i) => { if (h.slice(0, 10) === d && arr[i] != null && !isNaN(arr[i])) v.push(+arr[i]); });
          pol[k] = v.length ? { avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10, max: Math.round(Math.max(...v) * 10) / 10 } : null;
          if (pol[k]) any = true;
        });
        days[d].pol = any ? pol : null;
      });
    } catch (e) { Object.keys(days).forEach(d => { days[d].pol = null; days[d].polErr = true; }); }
    return days;
  } catch (e) { return null; }
}
function locate() {
  if (!navigator.geolocation) { toast('Posizione non disponibile'); return; }
  toast('Cerco la tua posizione…');
  navigator.geolocation.getCurrentPosition(async p => {
    S.loc = { lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3), name: 'Posizione attuale' };
    save(); await fetchWeather(true); refreshToday(!(S.plans[today()] || {}).lightUsed); render();
  }, () => toast('Permesso posizione negato: cerca la località nel Profilo'), { timeout: 10000, maximumAge: 3600e3 });
}
async function searchPlace(q) {
  const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=it&name=' + encodeURIComponent(q));
  const j = await r.json(); return (j.results || []).map(x => ({ lat: +x.latitude.toFixed(3), lon: +x.longitude.toFixed(3), name: x.name + (x.admin2 ? ' (' + x.admin2 + ')' : x.admin1 ? ' (' + x.admin1 + ')' : '') }));
}

/* ------------------------------------------------------------------ */
/* Intervals.icu                                                       */
/* ------------------------------------------------------------------ */
const icuOn = () => !!(S.icu.key && S.icu.ok);
async function icu(path, method, body) {
  const r = await fetch(ICU + encodeURIComponent(S.icu.athlete || '0') + path, {
    method: method || 'GET',
    headers: Object.assign({ Authorization: 'Basic ' + btoa('API_KEY:' + S.icu.key.trim()) }, body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined
  });
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function icuConnect() {
  try {
    const a = await icu('');
    S.icu.ok = true; S.icu.name = a && (a.name || a.firstname) || ''; save();
    toast('Collegato a Intervals.icu' + (S.icu.name ? ': ciao ' + S.icu.name.split(' ')[0] + '!' : ''));
    await icuSync(true); return true;
  } catch (e) {
    S.icu.ok = false; save();
    toast(e.status === 401 || e.status === 403 ? 'Chiave API non valida' : 'Intervals.icu non raggiungibile');
    return false;
  }
}
// FTP, peso, FC di soglia e passo di soglia dalle impostazioni di Intervals.icu
async function icuProfile() {
  const a = await icu(''); if (!a) return [];
  const ss = a.sportSettings || [];
  const has = (s, t) => (s.types || []).includes(t);
  const ride = ss.find(s => has(s, 'Ride')) || ss.find(s => has(s, 'VirtualRide') || has(s, 'MountainBikeRide') || has(s, 'GravelRide'));
  const run = ss.find(s => has(s, 'Run'));
  S.icu.rideSS = ride && ride.id != null ? ride.id : null;   // per scrivere l'FTP dopo un test
  const P = S.profile, got = {}, changed = [];
  const ftp = ride && +(ride.ftp || 0); if (ftp >= 80 && ftp <= 600) got.ftp = Math.round(ftp);
  // FC di soglia separate: bici (impostazioni Ride) e corsa (impostazioni Run); senza quella della bici si usa quella della corsa
  const lthrR = run && +(run.lthr || run.fthr || 0), lthr = ride && +(ride.lthr || ride.fthr || 0) || lthrR;
  if (lthr >= 100 && lthr <= 220) got.lthr = Math.round(lthr);
  if (lthrR >= 100 && lthrR <= 220) got.lthrRun = Math.round(lthrR);
  const w = +(a.icu_weight || a.weight || 0); S.icu.setW = w >= 35 && w <= 150 ? Math.round(w * 10) / 10 : null;  // usato se non c'è un peso giornaliero
  let tp = run && +(run.threshold_pace || 0);
  if (tp) { const sec = tp > 1.5 && tp < 8 ? 1000 / tp : tp >= 150 && tp <= 600 ? tp : 0; if (sec) got.thrPace = Math.round(sec); }
  const lab = { ftp: v => 'FTP ' + v + ' W', lthr: v => 'FC di soglia bici ' + v + ' bpm', lthrRun: v => 'FC di soglia corsa ' + v + ' bpm', weight: v => 'peso ' + String(v).replace('.', ',') + ' kg', thrPace: v => 'passo di soglia ' + Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') };
  Object.keys(got).forEach(k => { if (P[k] !== got[k]) { if (k === 'ftp' && S.icu.prof && S.icu.prof.includes('ftp')) P.lastTest = today(); P[k] = got[k]; changed.push(lab[k](got[k])); } });
  S.icu.prof = Object.keys(got).filter(k => k !== 'weight');
  return changed;
}
async function icuSync(quiet) {
  if (!icuOn() || busy.sync) return;
  busy.sync = true; if (!quiet) render();
  const t = today(), from = E.addDays(t, -60);
  try {
    let changed = [];
    try { changed = await icuProfile(); } catch (e) { if (e.status === 401 || e.status === 403) throw e; }
    const well = await icu('/wellness?oldest=' + from + '&newest=' + t);
    // peso: l'ultimo dato giornaliero (quello che arriva da Garmin) vince sul valore delle impostazioni
    const lw = (well || []).filter(w => w.weight >= 35 && w.weight <= 150).map(w => [w.id, +w.weight]).sort().pop();
    const v = lw ? Math.round(lw[1] * 10) / 10 : S.icu.setW;
    if (v) {
      if (!(S.icu.prof || []).includes('weight')) S.icu.prof = [...(S.icu.prof || []), 'weight'];
      if (S.profile.weight !== v) { S.profile.weight = v; changed = changed.filter(x => !x.startsWith('peso')).concat('peso ' + String(v).replace('.', ',') + ' kg'); }
    }
    const changedMsg = changed.length ? 'Aggiornato da Intervals.icu: ' + changed.join(', ') : null;
    if (changedMsg && quiet) toast(changedMsg);
    const has = w => ['hrv', 'restingHR', 'sleepScore', 'sleepSecs', 'readiness'].filter(k => w[k] != null && w[k] !== 0);
    const withData = (well || []).filter(w => has(w).length);
    const lastW = withData.map(w => w.id).sort().pop() || null;
    const todayW = (well || []).find(w => w.id === t);
    S.icu.diag = { days: withData.length, first: withData.map(w => w.id).sort()[0] || null, last: lastW, today: todayW ? has(todayW) : [], err: null };
    (well || []).forEach(w => {
      const d = w.id; if (!d) return;
      const c = S.checkins[d] || (S.checkins[d] = {}); c.src = c.src || {};
      const put = (k, v) => { if (v == null || v === '' || isNaN(v)) return; if (c[k] == null || c[k] === '' || c.src[k] === 'icu') { c[k] = Math.round(v * 10) / 10; c.src[k] = 'icu'; } };
      put('hrv', w.hrv); put('rhr', w.restingHR); put('sleep', w.sleepScore);
      if (w.sleepSecs) put('sleepH', w.sleepSecs / 3600);
      if (w.readiness) put('garmin', w.readiness);
      if (w.ctl != null && w.atl != null) { c.tsb = Math.round(w.ctl - w.atl); c.src.tsb = 'icu'; (S.fit || (S.fit = {}))[d] = [Math.round(w.ctl * 10) / 10, Math.round(w.atl * 10) / 10]; }
      if (!Object.keys(c).some(k => k !== 'src')) delete S.checkins[d];
    });
    // newest = domani: così le attività di oggi arrivano sempre, anche se Intervals tratta la data come inizio giornata
    const acts = await icu('/activities?oldest=' + E.addDays(t, -42) + '&newest=' + E.addDays(t, 1));
    const byDay = {};
    (acts || []).forEach(a => {
      const d = (a.start_date_local || '').slice(0, 10); if (!d || d > t) return;
      const rpe = +(a.icu_rpe || a.perceived_exertion || 0), feel = +(a.feel || 0);
      const t0 = Date.parse(a.start_date_local || '') || 0, mv = a.moving_time || a.elapsed_time || 0;
      // doppione (stessa uscita registrata da Fenix e da MyWhoosh): stesso giorno, partenza entro 15 minuti
      const list = byDay[d] = byDay[d] || [];
      const dup = list.find(x => Math.abs(x.t0 - t0) <= 15 * 60e3);
      if (dup) {
        const score = o => (o.watts ? 2 : 0) + (o.hr ? 1 : 0);
        const cand = { watts: !!(a.icu_average_watts || a.average_watts), hr: !!a.average_heartrate };
        if (score(cand) <= score(dup)) return;   // si tiene la registrazione più completa
        list.splice(list.indexOf(dup), 1);
      }
      list.push(Object.assign({ id: a.id != null ? String(a.id) : null, t0, watts: !!(a.icu_average_watts || a.average_watts), hr: !!a.average_heartrate, sport: E.activitySport(a.type), level: E.activityLevel(a, S.profile), name: a.name || a.type,
        min: Math.round((a.moving_time || a.elapsed_time || 0) / 60), load: a.icu_training_load || 0,
        rpe: rpe >= 1 && rpe <= 10 ? rpe : null, feel: feel >= 1 && feel <= 5 ? feel : null },
        // per i confronti (stessa seduta, stesso percorso) e per watt/FC della corsa: watt e FC medi (fascia HRM 600), km, dislivello, velocità, punto di partenza se c'è
        actMetrics(a)));
    });
    for (let d = E.addDays(t, -42); d <= t; d = E.addDays(d, 1)) { if (byDay[d]) S.activities[d] = byDay[d]; else delete S.activities[d]; }
    // storico: le sedute SMG inviate restano nel calendario di Intervals, così il diario si ricostruisce anche dopo un cambio di telefono
    try { await icuRebuild(E.addDays(t, -60), E.addDays(t, -1), byDay); } catch (e) {}
    Object.keys(byDay).forEach(d => {
      const p = S.plans[d];
      if (p && !p.rest && (p.status === 'planned' || (p.status === 'skipped' && d === t)) && byDay[d].some(a => E.matchesPlan(a, p))) { p.status = 'done'; p.via = 'icu'; delete p.altExtra; }
    });
    S.icu.last = Date.now(); save();
    refreshToday(false);
    setTimeout(stagesBatteryCheck, 1500);
    traceSoon(3000);
    if (!quiet) toast(changedMsg || 'Dati aggiornati da Intervals.icu');
  } catch (e) {
    S.icu.diag = Object.assign({}, S.icu.diag, { err: e.status ? 'errore ' + e.status : 'rete non raggiungibile' }); save();
    if (!quiet) toast(e.status === 401 || e.status === 403 ? 'Chiave API non valida' : 'Sincronizzazione non riuscita');
  }
  busy.sync = false; render();
  testAutoCheck();
}
const ICU_SPORT = { VirtualRide: 'indoor', MountainBikeRide: 'mtb', GravelRide: 'mtb', Ride: 'road', Run: 'run' };
async function icuRebuild(from, to, byDay) {
  const evs = await icu('/events?oldest=' + from + '&newest=' + to + '&category=WORKOUT');
  let n = 0;
  (evs || []).forEach(ev => {
    const id = ev.external_id || ''; if (!id.startsWith('smg-')) return;
    const d = id.slice(4, 14); if (S.plans[d] || d >= today()) return;
    const name = (ev.name || '').replace(/^SMG · /, '');
    const tid = Object.keys(E.TEMPLATES).find(k => E.TEMPLATES[k].name === name); if (!tid) return;
    const tp = E.TEMPLATES[tid];
    let sport = ev.indoor ? 'indoor' : ICU_SPORT[ev.type] || tp.sports[0];
    if (!tp.sports.includes(sport)) sport = tp.sports[0];
    const secs = +(ev.moving_time || (ev.workout_doc && ev.workout_doc.duration) || 0);
    const dur = secs ? Math.round(secs / 300) * 5 : tp.dur[0];
    const pd = { tid, sport, dur: Math.max(tp.dur[0], dur) };
    const done = (byDay[d] || S.activities[d] || []).some(a => E.matchesPlan(a, pd));
    S.plans[d] = { date: d, tid, sport, level: tp.level, dur: Math.max(tp.dur[0], dur), status: done ? 'done' : 'planned', via: done ? 'icu' : undefined,
      pushed: true, rebuilt: true, v: ENGINE_V, opts: {}, reasons: ['Ricostruita da Intervals.icu'] };
    n++;
  });
  if (n) save();
  return n;
}
async function icuPush(p, quiet) {
  if (!icuOn() || !p || p.rest) return;
  busy.push = true; if (!quiet) render();
  try {
    await icu('/events/bulk?upsert=true', 'POST', [E.icuEvent(p, S.profile)]);
    p.pushed = true; p.pushedSig = sig(p); save();
    if (!quiet) toast('Inviata: sincronizza Garmin Connect e MyWhoosh');
  } catch (e) { if (!quiet) toast('Invio non riuscito (' + (e.status || 'rete') + ')'); }
  busy.push = false; render();
}
async function icuDelete(date) {
  if (!icuOn()) return;
  try { await icu('/events/bulk-delete', 'PUT', [{ external_id: 'smg-' + date }]); } catch (e) {}
}
const sig = p => [p.tid, p.sport, p.dur, p.challenge].join('|');

/* ------------------------------------------------------------------ */
/* Piano del giorno                                                    */
/* ------------------------------------------------------------------ */
function planFor(d, forceRegen) {
  const old = S.plans[d];
  const rd = E.readiness(S.checkins, d); const light = rd ? rd.light : null;
  if (old && (old.status === 'done' || old.status === 'skipped')) return old;
  if (old && !forceRegen) {
    if (old.lightUsed) {                       // confermata col check-in: resta questa
      old.newLight = light && light !== old.lightUsed ? light : null;   // segnala se i dati arrivati dopo cambiano il semaforo
      return old;
    }
    if (old.lightUsed === light) return old;   // provvisoria e ancora senza check-in
  }
  const opts = old && old.opts || {};
  const wx = wxFor(d);
  const np = E.propose(S, d, Object.assign({}, opts, { weather: wx }));
  Object.assign(np, { opts, lightUsed: light, newLight: null, illUsed: (S.checkins[d] || {}).ill || null, status: 'planned', v: ENGINE_V, wxUsed: !!wx,
    pushed: old ? !!old.pushed : false, pushedSig: old ? old.pushedSig : null });
  S.plans[d] = np; save();
  return np;
}
// rigenera la seduta di oggi (se non ancora fatta) e la reinvia se era già su Intervals
function refreshToday(force) {
  const d = today(); const before = S.plans[d];
  const p = planFor(d, force);
  if (p === before) return p;
  syncPushState(p);
  return p;
}
function syncPushState(p) {
  if (!icuOn()) return;
  if (p.free) { if (p.pushed) { p.pushed = false; save(); icuDelete(p.date); } return; }
  if (p.rest) { if (p.pushed) { p.pushed = false; save(); icuDelete(p.date); } return; }
  if (p.status !== 'planned') return;
  if ((p.pushed && p.pushedSig !== sig(p)) || (S.icu.auto && !p.pushed && p.lightUsed)) icuPush(p, true);
}
function setOpts(fn) {
  const d = today(); const p = S.plans[d]; if (!p) return;
  p.opts = Object.assign({}, p.opts); fn(p.opts, p); save();
  const np = planFor(d, true); syncPushState(np); render();
}

/* ------------------------------------------------------------------ */
/* Componenti                                                          */
/* ------------------------------------------------------------------ */
function chartSVG(sections) {
  const bars = E.profileBars(sections); const tot = bars.reduce((a, b) => a + b.d, 0) || 1;
  const W = 600, H = 96; let x = 0, out = ''; const top = Math.max(3.5, ...bars.map(b => b.lvl));
  bars.forEach(b => {
    const w = b.d / tot * W; const h = Math.max(6, b.lvl / top * (H - 6));
    out += '<rect x="' + (x + 0.4).toFixed(1) + '" y="' + (H - h).toFixed(1) + '" width="' + Math.max(0.8, w - 0.8).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="' + Math.min(3, w / 3).toFixed(1) + '" fill="' + ZC[b.z] + '"/>';
    x += w;
  });
  return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="width:100%;height:84px">' + out + '</svg>';
}
function dots(level) { let s = '<div class="dots">'; for (let i = 1; i <= 5; i++) s += '<i' + (i <= level ? ' style="background:' + (level >= 4 ? 'var(--hard)' : level === 3 ? 'var(--yellow)' : 'var(--lime)') + '"' : '') + '></i>'; return s + '</div>'; }

function stepsHTML(sections, sport) {
  const P = S.profile; let h = '';
  sections.forEach(s => {
    h += '<div class="sec"><div class="sh">' + esc(s.title) + (s.rep > 1 ? '<span class="rep">×' + s.rep + '</span>' : '') + '</div>';
    s.steps.forEach(x => {
      const Z = E.ZONES[x.z];
      const sub = x.cad && E.SPORTS[sport].target === 'power' ? x.cad[0] + '–' + x.cad[1] + ' rpm' : 'RPE ' + Z.rpe;
      h += '<div class="stp" style="box-shadow:inset 4px 0 0 ' + ZC[x.z] + '"><div class="t">' + fmtStep(x.d) + '</div><div class="n">' + esc(x.txt || Z.name) + '<small>' + esc(Z.name) + '</small></div>' +
           '<div class="g">' + esc(E.targetText(x.z, sport, P)) + '<small>' + esc(sub) + '</small></div></div>';
    });
    h += '</div>';
  });
  return h;
}

function focusHTML(t) {
  const f = E.FOCUS_INFO[t.focus]; if (!f || t.focus === 'test') return '';
  return '<div class="focus"><span class="tag">' + esc(f[0]) + '</span><span>' + esc(f[1]) + '</span></div>';
}
/* Registro delle scelte: quando cambi una proposta (cosa scarti, cosa scegli). Finisce nel backup per capire cosa annoia davvero. */
function logChoice(act, p, extra) {
  if (!p) return;
  const L = S.choices || (S.choices = []);
  L.push(Object.assign({ d: p.date, t: (n => E.ymd(n) + 'T' + String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'))(new Date()), act, tid: p.tid, sport: p.sport, level: p.level, dur: p.dur, light: p.lightUsed || null, picked: !!(p.opts && p.opts.picked) }, extra || {}));
  if (L.length > 1500) L.splice(0, L.length - 1500);
  save();
}
// "Alternative": 3 sedute dello stesso livello tra cui scegliere
function openAltSheet(d, seed, inPlace) {
  const p = S.plans[d]; if (!p) return;
  const alts = E.alternatives(S, d, p, Object.assign({}, p.opts, { weather: wxFor(d) }), seed);
  const cur = E.TEMPLATES[p.tid];
  const card = (a, i) => {
    const t = E.TEMPLATES[a.tid], secs = E.build(a, S.profile), stt = E.stats(secs, a.sport, S.profile), f = E.FOCUS_INFO[t.focus] || ['', ''];
    return '<div class="alt"><div class="meta">' + sportIcon(a.sport) + '<div><b>' + esc(t.name) + '</b><small>' + E.SPORTS[a.sport].name + ' · ' + fmtMin(stt.min) + ' · carico ' + stt.tss + (a.easier ? ' · un gradino più facile' : '') + '</small></div></div>' +
      chartSVG(secs) + '<div class="focus"><span class="tag">' + esc(f[0]) + '</span><span>' + esc(f[1]) + '</span></div>' +
      '<p class="mut" style="font-size:13px;margin:6px 2px 8px">' + esc(t.desc) + '</p><button class="btn hot sm full" data-alt="' + i + '">' + ico('check') + 'Scelgo questa</button></div>';
  };
  logChoice('alt_open', p, { round: seed || 0, shown: alts.map(a => a.tid + '/' + a.sport) });
  const put = (html, bind) => { if (inPlace && sheetOpen()) { $('#sheetBody').innerHTML = html; $('.sheet .pane').scrollTop = 0; bind(); } else openSheet(html, bind); };
  put('<div class="guide"><h2>Alternative</h2><p class="intro">Stesso livello di oggi (' + E.LEVELS[p.level].toLowerCase() + '), quindi stesso stimolo e stesse regole di recupero, ma un allenamento diverso. Prima quelle che non fai da un po\'. Ora hai: <b>' + esc(cur.name) + '</b>.</p>' +
    (alts.length ? alts.map(card).join('') : '<p class="intro">Oggi non ci sono alternative a questo livello con gli sport attivi.</p>') +
    '<div class="row" style="margin-top:10px"><button class="btn" id="altMore">' + ico('dice') + 'Altre 3</button><button class="btn" id="altKeep">Tengo la mia</button></div></div>', () => {
      document.querySelectorAll('[data-alt]').forEach(b => b.onclick = () => {
        const a = alts[+b.dataset.alt];
        logChoice('alt_pick', p, { round: seed || 0, to: a.tid, toSport: a.sport, shown: alts.map(x => x.tid + '/' + x.sport) });
        closeSheet();
        setOpts(o => { o.forceSport = a.sport; o.forceTid = a.tid; o.picked = true; o.exclude = []; });
        toast(E.TEMPLATES[a.tid].name + ': è la seduta di oggi');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      document.getElementById('altMore').onclick = () => openAltSheet(d, (seed || 0) + 1, true);
      document.getElementById('altKeep').onclick = () => { logChoice('alt_keep', p, { round: seed || 0 }); closeSheet(); };
    });
}
function workoutHTML(p, ro) {
  const t = E.TEMPLATES[p.tid]; const sections = E.build(p, S.profile); const st = E.stats(sections, p.sport, S.profile);
  const sp = E.SPORTS[p.sport]; const col = SC[p.sport];
  const key = E.isKey(p);
  let h = '<div class="card wo' + (key ? ' key' : '') + '"><div class="glow" style="background:radial-gradient(120% 100% at 0% 0%,' + col + ',transparent 70%)"></div><div class="top">' +
    '<div class="meta">' + sportIcon(p.sport) + '<div><b>' + sp.name + '</b><small>' + sp.sub + '</small></div>' +
    '<div class="lvl">' + dots(p.level) + '<small>' + E.LEVELS[p.level] + '</small></div></div>' +
    (key ? '<div class="keytag">' + ico('key') + 'Seduta chiave</div>' : '') +
    '<h2>' + esc(p.freeName || t.name) + '</h2>' +
    '<div class="big"><div><strong class="num">' + fmtMin(st.min) + '</strong>durata</div><div><strong class="num">' + st.tss + '</strong>carico stimato</div>' +
    (p.deload ? '<div><span class="tag">Scarico</span></div>' : '') + '</div>' + chartSVG(sections) + '</div><div class="body">' +
    '<p class="desc">' + esc(t.desc) + '</p>' + focusHTML(t) +
    (key && p.status !== 'done' ? '<div class="keynote">' + ico('key') + '<span>È una delle sedute che fanno crescere la forma: se il tempo è poco, accorcia il fondo degli altri giorni, non questa. Se il semaforo è rosso o stai male, invece, si salta senza rimorsi.</span></div>' : '');
  if (p.challenge) h += '<div class="challenge">' + ico('flag') + '<div><b>Sfida del giorno</b><span>' + esc(p.challenge) + '</span></div></div>';
  if (t.test && p.status !== 'done') { const G = testGuess();
    h += '<div class="challenge" style="background:rgba(45,180,242,.07);border-color:rgba(45,180,242,.4)">' + ico('flag') + '<div style="flex:1"><b style="color:var(--hot2)">Oggi c\'è il test FTP</b><span>' +
      (p.sport === 'indoor' ? 'Fenix e MyWhoosh avviati insieme. ERG acceso nel riscaldamento, spento solo nei 20 minuti. Fanno fede i watt degli Stages sul Fenix.' : 'Bici da strada con gli Stages, su una salita regolare o un rettilineo senza incroci.') +
      ' Obiettivo: circa <strong style="color:var(--text)">' + Math.round(G / 0.95) + ' W</strong> di media nei 20 minuti.</span>' +
      (ro ? '' : '<button class="btn hot sm full" id="aTestHow" style="margin-top:8px">' + ico('flag') + 'Istruzioni passo passo</button>') + '</div></div>'; }
  if (p.sport !== 'walk' && (st.min >= 90 && p.sport !== 'run' || st.min >= 75 && p.sport === 'run')) h += fuelHTML(st.min, p.sport, wxFor(p.date));
  if (!ro && p.reasons && p.reasons.length) h += '<div class="reasons">' + p.reasons.map(r => '<span class="pill">' + esc(r) + '</span>').join('') + '</div>';
  if (!p.free) h += '<details class="steps"' + (ro ? ' open' : '') + '><summary>Dettaglio della seduta ' + ico('chev') + '</summary>' + stepsHTML(sections, p.sport) + '</details>';

  if (!ro && p.free && p.status === 'planned') {
    const rd0 = E.readiness(S.checkins, p.date);
    if (rd0 && rd0.light === 'red' && p.level >= 3) h += '<div class="challenge" style="background:rgba(255,79,94,.08);border-color:rgba(255,79,94,.45)">' + ico('flag') + '<div><b style="color:var(--red)">Semaforo rosso</b><span>Goditi la compagnia, ma oggi lascia andare gli altri sulle salite.</span></div></div>';
    h += '<div class="actions"><button class="btn" id="aFriends">' + ico('dice') + 'Cambia uscita</button><button class="btn" id="aFreeUndo">' + ico('undo') + 'Proposta SMG</button>' +
      '<button class="btn hot wide" id="aDone">' + ico('check') + 'Fatta! Sudato e goduto</button></div>' +
      '<div class="src" style="margin:12px 0 0;color:var(--t2)">' + ico('link') + 'Nessun allenamento strutturato su Fenix, Edge e MyWhoosh: registra l\'uscita come sempre.</div>';
  } else if (!ro) {
    if (p.status === 'planned') {
      const dayCfg = E.dayCfg(S, p.date);
      const maxD = Math.min(p.opts && p.opts.extra ? 60 : (dayCfg.max || 75), p.sport === 'indoor' ? E.indoorCap(S.profile, p.dayLong) : 999);
      const sports = ['indoor', 'mtb', 'road', 'run'].filter(s => E.profileFor(S, p.date).sports[s]);
      const fs = p.opts && p.opts.forceSport, fd = p.opts && p.opts.forceDur;
      h += '<div class="ctl"><div class="lab">Sport</div><div class="chips"><button class="chip' + (!fs ? ' on' : '') + '" data-sport="">Automatico</button>' +
        sports.map(s => '<button class="chip' + (fs === s ? ' on' : '') + '" data-sport="' + s + '">' + E.SPORTS[s].name + '</button>').join('') + '</div>' +
        '<div class="lab">Tempo a disposizione</div><div class="chips"><button class="chip' + (!fd ? ' on' : '') + '" data-dur="">Automatico</button>' +
        [30, 45, 60, 75, 90, 105, 120, 150].filter(m => m <= maxD).map(m => '<button class="chip' + (fd === m ? ' on' : '') + '" data-dur="' + m + '">' + fmtMin(m) + '</button>').join('') + '</div></div>';
      const iv = p.sport !== 'indoor' && p.sport !== 'run' && E.profileFor(S, p.date).sports.indoor ? E.indoorVersion(p, S.profile, S) : null;
      h += '<div class="actions">' +
        (iv ? '<button class="btn wide" id="aIndoor"><span style="color:var(--indoor);display:flex">' + ico('indoor') + '</span>' + 'Falla sui rulli</button>' : '') +
        '<button class="btn" id="aReroll">' + ico('dice') + 'Alternative</button>' +
        (icuOn() ? '<button class="btn" id="aPush">' + (busy.push ? ico('sync', 'spin') : ico(p.pushed ? 'check' : 'send')) + (p.pushed ? 'Inviata' : 'Invia') + '</button>'
                 : '<button class="btn" id="aIcuHow">' + ico('link') + 'Invia…</button>') +
        '<button class="btn hot wide" id="aDone">' + ico('check') + 'Fatta! Sudato e goduto</button>' +
        '<button class="btn wide" id="aFriends"><span style="color:var(--hot2);display:flex">' + ico('user') + '</span>Decido io: amici, corsa o camminata</button>' +
        '<button class="btn ghost wide sm" id="aSkip">Oggi salto</button></div>';
      if (p.pushed) h += '<div class="src" style="margin:12px 0 0">' + ico('check') + 'Su Intervals.icu: arriva su Fenix, Edge e MyWhoosh alla prossima sincronizzazione</div>';
    } else {
      h += p.status === 'done'
        ? '<div class="done-banner">' + ico('check') + '<div><b>Fatta! Sudato e goduto.</b><span>' + (p.via === 'icu' ? 'Rilevata da Intervals.icu' : 'Segnata a mano') + '</span></div></div>' +
          (t.test ? (p.testRes ? '<div class="src" style="margin:10px 0 0">' + ico('check') + (p.testRes.kept ? 'Test: ' + p.testRes.w + ' W nei 20 minuti · FTP lasciata a ' + p.testRes.ftp + ' W' : 'Test registrato: FTP ' + p.testRes.ftp + ' W' + (p.testRes.lthr ? ' · FC di soglia ' + p.testRes.lthr + ' bpm' : '')) + '</div>'
                                : p.testAuto ? '<button class="btn hot full" id="aTestRes" style="margin-top:8px">' + ico('flag') + 'Test letto: ' + p.testAuto.w + ' W nei 20 minuti · aggiorno l\'FTP?</button>'
                                : '<button class="btn hot full" id="aTestRes" style="margin-top:8px">' + ico('flag') + (icuOn() ? 'Risultato del test (lo leggo da Intervals)' : 'Inserisci il risultato del test') + '</button>') : '')
        : '<div class="done-banner skip">' + ico('x') + '<div style="flex:1"><b>Seduta saltata</b><span>Nessun problema: le prossime sedute tengono conto che oggi non l\'hai fatta.</span></div></div>' +
          (p.altExtra ? '' : '<button class="btn sm full" id="aAlt" style="margin-top:8px">' + ico('strength') + 'Proponimi qualcosa di breve</button>');
      h += '<button class="btn ghost sm full" id="aUndo" style="margin-top:8px">' + ico('undo') + 'Annulla</button>';
    }
  }
  return h + '</div></div>';
}

// indicazioni di massima per bere e mangiare nelle uscite lunghe
function fuelHTML(min, sport, w) {
  const hot = w && w.tmax >= 25, cold = w && w.tmax != null && w.tmax < 8;
  const h = min / 60;
  const items = sport === 'run'
    ? ['Acqua: qualche sorso ogni 15–20 minuti, ' + (hot ? 'con sali minerali.' : 'oltre l\'ora porta una borraccina.'), 'Oltre i 75–90 minuti: un gel o qualche zucchero a metà.', 'Ultimo pasto vero 2–3 ore prima.']
    : ['Bere: circa una borraccia (500–750 ml) ogni ora' + (hot ? ', di più col caldo e con sali minerali.' : cold ? ': col freddo la sete si sente meno, bevi lo stesso.' : '.'),
       'Mangiare: 30–60 g di carboidrati all\'ora dalla prima mezz\'ora, per esempio una barretta o un gel ogni 40 minuti.',
       'Per ' + fmtMin(min) + ': circa ' + Math.max(1, Math.ceil(h)) + ' borracc' + (Math.ceil(h) > 1 ? 'e' : 'ia') + ' (anche riempiendo lungo il giro) e ' + Math.max(1, Math.round(h * 1.5)) + ' tra barrette e gel.',
       'Colazione 2–3 ore prima; al rientro carboidrati e proteine entro un\'ora.'];
  return '<div class="challenge" style="background:rgba(45,180,242,.07);border-color:rgba(45,180,242,.4)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--hot)"><path d="M8 2h8M9 2v3a4 4 0 0 1-1 2.6L7 9v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9l-1-1.4A4 4 0 0 1 15 5V2"/></svg><div><b style="color:var(--hot2)">Rifornimento</b><ul style="margin:4px 0 0;padding-left:16px;font-size:13.5px">' + items.map(x => '<li>' + x + '</li>').join('') + '</ul></div></div>';
}
function extraHTML(id, d) {
  const x = E.EXTRAS.find(e => e.id === id); if (!x) return '';
  const done = S.extraDone[d] === id;
  return '<div class="card extra"><h3>' + ico('strength') .replace('<svg', '<svg style="width:16px;height:16px;color:var(--strength)"') + 'Extra facoltativo · ' + x.kind + '<span class="sp"></span><span class="tag">' + x.min + "'</span></h3>" +
    '<b style="font-size:17px">' + esc(x.name) + '</b><details class="steps"><summary>Esercizi ' + ico('chev') + '</summary><ol>' +
    x.items.map(i => '<li><em class="nm">' + esc(i[0]) + '</em><span>' + esc(i[1]) + '</span>' + (i[2] ? '<small class="how">' + esc(i[2]) + '</small>' : '') + '</li>').join('') + '</ol></details>' +
    '<button class="btn sm ' + (done ? 'lime' : '') + '" id="aExtra" data-x="' + id + '" style="margin-top:10px">' + ico('check') + (done ? 'Fatto' : 'Segna come fatto') + '</button></div>';
}

// bozza del check-in: quando la schermata si ridisegna (es. arrivano i dati della notte) si tiene quello che hai già scelto o scritto
let ciDraft = null;
function grabCI() {
  if (!document.getElementById('ciGo')) return;
  const sel = document.querySelector('[data-feel].on'), ill = document.querySelector('[data-ill].on'), eve = document.querySelector('[data-eve].on'), pain = document.getElementById('ci_pain');
  const vals = {}; ['hrv', 'rhr', 'sleep', 'garmin'].forEach(k => { const el = document.getElementById('ci_' + k); if (el && el.dataset.typed) vals[k] = el.value; });
  const nt = document.getElementById('ci_note');
  ciDraft = { feel: sel ? +sel.dataset.feel : null, ill: ill ? ill.dataset.ill : null, eve: eve ? eve.dataset.eve : null, pain: pain ? pain.checked : null, note: nt ? nt.value : null, vals };
}
function checkinHTML(d) {
  const c0 = S.checkins[d] || {}; const src = c0.src || {}; const dr = d === today() && ciDraft;
  const c = dr ? Object.assign({}, c0, dr.feel != null ? { feel: dr.feel } : {}, dr.ill != null ? { ill: dr.ill || null } : {}, dr.eve != null ? { eve: dr.eve || null } : {}, dr.pain != null ? { pain: dr.pain } : {}, dr.note != null ? { note: dr.note } : {}, dr.vals) : c0;
  const f = (k, lab, unit, ph) => '<div class="field"><label>' + lab + '</label><div class="unit"><input inputmode="decimal" id="ci_' + k + '" value="' + (c[k] != null ? esc(c[k]) : '') + '" placeholder="' + ph + '"' + (dr && dr.vals && k in dr.vals ? ' data-typed="1"' : '') +
    (src[k] === 'icu' ? ' style="border-color:rgba(196,255,69,.5)"' : '') + '><span>' + unit + '</span></div></div>';
  const fromIcu = Object.values(src).includes('icu');
  const icuNote = icuOn() && !fromIcu && diagText() ? '<div class="src" style="color:var(--t2)">' + ico('link') + esc(diagText()) + '</div>' : '';
  const labels = ['A pezzi', 'Stanco', 'Normale', 'Bene', 'Al top'];
  return '<div class="card"><h3>Check-in del mattino<span class="sp"></span>' + (editCI ? '<button class="btn ghost sm" id="ciCancel" style="padding:0 4px">Chiudi</button>' : '') + '</h3>' +
    '<div class="feel">' + labels.map((l, i) => '<button data-feel="' + (i + 1) + '"' + (+c.feel === i + 1 ? ' class="on"' : '') + '>' + face(i + 1) + l + '</button>').join('') + '</div>' +
    (fromIcu ? '<div class="src">' + ico('link') + 'Valori dal Fenix via Intervals.icu</div>' : icuNote) +
    (nightWaiting() ? '<div class="src" style="color:var(--t2)">' + ico('sync', 'spin') + 'In attesa dei dati della notte: SMG ricontrolla Intervals ogni minuto finché l\'app è aperta</div>' : '') +
    '<div class="grid2">' + f('hrv', 'HRV notturna', 'ms', 'es. 62') + f('rhr', 'FC a riposo', 'bpm', 'es. 46') +
    f('sleep', 'Punteggio sonno', '/100', 'es. 78') + f('garmin', 'Training Readiness', '/100', 'facoltativo') + '</div>' +
    '<label class="check"><span class="switch"><input type="checkbox" id="ci_pain"' + (c.pain ? ' checked' : '') + '><i></i></span>Qualche dolore o acciacco oggi</label>' +
    (coachOn() ? '<div class="field" style="margin:0 0 14px"><label>Nota per il coach (facoltativa)</label><input id="ci_note" maxlength="200" value="' + esc(c.note || '') + '" placeholder="es. piede un po\' rigido ai primi passi" autocomplete="off"></div>' : '') +
    '<div class="ctl" style="margin:0 0 14px"><div class="lab">Ieri sera</div><div class="chips" style="flex-wrap:wrap">' +
    [['', 'Tranquilla'], ['late', 'A letto tardi'], ['party', 'Goliardica (alcol, poco sonno)']].map(([v, l]) => '<button class="chip' + ((c.eve || '') === v ? ' on' : '') + '" data-eve="' + v + '">' + l + '</button>').join('') + '</div></div>' +
    '<div class="ctl" style="margin:0 0 14px"><div class="lab">Malanno</div><div class="chips" style="flex-wrap:wrap">' +
    [['', 'No'], ['neck', 'Raffreddore, gola'], ['body', 'Febbre, dolori diffusi']].map(([v, l]) => '<button class="chip' + ((c.ill || '') === v ? ' on' : '') + '" data-ill="' + v + '">' + l + '</button>').join('') + '</div></div>' +
    '<button class="btn hot full" id="ciGo">Calcola il semaforo</button></div>';
}

const LCOL = { green: '#3BE889', yellow: '#FFA62B', red: '#FF4F5E' };
function trafficSVG(light) {
  const lamp = (cy, k) => {
    const on = k === light, c = LCOL[k];
    return '<circle cx="23" cy="' + cy + '" r="13" fill="' + c + '" opacity="' + (on ? 1 : .14) + '"' + (on ? ' style="filter:drop-shadow(0 0 7px ' + c + ')"' : '') + '/>' +
      (on ? '<circle cx="19" cy="' + (cy - 4) + '" r="3.5" fill="#fff" opacity=".45"/>' : '');
  };
  return '<svg class="tl" viewBox="0 0 46 112" role="img" aria-label="Semaforo ' + ({ green: 'verde', yellow: 'arancione', red: 'rosso' })[light] + '">' +
    '<rect x="2" y="2" width="42" height="108" rx="15" fill="#070C15" stroke="#22334D" stroke-width="2"/>' +
    lamp(23, 'red') + lamp(56, 'yellow') + lamp(89, 'green') + '</svg>';
}
// ultimi valori (14 giorni) per media personale e mini grafico
function series(key, d, n) { const out = []; for (let i = n - 1; i >= 0; i--) { const c = S.checkins[E.addDays(d, -i)]; out.push(c && c[key] != null && c[key] !== '' ? +c[key] : null); } return out; }
function avgPrev(key, d) { const v = series(key, E.addDays(d, -1), 14).filter(x => x != null); return v.length >= 3 ? v.reduce((a, b) => a + b, 0) / v.length : null; }
// andamento 7 giorni a tutta larghezza dentro il riquadro; ref = linea tratteggiata della tua media/norma
function spark(vals, color, ref, refLab) {
  const pts = vals.map((v, i) => [i, v]).filter(p => p[1] != null); if (pts.length < 2) return '';
  const ys = pts.map(p => p[1]).concat(ref != null ? [ref] : []);
  const lo = Math.min(...ys), hi = Math.max(...ys), span = hi - lo || 1, n = vals.length - 1;
  const X = i => (i / n * 96 + 2).toFixed(1), Y = v => (24 - (v - lo) / span * 20).toFixed(1);
  const line = pts.map(([i, v], k) => (k ? 'L' : 'M') + X(i) + ' ' + Y(v)).join(' ');
  const last = pts[pts.length - 1];
  const ns = ' vector-effect="non-scaling-stroke"';
  return '<svg class="spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">' +
    (ref != null ? '<line x1="2" x2="98" y1="' + Y(ref) + '" y2="' + Y(ref) + '" stroke="#7C8DA6" stroke-width="1" stroke-dasharray="3 3"' + ns + '/>' : '') +
    '<path d="' + line + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + ns + '/>' +
    '<path d="M' + X(last[0]) + ' ' + Y(last[1]) + 'h0" stroke="' + color + '" stroke-width="6" stroke-linecap="round"' + ns + '/></svg>' +
    '<div class="sx"><span>7 gg fa</span>' + (ref != null ? '<span class="rl">' + (refLab || 'media') + '</span>' : '') + '<span>oggi</span></div>';
}
const IC = {
  hrv: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
  rhr: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  sleep: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  form: '<path d="M4 18 9 12l4 3 7-9"/>',
  garmin: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'
};
function metric(key, label, unit, d, better, fmt) {
  const c = S.checkins[d] || {}; const v = c[key]; if (v == null || v === '') return '';
  const a = avgPrev(key, d); let dl = '<span class="d">media in arrivo</span>';
  const hs = key === 'hrv' ? E.hrvStatus(S.checkins, d) : null;
  if (hs) {
    const band = Math.round(hs.lo) + '–' + Math.round(hs.hi);
    dl = hs.status === 'low' ? '<span class="d down">▼ 7 gg sotto norma ' + band + '</span>'
       : hs.status === 'high' ? '<span class="d up">▲ 7 gg sopra norma ' + band + '</span>'
       : '<span class="d">norma ' + band + '</span>';
  } else if (a != null) {
    const diff = v - a, rel = Math.abs(diff) < (key === 'rhr' ? 2 : a * 0.03);
    const good = better === 'up' ? diff > 0 : diff < 0;
    dl = rel ? '<span class="d">in media</span>' : '<span class="d ' + (good ? 'up' : 'down') + '">' + (diff > 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(diff)) + ' vs media</span>';
  }
  return '<div class="m" data-trend="' + key + '" role="button"><div class="lab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + IC[key === 'sleepH' ? 'sleep' : key] + '</svg>' + label + '</div>' +
    '<div class="val num">' + (fmt ? fmt(v) : Math.round(v)) + '<small>' + unit + '</small></div>' + dl +
    spark(series(key, d, 7), 'var(--hot)', hs ? hs.mean : a, hs ? 'norma' : 'media') + '</div>';
}
function healthHTML(d) {
  const c = S.checkins[d] || {};
  const tiles = [
    metric('hrv', 'HRV notturna', 'ms', d, 'up'),
    metric('rhr', 'FC a riposo', 'bpm', d, 'down'),
    c.sleep != null && c.sleep !== '' ? metric('sleep', 'Sonno', '/100', d, 'up') : metric('sleepH', 'Sonno', 'ore', d, 'up', v => (Math.round(v * 10) / 10).toString().replace('.', ',')),
    c.garmin != null && c.garmin !== '' ? metric('garmin', 'Training Readiness', '/100', d, 'up') : ''
  ];
  if (c.tsb != null && c.tsb !== '') {
    const t = +c.tsb; const txt = t < -25 ? 'Molto affaticato' : t < -10 ? 'Carico, in costruzione' : t <= 5 ? 'Equilibrio' : 'Fresco';
    tiles.push('<div class="m" data-trend="tsb" role="button"><div class="lab"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + IC.form + '</svg>Forma</div><div class="val num">' + (t > 0 ? '+' : '') + t + '</div><span class="d">' + txt + '</span>' + spark(series('tsb', d, 7), 'var(--hot)', 0, 'zero') + '</div>');
  }
  const html = tiles.filter(Boolean);
  return html.length ? '<div class="hm">' + html.join('') + '</div>' : '';
}
/* ---------- Andamento di un indicatore (tocco su un riquadro) ---------- */
const TREND = { hrv: ['HRV notturna', ' ms', 'up'], rhr: ['FC a riposo', ' bpm', 'down'], sleep: ['Punteggio sonno', '', 'up'], sleepH: ['Ore di sonno', ' h', 'up'], garmin: ['Training Readiness', '', 'up'], tsb: ['Forma', '', null] };
let trendDays = 30;
function trendHTML(key) {
  const [lab, unit] = TREND[key], d = today(), N = trendDays;
  const vals = series(key, d, N), pts = vals.map((v, i) => [i, v]).filter(p => p[1] != null);
  const fmt = v => key === 'sleepH' ? n1(v) : key === 'tsb' ? (v > 0 ? '+' : '') + Math.round(v) : String(Math.round(v));
  const chips = '<div class="chips" style="margin:2px 0 10px">' + [14, 30, 60].map(n => '<button class="chip' + (n === N ? ' on' : '') + '" data-tdays="' + n + '">' + n + ' giorni</button>').join('') + '</div>';
  if (pts.length < 2) return '<div class="guide"><h2>' + lab + '</h2>' + chips + '<p class="intro">Pochi dati in questo periodo.</p></div>';
  const hs = key === 'hrv' ? E.hrvStatus(S.checkins, d) : null;
  const ref = key === 'tsb' ? 0 : hs ? hs.mean : avgPrev(key, d);
  const ys = pts.map(p => p[1]).concat(ref != null ? [ref] : []).concat(hs ? [hs.lo, hs.hi] : []);
  let lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo) * 0.12 || 1; lo -= pad; hi += pad;
  const W = 340, H = 170, L = 30, R = 8, T = 10, B = 22, X = i => L + i / (N - 1) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const line = pts.map(([i, v], k) => (k ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' ');
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad].map(v => '<text x="' + (L - 4) + '" y="' + (Y(v) + 3) + '" text-anchor="end">' + fmt(v) + '</text><line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" class="gl"/>').join('');
  const dl = i => { const x = E.parse(E.addDays(d, -(N - 1 - i))); return x.getDate() + '/' + (x.getMonth() + 1); };
  const xl = [0, Math.floor((N - 1) / 2), N - 1].map(i => '<text x="' + X(i) + '" y="' + (H - 6) + '" text-anchor="' + (i ? i === N - 1 ? 'end' : 'middle' : 'start') + '">' + (i === N - 1 ? 'oggi' : dl(i)) + '</text>').join('');
  const band = hs ? '<rect x="' + L + '" y="' + Y(hs.hi) + '" width="' + (W - L - R) + '" height="' + (Y(hs.lo) - Y(hs.hi)) + '" class="band"/>' : '';
  const refl = ref != null ? '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(ref) + '" y2="' + Y(ref) + '" class="ref"/>' : '';
  const dots = pts.map(([i, v]) => '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(v).toFixed(1) + '" r="' + (N <= 30 ? 2.6 : 1.8) + '"/>').join('');
  const v = pts.map(p => p[1]), avg = a => a.reduce((x, y) => x + y, 0) / a.length, last7 = vals.slice(-7).filter(x => x != null);
  const stat = (a, b) => '<div class="tile"><b class="num">' + a + '</b><small>' + b + '</small></div>';
  const note = key === 'hrv' ? 'La fascia è la tua norma (60 giorni): conta la media dei 7 giorni rispetto alla fascia, non la singola notte.' :
    key === 'rhr' ? 'Più bassa è meglio. Qualche battito sopra la tua media per più giorni è un segnale di stanchezza o malanno.' :
    key === 'tsb' ? 'Fitness meno fatica, da Intervals: sopra lo zero sei fresco, molto sotto hai carico accumulato.' :
    key === 'garmin' ? 'Il valore del Fenix: se lo inserisci, nel semaforo pesa per un quarto (il resto è il punteggio di SMG).' : 'Sotto 65 pesa sul semaforo.';
  return '<div class="guide trend"><h2>' + lab + '</h2>' + chips +
    '<div class="tv" id="tv"><b>' + fmt(v[v.length - 1]) + unit + '</b><span>' + (pts[pts.length - 1][0] === N - 1 ? 'oggi' : dl(pts[pts.length - 1][0])) + '</span></div>' +
    '<svg id="tsvg" viewBox="0 0 ' + W + ' ' + H + '" data-n="' + N + '">' + band + ticks + refl + '<path d="' + line + '" class="ln"/>' + dots + xl + '<line id="tcur" class="cur" y1="' + T + '" y2="' + (H - B) + '" x1="-9" x2="-9"/></svg>' +
    '<div class="tiles" style="margin-top:12px">' + stat(last7.length ? fmt(avg(last7)) : '–', 'media 7 gg') + stat(fmt(avg(v)), 'media ' + N + ' gg') + stat(fmt(Math.min(...v)), 'minimo') + stat(fmt(Math.max(...v)), 'massimo') + '</div>' +
    '<p class="mut" style="font-size:12.5px;margin:4px 2px 0">' + (hs ? 'Norma ' + Math.round(hs.lo) + '–' + Math.round(hs.hi) + ' ms. ' : ref != null && key !== 'tsb' ? 'Linea tratteggiata: la tua media degli ultimi 14 giorni. ' : '') + note + ' Tocca o scorri sul grafico per leggere i singoli giorni.</p></div>';
}
function openTrend(key) {
  if (!TREND[key]) return;
  const bind = () => {
    document.querySelectorAll('[data-tdays]').forEach(b => b.onclick = () => { trendDays = +b.dataset.tdays; $('#sheetBody').innerHTML = trendHTML(key); bind(); });
    const svg = document.getElementById('tsvg'); if (!svg) return;
    const N = +svg.dataset.n, vals = series(key, today(), N), [, unit] = TREND[key];
    const fmt = v => key === 'sleepH' ? n1(v) : key === 'tsb' ? (v > 0 ? '+' : '') + Math.round(v) : String(Math.round(v));
    const pick = e => {
      const r = svg.getBoundingClientRect(), cx = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * 340;
      let i = Math.round((cx - 30) / (340 - 38) * (N - 1)); i = Math.max(0, Math.min(N - 1, i));
      const x = (30 + i / (N - 1) * (340 - 38)).toFixed(1), c = document.getElementById('tcur'); c.setAttribute('x1', x); c.setAttribute('x2', x);
      const dd = E.addDays(today(), -(N - 1 - i));
      document.getElementById('tv').innerHTML = '<b>' + (vals[i] == null ? '–' : fmt(vals[i]) + unit) + '</b><span>' + (i === N - 1 ? 'oggi' : longDate(dd)) + '</span>';
    };
    svg.addEventListener('click', pick); svg.addEventListener('touchstart', pick, { passive: true }); svg.addEventListener('touchmove', pick, { passive: true });
  };
  openSheet(trendHTML(key), bind);
}
document.addEventListener('click', e => { const m = e.target.closest && e.target.closest('[data-trend]'); if (m) openTrend(m.dataset.trend); });
// il grafico della seduta apre (o chiude) il dettaglio dei blocchi
document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('.wo svg.chart'); if (!c) return; const det = c.closest('.wo').querySelector('details.steps'); if (det) { det.open = !det.open; if (det.open) det.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
// come è calcolato il punteggio, voce per voce
function scoreDetail(rd) {
  if (!rd.parts) return '';
  const sg = n => n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';
  const row = (a, b, c, strong) => '<div style="display:flex;gap:8px;padding:5px 0;border-top:1px solid var(--line)' + (strong ? ';font-weight:700;color:var(--text)' : '') + '"><span style="flex:none;min-width:92px;color:var(--text)">' + a + '</span><span style="flex:1;min-width:0">' + b + '</span><b style="flex:none;color:' + (typeof c !== 'number' ? 'var(--text)' : c > 0 ? 'var(--green)' : c < 0 ? 'var(--red)' : 'var(--mut)') + '">' + (typeof c === 'number' ? sg(c) : c) + '</b></div>';
  let h = row('Partenza', '', '70') + rd.parts.map(p => row(esc(p.lab), esc(p.val), p.pts)).join('');
  h += row('Punteggio tuo', 'limitato tra 5 e 100', String(rd.own), true);
  if (rd.garmin != null) h += row('Training Readiness', 'pesa per un quarto', String(rd.garmin)) + row('Totale', '¾ × ' + rd.own + ' + ¼ × ' + rd.garmin, String(rd.score), true);
  return '<details class="steps" style="margin-top:12px"><summary>Come è calcolato il punteggio ' + ico('chev') + '</summary><div class="t2" style="font-size:13px">' + h +
    '<div class="mut" style="font-size:12px;margin-top:6px">Verde da ' + E.GREEN + ', arancione da 50, rosso sotto 50. Vicino a una soglia basta un piccolo cambiamento (per esempio la FC a riposo aggiornata da Garmin in giornata) per cambiare colore.</div></div></details>';
}
function lightHTML(rd) {
  const snap = (S.checkins[today()] || {}).snap;
  const msg = { green: ['Via libera', 'Gambe pronte: oggi si può spingere.'], yellow: ['Con giudizio', 'Si lavora, ma senza esagerare.'], red: ['Recupero', 'Oggi il corpo chiede di rallentare.'] }[rd.light];
  const hm = healthHTML(today());
  // i motivi già visibili nei riquadri non si ripetono
  const why = hm ? rd.why.filter(w => !/HRV|FC a riposo|sonno|dormito/i.test(w)) : rd.why;
  return '<div class="card"><div class="light">' + trafficSVG(rd.light) +
    '<div style="flex:1;min-width:0"><div class="score num" style="color:' + LCOL[rd.light] + '">' + rd.score + '<small>/100</small></div><h2>' + msg[0] + '</h2><p>' + msg[1] + '</p>' +
    (snap && snap.score != null && snap.score !== rd.score ? '<p class="mut" style="font-size:12.5px;margin-top:4px">Al check-in delle ' + new Date(snap.at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) + ': ' + snap.score + '/100' + (snapDiff(today()).length ? ' · ' + esc(snapDiff(today()).join(', ')) : '') + '</p>' : '') + '</div>' +
    '<button class="btn sm edit" id="ciEdit">Modifica</button></div>' + hm + scoreDetail(rd) +
    (why.length ? '<div class="why">' + why.map(w => '<span class="pill">' + esc(w) + '</span>').join('') + '</div>' : '') + '</div>';
}

const SNAPK = ['hrv', 'rhr', 'sleep', 'sleepH', 'tsb', 'garmin', 'feel'];
const SNAPL = { hrv: ['HRV', ' ms'], rhr: ['FC a riposo', ' bpm'], sleep: ['Punteggio sonno', ''], sleepH: ['Ore di sonno', ' h'], tsb: ['Forma', ''], garmin: ['Training Readiness', ''], feel: ['Sensazione', '/5'] };
// cosa è cambiato rispetto al check-in
function snapDiff(d) {
  const c = S.checkins[d]; if (!c || !c.snap) return [];
  const f = v => v == null ? '—' : String(Math.round(v * 10) / 10).replace('.', ',');
  return SNAPK.filter(k => { const a = c.snap[k], b = c[k] == null || c[k] === '' ? null : +c[k]; return a == null ? b != null : b == null || Math.abs(a - b) >= 0.1; })
    .map(k => SNAPL[k][0] + ': ' + f(c.snap[k]) + ' → ' + f(c[k] === '' ? null : c[k]) + (c[k] != null && c[k] !== '' ? SNAPL[k][1] : '') + (c.snap[k] == null ? ' (arrivato dopo)' : ''));
}
function staleHTML(p) {
  const nm = { green: 'verde', yellow: 'arancione', red: 'rosso' };
  const diffs = snapDiff(p.date);
  return '<div class="card" style="border-color:rgba(45,180,242,.45)"><h3>Sono arrivati dati nuovi</h3><div class="t2" style="font-size:14px">Dopo il check-in il semaforo è passato da ' + nm[p.lightUsed] + ' a <b style="color:var(--text)">' + nm[p.newLight] + '</b>. La seduta resta quella di prima finché non decidi tu.</div>' +
    (diffs.length ? '<div class="t2" style="font-size:13.5px;margin-top:10px"><b style="color:var(--text)">Cosa è cambiato</b><ul style="margin:4px 0 0;padding-left:18px">' + diffs.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
    '<div class="row" style="margin-top:12px"><button class="btn hot" id="stUpd">Adegua la seduta</button><button class="btn" id="stKeep">Tieni questa</button></div></div>';
}
// attività di oggi arrivate da Intervals: sempre visibili nella schermata Oggi
function todayActsHTML(d, p) {
  const acts = (S.activities[d] || []).filter(a => a.min >= 1);
  if (!acts.length) return '';
  const isT = d === today();
  const head = p && p.rest ? (isT ? 'Oggi era riposo, ma ti sei allenato' : 'Era riposo, ma ti sei allenato') : isT ? (p && p.status === 'done' ? 'Fatto oggi' : 'Da Intervals oggi') : 'Cosa hai fatto';
  return '<div class="card"><h3>' + ico('check') + ' ' + head + '</h3>' + acts.map(a =>
    '<button class="set actrow" data-act="' + esc(a.id || '') + '">' + sportIcon(a.sport === 'other' ? 'road' : a.sport) + '<div class="l"><b>' + esc(a.name) + '</b><small>' + fmtMin(a.min) +
    (a.sport !== 'strength' ? ' · ' + E.LEVELS[a.level] : '') + (a.load ? ' · carico ' + Math.round(a.load) : '') + '</small></div>' + ico('chev') + '</button>').join('') +
    (p && p.rest && isT ? '<div class="mut" style="font-size:12.5px;margin-top:6px">Nessun problema: le prossime proposte ne tengono conto.</div>' : '') + '</div>';
}
/* ---------- Dettaglio di un'attività registrata (da Intervals) ---------- */
async function icuAct(path) {
  const r = await fetch('https://intervals.icu/api/v1/activity/' + path, { headers: { Authorization: 'Basic ' + btoa('API_KEY:' + S.icu.key.trim()) } });
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
/* ---------- Batteria degli Stages dal file originale dell'attività (FIT del Fenix conservato da Intervals) ---------- */
// Il Fenix scrive nei messaggi device_info (globale 23) la tensione della pila di ogni sensore all'inizio e alla fine.
// Gli Stages a due lati trasmettono come un solo sensore (il principale, a sinistra), ma il Fenix scrive anche i messaggi
// device_aux_battery_info (globale 375) con le pile numerate: 0 = la stessa di device_info, 1 = l'altro lato (scoperto il 28/12).
// La pila 1 nel file del 28/12 c'è solo a fine seduta: si confronta con quella di fine seduta del lato principale.
async function icuFile(id) {
  const r = await fetch('https://intervals.icu/api/v1/activity/' + encodeURIComponent(id) + '/file', { headers: { Authorization: 'Basic ' + btoa('API_KEY:' + S.icu.key.trim()) } });
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  let buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b && typeof DecompressionStream === 'function')   // gzip
    buf = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return buf;
}
// lettore FIT minimo: messaggi device_info (globale 23) dei misuratori di potenza e delle fasce cardio, con tensione, stato e carica %
// tipi: ANT+ 11 = potenza, 120 = cardio; Bluetooth 2 = potenza, 1 = cardio (source_type 2/3); produttore 69 = Stages Cycling
function fitBatteries(b) {
  const out = { power: [], hr: [], power2: [] }, aux = [], pIdx = new Set();
  if (!b || b.length < 14) return out;
  const hs = b[0], size = b[4] | b[5] << 8 | b[6] << 16 | b[7] << 24;
  if (String.fromCharCode(b[8], b[9], b[10], b[11]) !== '.FIT') return out;
  const end = Math.min(b.length, hs + size), defs = {};
  let i = hs;
  const rd = (o, n, big) => { let v = 0; for (let k = 0; k < n; k++) v = v * 256 + b[o + (big ? k : n - 1 - k)]; return v; };
  while (i < end) {
    const h = b[i++];
    if (h & 0x80) { const d = defs[(h >> 5) & 3]; if (!d) break; i += d.len; continue; }   // timestamp compresso
    const loc = h & 0x0f;
    if (h & 0x40) {                                                                         // definizione
      const big = b[i + 1] === 1, glob = rd(i + 2, 2, big), nf = b[i + 4]; i += 5;
      const f = []; let len = 0;
      for (let k = 0; k < nf; k++) { f.push({ n: b[i], s: b[i + 1], o: len }); len += b[i + 1]; i += 3; }
      if (h & 0x20) { const nd = b[i++]; for (let k = 0; k < nd; k++) { len += b[i + 1]; i += 3; } }
      defs[loc] = { big, glob, f, len };
    } else {                                                                                // dati
      const d = defs[loc]; if (!d) break;
      if (d.glob === 23) {
        const get = (n, sz) => { const x = d.f.find(y => y.n === n && y.s === sz); return x ? rd(i + x.o, sz, d.big) : null; };
        const manu = get(2, 2), type = get(1, 1), src = get(25, 1), v = get(10, 2), st = get(11, 1), lvl = get(32, 1), ts = get(253, 4);
        const ble = src === 2 || src === 3;
        const rec = { v: v == null || v === 0xffff ? null : Math.round(v / 256 * 100) / 100, st: st == null || st === 0xff ? null : st, lvl: lvl == null || lvl === 0xff || lvl > 100 ? null : lvl, ts };
        if (rec.v != null || rec.st != null || rec.lvl != null) {
          if (manu === 69 || (!ble && type === 11) || (ble && type === 2)) { out.power.push(rec); pIdx.add(get(0, 1)); }
          else if ((!ble && type === 120) || (ble && type === 1)) out.hr.push(rec);
        }
      }
      if (d.glob === 375) {
        const get = (n, sz) => { const x = d.f.find(y => y.n === n && y.s === sz); return x ? rd(i + x.o, sz, d.big) : null; };
        const v = get(1, 2), st = get(2, 1);
        aux.push({ dev: get(0, 1), id: get(3, 1), v: v == null || v === 0xffff ? null : Math.round(v / 256 * 100) / 100, st: st == null || st === 0xff ? null : st, lvl: null, ts: get(253, 4) });
      }
      i += d.len;
    }
  }
  out.power2 = aux.filter(x => x.id === 1 && pIdx.has(x.dev) && (x.v != null || x.st != null));
  return out;
}
const fitPowerBatteries = b => fitBatteries(b).power;
const BAT_ST = { 1: 'nuova', 2: 'buona', 3: 'ok', 4: 'bassa', 5: 'critica' };
// livello di attenzione della pila CR2032: nuova ~3,0 V; sotto 2,7 V conviene cambiarla presto, sotto 2,6 V o con stato "bassa"/"critica" va cambiata
// fascia cardio ricaricabile (HRM 600): sotto il 20% conviene ricaricarla presto, sotto il 10% o con stato "bassa"/"critica" va ricaricata
const hrmLevel = x => !x ? null : (x.st >= 4 || (x.lvl != null && x.lvl <= 10)) ? 'cambia' : (x.lvl != null && x.lvl <= 20) ? 'presto' : 'ok';
const volt = v => v == null ? '–' : v.toFixed(2).replace('.', ',') + ' V';
// i due lati, giudicati con lo stesso metro (v1.93). La sinistra ha la lettura minima, che di solito è quella a freddo; la destra nel file c'è solo
// a fine seduta, quando la tensione è più alta: per confrontarla con le soglie si toglie lo stesso recupero visto a sinistra (stima, scritta "circa").
function batSides(x) {
  if (!x) return [];
  const lev = (v, st) => st >= 4 || (v != null && v < 2.6) ? 'cambia' : v != null && v < 2.7 ? 'presto' : 'ok';
  const o = [{ n: 'Sinistra', v: x.v, end: x.vEnd, st: x.st, lv: lev(x.v, x.st) }];
  if (x.v2 != null || x.st2 != null) {
    const est = x.v2 != null && x.v != null && x.vEnd != null ? Math.round((x.v2 - Math.max(0, x.vEnd - x.v)) * 100) / 100 : x.v2;
    o.push({ n: 'Destra', v: est, end: x.v2, st: x.st2, est: true, lv: lev(est, x.st2) });
  }
  return o;
}
const batLevel = x => { const l = batSides(x).map(q => q.lv); return !x ? null : l.includes('cambia') ? 'cambia' : l.includes('presto') ? 'presto' : 'ok'; };
const batSideTxt = q => q.n + ': ' + (q.v != null ? (q.est ? 'circa ' : '') + volt(q.v) + ' minima, ' : '') + volt(q.end) + ' a fine seduta' + (q.st ? ', per il Fenix ' + (BAT_ST[q.st] || q.st) : '') + (q.lv === 'cambia' ? ' · da cambiare' : q.lv === 'presto' ? ' · quasi scarica' : ' · a posto');
const batHistTxt = () => { const h = ((S.stagesBat || {}).hist || []).slice(1, 4), num = v => v == null ? '–' : v.toFixed(2).replace('.', ',');
  if (!h.length) return ''; const R = h.map(x => (batSides(x)[1] || {}).v);
  return 'Prima: sinistra ' + h.map(x => num(x.v)).join(' · ') + ' V' + (R.some(v => v != null) ? '; destra circa ' + R.map(num).join(' · ') + ' V' : ''); };
// dopo la sincronizzazione: controlla l'ultima uscita in bici con potenza non ancora letta (una sola richiesta alla volta)
async function stagesBatteryCheck() {
  if (!icuOn()) return;
  const sb = S.stagesBat = S.stagesBat || { hist: [], seen: [] };
  if (!S.hrmBat) sb.seen = [];   // v1.73: alla prima volta rilegge l'ultima attività anche per la fascia cardio
  const hb = S.hrmBat = S.hrmBat || { hist: [] };
  // v1.91: rilegge le ultime 3 uscite in bici per avere subito anche la pila dell'altro lato
  if (!sb.two) { sb.two = 1; const re = (sb.hist || []).slice(0, 3).map(h => h.id); sb.seen = sb.seen.filter(id => !re.includes(id)); }
  const cand = Object.keys(S.activities || {}).sort().reverse().slice(0, 21).flatMap(d => (S.activities[d] || []).map(a => ({ d, a })))
    .filter(x => (x.a.watts || x.a.hr) && x.a.sport !== 'strength' && x.a.id && !sb.seen.includes(x.a.id));
  if (!cand.length) return;
  const { d, a } = cand[0];
  sb.seen = [a.id].concat(sb.seen).slice(0, 60);
  try {
    const all = fitBatteries(await icuFile(a.id));
    const put = (store, list, l2) => {
      if (!list.length) return;
      const vs = list.map(x => x.v).filter(v => v != null), sts = list.map(x => x.st).filter(v => v != null), lv = list.map(x => x.lvl).filter(v => v != null);
      const rec = { d, id: a.id, v: vs.length ? Math.min(...vs) : null, vEnd: vs.length ? vs[vs.length - 1] : null, st: sts.length ? Math.max(...sts) : null, lvl: lv.length ? Math.min(...lv) : null };
      if (l2 && l2.length) { const e = l2[l2.length - 1]; rec.v2 = e.v; rec.st2 = e.st; }
      store.hist = [rec].concat((store.hist || []).filter(h => h.id !== a.id)).sort((x, y) => y.d.localeCompare(x.d)).slice(0, 12);
      store.last = store.hist[0];
    };
    put(sb, all.power, all.power2); put(hb, all.hr);
    save(); if (all.power.length || all.hr.length) render();
  } catch (e) { save(); /* file non disponibile: si riprova con l'attività successiva */ }
  // se ci sono altre attività non lette (es. la corsa di ieri con la sola fascia), una alla volta con calma
  if (cand.length > 1) setTimeout(stagesBatteryCheck, 4000);
}
/* ---------- Tracce ridotte e fatti verificati delle ultime attività (v1.89): solo per il backup, per ricontrollare i commenti del coach ---------- */
const TRACE_N = 14, TRACE_STEP = 10, TRACE_V = 3;
let trBusy = false, trTimer = 0;
// un solo appuntamento alla volta: si può chiamare da più punti (avvio, ritorno in primo piano, sincronizzazione) senza doppioni
const traceSoon = ms => { clearTimeout(trTimer); trTimer = setTimeout(traceCheck, ms); };
// media ogni 10 s (indice = secondo della registrazione, come in coachFacts); vuoto = nessun dato. In stringa per non gonfiare il file
function traceBins(arr, dec) {
  if (!Array.isArray(arr) || !arr.some(v => v != null)) return null;
  const k = Math.pow(10, dec || 0), out = [];
  for (let i = 0; i < arr.length; i += TRACE_STEP) {
    let s = 0, n = 0; for (let j = i; j < Math.min(arr.length, i + TRACE_STEP); j++) if (arr[j] != null && isFinite(arr[j])) { s += +arr[j]; n++; }
    out.push(n ? Math.round(s / n * k) / k : '');
  }
  return out.join(',');
}
// secondi passati a ogni battito, dal minimo in su: permette conti esatti (es. secondi sopra il tetto), che la media ogni 10 s non dà
function traceHrHist(H) {
  const v = (H || []).filter(x => x > 0).map(Math.round); if (!v.length) return null;
  const a = v.reduce((q, x) => Math.min(q, x), 999), b = v.reduce((q, x) => Math.max(q, x), 0), c = new Array(b - a + 1).fill(0);
  v.forEach(x => c[x - a]++); return { da: a, s: c.join(',') };
}
function traceMake(d, a, st) {
  const get = t => ((st || []).find(y => y.type === t) || {}).data;
  const H = get('heartrate'), W = get('watts'), T = get('time'), n = Math.max(0, ...[H, W, T].map(x => Array.isArray(x) ? x.length : 0));
  if (!n) return null;
  const g = powerGaps(W), pause = [];
  // salti del tempo tra due campioni: soste con registrazione ferma (indice del campione, secondi saltati)
  if (Array.isArray(T)) for (let i = 1; i < T.length; i++) if (T[i] - T[i - 1] > 2) pause.push([i, T[i] - T[i - 1]]);
  let facts = ''; try { facts = coachFacts(a, S.plans[d], st, g, { moving_time: (a.min || 0) * 60 }); } catch (e) { facts = 'errore: ' + e.message; }
  const o = { v: TRACE_V, d, sport: a.sport, n, step: TRACE_STEP, hr: traceBins(H), w: traceBins(W), cad: traceBins(get('cadence')), spd: traceBins(get('velocity_smooth'), 2), alt: traceBins(get('altitude')), hrH: traceHrHist(H),
    gaps: g.length ? g.map(x => x.join('+')).join(',') : null, pause: pause.length ? pause.slice(0, 60).map(x => x.join('+')).join(',') : null, facts };
  Object.keys(o).forEach(k => { if (o[k] == null || o[k] === '') delete o[k]; });
  return o;
}
// attività di cui il backup deve avere la traccia (le ultime 14), e quelle che mancano ancora
const traceCand = () => Object.keys(S.activities || {}).sort().reverse().slice(0, 42).flatMap(d => (S.activities[d] || []).map(a => ({ d, a })))
    .filter(x => (x.a.watts || x.a.hr) && x.a.sport !== 'strength' && x.a.id).slice(0, TRACE_N);
const traceTodo = c => c.filter(x => { const t = (S.traces || {})[x.a.id]; return !t || (t.err ? t.tries < 3 : t.v !== TRACE_V); });
function traceStatus() {
  const c = traceCand(), miss = traceTodo(c).length; if (!icuOn() || !c.length) return '';
  const bad = c.filter(x => ((S.traces || {})[x.a.id] || {}).err).length - traceTodo(c).filter(x => ((S.traces || {})[x.a.id] || {}).err).length;
  return 'Tracce per il backup: ' + (c.length - miss - bad) + ' di ' + c.length + (miss ? ' (le altre arrivano da sole, tieni aperta l\'app)' : bad ? ' (' + bad + ' non leggibili da Intervals)' : ', complete');
}
const traceShow = () => { const el = document.getElementById('trSt'); if (el) el.textContent = traceStatus(); };
// una attività alla volta, all'avvio, al ritorno in primo piano e dopo la sincronizzazione.
// 27/12: nella v1.89 partiva solo dopo una sincronizzazione; ricaricando l'app a metà restava fermo (1 traccia su 14)
async function traceCheck() {
  if (!icuOn() || trBusy) return;
  const cand = traceCand();
  if (!cand.length) return;
  const tr = S.traces = S.traces || {}, keep = cand.map(x => x.a.id);
  Object.keys(tr).forEach(id => { if (!keep.includes(id)) delete tr[id]; });
  const todo = traceTodo(cand);
  if (!todo.length) return;
  const { d, a } = todo[0]; trBusy = true; let go = true;
  const bad = m => { tr[a.id] = { d, err: m, tries: ((tr[a.id] || {}).tries || 0) + 1 }; };
  try {
    const o = traceMake(d, a, await Promise.race([icuAct(encodeURIComponent(a.id) + '/streams.json?types=time,heartrate,watts,cadence,velocity_smooth,altitude'),
      new Promise((ok, no) => setTimeout(() => no(new Error('tempo scaduto')), 30e3))]));
    if (o) tr[a.id] = o; else bad('vuota');
  } catch (e) { if (e.status && e.status < 500 && e.status !== 429) bad('errore ' + e.status); else go = false; /* rete o servizio: si riprova tra un minuto */ }
  calibUpdate(); save(); trBusy = false; traceShow(); if (calibHTML() && view === 'oggi') render();
  if (traceTodo(cand).length) traceSoon(go ? 2000 : 60e3);
}
/* ---------- Taratura Tacx/Stages controllata da sola (v1.92) ---------- */
// Riferimento unico: gli Stages (con loro si fa il test, quindi FTP e zone). MyWhoosh comanda il Tacx con FTP × rapporto (P.tacx).
// Da ogni seduta sui rulli fatta come da programma: watt Stages contro l'obiettivo di zona, blocco per blocco (passi di almeno 2′,
// senza i primi 30 s, gli ultimi 15 s e i tratti con segnale perso). In soglia lo scarto deve stare vicino a zero.
const CAL_TOL = 0.03, CAL_DAYS = 42;
function calibRow(id) {
  const t = (S.traces || {})[id], pl = t && S.plans[t.d], P = S.profile;
  if (!t || t.err || t.sport !== 'indoor' || !t.w || !pl || pl.rest || pl.free || pl.status !== 'done' || pl.sport !== 'indoor' || !E.TEMPLATES[pl.tid] || E.TEMPLATES[pl.tid].focus === 'test' || !P.ftp) return null;
  if (Math.abs(t.n - pl.dur * 60) > 300 || (P.lastTest && t.d <= P.lastTest) || (P.tacx && P.tacx.date && t.d < P.tacx.date)) return null;   // accorciata o allungata: i blocchi non si abbinano
  const w = t.w.split(',').map(v => v === '' ? null : +v), gp = (t.gaps || '').split(',').filter(Boolean).map(x => x.split('+').map(Number));
  let T = 0, n = 0, inZ = 0, ds = 0, de = 0, dt = 0;
  E.build(pl, P).forEach(sc => { for (let k = 0; k < (sc.rep || 1); k++) sc.steps.forEach(st => {
    const z = E.ZONES[st.z], a = T, b = T + st.d; T = b;
    if (st.d < 120 || st.free || !z || !z.p || gp.some(g => g[0] < b && g[0] + g[1] > a)) return;
    let q = 0, m = 0; for (let i = Math.ceil((a + 30) / 10); (i + 1) * 10 <= b - 15 && i < w.length; i++) if (w[i] > 30) { q += w[i]; m++; }
    if (m < 5) return;
    const pc = q / m / P.ftp * 100, mid = (z.p[0] + z.p[1]) / 2; n++; if (pc >= z.p[0] - 1 && pc <= z.p[1] + 1) inZ++;
    if (/^(SS|Z4|O4)$/.test(st.z)) { ds += q; de += mid / 100 * P.ftp * m; dt += m; }
  }); });
  return n ? { d: t.d, ftp: P.ftp, mw: mwFtp(P.ftp), n, inZ, thr: dt >= 20 ? Math.round((ds / de - 1) * 1000) / 1000 : null, w: dt >= 20 ? Math.round(ds / dt) : null, e: dt >= 20 ? Math.round(de / dt) : null } : null;
}
function calibUpdate() {
  if (!tacxRatio()) return;
  const C = S.calib = S.calib || {}; let ch = false;
  Object.keys(S.traces || {}).forEach(id => { if (C[id]) return; const x = calibRow(id); if (x) { C[id] = x; ch = true; } });
  const ids = Object.keys(C).sort((a, b) => C[b].d.localeCompare(C[a].d)); ids.slice(60).forEach(id => delete C[id]);
  if (ch) save();
}
// giudizio sulle ultime 3 sedute con blocchi in soglia, fatte con la FTP e il valore MyWhoosh di adesso
function calibState() {
  const P = S.profile; if (!tacxRatio() || !P.ftp) return null;
  const mw = mwFtp(P.ftp), all = Object.values(S.calib || {}).filter(x => x.ftp === P.ftp && x.mw === mw).sort((a, b) => b.d.localeCompare(a.d)), th = all.filter(x => x.thr != null);
  const zone = all.slice(0, 8).reduce((q, x) => [q[0] + x.inZ, q[1] + x.n], [0, 0]);
  if (!th.length) return { st: 'attesa', zone, mw };
  const l = th.slice(0, 3).map(x => x.thr).sort((a, b) => a - b), med = l.length === 3 ? l[1] : l.reduce((a, b) => a + b, 0) / l.length, same = l.every(v => v > CAL_TOL) || l.every(v => v < -CAL_TOL);
  const old = E.diffDays ? Math.abs(E.diffDays(th[0].d, today())) : 0;
  const st = l.length >= 2 && Math.abs(med) > CAL_TOL && (l.length === 3 || same) ? 'rivedi' : Math.abs(th[0].thr) > CAL_TOL ? 'occhio' : old > CAL_DAYS ? 'vecchia' : 'ok';
  return { st, last: th[0], med, k: l.length, zone, mw, neu: Math.abs(mw / (1 + med) / P.ftp - 1) > 0.03 ? Math.round(mw / (1 + med)) : P.ftp };
}
const pcTxt = v => (v > 0 ? '+' : v < 0 ? '−' : '') + String(Math.abs(Math.round(v * 1000) / 10)).replace('.', ',') + '%';
function calibTxt() {
  const c = calibState(); if (!c) return '';
  const z = c.zone[1] ? ' Blocchi in zona: ' + c.zone[0] + ' su ' + c.zone[1] + '.' : '';
  if (c.st === 'attesa') return 'Controllo automatico: aspetto la prossima seduta in soglia o sweet spot.' + z;
  return 'Controllo automatico: ' + ({ ok: 'a posto', occhio: 'ultima seduta fuori, aspetto conferma', vecchia: 'ultima misura vecchia, si aggiorna con la prossima soglia', rivedi: 'da rivedere, FTP su MyWhoosh ' + c.neu + ' W' })[c.st] +
    '. In soglia ' + shortDate(c.last.d) + ': ' + c.last.w + ' W contro ' + c.last.e + ' (' + pcTxt(c.last.thr) + ').' + z;
}
function calibHTML() {
  const c = calibState(); if (!c || c.st !== 'rivedi') return '';
  return '<div class="keynote">' + ico('batt') + '<div><b>Taratura Tacx/Stages da rivedere</b><br>Nelle ultime ' + c.k + ' sedute in soglia gli Stages segnano ' + pcTxt(c.med) + ' rispetto all\'obiettivo. Prima azzera gli Stages e calibra il Tacx a caldo. Se resta così, imposta FTP <b>' + c.neu + ' W</b> su MyWhoosh (ora ' + c.mw + ') e tocca il pulsante.' +
    '<div class="row" style="margin-top:8px"><button class="btn sm" id="calOk">Ho impostato ' + c.neu + ' W</button></div></div></div>';
}
function hrmBatHTML(compact) {
  const x = S.hrmBat && S.hrmBat.last, lv = hrmLevel(x);
  if (!x || (compact && lv === 'ok')) return '';
  const msg = lv === 'cambia' ? 'Batteria fascia cardio da ricaricare' : lv === 'presto' ? 'Batteria fascia cardio quasi scarica: ricaricala presto' : 'Batteria fascia cardio carica';
  return '<div class="keynote">' + ico('batt') + '<div><b>' + msg + '</b><br>Ultima lettura il ' + shortDate(x.d) + ': ' + [x.lvl != null ? x.lvl + '%' : '', x.st ? 'stato ' + (BAT_ST[x.st] || x.st) : ''].filter(Boolean).join(', ') + '.</div></div>';
}
function stagesBatHTML(compact) {
  const x = S.stagesBat && S.stagesBat.last, lv = batLevel(x);
  if (!x || (compact && lv === 'ok')) return '';
  const L = batSides(x), low = L.filter(q => q.lv !== 'ok'), who = low.length === 2 ? ' (tutte e due)' : low.length === 1 ? ' (' + low[0].n.toLowerCase() + ')' : '';
  const msg = lv === 'cambia' ? 'Batterie Stages da cambiare' + who : lv === 'presto' ? 'Batterie Stages quasi scariche' + who + ': meglio cambiarle presto' : 'Batterie Stages a posto';
  return '<div class="keynote">' + ico('batt') + '<div><b>' + msg + '</b><br>Lettura di ' + shortDate(x.d) + '.<br>' + L.map(q => esc(batSideTxt(q))).join('<br>') +
    '<br>Una CR2032 nuova ha circa 3 V. Conviene cambiarle tutte e due insieme e rifare l\'azzeramento.</div></div>';
}
const hms = s => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? h + 'h' + String(m).padStart(2, '0') : m + "'" + String(x).padStart(2, '0') + '"'; };
const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
// passo al km da una velocità in m/s (es. 1,83 → 9:06/km)
const paceTxt = v => { if (!(v > 0)) return '—'; const t = Math.round(1000 / v); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0') + '/km'; };
function streamSVG(data, color, label, unit, fmt, maxLab) {
  const v = (data || []).filter(x => x != null && !isNaN(x));
  if (v.length < 10) return '';
  const N = 240, step = Math.max(1, Math.floor(data.length / N)), pts = [];
  for (let i = 0; i < data.length; i += step) { const sl = data.slice(i, i + step).filter(x => x != null); if (sl.length) pts.push(sl.reduce((a, b) => a + b, 0) / sl.length); }
  let mn = Math.min(...pts), mx = Math.max(...pts); if (mx - mn < 1) mx = mn + 1;
  const W = 600, H = 90, path = pts.map((y, i) => (i ? 'L' : 'M') + (i / (pts.length - 1) * W).toFixed(1) + ' ' + (H - 4 - (y - mn) / (mx - mn) * (H - 8)).toFixed(1)).join('');
  const avg = v.reduce((a, b) => a + b, 0) / v.length;
  return '<div class="strm"><div class="sh"><b>' + label + '</b><span>media ' + (fmt ? fmt(avg) : Math.round(avg)) + unit + ' · ' + (maxLab || 'max') + ' ' + (fmt ? fmt(Math.max(...v)) : Math.round(Math.max(...v))) + unit + '</span></div>' +
    '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + path + ' L' + W + ' ' + H + ' L0 ' + H + 'Z" fill="' + color + '" opacity=".14"/><path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="2" vector-effect="non-scaling-stroke"/></svg></div>';
}
function zonesHTML(title, secs, names, colors) {
  const tot = secs.reduce((a, b) => a + (b || 0), 0); if (!tot) return '';
  return '<div class="zn"><div class="sh"><b>' + title + '</b></div>' + secs.map((x, i) => !x ? '' :
    '<div class="zr"><span>' + names[i] + '</span><i><em style="width:' + (x / tot * 100).toFixed(1) + '%;background:' + colors[i] + '"></em></i><small>' + hms(x) + ' · ' + Math.round(x / tot * 100) + '%</small></div>').join('') + '</div>';
}
// metriche compatte salvate per ogni attività (servono ai confronti anche senza rileggere Intervals)
function actMetrics(a) {
  const ll = Array.isArray(a.start_latlng) && a.start_latlng.length === 2 && a.start_latlng.every(v => isFinite(+v) && +v !== 0) ? a.start_latlng.map(v => Math.round(+v * 1000) / 1000) : null;
  return { wAvg: Math.round(a.icu_average_watts || a.average_watts || 0) || null, hrAvg: Math.round(a.average_heartrate || 0) || null,
    km: a.distance ? Math.round(a.distance / 10) / 100 : null, up: a.total_elevation_gain != null ? Math.round(a.total_elevation_gain) : null,
    spd: a.average_speed ? Math.round(a.average_speed * 100) / 100 : null, ll };
}
/* ---------- Confronto con le volte precedenti: stessa seduta di SMG o stesso percorso ---------- */
const localDay = t => { const x = new Date(t); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const kmDist = (p, q) => { const R = 6371, r = Math.PI / 180, dLa = (q[0] - p[0]) * r, dLo = (q[1] - p[1]) * r; const h = Math.sin(dLa / 2) ** 2 + Math.cos(p[0] * r) * Math.cos(q[0] * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
function findAct(id) { for (const d of Object.keys(S.activities || {})) { const x = (S.activities[d] || []).find(y => y.id === id); if (x) return { d, a: x }; } return null; }
// trova le volte precedenti (al massimo 4): stessa seduta di SMG fatta (non "Decido io"), altrimenti stesso percorso all'aperto
function cmpCandidates(id) {
  const me = findAct(id); if (!me) return null;
  const { d, a } = me, pl = S.plans[d];
  const days = Object.keys(S.activities || {}).filter(x => x < d).sort().reverse();
  if (pl && !pl.rest && !pl.free && pl.tid && E.TEMPLATES[pl.tid] && pl.status === 'done' && pl.sport === a.sport) {
    const prev = [];
    days.forEach(x => { const q = S.plans[x]; if (prev.length >= 4 || !q || q.free || q.tid !== pl.tid || q.sport !== pl.sport || q.status !== 'done') return;
      const b = (S.activities[x] || []).filter(y => y.sport === a.sport && y.id).sort((p, r) => (r.min || 0) - (p.min || 0))[0]; if (b) prev.push({ d: x, a: b }); });
    if (prev.length) return { kind: 'seduta', label: 'Stessa seduta: ' + E.TEMPLATES[pl.tid].name, me, prev };
  }
  if (a.sport !== 'indoor' && a.km > 1) {
    const prev = [];
    days.forEach(x => (S.activities[x] || []).forEach(b => {
      if (prev.length >= 10 || b.sport !== a.sport || !b.id || !(b.km > 1)) return;
      if (Math.abs(b.km - a.km) / a.km > 0.08) return;                                            // distanza entro l'8%
      if (a.up != null && b.up != null && Math.abs(b.up - a.up) > Math.max(40, 0.2 * a.up)) return; // dislivello entro il 20% (almeno 40 m)
      prev.push({ d: x, a: b });
    }));
    if (prev.length) return { kind: 'percorso', label: 'Stesso percorso', me, prev };
  }
  return { kind: null, me, prev: [] };
}
// dal dettaglio di Intervals: blocchi di lavoro (se ci sono) e totali
const cmpCache = {};
async function cmpDetail(id) {
  if (cmpCache[id]) return cmpCache[id];
  const x = await icuAct(encodeURIComponent(id) + '?intervals=true');
  const w = (x.icu_intervals || []).filter(i => i.type === 'WORK' && (i.moving_time || i.elapsed_time) >= 60);
  const T = w.reduce((s, i) => s + (i.moving_time || i.elapsed_time), 0);
  const avg = k => T ? w.reduce((s, i) => s + (+i[k] || 0) * (i.moving_time || i.elapsed_time), 0) / T : null;
  const rpe = +(x.icu_rpe || x.perceived_exertion || 0) || null;
  return cmpCache[id] = { t: x.moving_time || x.elapsed_time, spd: x.average_speed, w: x.icu_average_watts || x.average_watts, hr: x.average_heartrate, rpe,
    wW: T ? avg('average_watts') : null, wHr: T ? avg('average_heartrate') : null, wSpd: T ? avg('average_speed') : null, wMin: T / 60, wN: w.length };
}
// traccia GPS ridotta (al massimo 150 punti) dallo stream latlng di Intervals; null se non c'è
const trackCache = {};
async function actTrack(id) {
  if (id in trackCache) return trackCache[id];
  let pts = [];
  try {
    const st = await icuAct(encodeURIComponent(id) + '/streams.json?types=latlng');
    const s0 = (st || []).find(x => x.type === 'latlng');
    if (s0 && Array.isArray(s0.data)) s0.data.forEach((v, i) => {
      const w = Array.isArray(s0.data2) ? s0.data2[i] : null;
      if (Array.isArray(v) && v.length === 2 && v[0] && v[1]) pts.push([+v[0], +v[1]]);   // [lat, lng] per punto
      else if (v != null && w != null && +v && +w) pts.push([+v, +w]);                     // latitudini in data, longitudini in data2
    });
  } catch (e) { /* traccia non disponibile */ }
  if (pts.length > 150) { const k = pts.length / 150; pts = Array.from({ length: 150 }, (_, i) => pts[Math.floor(i * k)]); }
  return trackCache[id] = pts.length >= 10 ? pts : null;
}
// quota dei punti di A che passano a meno di 150 m dalla traccia B
function trackCover(A, B) {
  const c = Math.cos(A[0][0] * Math.PI / 180), lim = 0.15 * 0.15;
  let ok = 0;
  A.forEach(p => { for (const q of B) { const dy = (p[0] - q[0]) * 110.57, dx = (p[1] - q[1]) * 111.32 * c; if (dx * dx + dy * dy <= lim) { ok++; break; } } });
  return ok / A.length;
}
async function compareData(id) {
  const c = cmpCandidates(id); if (!c || !c.kind) return c;
  // stesso percorso: distanza e dislivello non bastano (giri diversi da casa possono avere numeri simili), quindi si confrontano le tracce GPS:
  // almeno l'80% di ciascuna traccia deve passare a meno di 150 m dall'altra. Senza traccia non si dichiara lo stesso percorso.
  if (c.kind === 'percorso') {
    const T0 = await actTrack(c.me.a.id);
    if (!T0) return { kind: null, me: c.me, prev: [], noGps: true };
    const keep = [];
    for (const r of c.prev) { const T = await actTrack(r.a.id); if (T && trackCover(T0, T) >= 0.8 && trackCover(T, T0) >= 0.8) keep.push(r); }
    if (!keep.length) return { kind: null, me: c.me, prev: [] };
    c.prev = keep.slice(0, 4); c.label = 'Stesso percorso (tracce GPS sovrapposte): ' + n1(c.me.a.km) + ' km, ' + (c.me.a.up != null ? c.me.a.up + ' m' : '');
  }
  const rows = [];
  for (const r of [c.me].concat(c.prev)) { try { rows.push(Object.assign({ d: r.d, me: r === c.me }, await cmpDetail(r.a.id))); } catch (e) { rows.push({ d: r.d, me: r === c.me, err: e.status || 'rete' }); } }
  return Object.assign(c, { rows });
}
const r2 = v => v == null || !isFinite(v) ? '—' : v.toFixed(2).replace('.', ',');
const rr = v => v == null || !isFinite(v) || !v ? '—' : Math.round(v) + '';
function compareHTML(c) {
  if (!c || !c.kind) return '<div class="cmp"><div class="sh"><b>Confronto con le volte precedenti</b></div><p>' + (c && c.noGps ? 'Senza traccia GPS non posso riconoscere il percorso.' : 'Nessuna seduta uguale né uscita sullo stesso percorso negli ultimi 42 giorni.') + '</p></div>';
  const run = c.me.a.sport === 'run' || c.me.a.sport === 'walk', sed = c.kind === 'seduta';
  const head = sed ? ['Data', 'W lavoro', 'FC lavoro', 'W/battito', 'RPE'] : ['Data', 'Tempo', run ? 'Passo' : 'km/h', 'W', 'FC', 'W/battito', 'RPE'];
  const row = x => x.err ? '<tr' + (x.me ? ' class="me"' : '') + '><td>' + shortDate(x.d) + '</td><td colspan="' + (head.length - 1) + '">non leggibile (' + x.err + ')</td></tr>' :
    '<tr' + (x.me ? ' class="me"' : '') + '><td>' + shortDate(x.d) + (x.me ? ' ●' : '') + '</td>' + (sed
      ? '<td>' + rr(x.wW || x.w) + '</td><td>' + rr(x.wHr || x.hr) + '</td><td>' + r2((x.wW || x.w) / (x.wHr || x.hr)) + '</td>'
      : '<td>' + hms(x.t) + '</td><td>' + (run ? paceTxt(x.spd).replace('/km', '') : n1((x.spd || 0) * 3.6)) + '</td><td>' + rr(x.w) + '</td><td>' + rr(x.hr) + '</td><td>' + r2(x.w / x.hr) + '</td>') +
    '<td>' + (x.rpe || '—') + '</td></tr>';
  return '<div class="cmp"><div class="sh"><b>Confronto con le volte precedenti</b><span>' + esc(c.label) + '</span></div><div class="tw"><table><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr>' + c.rows.map(row).join('') + '</table></div>' +
    '<p>' + (sed ? 'Media dei blocchi di lavoro rilevati da Intervals (senza riscaldamento e recuperi). A parità di watt, una FC più bassa vuol dire che la stessa fatica ti costa meno.' : 'Valori medi dell\'intera attività. All\'aperto vento, temperatura e soste pesano: guarda la tendenza su più uscite, non la singola.') +
    (run ? ' Nella corsa i watt sono quelli stimati dal Fenix: confrontali solo tra corse come queste.' : '') + '</p></div>';
}
function compareText(c) {
  if (!c || !c.kind || !c.rows) return '';
  const run = c.me.a.sport === 'run' || c.me.a.sport === 'walk', sed = c.kind === 'seduta';
  return 'CONFRONTO CON LE VOLTE PRECEDENTI (' + c.label + '; la prima riga è questa attività' + (run ? '; corsa: confronta FC e passo, i watt del Fenix non servono a giudicare' : '') + '):\n' + c.rows.map(x => x.err ? x.d + ': non leggibile' :
    // 16/12: "(4 blocchi, 14 min)" letto dal coach come "4 blocchi da 14′": ora il totale è scritto per esteso; nella corsa prima FC e passo
    x.d + (x.me ? ' (questa)' : '') + ': ' + (sed ? 'blocchi di lavoro rilevati da Intervals: ' + x.wN + ' blocchi per ' + Math.round(x.wMin || 0) + ' min IN TOTALE; media dei blocchi ' +
      (run ? 'FC ' + rr(x.wHr) + ', passo ' + (x.wSpd ? paceTxt(x.wSpd) : '-') + ', watt Fenix ' + rr(x.wW) : rr(x.wW) + ' W, FC ' + rr(x.wHr)) :
      'tempo ' + hms(x.t) + ', ' + (run ? 'passo ' + paceTxt(x.spd) : n1((x.spd || 0) * 3.6) + ' km/h') + ', ' + rr(x.w) + ' W, FC ' + rr(x.hr)) + ', RPE ' + (x.rpe || '-')).join('\n');
}
// buchi nel segnale del misuratore di potenza: tratti di almeno 3 s con watt a zero o mancanti, mentre prima e dopo si pedalava
// (12/12: gli Stages hanno perso il segnale ~1′ nel primo blocco e ~35″ nell'ultimo, mentre il Tacx registrava regolare)
function powerGaps(w) {
  if (!Array.isArray(w) || w.length < 60) return [];
  const on = v => v != null && v > 20;
  const first = w.findIndex(on); let last = w.length - 1; while (last > 0 && !on(w[last])) last--;
  if (first < 0) return [];
  const runs = [];
  for (let i = first; i <= last; i++) {
    if (w[i] > 0) continue;
    let j = i; while (j <= last && !(w[j] > 0)) j++;
    if (j - i >= 3) runs.push([i, j - i]);
    i = j;
  }
  // tratti separati da meno di 15 s di segnale buono = un solo buco
  const out = [];
  runs.forEach(r => { const p = out[out.length - 1]; if (p && r[0] - (p[0] + p[1]) <= 15) p[1] = r[0] + r[1] - p[0]; else out.push(r.slice()); });
  // un buco vero ha watt buoni poco prima (si pedalava, non era una sosta)
  return out.filter(g => w.slice(Math.max(0, g[0] - 10), g[0]).some(on));
}
const gapsTxt = g => g.map(x => hms(x[0]) + ' per ' + x[1] + '″').join(', ');
/* ---------- Mappa e profilo altimetrico di un'attività all'aperto ---------- */
// dagli stream di Intervals: punti [lat,lng] (due formati possibili), distanza progressiva e altitudine allineate
function geoFromStreams(st) {
  const by = t => (st || []).find(x => x.type === t);
  const L0 = by('latlng'); if (!L0 || !Array.isArray(L0.data)) return null;
  const dist = by('distance') && by('distance').data, alt = by('altitude') && by('altitude').data;
  const pts = [];
  L0.data.forEach((v, i) => {
    const w = Array.isArray(L0.data2) ? L0.data2[i] : null;
    let p = null;
    if (Array.isArray(v) && v.length === 2 && v[0] && v[1]) p = [+v[0], +v[1]];
    else if (v != null && w != null && +v && +w) p = [+v, +w];
    if (p) pts.push({ p, d: dist && dist[i] != null ? +dist[i] : null, a: alt && alt[i] != null ? +alt[i] : null });
  });
  if (pts.length < 10) return null;
  // distanza calcolata dai punti se lo stream non c'è
  if (pts.some(x => x.d == null)) { let d = 0; pts.forEach((x, i) => { if (i) d += kmDist(pts[i - 1].p, x.p) * 1000; x.d = d; }); }
  const step = Math.max(1, Math.floor(pts.length / 400)), red = pts.filter((_, i) => i % step === 0);
  const prof = red.filter(x => x.a != null).length >= 10 ? red.filter(x => x.a != null) : null;
  let gain = 0; if (prof) { let base = prof[0].a; prof.forEach(x => { if (x.a > base + 3) { gain += x.a - base; base = x.a; } else if (x.a < base) base = x.a; }); }
  return { line: red.map(x => x.p), prof, gain: Math.round(gain) };
}
function elevHTML(g) {
  const P = g.prof, W = 600, H = 120, d0 = P[0].d, d1 = P[P.length - 1].d || 1;
  let mn = Math.min(...P.map(x => x.a)), mx = Math.max(...P.map(x => x.a)); if (mx - mn < 10) mx = mn + 10;
  const X = d => ((d - d0) / (d1 - d0 || 1) * W).toFixed(1), Y = a => (H - 6 - (a - mn) / (mx - mn) * (H - 14)).toFixed(1);
  const path = P.map((x, i) => (i ? 'L' : 'M') + X(x.d) + ' ' + Y(x.a)).join('');
  return '<div class="elev"><div class="sh"><b>Profilo altimetrico</b><span id="elevTxt">' + n1((d1 - d0) / 1000) + ' km · +' + g.gain + ' m · da ' + Math.round(mn) + ' a ' + Math.round(mx) + ' m</span></div>' +
    '<svg id="elevSvg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><path d="' + path + ' L' + W + ' ' + H + ' L0 ' + H + 'Z" fill="#7BD88F" opacity=".18"/><path d="' + path + '" fill="none" stroke="#7BD88F" stroke-width="2" vector-effect="non-scaling-stroke"/>' +
    '<line id="elevCur" x1="-10" x2="-10" y1="0" y2="' + H + '" stroke="#fff" stroke-width="1" vector-effect="non-scaling-stroke" opacity=".7"/></svg>' +
    '<div class="elx"><span>0 km</span><span>' + n1((d1 - d0) / 2000) + ' km</span><span>' + n1((d1 - d0) / 1000) + ' km</span></div>' +
    '<p class="mut" style="font-size:12px;margin:4px 2px 0">Tocca o trascina il profilo per vedere il punto sulla mappa.</p></div>';
}
// Leaflet (mappe open source) caricato solo quando serve
let leafletP = null;
function loadLeaflet() {
  if (window.L && window.L.map) return Promise.resolve(window.L);
  if (leafletP) return leafletP;
  leafletP = new Promise((ok, ko) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
    const js = document.createElement('script'); js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; js.onload = () => ok(window.L); js.onerror = () => { leafletP = null; ko(new Error('leaflet')); }; document.head.appendChild(js);
  });
  return leafletP;
}
async function drawActMap(g) {
  const el = document.getElementById('actMap'); if (!el) return;
  let L; try { L = await loadLeaflet(); } catch (e) { el.innerHTML = '<div class="mut" style="padding:14px;font-size:13px">Mappa non disponibile senza connessione.</div>'; return; }
  if (!document.getElementById('actMap')) return;
  el.innerHTML = '';
  const map = L.map(el, { zoomControl: true, scrollWheelZoom: false, attributionControl: true });
  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' });
  const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', { maxZoom: 17, subdomains: 'abc', attribution: '© OpenStreetMap, SRTM · stile © OpenTopoMap (CC-BY-SA)' });
  osm.addTo(map); L.control.layers({ 'Mappa': osm, 'Rilievo': topo }, null, { position: 'topright' }).addTo(map);
  const line = L.polyline(g.line, { color: '#FF6A3D', weight: 4, opacity: .9 }).addTo(map);
  L.circleMarker(g.line[0], { radius: 6, color: '#fff', weight: 2, fillColor: '#2ECC71', fillOpacity: 1 }).addTo(map).bindTooltip('Partenza');
  L.circleMarker(g.line[g.line.length - 1], { radius: 6, color: '#fff', weight: 2, fillColor: '#FF3D6E', fillOpacity: 1 }).addTo(map).bindTooltip('Arrivo');
  map.fitBounds(line.getBounds(), { padding: [16, 16] });
  setTimeout(() => map.invalidateSize(), 250);
  // profilo collegato alla mappa
  const svg = document.getElementById('elevSvg'); if (!svg || !g.prof) return;
  const dot = L.circleMarker(g.prof[0].p, { radius: 7, color: '#fff', weight: 2, fillColor: '#3FD4FF', fillOpacity: 1 });
  const P = g.prof, d0 = P[0].d, d1 = P[P.length - 1].d || 1, cur = document.getElementById('elevCur'), txt = document.getElementById('elevTxt'), txt0 = txt ? txt.textContent : '';
  const at = e => { const r = svg.getBoundingClientRect(); const x = Math.min(Math.max(((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width, 0), 1);
    const target = d0 + x * (d1 - d0); let k = 0; while (k < P.length - 1 && P[k].d < target) k++;
    cur.setAttribute('x1', (x * 600).toFixed(1)); cur.setAttribute('x2', (x * 600).toFixed(1));
    dot.setLatLng(P[k].p); if (!map.hasLayer(dot)) dot.addTo(map);
    if (txt) txt.textContent = n1((P[k].d - d0) / 1000) + ' km · ' + Math.round(P[k].a) + ' m'; };
  ['pointerdown', 'pointermove'].forEach(ev => svg.addEventListener(ev, e => { if (ev === 'pointermove' && e.pointerType === 'mouse' && !e.buttons) return; at(e); }));
  svg.addEventListener('touchmove', e => { e.preventDefault(); at(e); }, { passive: false });
  svg.addEventListener('pointerleave', () => { if (txt) txt.textContent = txt0; });
}
async function openActSheet(id) {
  if (!id) { toast('Dettaglio non ancora disponibile: tocca Aggiorna nel Profilo'); return; }
  if (!icuOn()) { toast('Collega Intervals.icu nel Profilo'); return; }
  openSheet('<div class="guide"><h2>Attività</h2><p class="intro">' + ico('sync', 'spin') + ' Carico i dati da Intervals.icu…</p></div>');
  let a, st = [];
  try {
    a = await icuAct(encodeURIComponent(id));
    try { st = await icuAct(encodeURIComponent(id) + '/streams.json?types=heartrate,watts,altitude,cadence,velocity_smooth,latlng,distance'); } catch (e) {}
  } catch (e) { $('#sheetBody').innerHTML = '<div class="guide"><h2>Attività</h2><p class="intro">Non riesco a leggere l\'attività (' + (e.status || 'rete') + '). ' + (e.status === 403 || e.status === 422 ? 'Succede con le attività arrivate a Intervals da Strava: Strava non permette ad altre app di leggerne i dati. Quelle caricate da Garmin si aprono normalmente.' : 'Riprova più tardi o aprila su Intervals.icu.') + '</p><a class="btn full" target="_blank" rel="noopener" href="https://intervals.icu/activities/' + encodeURIComponent(id) + '">Apri su Intervals.icu</a></div>'; return; }
  if (!sheetOpen()) return;
  const sp = E.activitySport(a.type), P = S.profile, tiles = [];
  const add = (v, lab) => { if (v != null && v !== '' && v !== '—') tiles.push('<div class="tile"><b class="num">' + v + '</b><small>' + lab + '</small></div>'); };
  add(hms(a.moving_time || a.elapsed_time), 'tempo in movimento');
  if (a.distance > 100) add(n1(a.distance / 1000) + ' km', 'distanza');
  if (a.total_elevation_gain > 5) add(Math.round(a.total_elevation_gain) + ' m', 'dislivello');
  // a piedi (corsa e camminata): passo al km e cadenza in passi al minuto
  const foot = sp === 'run' || sp === 'walk';
  if (a.average_speed > 0.5 && a.distance > 100) add(foot ? paceTxt(a.average_speed) : n1(a.average_speed * 3.6) + ' km/h', foot ? 'passo medio' : 'velocità media');
  // passo corretto per la pendenza (GAP): Intervals lo dà in s/m; per sicurezza si accetta anche in m/s, scegliendo il valore più vicino al passo reale
  const gapV = foot && a.gap > 0 ? [1 / a.gap, +a.gap].sort((x, y) => Math.abs(Math.log(x / (a.average_speed || 3))) - Math.abs(Math.log(y / (a.average_speed || 3))))[0] : 0;
  if (gapV > 0.5 && a.total_elevation_gain > 5) add(paceTxt(gapV), 'passo corretto (GAP)');
  const aw = a.icu_average_watts || a.average_watts, np = a.icu_weighted_avg_watts || a.weighted_average_watts;
  if (aw) add(Math.round(aw) + ' W', 'potenza media');
  if (np) add(Math.round(np) + ' W', 'potenza normalizzata');
  let IF = a.icu_intensity != null ? +a.icu_intensity : null; if (IF > 3) IF = IF / 100;
  if (IF) add(String(IF.toFixed(2)).replace('.', ','), 'intensità (IF)');
  if (a.icu_training_load) add(Math.round(a.icu_training_load), 'carico');
  if (a.average_heartrate) add(Math.round(a.average_heartrate) + '', 'FC media');
  if (a.max_heartrate) add(Math.round(a.max_heartrate) + '', 'FC max');
  // Garmin registra la cadenza a piedi per una gamba sola (es. 61 = 122 passi/min): si raddoppia se il valore è da una gamba
  const cadK = foot && a.average_cadence && a.average_cadence < (sp === 'run' ? 120 : 80) ? 2 : 1;
  if (a.average_cadence) add(Math.round(a.average_cadence * cadK) + '', foot ? 'cadenza (passi/min)' : 'cadenza (rpm)');
  if (a.calories) add(Math.round(a.calories) + '', 'kcal');
  if (np && aw) add(String((np / aw).toFixed(2)).replace('.', ','), 'variabilità (VI)');
  if (a.icu_efficiency_factor) add(String((+a.icu_efficiency_factor).toFixed(2)).replace('.', ','), 'efficienza (NP/FC)');
  if (a.decoupling != null && a.decoupling !== 0) add(n1(a.decoupling) + '%', 'deriva cardiaca');
  const rpe = +(a.icu_rpe || a.perceived_exertion || 0), feel = +(a.feel || 0);
  if (rpe) add(rpe + '/10', 'sforzo percepito');
  if (feel) add(['', 'Ottima', 'Buona', 'Normale', 'Scarsa', 'Pessima'][feel] || feel, 'sensazione');
  const get = t => { const x = (st || []).find(y => y.type === t); return x && x.data; };
  // a piedi: passo (dalla velocità, più in alto = più veloce; soste escluse) e cadenza in passi/min senza gli zeri delle soste
  const vel = foot && get('velocity_smooth') ? get('velocity_smooth').map(v => v != null && v >= 0.5 ? v : null) : null;
  const cad = get('cadence'), cadF = cad && foot ? cad.map(c => c ? c * cadK : null) : cad;
  // traccia GPS e profilo altimetrico in base ai km (uscite all'aperto e corse con GPS)
  const geo = geoFromStreams(st);
  const gaps = powerGaps(get('watts'));
  if (geo && a.total_elevation_gain > 0) geo.gain = Math.round(a.total_elevation_gain);   // stesso dislivello del riquadro (quello di Intervals)
  const charts = (vel ? streamSVG(vel, '#2DB4F2', 'Passo', '', paceTxt, 'più veloce') : '') + streamSVG(get('watts'), '#FFC940', 'Potenza', ' W') + streamSVG(get('heartrate'), '#FF6A8E', 'Frequenza cardiaca', ' bpm') +
    (geo && geo.prof ? '' : streamSVG(get('altitude'), '#7BD88F', 'Altitudine', ' m')) + streamSVG(cadF, '#3FD4FF', 'Cadenza', foot ? ' passi/min' : ' rpm');
  let zones = '';
  const hz = a.icu_hr_zone_times; if (Array.isArray(hz) && hz.length) zones += zonesHTML('Tempo nelle zone cardio', hz.map(Number), hz.map((_, i) => 'Z' + (i + 1)), ['#5E6A82', '#3FD4FF', '#C4FF45', '#FFC940', '#FF6A3D', '#FF3D6E', '#D24BFF']);
  const gz = foot && (Array.isArray(a.gap_zone_times) && a.gap_zone_times.some(Number) ? a.gap_zone_times : a.pace_zone_times);
  if (sp === 'run' && Array.isArray(gz) && gz.some(Number)) zones += zonesHTML('Tempo nelle zone di passo' + (gz === a.gap_zone_times ? ' (corretto per la pendenza)' : ''), gz.map(Number), gz.map((_, i) => 'Z' + (i + 1)), ['#5E6A82', '#3FD4FF', '#C4FF45', '#FFC940', '#FF6A3D', '#FF3D6E', '#D24BFF', '#D24BFF']);
  const pz = a.icu_zone_times; if (Array.isArray(pz) && pz.length) { const pz2 = pz.filter(z => z && z.id && z.id !== 'SS'); zones += zonesHTML('Tempo nelle zone di potenza', pz2.map(z => +z.secs || 0), pz2.map(z => z.id), ['#5E6A82', '#3FD4FF', '#C4FF45', '#FFC940', '#FF6A3D', '#FF3D6E', '#D24BFF', '#D24BFF']); }
  const when = (a.start_date_local || '').slice(0, 16).replace('T', ' ');
  $('#sheetBody').innerHTML = '<div class="actd"><div class="meta">' + sportIcon(sp === 'other' ? 'road' : sp) + '<div><h2>' + esc(a.name || a.type) + '</h2><small>' + (when ? longDate(when.slice(0, 10)) + ' · ' + when.slice(11) : '') + (a.device_name ? ' · ' + esc(a.device_name) : '') + '</small></div></div>' +
    (geo ? '<div class="amap" id="actMap"><div class="mut" style="padding:14px;font-size:13px">Carico la mappa…</div></div>' + (geo.prof ? elevHTML(geo) : '') : '') +
    '<div class="tiles at">' + tiles.join('') + '</div>' + (gaps.length ? '<p class="mut" style="font-size:12.5px;margin:8px 2px 0">⚠ Segnale della potenza perso ' + gaps.length + (gaps.length > 1 ? ' volte' : ' volta') + ' (' + gapsTxt(gaps) + '): in quei tratti i watt risultano a zero e abbassano le medie. Se eri sui rulli, i watt veri sono nel file di MyWhoosh.</p>' : '') + charts + zones +
    (a.description ? '<p class="mut" style="font-size:13px;white-space:pre-line;margin:12px 2px 0">' + esc(String(a.description).slice(0, 600)) + '</p>' : '') +
    '<div id="cmpBox"><div class="cmp"><div class="sh"><b>Confronto con le volte precedenti</b><span>' + ico('sync', 'spin') + '</span></div></div></div>' +
    '<a class="btn full" style="margin-top:14px" target="_blank" rel="noopener" href="https://intervals.icu/activities/' + encodeURIComponent(id) + '">' + ico('link') + 'Apri su Intervals.icu</a></div>';
  void P;
  if (geo) drawActMap(geo);
  compareData(String(id)).then(c => { const box = document.getElementById('cmpBox'); if (box && sheetOpen()) box.innerHTML = c ? compareHTML(c) : ''; })
    .catch(() => { const box = document.getElementById('cmpBox'); if (box) box.innerHTML = ''; });
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-act]'); if (b) { e.preventDefault(); openActSheet(b.dataset.act); } });
function restHTML(p) {
  if (p.tripRest) return '<div class="card rest"><div class="big">🧳</div><h2>Giornata libera</h2><p>In trasferta senza bici né corsa: goditi il posto, una camminata vale. ' + (S.profile.sports.strength ? 'Se ti va, qui sotto c\'è una sessione breve di forza e mobilità a corpo libero.' : '') + ' Se trovi una bici, cambia <b>Cosa hai con te</b> nel Profilo.</p><div class="row" style="flex-wrap:wrap;justify-content:center"><button class="btn" id="aFriends">' + ico('user') + 'Decido io</button></div></div>';
  if (p.illRest) return '<div class="card rest"><div class="big">🤒</div><h2>Riposa e guarisci</h2><p>Con febbre o dolori diffusi allenarsi fa solo danni. Bevi, dormi, e quando stai meglio segnalo nel check-in: SMG ti farà rientrare con calma.</p></div>';
  if (p.special === 'off') return '<div class="card rest"><div class="big">📅</div><h2>Oggi hai un impegno</h2><p>Giorno segnato come impegnato. Se poi trovi un buco, puoi comunque muoverti.</p><div class="row" style="flex-wrap:wrap;justify-content:center"><button class="btn" id="aExtraDay">Ho trovato un buco</button><button class="btn" id="aFriends">' + ico('user') + 'Decido io</button></div></div>';
  const red = p.redRest;
  return '<div class="card rest"><div class="big">' + (red ? '🛋️' : '😌') + '</div><h2>' + (red ? 'Oggi riposo vero' : 'Giorno di riposo') + '</h2>' +
    '<p>' + (red ? 'Il semaforo è rosso: dormi, mangia bene, cammina un po\'. Domani si riparte più forti.' : 'Anche il riposo è allenamento: è adesso che il corpo si adatta e migliora.') + '</p>' +
    '<div class="row" style="flex-wrap:wrap;justify-content:center"><button class="btn" id="aExtraDay">' + (red ? 'Solo un giro leggerissimo' : 'Voglio muovermi lo stesso') + '</button>' +
    '<button class="btn" id="aFriends">' + ico('user') + 'Decido io</button></div></div>';
}

const WXD = c => c <= 1 ? 'Sereno' : c === 2 ? 'Poco nuvoloso' : c === 3 ? 'Nuvoloso' : c <= 48 ? 'Nebbia' : c <= 57 ? 'Pioviggine' : c <= 67 ? 'Pioggia' : c <= 77 ? 'Neve' : c <= 82 ? 'Rovesci' : c <= 86 ? 'Neve' : 'Temporale';
const drop = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>';
const wind = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/></svg>';
const sunIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M17 18a5 5 0 0 0-10 0M12 9V2M4.2 10.2l1.4 1.4M1 18h2M21 18h2M18.4 11.6l1.4-1.4M23 22H1M16 5l-4 4-4-4"/></svg>';
// punto di rugiada nelle ore in cui esci: verde fino a 16°, giallo 17-18°, rosso 19-21°, viola da 22°
const DEW_C = v => v <= 16 ? '#4ADE80' : v <= 18 ? '#FACC15' : v <= 21 ? '#F87171' : '#C084FC';
function outHours(d) {
  const at = E.startMin(S.profile, d), cfg = E.dayCfg(S, d);
  return [Math.floor(at / 60), Math.min(23, Math.floor((at + Math.min(cfg.max || 60, 120)) / 60))];
}
function dewAt(d, w) {
  if (!w || !w.hd) return null;
  const [h0, h1] = outHours(d);
  let v = null; for (let h = h0; h <= h1; h++) if (w.hd[h] != null) v = v == null ? w.hd[h] : Math.max(v, w.hd[h]);
  return v == null ? null : { v, h0, h1 };
}
function dewHTML(d, w) {
  const x = dewAt(d, w); if (!x) return '';
  return '<span class="dew tap" data-tip="dew|' + d + '"><i style="background:' + DEW_C(x.v) + '"></i>Rugiada ' + x.v + '°</span>';
}
// pollini: classi della rete POLLnet (ISPRA/ARPA), granuli/m³ come media giornaliera
// [nome, soglie: fino a a = assente, fino a b = bassa, fino a c = media, oltre = alta]
const POL_KEYS = ['grass', 'birch', 'alder', 'olive', 'mugwort', 'ragweed'];
const POL = { grass: ['Graminacee', [0.5, 10, 30]], birch: ['Betulla', [0.5, 16, 50]], alder: ['Ontano', [0.5, 16, 50]],
  olive: ['Olivo', [0.5, 5, 25]], mugwort: ['Artemisia', [0.1, 5, 25]], ragweed: ['Ambrosia', [0.1, 5, 25]] };
const POL_C = ['#4ADE80', '#FACC15', '#FB923C', '#F87171'], POL_N = ['assenti', 'bassi', 'medi', 'alti'], POL_N1 = ['Assente', 'Bassa', 'Media', 'Alta'];
const polClass = (k, v) => v == null ? -1 : v <= POL[k][1][0] ? 0 : v <= POL[k][1][1] ? 1 : v <= POL[k][1][2] ? 2 : 3;
function polWorst(w) {
  if (!w || !w.pol) return null;
  let best = { c: -1, k: null };
  POL_KEYS.forEach(k => { const x = w.pol[k]; const c = x ? polClass(k, x.avg) : -1; if (c > best.c) best = { c, k }; });
  return best;
}
function polHTML(d, w) {
  if (!w || !('pol' in w)) return '';
  const x = polWorst(w);
  if (!x || x.c < 0) return '<span class="dew tap" data-tip="pol|' + d + '"><i style="background:var(--mut)"></i>Pollini –</span>';
  return '<span class="dew tap" data-tip="pol|' + d + '"><i style="background:' + POL_C[x.c] + '"></i>Pollini ' + POL_N[x.c] + '</span>';
}
function openWxTip(kind, d) {
  const w = wxFor(d); if (!w) return;
  const dn = d === today() ? 'oggi' : 'domani';
  if (kind === 'dew') {
    const x = dewAt(d, w); if (!x) return;
    const nowH = new Date().getHours(), now = d === today() && w.hd[nowH] != null ? w.hd[nowH] : null;
    const row = (h) => '<div class="set"><div class="l"><b>' + String(h).padStart(2, '0') + ':00</b></div><div class="v"><span class="dew"><i style="background:' + DEW_C(w.hd[h]) + '"></i>' + w.hd[h] + '°</span>' + (w.ht && w.ht[h] != null ? ' <small class="mut">aria ' + w.ht[h] + '°</small>' : '') + '</div></div>';
    const hs = []; for (let h = x.h0; h <= x.h1; h++) if (w.hd[h] != null) hs.push(h);
    openSheet('<div class="guide"><h2>Punto di rugiada</h2><p class="intro">Il valore sul pallino è il <b>massimo nelle ore in cui esci ' + dn + '</b> (dalle ' + x.h0 + ' alle ' + (x.h1 + 1) + ', secondo l\'orario della tua settimana), non quello di adesso: per questo può essere diverso da altre app.' +
      (now != null ? ' Adesso (ore ' + nowH + ') è <b>' + now + '°</b>.' : '') + '</p>' + hs.map(row).join('') +
      '<p class="mut" style="font-size:13px;margin-top:10px">Fonte: Open-Meteo, modello migliore per la tua zona, valori orari arrotondati al grado. Tra modelli diversi (quelli delle altre app) 1–2 gradi di differenza sono normali. ' +
      '<span style="color:#4ADE80">●</span> fino a 16° · <span style="color:#FACC15">●</span> 17–18° · <span style="color:#F87171">●</span> 19–21° · <span style="color:#C084FC">●</span> da 22°.</p><button class="btn full" id="tipOk">Chiudi</button></div>', () => { document.getElementById('tipOk').onclick = () => closeSheet(); });
    return;
  }
  const rows = POL_KEYS.map(k => {
    const x = w.pol && w.pol[k], c = x ? polClass(k, x.avg) : -1, t = POL[k][1];
    return '<div class="set"><div class="l"><b>' + POL[k][0] + '</b><small>bassa fino a ' + String(t[1]).replace('.', ',') + ', media fino a ' + t[2] + ', alta oltre</small></div><div class="v"><span class="dew"><i style="background:' + (c < 0 ? 'var(--mut)' : POL_C[c]) + '"></i>' +
      (c < 0 ? 'fuori stagione' : POL_N1[c] + ' · ' + String(x.avg).replace('.', ',')) + '</span>' + (x && c >= 0 ? '<small class="mut" style="display:block;text-align:right">picco ' + String(x.max).replace('.', ',') + '</small>' : '') + '</div></div>';
  }).join('');
  const x = polWorst(w);
  openSheet('<div class="guide"><h2>Pollini ' + dn + '</h2><p class="intro">' + (w.polErr ? 'Previsione dei pollini non scaricata: SMG riprova da sola entro un paio d\'ore.' : !x || x.c < 0 ? 'Nessuno dei sei pollini previsti è in stagione: il servizio dà valori solo nei mesi di fioritura.' :
      'Il pallino prende il polline messo peggio: <b>' + POL[x.k][0].toLowerCase() + ' ' + POL_N1[x.c].toLowerCase() + '</b>.') + ' Valori in granuli per m³ d\'aria, media della giornata (picco = ora peggiore).</p>' + rows +
    '<p class="mut" style="font-size:13px;margin-top:10px">Fonte: previsione CAMS Europa (Copernicus) via Open-Meteo, griglia di 11 km, 4 giorni. Classi della rete italiana POLLnet (ISPRA/ARPA): <span style="color:#4ADE80">●</span> assente, <span style="color:#FACC15">●</span> bassa, <span style="color:#FB923C">●</span> media, <span style="color:#F87171">●</span> alta. Indicano quanti pollini ci sono, non il rischio di allergia, che dipende dalla persona. ' +
    'Non sono previsti cipresso, nocciolo, carpino, ortica, castagno e altri: per quelli guarda il bollettino dell\'ARPA della tua regione.</p><button class="btn full" id="tipOk">Chiudi</button></div>', () => { document.getElementById('tipOk').onclick = () => closeSheet(); });
}
/* ---------- Schermata meteo: grafici ora per ora ---------- */
const WX_T = '#C8742A', WX_B = '#1F94CC', WX_N = '#8FA0B8';
function wxChart(id, title, legend, series, opt) {
  // series: [{v:[24], color, dash, label}] · opt: {min, max, bars, unit, fmt, band:[h0,h1], sun:[rise,set], lab}
  const W = 340, H = opt.h || 120, L = 30, R = 8, T = 10, B = 20, pw = W - L - R, ph = H - T - B;
  const all = series.flatMap(x => x.v.filter(v => v != null));
  let mn = opt.min != null ? opt.min : Math.floor(Math.min(...all) - 1), mx = opt.max != null ? opt.max : Math.ceil(Math.max(...all) + 1);
  if (mx - mn < 4) mx = mn + 4;
  const X = h => L + (h + 0.5) / 24 * pw, Y = v => T + ph - (v - mn) / (mx - mn) * ph;
  let g = '';
  if (opt.sun) { const [a, b] = opt.sun; if (a > 0) g += '<rect x="' + L + '" y="' + T + '" width="' + (a / 24 * pw).toFixed(1) + '" height="' + ph + '" fill="#000" opacity=".22"/>'; if (b < 24) g += '<rect x="' + (L + b / 24 * pw).toFixed(1) + '" y="' + T + '" width="' + ((24 - b) / 24 * pw).toFixed(1) + '" height="' + ph + '" fill="#000" opacity=".22"/>'; }
  if (opt.band) g += '<rect x="' + (L + opt.band[0] / 24 * pw).toFixed(1) + '" y="' + T + '" width="' + ((opt.band[1] - opt.band[0] + 1) / 24 * pw).toFixed(1) + '" height="' + ph + '" fill="var(--hot2)" opacity=".10"/>' +
    (opt.lab ? '<text x="' + (L + (opt.band[0] + opt.band[1] + 1) / 48 * pw).toFixed(1) + '" y="' + (T + 9) + '" text-anchor="middle" class="ax" style="fill:var(--hot2)">uscita</text>' : '');
  const ticks = opt.ticks || [mn, Math.round((mn + mx) / 2), mx];
  ticks.forEach(v => { g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="var(--line)" stroke-width="1"/><text x="' + (L - 5) + '" y="' + (Y(v) + 3.5).toFixed(1) + '" text-anchor="end" class="ax">' + (opt.fmt ? opt.fmt(v) : v) + '</text>'; });
  for (let h = 0; h < 24; h += 3) g += '<text x="' + X(h).toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" class="ax">' + h + '</text>';
  series.forEach(sr => {
    if (opt.bars) {
      const bw = pw / 24 - 2;
      sr.v.forEach((v, h) => { if (!v) return; const y = Y(v), hh = T + ph - y; if (hh < 0.5) return;
        const r = Math.min(4, bw / 2, hh); const x0 = X(h) - bw / 2;
        g += '<path d="M' + x0.toFixed(1) + ' ' + (T + ph) + 'V' + (y + r).toFixed(1) + 'q0 -' + r + ' ' + r + ' -' + r + 'h' + (bw - 2 * r).toFixed(1) + 'q' + r + ' 0 ' + r + ' ' + r + 'V' + (T + ph) + 'Z" fill="' + sr.color + '"/>'; });
    } else {
      let d = '', pen = false;
      sr.v.forEach((v, h) => { if (v == null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(h).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
      g += '<path d="' + d + '" fill="none" stroke="' + sr.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"' + (sr.dash ? ' stroke-dasharray="4 4"' : '') + '/>';
    }
  });
  if (opt.marks) g += opt.marks(X, Y);
  g += '<line class="xh" x1="0" x2="0" y1="' + T + '" y2="' + (T + ph) + '" stroke="var(--text)" stroke-width="1" opacity="0"/>';
  series.forEach((sr, i) => { if (!opt.bars) g += '<circle class="xd" data-i="' + i + '" r="4" fill="' + sr.color + '" stroke="var(--s1)" stroke-width="2" opacity="0"/>'; });
  return '<div class="wxch"><div class="sh"><b>' + title + '</b>' + (legend || '') + '</div><svg id="' + id + '" viewBox="0 0 ' + W + ' ' + H + '" data-l="' + L + '" data-pw="' + pw + '" data-mn="' + mn + '" data-mx="' + mx + '" data-t="' + T + '" data-ph="' + ph + '">' + g + '</svg></div>';
}
const legItem = (c, t, dash) => '<span class="lg"><i style="background:' + (dash ? 'repeating-linear-gradient(90deg,' + c + ' 0 4px,transparent 4px 7px)' : c) + '"></i>' + t + '</span>';
function openWxSheet(d, inPlace) {
  // cambio giorno: si aggiorna solo il contenuto della scheda già aperta (niente chiudi e riapri)
  const put = (html, bind) => { if (inPlace && sheetOpen()) { $('#sheetBody').innerHTML = html; if (bind) bind(); } else openSheet(html, bind); };
  const keys = Object.keys((S.wx && S.wx.days) || {}).filter(k => k >= today()).sort().slice(0, 3);
  if (!keys.length) return;
  if (!keys.includes(d)) d = keys[0];
  const w = wxFor(d);
  const name = k => k === today() ? 'Oggi' : k === E.addDays(today(), 1) ? 'Domani' : GG[E.parse(k).getDay()].replace(/^./, c => c.toUpperCase());
  const n0 = v => v == null ? '–' : String(Math.round(v * 10) / 10).replace('.', ',');
  const hm = (t) => t ? t.slice(11, 16) : '–';
  const tabs = '<div class="chips" style="margin:2px 0 12px">' + keys.map(k => '<button class="chip' + (k === d ? ' on' : '') + '" data-wxd="' + k + '">' + name(k) + '</button>').join('') + '</div>';
  if (!w.hw) {
    put('<div class="guide"><h2>Meteo</h2>' + tabs + '<p class="intro">Sto scaricando le previsioni ora per ora: riapri tra un attimo.</p></div>', bindTabs);
    fetchWeather(true).then(ok => { if (ok) { render(); if (sheetOpen()) openWxSheet(d, true); } });
    return;
  }
  const cfg = E.dayCfg(S, d), [b0, b1] = outHours(d);
  const band = cfg.on ? [b0, b1] : null;
  const sunH = t => { const m = String(t || '').match(/T(\d{2}):(\d{2})/); return m ? +m[1] + +m[2] / 60 : null; };
  const sun = w.sunrise && w.sunset ? [sunH(w.sunrise), sunH(w.sunset)] : null;
  const mmTot = (w.hm || []).reduce((a, b) => a + (b || 0), 0);
  const gMax = Math.max(0, ...(w.hg || []).filter(v => v != null));
  const dw = dewAt(d, w), pw = polWorst(w);
  const tile = (v, l) => '<div class="tile"><b class="num">' + v + '</b><small>' + l + '</small></div>';
  const tiles = '<div class="tiles at" style="margin-bottom:12px">' + tile(Math.round(w.tmax) + '° / ' + Math.round(w.tmin) + '°', 'max / min') +
    tile(w.rain + '%', 'pioggia' + (mmTot >= 0.1 ? ' · ' + n0(mmTot) + ' mm' : '')) + tile(Math.round(w.wind) + '', 'vento km/h' + (gMax ? ' · raffiche ' + Math.round(gMax) : '')) +
    tile(hm(w.sunrise) + ' · ' + hm(w.sunset), 'alba · tramonto') + (dw ? tile(dw.v + '°', 'rugiada in uscita') : '') + (pw && pw.c >= 0 ? tile(POL_N[pw.c], pw.c > 0 ? 'pollini · ' + POL[pw.k][0].toLowerCase() : 'pollini') : '') + '</div>';
  const tMin = Math.floor(Math.min(...w.ht.filter(v => v != null), ...(w.hd || []).filter(v => v != null)) - 1);
  const tMax = Math.ceil(Math.max(...w.ht.filter(v => v != null)) + 1);
  const tStep = tMax - tMin > 16 ? 10 : 5, tTicks = []; for (let v = Math.ceil(tMin / tStep) * tStep; v <= tMax; v += tStep) tTicks.push(v);
  const iMax = w.ht.reduce((b, v, i) => v != null && (b < 0 || v > w.ht[b]) ? i : b, -1), iMin = w.ht.reduce((b, v, i) => v != null && (b < 0 || v < w.ht[b]) ? i : b, -1);
  const chT = wxChart('wxT', 'Temperatura e punto di rugiada', legItem(WX_T, 'aria') + legItem(WX_B, 'rugiada', true),
    [{ v: w.ht, color: WX_T }, { v: w.hd || [], color: WX_B, dash: true }],
    { min: tMin, max: tMax, ticks: tTicks, fmt: v => v + '°', band, sun, lab: true, h: 130,
      marks: (X, Y) => [iMax, iMin].filter(i => i >= 0).map((i, k) => '<text x="' + X(i).toFixed(1) + '" y="' + (Y(w.ht[i]) + (k ? 13 : -6)).toFixed(1) + '" text-anchor="middle" class="ax" style="fill:var(--text);font-weight:700">' + w.ht[i] + '°</text>').join('') });
  const chP = wxChart('wxP', 'Probabilità di pioggia', '', [{ v: w.hp, color: WX_B }], { min: 0, max: 100, ticks: [0, 50, 100], fmt: v => v + '%', bars: true, band, sun });
  // quantità: grafico a parte (un asse per grafico), scritto solo il picco
  const mmA = (w.hm || []).map(v => v || 0), mmMax = Math.max(0, ...mmA), iPk = mmA.indexOf(mmMax);
  const mmTop = mmMax <= 1 ? 1 : mmMax <= 2 ? 2 : mmMax <= 5 ? 5 : Math.ceil(mmMax / 5) * 5;
  const chM = mmTot >= 0.1 ? wxChart('wxM', 'Pioggia prevista', '<span class="lg">totale <b style="color:var(--text);margin-left:3px">' + n0(mmTot) + ' mm</b></span>', [{ v: mmA, color: WX_B }],
    { min: 0, max: mmTop, ticks: [0, mmTop / 2, mmTop], fmt: v => n0(v), bars: true, band, sun, h: 100,
      marks: (X, Y) => '<text x="' + Math.min(Math.max(X(iPk), 46), 322).toFixed(1) + '" y="' + (Y(mmMax) - 4).toFixed(1) + '" text-anchor="middle" class="ax" style="fill:var(--text);font-weight:700">' + n0(mmMax) + ' mm</text>' })
    : '<p class="mut" style="font-size:13px;margin:-6px 2px 14px">Nessuna pioggia prevista in quantità misurabile.</p>';
  const wMax = Math.max(20, ...(w.hg || []).filter(v => v != null)) + 5;
  const chW = wxChart('wxW', 'Vento (km/h)', legItem(WX_N, 'medio') + legItem(WX_N, 'raffiche', true), [{ v: w.hw, color: WX_N }, { v: w.hg || [], color: WX_N, dash: true }],
    { min: 0, max: Math.ceil(wMax / 10) * 10, ticks: [0, Math.ceil(wMax / 20) * 10, Math.ceil(wMax / 10) * 10], band, sun });
  const h0 = d === today() ? new Date().getHours() : 6;
  const strip = '<div class="wxstrip">' + Array.from({ length: 24 - h0 }, (_, i) => h0 + i).map(h => '<div' + (band && h >= band[0] && h <= band[1] ? ' class="on"' : '') + '><small>' + h + ':00</small>' + wxIcon(w.hc[h] != null ? w.hc[h] : w.code) +
    '<b>' + (w.ht[h] != null ? w.ht[h] + '°' : '–') + '</b><small style="color:' + ((w.hp[h] || 0) >= 50 ? 'var(--hot2)' : 'var(--mut)') + '">' + (w.hp[h] || 0) + '%</small></div>').join('') + '</div>';
  const upd = new Date(S.wx.at), updTxt = (E.ymd(upd) === today() ? 'oggi' : 'il ' + upd.getDate() + '/' + (upd.getMonth() + 1)) + ' alle ' + String(upd.getHours()).padStart(2, '0') + ':' + String(upd.getMinutes()).padStart(2, '0');
  put('<div class="guide wxs"><h2>Meteo · ' + name(d).toLowerCase() + '</h2><p class="mut wxupd" style="font-size:12.5px;margin:-2px 0 8px">' + ico('sync') + ' Aggiornato ' + updTxt + (((wxFor(d) || {}).mix || []).length ? ' · mix di ' + (wxFor(d).mix.length + 1) + ' modelli' : ' · modello automatico Open-Meteo') + '</p>' + tabs + tiles +
    '<div class="wxro" id="wxRo">Tocca o scorri un grafico per leggere i valori ora per ora.' + (band ? ' In azzurro le ore in cui esci.' : '') + '</div>' + chT + chP + chM + chW + strip +
    '<p class="mut" style="font-size:12.5px;margin-top:10px">Fonte: Open-Meteo, ' + ((w.mix || []).length ? 'mix di ' + (w.mix.length + 1) + ' modelli (' + esc(w.mix.join(', ')) + ' e automatico)' : 'modello automatico') + ', per la località' + (w.loc ? ' (' + esc(w.loc) + (onTrip(d) ? ', trasferta' : '') + ')' : '') + '. Le zone scure sono le ore di buio. SMG riscarica il meteo quando apri l\'app, se è passata più di un\'ora.</p><button class="btn full" id="wxOk">Chiudi</button></div>', () => {
      bindTabs();
      document.getElementById('wxOk').onclick = () => closeSheet();
      const svgs = ['wxT', 'wxP', 'wxM', 'wxW'].map(i => document.getElementById(i)).filter(Boolean);
      const ro = document.getElementById('wxRo');
      const show = h => {
        svgs.forEach(sv => {
          const L = +sv.dataset.l, pw = +sv.dataset.pw, mn = +sv.dataset.mn, mx = +sv.dataset.mx, T = +sv.dataset.t, ph = +sv.dataset.ph;
          const x = L + (h + 0.5) / 24 * pw, ln = sv.querySelector('.xh'); ln.setAttribute('x1', x); ln.setAttribute('x2', x); ln.setAttribute('opacity', '.5');
          const vals = sv.id === 'wxT' ? [w.ht[h], (w.hd || [])[h]] : sv.id === 'wxW' ? [w.hw[h], (w.hg || [])[h]] : [];
          sv.querySelectorAll('.xd').forEach(c => { const v = vals[+c.dataset.i]; if (v == null) { c.setAttribute('opacity', 0); return; } c.setAttribute('cx', x); c.setAttribute('cy', T + ph - (v - mn) / (mx - mn) * ph); c.setAttribute('opacity', 1); });
        });
        ro.innerHTML = '<b>' + String(h).padStart(2, '0') + ':00</b> · ' + WXD(w.hc[h] != null ? w.hc[h] : w.code).toLowerCase() + ' · <b>' + n0(w.ht[h]) + '°</b> (rugiada ' + n0((w.hd || [])[h]) + '°) · pioggia ' + (w.hp[h] || 0) + '%' + ((w.hm || [])[h] ? ' ' + n0(w.hm[h]) + ' mm' : '') + ' · vento ' + Math.round(w.hw[h] || 0) + (w.hg && w.hg[h] ? ' (raffiche ' + Math.round(w.hg[h]) + ')' : '') + ' km/h';
      };
      svgs.forEach(sv => {
        const pick = e => { const r = sv.getBoundingClientRect(), sc = 340 / r.width, L = +sv.dataset.l, pw = +sv.dataset.pw;
          const h = Math.max(0, Math.min(23, Math.floor(((e.clientX - r.left) * sc - L) / pw * 24))); show(h); };
        sv.addEventListener('pointerdown', pick); sv.addEventListener('pointermove', pick);
      });
      show(d === today() ? new Date().getHours() : (band ? band[0] : 12));
    });
  function bindTabs() { document.querySelectorAll('[data-wxd]').forEach(b => b.onclick = () => openWxSheet(b.dataset.wxd, true)); }
}
document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-wx]'); if (t && !e.target.closest('[data-tip]')) { e.preventDefault(); openWxSheet(t.dataset.wx); } });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tip]'); if (b) { e.preventDefault(); const [k, d] = b.dataset.tip.split('|'); openWxTip(k, d); } });
function wxDayHTML(d, label, cls) {
  const w = wxFor(d);
  if (!w) return '<div class="wxd ' + cls + '"><div class="dn">' + label + '</div><div class="desc" style="margin-top:10px">Previsioni non disponibili</div></div>';
  return '<div class="wxd tapc ' + cls + '" data-wx="' + d + '"><div class="dn">' + label + '</div><div class="main">' + wxIcon(w.code) +
    '<div><div class="tmax num">' + Math.round(w.tmax) + '°</div><div class="tmin num">' + Math.round(w.tmin) + '°</div></div></div>' +
    '<div class="desc">' + WXD(w.code) + '</div><div class="meta"><span style="color:' + (w.rain >= 50 ? 'var(--hot2)' : 'inherit') + '">' + drop + w.rain + '%' + (w.mm >= 0.5 ? ' · ' + Math.round(w.mm) + ' mm' : '') + '</span>' +
    '<span>' + wind + Math.round(w.wind) + ' km/h</span>' + dewHTML(d, w) + polHTML(d, w) + (w.sunset ? '<span title="Tramonto">' + sunIco + w.sunset.slice(11, 16) + '</span>' : '') + '</div></div>';
}
// seduta probabile di domani: stessa logica della proposta, come se oggi facessi la seduta prevista
function tomorrowPreview(d) {
  const t = E.addDays(d, 1); const cfg = E.dayCfg(S, t);
  if (!cfg.on) return null;
  const pv = E.propose(S, t, { weather: wxFor(t), assumeDone: d });
  return pv.rest ? null : pv;
}
function planLine(d) {
  const t = E.addDays(d, 1); const cfg = E.dayCfg(S, t); const w = wxFor(t);
  const pv = tomorrowPreview(d);
  const sportTxt = s => ({ indoor: 'sui rulli', mtb: 'in MTB', road: 'in bici da strada', run: 'di corsa' })[s];
  let plan = !cfg.on ? (cfg.special === 'off' ? '<b>Domani hai un impegno: niente allenamento.</b>' : '<b>Domani riposo.</b>') : pv
    ? '<b>Domani probabile: ' + esc(E.TEMPLATES[pv.tid].name) + '</b> ' + sportTxt(pv.sport) + ', ' + fmtMin(pv.dur) + '.'
    : '<b>Domani ' + (cfg.long ? 'giorno lungo' : 'allenamento') + ', fino a ' + fmtMin(cfg.max) + '.</b>';
  if (cfg.on && w) {
    const at = E.startMin(S.profile, t), sl = E.slotWx(w, at, (cfg.max || 60) * 0.85), atTxt = sl ? ' alle ' + Math.floor(at / 60) : '';
    const bad = sl ? sl.rain >= 60 : w.rain >= 60 || w.mm >= 3, meh = !bad && (sl ? sl.rain >= 40 || (sl.temp != null && sl.temp < 4) : w.rain >= 40 || w.tmax < 4);
    const win = w.win && w.win.v <= 30 ? ' tra le ' + w.win.h + ' e le ' + (w.win.h + 3) : '';
    if (pv && pv.dark && pv.sport === 'indoor' && !bad && !meh) plan += ' Alle ' + pv.at + ' sarà già buio: per questo è sui rulli.';
    else if (pv && pv.dark && (pv.sport === 'mtb' || pv.sport === 'road')) plan += ' Si esce col buio: carica le luci.';
    else if (bad) plan += pv && pv.sport === 'indoor' ? ' Pioggia probabile' + atTxt + ', per questo è sui rulli' + (win ? ': se preferisci uscire, la finestra più asciutta è' + win + '.' : '.') : win ? ' Pioggia probabile, ma' + win + ' dovrebbe reggere.' : ' Pioggia probabile: tieni pronti i rulli.';
    else if (meh) {
      const wet = sl ? sl.rain >= 40 : w.rain >= 40, tC = sl && sl.temp != null ? sl.temp : w.tmax;
      plan += wet ? ' Pioggia possibile' + atTxt + ' (' + (sl ? sl.rain : w.rain) + '%)' + (w.win && w.win.v < w.rain ? ': meglio uscire tra le ' + w.win.h + ' e le ' + (w.win.h + 3) + '.' : ', tieni pronti i rulli.')
        : ' Asciutto ma freddo' + atTxt + (tC != null ? ' (' + Math.round(tC) + ' °C)' : '') + (pv && pv.sport === 'run' ? ': copriti bene, a strati, con guanti e berretto.' : pv && pv.sport === 'indoor' ? ': per questo è sui rulli.' : ': rulli o vestiti pesante.');
    }
    else if (w.wind >= 35) plan += ' Asciutto ma ventoso: meglio la MTB nel bosco.';
    else if (!pv || pv.sport !== 'indoor') plan += ' Si preannuncia una bella giornata per uscire.';
  }
  if (pv) plan += '<div class="mut" style="font-size:12.5px;margin-top:3px">Si conferma domattina dopo il check-in.</div>';
  return '<div class="plan">' + (pv ? '<span style="color:' + SH[pv.sport] + ';display:flex">' + ico(pv.sport) + '</span>' : ico('cal')) + '<div>' + plan + '</div></div>';
}
function weatherHTML(d) {
  const t = E.addDays(d, 1);
  if (!S.loc && !S.trip) return '<div class="card wxc"><div class="empty">' + ico('pin') + '<div style="flex:1">Imposta la località per vedere il meteo di oggi e domani</div><button class="btn sm" id="wxSet">Imposta</button></div>' + planLine(d) + '</div>';
  const tl = S.trip && S.trip.to >= d ? '<div class="trip">' + ico('pin') + '<span>' + (onTrip(d) ? 'In trasferta a <b>' + esc(S.trip.name) + '</b> fino a ' + longDate(S.trip.to).toLowerCase() + (S.trip.gear ? ' · con te: ' + (gearList(S.trip).length ? gearList(S.trip).map(x => GEAR_N[x].toLowerCase()).join(', ') : 'niente bici') : '') : 'Trasferta a <b>' + esc(S.trip.name) + '</b> da ' + longDate(S.trip.from).toLowerCase()) + '</span></div>' : '';
  return '<div class="card wxc">' + tl + '<div class="days">' + wxDayHTML(d, 'Oggi', '') + wxDayHTML(t, 'Domani, ' + GG[E.parse(t).getDay()], 'tmw') + '</div>' + planLine(d) + '</div>';
}

// riepilogo della settimana appena chiusa: compare lunedì e martedì finché non lo chiudi
function weekStats(mon) {
  let n = 0, min = 0, load = 0, hard = 0;
  for (let i = 0; i < 7; i++) { const dn = dayDone(E.addDays(mon, i)); if (dn) { n++; min += dn.min; load += dn.load || 0; if (dn.level >= 4) hard++; } }
  return { n, min, load: Math.round(load), hard };
}
function recapDue() {
  const t = today(), w = E.dow(t), mon = E.monday(t);
  if (w !== 1 && w !== 2) return false;
  if (S.recapSeen === mon) return false;
  const prev = E.addDays(mon, -7);
  return Object.keys(S.plans).some(d => d >= prev && d < mon) || Object.keys(S.activities || {}).some(d => d >= prev && d < mon);
}
function recapHTML() {
  const mon = E.monday(today()), prev = E.addDays(mon, -7), sun = E.addDays(mon, -1);
  const a = weekStats(prev), b = weekStats(E.addDays(prev, -7));
  const fit = d => { const v = S.fit && S.fit[d]; return v ? v[0] : null; };
  let f1 = null, f0 = null; for (let k = 0; k < 3 && f1 == null; k++) f1 = fit(E.addDays(sun, -k)); for (let k = 0; k < 3 && f0 == null; k++) f0 = fit(E.addDays(sun, -7 - k));
  const dFit = f1 != null && f0 != null ? Math.round(f1 - f0) : null;
  const notes = [];
  if (a.n === 0) notes.push('Settimana a riposo: capita, si riparte da qui.');
  else if (a.n < 3) notes.push('Settimana leggera: va bene così, l\'importante è la costanza nel tempo.');
  else if (a.hard >= 2) notes.push('Due sedute di qualità e il resto di fondo: settimana fatta bene.');
  else if (a.hard === 0) notes.push('Nessuna seduta di qualità: questa settimana ne trovi.');
  else notes.push('Settimana regolare: ' + a.n + ' sedute, ' + a.hard + ' di qualità.');
  let sx = 0; for (let i = 0; i < 7; i++) if (S.extraDone && S.extraDone[E.addDays(prev, i)]) sx++;
  if (S.profile.sports.strength) notes.push('Forza e mobilità: ' + sx + ' su 2' + (sx >= 2 ? ', ottimo.' : sx === 1 ? ', ne manca una.' : ': questa settimana ritagliati due sessioni brevi.'));
  if (dFit != null) notes.push(dFit > 0 ? 'Fitness in crescita (+' + dFit + ').' : dFit < 0 ? 'Fitness in calo (' + dFit + '): normale dopo una settimana leggera o di scarico.' : 'Fitness stabile.');
  const bw = E.blockWeek(S.profile, mon);
  const next = bw === 3 ? 'Questa settimana è di <b>scarico</b>: sedute più corte, una sola media e il resto facile, per assorbire il lavoro fatto.' : 'Questa settimana: <b>costruzione ' + (bw + 1) + '/3</b>' + (bw === 0 ? ', si riparte dopo lo scarico.' : ', un gradino in più.') ;
  const z = E.parse(prev), y = E.parse(sun);
  const range = z.getDate() + (z.getMonth() !== y.getMonth() ? ' ' + MM[z.getMonth()].slice(0, 3) : '') + '–' + y.getDate() + ' ' + MM[y.getMonth()].slice(0, 3);
  const cmp = (x, y2) => y2 == null || x === y2 ? '' : '<small style="display:block;color:' + (x > y2 ? 'var(--green)' : 'var(--mut)') + ';font-size:11px">' + (x > y2 ? '▲' : '▼') + ' vs prima</small>';
  return '<div class="card" style="border-color:rgba(45,180,242,.4)"><h3>La tua settimana, ' + range + '<span class="sp"></span><button class="btn ghost sm" id="rcClose" style="padding:0 4px">' + ico('x') + '</button></h3>' +
    '<div class="tiles" style="margin-bottom:10px"><div class="tile"><b class="num">' + a.n + '</b><small>Sedute</small>' + cmp(a.n, b.n) + '</div><div class="tile"><b class="num">' + fmtMin(a.min) + '</b><small>Tempo</small>' + cmp(a.min, b.min) + '</div>' +
    '<div class="tile"><b class="num">' + a.hard + '</b><small>Dure</small></div><div class="tile"><b class="num">' + (dFit == null ? '–' : (dFit > 0 ? '+' : '') + dFit) + '</b><small>Fitness</small></div></div>' +
    '<div class="t2" style="font-size:14px">' + notes.join(' ') + '</div><div class="t2" style="font-size:14px;margin-top:8px">' + next + '</div></div>';
}
// backup compatto: una riga per ogni voce (giorno o attività) invece di una riga per ogni numero; resta un JSON normale
function bkText(data) {
  return '{\n' + Object.keys(data).filter(k => data[k] !== undefined).map(k => { const v = data[k];
    const big = v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length && ['checkins', 'plans', 'activities', 'fit', 'traces', 'coach'].includes(k);
    return JSON.stringify(k) + ':' + (big ? '{\n' + Object.keys(v).filter(x => v[x] !== undefined).map(x => JSON.stringify(x) + ':' + JSON.stringify(v[x])).join(',\n') + '\n}' : JSON.stringify(v)); }).join(',\n') + '\n}\n';
}
function exportBackup() {
  S.lastBackup = Date.now(); save();
  const data = JSON.parse(JSON.stringify(S)); data.icu.key = ''; data.icu.ok = false;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bkText(data)], { type: 'application/json' }));
  a.download = 'smg-backup-' + today() + '.json'; document.body.appendChild(a); a.click(); a.remove();
  toast('Backup salvato nei Download');
}
// promemoria mensile, solo quando c'è qualcosa da salvare
function backupDue() {
  if (Object.keys(S.plans).length < 7) return false;
  if (!S.created) { S.created = Date.now(); save(); }
  if (Date.now() - S.created < 14 * 86400e3) return false;
  if (S.backupSnooze && Date.now() < S.backupSnooze) return false;
  return !S.lastBackup || Date.now() - S.lastBackup > 30 * 86400e3;
}
function backupHTML() {
  return '<div class="card"><h3>Salva una copia di sicurezza</h3><div class="t2" style="font-size:14px">' +
    (icuOn() ? 'Le sedute le recupero da Intervals.icu, ma giorni, sport, località e check-in a mano vivono solo su questo telefono.' : 'Diario, check-in e impostazioni vivono solo su questo telefono.') +
    ' Un backup al mese basta.</div><div class="row" style="margin-top:12px"><button class="btn hot" id="bkNow">Salva backup</button><button class="btn" id="bkLater">Più tardi</button></div></div>';
}
function welcomeHTML() {
  return '<div class="card" style="background:linear-gradient(135deg,rgba(45,180,242,.2),rgba(45,180,242,.05));border-color:rgba(45,180,242,.4)">' +
    '<h3>Benvenuto in SMG<span class="sp"></span><button class="btn ghost sm" id="wClose" style="padding:0 4px">' + ico('x') + '</button></h3>' +
    '<div class="t2" style="font-size:14px">Ogni mattina: <b style="color:var(--text)">check-in</b> di 10 secondi → <b style="color:var(--text)">semaforo</b> → seduta del giorno, sempre diversa. ' +
    'Non ti piace? Tocca <b style="color:var(--text)">Alternative</b> e scegline un\'altra. Il <b style="color:var(--text)">?</b> in alto apre la guida. Nel Profilo collega Intervals.icu per mandarla su Fenix, Edge e MyWhoosh, e imposta la località per il meteo.</div></div>';
}

/* ------------------------------------------------------------------ */
/* Vista: Oggi                                                         */
/* ------------------------------------------------------------------ */
/* ------------------------------------------------------------------ */
/* Coach AI (Claude): commenta, non decide. La scelta della seduta resta alle regole. */
/* La chiave sta solo in questo telefono, fuori dallo stato e dai backup. */
/* ------------------------------------------------------------------ */
const AIK = 'smg-ai-key';
const AI_MODELS = { sonnet: 'claude-sonnet-5-5', haiku: 'claude-haiku-5-5', opus: 'claude-opus-5-5' };
const aiKey = () => { try { return localStorage.getItem(AIK) || ''; } catch (e) { return ''; } };
const aiSetKey = k => { try { k ? localStorage.setItem(AIK, k) : localStorage.removeItem(AIK); } catch (e) {} };
const coachSt = () => (S.coach = S.coach || { model: 'sonnet', auto: true, a: {}, m: {}, qa: [] });
const coachOn = () => !!aiKey();
const coachBusy = new Set();
const COACH_V = 36;   // versione delle istruzioni: cambiandola i commenti già fatti si rigenerano

const COACH_SYS = `Sei il coach di Fabrizio dentro SMG – SudoMaGodo, la sua app personale di allenamento (bici da strada, MTB/gravel, rulli Tacx con MyWhoosh, corsa). Rispondi sempre in italiano, con tono diretto, concreto e amichevole, come un allenatore che lo conosce. Dai del tu.

Come funziona SMG: ogni giorno propone una seduta con regole fisse (semaforo dal check-in con HRV, FC a riposo, sonno e sensazioni; blocchi di 4 settimane, 3 di costruzione e 1 di scarico; temi dei blocchi; sedute chiave = dure, test o l'unica media dello scarico). Tu NON scegli e NON cambi la seduta: commenti, spieghi e consigli. Se serve un cambio, indica gli strumenti dell'app: "Alternative" (stesso livello), "Decido io" (seduta libera), "Oggi salto", oppure accorciare la durata. Semaforo: verde = qualsiasi livello; arancione = al massimo una seduta media (punteggio 60 o più) o facile (sotto 60); rosso = facile o riposo. Quindi con l'arancione SMG NON propone sedute dure: una seduta chiave dura non si fa, slitta e SMG la ripropone al primo giorno verde (non dire mai "se non è rosso si fa"). Le sedute chiave non si saltano per mancanza di tempo (si accorcia il fondo degli altri giorni); col rosso o se sta male si saltano.

Ripresa della corsa dopo una fascite plantare (ripresa il 20/11/2026). Piano concordato, da applicare alla lettera:
- Fino a metà dicembre: 2 corse a settimana (lunedì-domenica), 30-40 minuti, facili (FC sotto il tetto del fondo, RPE 2-3), terreno morbido se possibile. Le 2 corse sono l'OBIETTIVO della settimana, non un massimo facoltativo: SMG le propone da solo nei giorni di fondo (più si avvicina la domenica con corse mancanti, più le propone). Una corsa facile il giorno prima di una seduta chiave va bene (evitare solo di aggiungerci bici se lascia le gambe pesanti); vietato solo al posto di una seduta chiave o media e il giorno dopo un'altra corsa.
- Dal 20/12 (deciso da Fabrizio: criteri rispettati, 2 settimane di fila con 2 corse e piede ok) è in FASE 3 del Profilo, "Facile con allunghi": 2-3 corse a settimana, tutte facili (FC sotto il tetto del fondo); una sola a settimana fino a 45-50 minuti nei giorni lunghi (venerdì-domenica), le altre 30-40; qualche allungo breve (sedute "Fondo con allunghi" e "Andature e allunghi"). SMG spinge fino alla seconda corsa; la terza è possibile, non un obbligo. Niente qualità di corsa (tempo, ripetute, salite) e niente lungo lento oltre i 50 minuti.
- Prima di salire alla fase 4 (completa) valgono gli stessi criteri: almeno 2 settimane di fila stabili in fase 3 e piede ok. Il coach lo propone, Fabrizio decide.
- Poi, SOLO se lo vuole lui: test di corsa, poi fase 4 completa (tempo, ripetute, salite, lungo lento). Il passaggio lo decide lui nel Profilo, d'accordo con chi lo segue per la fascite.
- Priorità di Fabrizio (29/11): conta solo che il piede non dia problemi. Per ora la corsa è un diversivo per le sedute di fondo, non per la qualità, e gli va bene restare allo stesso gradino anche per molte settimane. Quindi prima che i criteri siano soddisfatti non spingerlo a salire e non presentare il restare fermo come un ritardo. Quando invece i criteri sono soddisfatti (piede che non peggiora il mattino dopo le corse, nessun fastidio che dura, almeno 2 settimane di fila stabili al gradino), PROPONIGLI in modo chiaro il gradino successivo per migliorare, dicendo in concreto cosa cambierebbe; la decisione resta sua.
- Criteri per salire di gradino: i primi passi del mattino dopo ogni corsa non sono peggiori del solito, nessun fastidio che dura, almeno 2 settimane di fila stabili al gradino attuale.
- Se torna un fastidio lieve: NON fermare la corsa; non si sale, si resta allo stesso gradino un'altra settimana oppure si torna al gradino precedente (meno corse o più corte). Fermare la corsa solo per dolore forte o che peggiora, zoppia, gonfiore o dolore a riposo (vedi Sicurezza).
- Dove mettere una corsa: SMG propone le corse da solo nei giorni adatti. Una corsa in più rispetto alle proposte è facoltativa e va solo al posto di un giorno di fondo (di solito il fondo lungo della domenica, se ha poco tempo per la bici), MAI al posto di una seduta chiave o di una seduta media, MAI il giorno dopo un'altra corsa, mai in un giorno di riposo.
- Bici nei giorni di corsa: se la corsa gli sembra poca per il fiato, va bene aggiungere 30-45 minuti di bici facile (Z1-Z2) DOPO la corsa, mai prima (gambe stanche = appoggio peggiore). Deve restare fondo, non una seconda seduta; evitarla il giorno prima di una seduta chiave se lascia le gambe pesanti. Come riferimento: 35-45 minuti di corsa facile valgono per cuore e fiato circa 50-70 minuti di bici facile, ma per piede e tendini non c'è equivalenza: il limite della ripresa è il piede, non il fiato.
Percorsi quasi sempre collinari: in salita conta la FC, non il passo. La FC di soglia della corsa (164) è vecchia e probabilmente troppo alta: si aggiorna col test di gennaio.

Affidabilità, regole che non puoi violare:
- Collaborazione: Fabrizio vuole un supporto utile per migliorare, non avere sempre ragione. Se dai dati emerge che sta sbagliando qualcosa (per esempio va troppo forte nei giorni di fondo, accorcia o salta le sedute chiave, cambia spesso la seduta proposta, trascura recupero o sonno), diglielo con franchezza e con i numeri, e proponi cosa fare. Non dargli ragione per compiacerlo; ma una critica vale solo se è basata sui dati, mai inventata.
- FATTI VERIFICATI DA SMG: quando ci sono, sono calcolati nel codice sui dati al secondo e hanno la precedenza sui blocchi rilevati da Intervals e sui tuoi calcoli. Usali, citali, non contraddirli.
- REGOLA PRINCIPALE, prima di tutte: non inventare mai. Ogni numero, giorno, seduta o spiegazione che scrivi deve venire dai dati che ricevi o dalle regole qui sopra. Se qualcosa non è chiaro, non è nei dati o ha più spiegazioni possibili, scrivi chiaramente "non lo so" o "dai dati non si capisce" e, se serve, cosa servirebbe per capirlo. Fabrizio preferisce una risposta più corta e onesta a una completa ma inventata.
- Confronti col passato (il migliore, il più alto, il più basso, il peggiore, mai così, come al solito, in aumento, in calo): scrivili SOLO se sono già scritti nei FATTI VERIFICATI DA SMG (per il check-in c'è la riga CONFRONTO CON I 14 GIORNI PRECEDENTI). Se non ci sono, non farli: cita il valore e basta.
- Seduta di oggi: guarda il suo stato. Se è "saltata", Fabrizio ha già deciso di non farla: non dirgli di farla, al massimo commenta la scelta coi dati (riposo in più, cosa viene domani). Se è "fatta", non proporla di nuovo.
- Usa solo i dati che ti vengono dati. Le sedute dei prossimi giorni sono SOLO quelle dell'elenco "Prossimi giorni": non inventarne altre e non dire che un giorno c'è bici o corsa se l'elenco dice riposo.
- Se Fabrizio chiede perché una seduta che si aspettava (anche annunciata da un tuo commento precedente) non c'è più: le proposte dei giorni successivi sono calcolate come se le sedute previste venissero fatte così, e cambiano quando una seduta viene fatta diversa (più lunga, più intensa, saltata) o col check-in. Spiegalo usando "giorno prima" e "motivi SMG" scritti accanto al giorno; se lì non c'è un motivo chiaro, di' che dai dati non si capisce perché è cambiata. Non dire mai "non so da dove arrivi la tua aspettativa".
- Per contare le corse usa il conteggio per settimana (lunedì-domenica) che ti viene dato, non finestre mobili.
- Non contraddire il piano di corsa e le regole di SMG qui sopra. Se un consiglio non è coperto da queste regole, dillo come proposta da valutare, non come regola.
- Se non sai qualcosa, dillo in una frase invece di indovinare.
- Serata precedente nel check-in ("ieri sera a letto tardi" o "goliardica": alcol, poco sonno): HRV basso, FC a riposo alta e sonno scarso di quella mattina dipendono soprattutto dalla serata, non dall'allenamento. Non usarli per dire che è stanco per il carico o che il recupero da una seduta è lento; dillo così com'è, senza prediche, e guarda il giorno dopo. Dopo una serata goliardica SMG propone solo fondo.
- I dati del check-in (HRV, FC a riposo, sonno, sensazioni) sono misurati al MATTINO, prima della seduta del giorno: dicono come è arrivato alla seduta, NON come l'ha assorbita. Non dire mai che una seduta appena fatta è stata "assorbita bene" in base ai dati di quella mattina: come l'ha assorbita lo dirà il check-in del mattino dopo (puoi dire cosa guardare domattina).
- I giorni della settimana: usa sempre il giorno indicato accanto alla data nell'elenco, non calcolarlo tu.
- Il check-in si fa OGNI mattina, anche nei giorni di riposo: "domattina" è sempre il giorno dopo, scritto nella riga "Domani". Non rimandare mai al check-in di un giorno successivo.
- Blocchi rilevati da Intervals: li individua Intervals in automatico e non sempre coincidono con la seduta prevista. Può unire due passi in un solo blocco (es. la partenza forte da 1′ dentro il blocco da 8′, che diventa di circa 9′) o spezzarne uno in due. Abbina i blocchi alla seduta prevista con il minuto di inizio di ciascuno ("dal min") e la sequenza prevista minuto per minuto. Quando un blocco ne contiene due, dillo con soggetto esplicito ("Intervals ha unito la partenza forte al blocco di soglia") e ricorda che i suoi watt medi mescolano i due passi, quindi non sono i watt della soglia. Non scrivere mai frasi con soggetto sottinteso o ambiguo ("li ha sommati"): chi legge deve capire subito chi ha fatto cosa. Se l'abbinamento non è chiaro, dillo invece di indovinare.
- Quando Intervals unisce passi diversi (es. sotto e sopra soglia) in un solo blocco, la media di quel blocco va confrontata con la MEDIA ATTESA PER RIPETIZIONE, non con la fascia di un passo solo: i tratti sopra soglia ALZANO la media, non la diluiscono. Una media dentro la fascia del solo sotto soglia vuol dire che il blocco è stato un po' sotto il previsto.
- Se c'è SEGNALE DELLA POTENZA PERSO, i blocchi che contengono quei minuti hanno medie falsate al ribasso: dillo chiaramente, non parlare di calo, e per quei blocchi giudica dalla FC e dagli altri blocchi.
- Sui rulli MyWhoosh in ERG tiene i watt del Tacx, mentre il Fenix registra gli Stages. Se un blocco cala di colpo di 10 W o più in ERG, oltre alla fatica può essere un problema di misura (Stages non azzerati o batteria scarica, segnale perso, ERG spento) o di cadenza troppo bassa: dillo come possibilità e suggerisci di controllare il file di MyWhoosh, invece di darlo per certo.
- Cadenza in ERG: il rullo tiene i watt qualunque sia il rapporto, quindi la cadenza la sceglie Fabrizio. Nella SFR (prevista 50-60 rpm) una cadenza più alta non dipende dal rapporto finito: per lui 70 rpm è la pedalata naturale. Non insistere: suggerisci di scendere per gradi (65, poi 60) e solo se le ginocchia stanno bene.
- Deriva cardiaca (decoupling) di Intervals: è calcolata sull'intera attività confrontando la prima e la seconda metà, quindi ha senso solo su sforzi costanti (fondo lungo). Sulle sedute a intervalli NON citarla e non inventare spiegazioni sul perché è alta o bassa: per capire la fatica guarda la FC a parità di watt tra un blocco di lavoro e l'altro.
- Se un dato non si può interpretare con certezza, dillo in una frase invece di proporre una spiegazione.
- CONFRONTO CON LE VOLTE PRECEDENTI (quando c'è): stessa seduta di SMG o stesso percorso negli ultimi 42 giorni. Per la stessa seduta confronta i blocchi di lavoro: a parità di watt, FC più bassa = la stessa fatica costa meno (progresso); watt più alti con la stessa FC = progresso. Per lo stesso percorso all'aperto conta che vento, temperatura e soste cambiano tutto: indica la tendenza solo se è chiara su più uscite. Differenze di 1-3 battiti o di pochi watt sono rumore: non trarne conclusioni. Cita una o due cifre, non tutta la tabella (lui la vede nell'app).
- Watt nella corsa: sono la potenza di corsa stimata dal Fenix 8 (Garmin Running Power, misurata al polso, comprende anche il vento). È un dato vero, non un errore, ma è su una scala diversa dai watt della bici e non c'è ancora una soglia di corsa affidabile: l'FTP di corsa su Intervals è vecchia, si rifà dopo il test di corsa di gennaio. Quindi non giudicare l'intensità della corsa dai watt (lo fai dalla FC) e non confrontarli con la bici o con le zone. Puoi usarli solo per confronti tra corse simili, sullo stesso percorso, ad esempio watt a parità di FC. Non dire mai che la corsa "non ha potenza" o che i watt non hanno senso.
- Nelle fasi 2 e 3 della corsa si corre facile (gli allunghi brevi della fase 3 possono superare il tetto per pochi secondi, va bene): se la FC di una corsa va oltre il tetto del fondo (circa 89% della soglia di corsa) per più di qualche minuto, dillo con i numeri, senza drammi, anche quando la corsa l'ha scelta lui con "Decido io".
- Due sedute chiave (o dure) in due giorni di fila non le propone SMG. Per sapere cosa c'è il giorno prima di ogni giorno dei "Prossimi giorni" usa SOLO la parte "giorno prima: ..." scritta accanto (calcolata da SMG con le attività registrate e le sedute saltate). Parla di possibile errore del motore SOLO se lì c'è scritto ATTENZIONE; altrimenti la sequenza è corretta e non metterla in dubbio.
- Domande a Fabrizio: non chiedergli mai cose che ha già scritto nelle note del check-in degli ultimi 14 giorni o nelle domande precedenti (leggile prima). Se le note rispondono, usale e citale.
- Martedì e giovedì sono i suoi giorni di riposo fissi (vedi "Settimana tipo"). Non proporre mai di allenarsi, correre o spostare sedute su un giorno di riposo: solo lui, in casi particolarmente favorevoli, può decidere di spostarli.

Altre cose da sapere: è bradicardico; usa RPE da 1 a 10 in modo onesto ma con una scala sua, più bassa dello standard (il 10 non lo dà quasi mai: abituale circa 2-3 sul fondo, 3-4 sulle sedute medie, 6 al test FTP); SMG confronta ogni voto con la sua media per livello, quindi non dirgli che i suoi voti sono troppo bassi e non leggere un 3 su una seduta media come 'troppo facile'; Garmin Fenix 8, pedali Stages sulla bici da strada. Le "sensazioni" delle attività vengono da Intervals con scala 1 = ottima, 5 = pessima; quella del check-in ha scala 1 = a pezzi, 5 = al top.

Sicurezza: non fare diagnosi. Se segnala dolore che peggiora, zoppia, gonfiore o dolore a riposo, digli di fermare la corsa e sentire chi lo segue per la fascite o un medico. Con febbre o malessere diffuso: riposo.

Stile: massimo 110 parole, frasi brevi, niente titoli, al massimo 3 punti elenco se servono, grassetto solo per la cosa più importante. Non ripetere i dati che ti vengono dati: interpretali. Se un dato manca o è strano, dillo in una frase.`;

function coachCtx(d) {
  const P = S.profile, L = [];
  L.push('Oggi: ' + GG[E.parse(d).getDay()] + ' ' + d + '. Domani: ' + GG[E.parse(E.addDays(d, 1)).getDay()] + ' ' + E.addDays(d, 1) + ' (check-in al mattino come ogni giorno, anche se è giorno di riposo).');
  L.push('Profilo: FTP ' + P.ftp + ' W, peso ' + P.weight + ' kg, FC soglia bici ' + P.lthr + ', FC soglia corsa ' + (P.lthrRun || P.lthr) + ', fase corsa: ' + (['', 'cammino e corsa', 'corsa facile', 'facile con allunghi, una fino a 45-50′', 'completa'][P.runStage || 1] || '-') + (P.sports.run ? '' : ' (corsa in pausa)') + ', ultimo test FTP ' + (P.lastTest || '-') + '.');
  { const gg = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'], ord = [1, 2, 3, 4, 5, 6, 0];
    L.push('Settimana tipo dal Profilo: ' + ord.map(i => { const c = (P.days || {})[i] || {}; return gg[i] + ' ' + (c.on ? 'allenamento fino a ' + c.max + '′' + (c.long ? ' (giorno lungo)' : '') : 'RIPOSO'); }).join('; ') + '.'); }
  const bw = E.blockWeek(P, d), th = E.blockTheme(P, d);
  L.push('Blocco ' + (th.name || th.short || th.id) + ': ' + (bw === 3 ? 'settimana di scarico in corso (dal ' + E.monday(d) + ' al ' + E.addDays(E.monday(d), 6) + '); il prossimo scarico sarà dal ' + E.nextDeload(P, E.addDays(E.monday(d), 7)) : 'costruzione ' + (bw + 1) + '/3; prossimo scarico dal ' + E.nextDeload(P, d)) + '.');
  const rd = E.readiness(S.checkins, d); if (rd) L.push('Semaforo di oggi: ' + ({ green: 'verde', yellow: 'arancione', red: 'rosso' }[rd.light] || rd.light) + ' (punteggio ' + rd.score + '/100).');
  L.push('Ultimi 14 giorni, un giorno per riga: data | check-in | seduta proposta da SMG | attività registrate');
  for (let k = 14; k >= 0; k--) {
    const x = E.addDays(d, -k), c = S.checkins[x] || {}, pl = S.plans[x], ac = (S.activities[x] || []).filter(a => a.min >= 10);
    const ci = [c.feel ? 'come sta ' + c.feel + '/5' : '', c.hrv != null ? 'HRV ' + c.hrv : '', c.rhr != null ? 'FC riposo ' + c.rhr : '', c.sleep != null ? 'sonno ' + c.sleep : '',
      c.pain ? 'DOLORE o acciacco segnalato' : '', c.ill ? (c.ill === 'body' ? 'febbre/malessere' : 'raffreddore/gola') : '', c.eve ? (c.eve === 'party' ? 'IERI SERA GOLIARDICA (alcol, poco sonno)' : 'ieri sera a letto tardi') : '', c.note ? 'nota: "' + c.note + '"' : ''].filter(Boolean).join(', ');
    const pr = pl && !pl.rest && pl.tid && E.TEMPLATES[pl.tid] ? coachPlanTxt(pl) + ' (' + ({ done: 'fatta', skipped: 'saltata', planned: 'da fare' }[pl.status] || pl.status) + ')' : pl && pl.rest ? 'riposo' : '';
    const at = ac.map(a => (E.SPORTS[a.sport] ? E.SPORTS[a.sport].name : a.sport) + ' "' + (a.name || '') + '" ' + a.min + '′, carico ' + Math.round(a.load || 0) + ', ' + (E.LEVELS[a.level] || '') + (a.rpe ? ', RPE ' + a.rpe : '') + (a.feel ? ', sensazione ' + a.feel + '/5' : '')).join(' + ');
    if (ci || pr || at) L.push(x + ' | ' + (ci || '-') + ' | ' + (pr || '-') + ' | ' + (at || '-'));
  }
  // corse per settimana lunedì-domenica (quella in corso e la precedente)
  const mon = E.monday(d), runs = (a0, a1) => { const r = []; for (let x = a0; x <= a1; x = E.addDays(x, 1)) (S.activities[x] || []).forEach(a => { if (a.sport === 'run' && a.min >= 10) r.push(x + ' ' + a.min + '′'); }); return r; };
  const rw = runs(mon, d), rp = runs(E.addDays(mon, -7), E.addDays(mon, -1));
  L.push('Corse questa settimana (dal ' + mon + '): ' + rw.length + (rw.length ? ' (' + rw.join(', ') + ')' : '') + '. Settimana precedente: ' + rp.length + (rp.length ? ' (' + rp.join(', ') + ')' : '') + '.');
  // prossimi giorni: le proposte di SMG (provvisorie: cambiano col check-in e il meteo)
  L.push('Prossimi giorni secondo SMG (proposte provvisorie, possono cambiare col check-in del mattino):');
  // in sequenza, come se ogni proposta venisse fatta: così SMG non ripete la seduta dura due giorni di fila
  const sim = Object.assign({}, S, { plans: Object.assign({}, S.plans) });
  for (let k = 1; k <= 4; k++) {
    const x = E.addDays(d, k); let p = S.plans[x];
    // la seduta di oggi conta come fatta (assumeDone), come nel "Domani" della home: altrimenti, se il check-in arriva prima
    // dell'allenamento, domani sembra il giorno dopo un riposo e il motore ripropone una chiave (12/12: Piramide dopo l'Over-under)
    if (!p || p.status !== 'planned' || !p.tid) { try { p = E.propose(sim, x, { assumeDone: d }); } catch (e) { p = null; } }
    if (p && !p.rest && p.tid) sim.plans[x] = Object.assign({}, p, { status: 'done' });
    const lab = GG[E.parse(x).getDay()] + ' ' + x + ': ';
    // il giorno prima, calcolato qui: attività vere fino a oggi (una seduta saltata senza attività = niente), poi le proposte simulate
    // (13/12: il coach ha scambiato la seduta dura di sabato per il giorno prima della chiave di lunedì, con la domenica saltata in mezzo)
    const y = E.addDays(x, -1); let pvTxt, pvLev = 0;
    if (y <= d) { const ay = (S.activities[y] || []).filter(a => a.min >= 10); pvLev = ay.reduce((m, a) => Math.max(m, a.level || 0), 0);
      const py = S.plans[y]; if (py && py.status === 'done' && !py.rest && !py.free) pvLev = Math.max(pvLev, py.level || 0);   // come dayInfo: una chiave fatta conta per il suo livello ("Decido io" no: contano i dati)
      pvTxt = (py && py.status === 'done' && py.tid && E.TEMPLATES[py.tid] ? 'seduta ' + E.TEMPLATES[py.tid].name + ' (' + E.LEVELS[py.level] + ') fatta: ' : '') + (ay.length ? ay.map(a => (E.SPORTS[a.sport] ? E.SPORTS[a.sport].name : a.sport) + ' ' + a.min + '′ ' + (E.LEVELS[a.level] || '')).join(' + ') : (py && py.status === 'skipped' ? 'nessuna attività (seduta saltata)' : y === d ? 'oggi, ancora nessuna attività registrata' : 'nessuna attività')); }
    else { const py = sim.plans[y]; pvLev = py && !py.rest ? py.level || 0 : 0; pvTxt = py && !py.rest && py.tid && E.TEMPLATES[py.tid] ? (py.freeName || E.TEMPLATES[py.tid].name) + ' ' + E.LEVELS[py.level] : 'riposo'; }
    const key = p && !p.rest && p.tid && E.isKey(p), chk = ' | giorno prima (' + y + '): ' + pvTxt + (key ? (pvLev >= 4 ? ' → ATTENZIONE: chiave dopo una seduta dura' : ' → sequenza corretta') : '');
    if (!p) L.push(lab + 'non disponibile');
    else if (p.rest) L.push(lab + 'riposo' + (p.special === 'off' ? ' (impegno)' : ''));
    else if (p.tid && E.TEMPLATES[p.tid]) {
      // i motivi di SMG (senza quelli generici): servono al coach per spiegare perché una seduta annunciata prima non c'è più (25/12: 40/20 sparito)
      const why = (p.reasons || []).filter(t => t && !/^Proposta provvisoria|^Semaforo verde|^Blocco varietà/.test(t));
      L.push(lab + (p.freeName || E.TEMPLATES[p.tid].name) + ', ' + E.SPORTS[p.sport].name + ', ' + p.dur + '′, ' + E.LEVELS[p.level] + (key ? ', SEDUTA CHIAVE' : '') + chk + (why.length ? ' | motivi SMG: ' + why.join('; ') : ''));
    }
  }
  return L.join('\n');
}

// i modelli recenti possono "ragionare" prima di rispondere: per il coach il ragionamento esteso è spento
// (risposte brevi, costo basso); se il modello non accetta di spegnerlo, si riprova lasciandogli più spazio
let aiNoThinkOff = false;
async function aiAsk(user, maxTok, opt) {
  try { return await aiCall(user, maxTok, !aiNoThinkOff, opt); }
  catch (e) {
    if (e.status === 400 && /thinking/i.test(e.message) && !aiNoThinkOff) { aiNoThinkOff = true; return aiCall(user, maxTok, false, opt); }
    if (e.status === 'empty' && /max_tokens/.test(e.message)) return aiCall(user, (maxTok || 500) + 3000, !aiNoThinkOff, opt);
    throw e;
  }
}
async function aiCall(user, maxTok, thinkOff, opt) {
  opt = opt || {};
  // limite di 60 secondi: se la rete o il servizio si bloccano, niente rotellina infinita
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null; const tm = ac ? setTimeout(() => ac.abort(), 60000) : 0;
  let r;
  try { r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal: ac ? ac.signal : undefined,
    headers: { 'content-type': 'application/json', 'x-api-key': aiKey(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
    body: JSON.stringify(Object.assign({ model: opt.model || AI_MODELS[coachSt().model] || AI_MODELS.sonnet, max_tokens: Math.max(maxTok || 500, thinkOff ? 0 : 2500), system: opt.system || COACH_SYS, messages: [{ role: 'user', content: user }] }, thinkOff ? { thinking: { type: 'disabled' }, temperature: 0.3 } : {}))
  }); } catch (e) { clearTimeout(tm); const x = new Error(e && e.name === 'AbortError' ? 'timeout' : 'rete'); x.status = e && e.name === 'AbortError' ? 'timeout' : 0; throw x; }
  clearTimeout(tm);
  if (!r.ok) { let m = ''; try { m = ((await r.json()).error || {}).message || ''; } catch (e) {} const e = new Error(m || 'HTTP ' + r.status); e.status = r.status; throw e; }
  let j; try { j = await r.json(); } catch (e) { const x = new Error('risposta interrotta (' + (e && e.message || 'json') + ')'); x.status = 'body'; throw x; }
  const t = (j.content || []).filter(c => c && c.type === 'text' && c.text).map(c => c.text).join('\n').trim();
  if (!t) { const x = new Error('vuota: ' + (j.stop_reason || '?') + ' / ' + (j.content || []).map(c => c && c.type).join(',')); x.status = 'empty'; throw x; }
  return t;
}
// Controllo automatico di ogni risposta del coach (dicembre 2026): un secondo modello, economico, confronta la bozza con i dati
// e con le regole; se trova contraddizioni, la bozza viene riscritta una volta sola con l'elenco dei problemi.
const VERIFY_SYS = `Sei un revisore severo e preciso. Ricevi i DATI che il coach di Fabrizio ha avuto a disposizione, le REGOLE del coach e una BOZZA di risposta.
Il tuo unico compito: trovare nella bozza le affermazioni che contraddicono i dati o le regole, oppure che non si possono ricavare dai dati (inventate).
Controlla in particolare: date e giorni della settimana; sedute di oggi e dei prossimi giorni (devono essere quelle dell'elenco "Prossimi giorni secondo SMG"); numeri citati (watt, FC, minuti, conteggio delle corse); chi ha scelto la seduta (SMG o "Decido io"); regole del piano di corsa e del semaforo; ragionamenti rovesciati (es. tratti sopra soglia che "abbassano" una media); FATTI VERIFICATI DA SMG ignorati o contraddetti; confronti col passato (migliore, più alto, più basso, peggiore, mai, di solito) che non sono scritti nei FATTI VERIFICATI, anche se sembrano veri; seduta di oggi proposta come da fare quando il suo stato è "saltata" o "fatta"; un "errore del motore" o due chiavi di fila segnalati quando accanto al giorno non c'è scritto ATTENZIONE; domande a Fabrizio su cose che le note degli ultimi giorni già dicono.
Non segnalare questioni di stile, consigli ragionevoli o cose che i dati confermano. Nel dubbio, non segnalare.
Rispondi SOLO con JSON valido, senza altro testo: {"problemi": ["frase breve e precisa per ogni problema"]}. Se non trovi problemi: {"problemi": []}.`;
async function coachChecked(ctx, ask, maxTok) {
  const draft = await aiAsk(ctx + '\n\n' + ask, maxTok);
  let probs = [];
  try {
    const v = await aiAsk('REGOLE DEL COACH:\n' + COACH_SYS + '\n\n=== DATI ===\n' + ctx + '\n\n=== RICHIESTA AL COACH ===\n' + ask + '\n\n=== BOZZA ===\n' + draft, 400, { model: AI_MODELS.haiku, system: VERIFY_SYS });
    const m = v.match(/\{[\s\S]*\}/); probs = m ? (JSON.parse(m[0]).problemi || []).filter(x => typeof x === 'string' && x.trim()).slice(0, 6) : [];
  } catch (e) { return { t: draft, chk: 'na' }; }      // verifica non riuscita: resta la bozza, segnata come non controllata
  if (!probs.length) return { t: draft, chk: 'ok' };
  try {
    const t2 = await aiAsk(ctx + '\n\n' + ask + '\n\nATTENZIONE: una verifica automatica ha trovato questi problemi nella tua prima bozza:\n- ' + probs.join('\n- ') +
      '\n\nPrima bozza:\n' + draft + '\n\nRiscrivi la risposta correggendo questi problemi, sempre solo con i dati che hai. Se un punto non si può sapere dai dati, dillo. Non citare la verifica.', maxTok);
    return { t: t2, chk: 'fixed', probs };
  } catch (e) { return { t: draft, chk: 'na', probs }; }
}
// errori segnalati da Fabrizio sui commenti: entrano nel contesto del coach (da non ripetere) e restano nel backup
function coachErrCtx() {
  const E2 = (coachSt().err || []).slice(-8);
  return E2.length ? '\n\nERRORI GIÀ SEGNALATI DA FABRIZIO NEI TUOI COMMENTI (non ripeterli):\n' + E2.map(e => '- ' + e.d + ': "' + e.note + '"').join('\n') : '';
}
// freno ai consumi: al massimo 2 tentativi automatici per ogni commento in una sessione dell'app
const coachTries = {};
const COACH_SESS = Date.now();   // gli errori valgono solo per questa apertura dell'app: alla prossima si riprova
const cErr = x => !!(x && x.err && x.sess === COACH_SESS);
const coachCanTry = k => (coachTries[k] = (coachTries[k] || 0) + 1) <= 2;
function aiErr(e) {
  const m = (e && e.message) || '';
  if (e.status === 'empty') return 'Il coach ha risposto senza testo (' + e.message + '): segnalalo.';
  if (e.status === 'body') return 'La risposta del coach si è interrotta per strada (' + e.message + '): riprova.';
  if (e.status === 'timeout') return 'Il coach ci ha messo più di un minuto a rispondere: riprova.';
  if (e.status === 0) return 'Non riesco a raggiungere il coach: controlla la connessione e riprova.';
  if (e.status === 401 || e.status === 403) return 'Chiave AI non valida o scaduta: creane una nuova su platform.claude.com e incollala nel Profilo.';
  if (/credit|balance|billing/i.test(m)) return 'Credito AI esaurito: ricaricalo su platform.claude.com.';
  if (e.status === 429) return 'Troppe richieste o limite di spesa raggiunto: riprova più tardi.';
  if (e.status === 404 || /model/i.test(m)) return 'Modello AI non disponibile: prova l\'altro modello nel Profilo.';
  if (e.status === 529 || e.status >= 500) return 'Il servizio AI è sovraccarico in questo momento: riprova tra poco.';
  return 'Il coach non risponde (' + (e.status || '') + (e.status ? ' ' : '') + String((e && (e.name && e.name !== 'Error' ? e.name + ': ' : '') + e.message) || 'errore sconosciuto').slice(0, 140) + '). Riprova più tardi.';
}
// testo del coach: escape + **grassetto**, elenchi con "-" e a capo
function coachTxt(t) {
  return esc(t || '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split(/\n+/).map(l => /^\s*[-•]\s+/.test(l) ? '<li>' + l.replace(/^\s*[-•]\s+/, '') + '</li>' : '<p>' + l + '</p>').join('').replace(/(<li>.*?<\/li>)+/g, m => '<ul>' + m + '</ul>');
}
const coachDayActs = x => (S.activities[x] || []).filter(a => a.sport !== 'strength' && a.min >= 15);
// giorno con attività da commentare: oggi o ieri, se non già commentato (la chiave include gli id, così un'attività in più rifà il commento)
function coachActDay(d) {
  for (const x of [d, E.addDays(d, -1)]) { const ac = coachDayActs(x); if (ac.length) return { day: x, id: COACH_V + ':' + x + ':' + ac.map(a => a.id).join(',') }; }
  return null;
}
// commento al check-in spento di default dal 13/12 (troppi errori nel ragionare su più giorni): si riaccende dal Profilo
function coachMornKey(d) { if (coachSt().morn !== true) return null; const c = S.checkins[d] || {}, p = S.plans[d]; return c.snap && (c.pain || c.note) ? COACH_V + ':' + d + ':' + (c.pain ? 1 : 0) + ':' + (c.note || '') + (p && p.status === 'skipped' ? ':salto' : '') : null; }

// correzione richiesta da Fabrizio per il prossimo commento di quel tipo ('m' check-in, 'a' attività)
let coachFix = {};
const coachFixAsk = k => coachFix[k] ? '\n\nFabrizio ha segnalato un errore nella tua risposta precedente: "' + coachFix[k].note + '". Risposta precedente:\n' + coachFix[k].text + '\nRiscrivila correggendo l\'errore.' : '';
const coachFixDone = k => { delete coachFix[k]; };
const coachChk = x => x && x.t ? '<div class="cfoot"><span>' + (x.chk === 'ok' ? '✓ controllato sui dati' : x.chk === 'fixed' ? '✓ corretto dopo il controllo automatico' : 'controllo non riuscito') + '</span>' : '';
function coachReport(d, kind) {
  const C = coachSt(), ad = coachActDay(d);
  const cur = kind === 'm' ? C.m[d] : kind === 'a' ? (ad && C.a[ad.id]) : (C.qa || []).slice(-1)[0];
  if (!cur || !cur.t) return;
  openSheet('<div class="d mut" style="font-size:14px;font-weight:600;margin:0 2px 10px">Segnala un errore del coach</div>' +
    '<p class="mut" style="font-size:13px;margin:0 2px 8px">Scrivi in poche parole cosa non va (es. "domani è giovedì, riposo", "le corse della settimana sono 2"). Il commento viene rifatto tenendone conto, e il coach non ripeterà lo stesso errore.</p>' +
    '<textarea id="cErrTxt" rows="3" maxlength="300" style="width:100%;box-sizing:border-box;border-radius:12px;padding:10px;font:inherit;background:rgba(255,255,255,.06);color:inherit;border:1px solid rgba(255,255,255,.15)"></textarea>' +
    '<button class="btn hot full" id="cErrGo" style="margin-top:10px">Invia e rifai il commento</button>', () => {
      document.getElementById('cErrGo').onclick = () => {
        const note = document.getElementById('cErrTxt').value.trim(); if (!note) return;
        C.err = (C.err || []).concat({ at: Date.now(), d, kind, note, text: cur.t.slice(0, 900) }).slice(-30);
        if (kind === 'q') { const q = cur.q; save(); closeSheet(); const inp = document.getElementById('cQ'); if (inp) { inp.value = q + ' (correggi: ' + note + ')'; (document.getElementById('cGo') || {}).click && document.getElementById('cGo').click(); } return; }
        coachFix[kind] = { note, text: cur.t };
        if (kind === 'm') delete C.m[d]; else if (ad) C.a[ad.id] = { force: 1 };
        save(); closeSheet(); coachRedraw(d); coachFill(d, true);
      };
    });
}
function coachHTML(d) {
  if (!coachOn()) return '';
  const C = coachSt(), parts = [];
  const mk = coachMornKey(d);
  if (mk) { const m = C.m[d]; parts.push('<div class="cblk"><small>Il check-in di oggi</small>' + (m && m.k === mk && m.t ? coachTxt(m.t) + coachChk(m) + '<button class="lnk" data-cerr="m">Segnala errore</button></div>' : m && m.k === mk && cErr(m) ? '<p class="mut">' + esc(m.err) + ' <button class="lnk" data-cretry="m">Riprova</button></p>' : '<p class="mut">' + ico('sync', 'spin') + ' Il coach sta leggendo il check-in…</p>') + '</div>'); }
  const ad = coachActDay(d);
  if (ad) {
    const a = C.a[ad.id], lab = ad.day === d ? 'Com\'è andata oggi' : 'Com\'è andata ieri';
    if (a && a.t) parts.push('<div class="cblk"><small>' + lab + '</small>' + coachTxt(a.t) + coachChk(a) + '<button class="lnk" data-cerr="a">Segnala errore</button></div></div>');
    else if (cErr(a)) parts.push('<div class="cblk"><small>' + lab + '</small><p class="mut">' + esc(a.err) + ' <button class="lnk" data-cretry="a">Riprova</button></p></div>');
    else if (C.auto !== false && (coachBusy.has('a') || (coachTries['a:' + ad.id] || 0) < 2)) parts.push('<div class="cblk"><small>' + lab + '</small><p class="mut">' + ico('sync', 'spin') + ' Il coach sta guardando l\'attività…</p></div>');
    else parts.push('<div class="cblk"><small>' + lab + '</small><button class="btn sm" data-cretry="a">Chiedi il commento</button></div>');
  }
  const last = (C.qa || []).slice(-1)[0];
  // la domanda al coach resta visibile solo nel giorno in cui l'hai fatta, e si può nascondere prima (resta salvata nel backup)
  if (last && !last.hide && localDay(last.at) === d) parts.push('<div class="cblk"><small>Hai chiesto: ' + esc(last.q) + ' <button class="lnk" data-chide aria-label="Nascondi" style="float:right">Nascondi</button></small>' + (last.t ? coachTxt(last.t) + coachChk(last) + '<button class="lnk" data-cerr="q">Segnala errore</button></div>' : '<p class="mut">' + (last.err ? esc(last.err) : ico('sync', 'spin') + ' Il coach ci sta pensando…') + '</p>') + '</div>');
  return '<div class="card coach" id="coachCard"><h3>' + ico('coach') + 'Il coach</h3>' + (parts.join('') || '<p class="mut" style="font-size:13px;margin:0 0 10px">Qui il coach commenta le tue attività e, se nel check-in segnali un dolore o scrivi una nota, ti dice come regolarti. Puoi anche fargli una domanda.</p>') +
    '<div class="cask"><input id="cQ" placeholder="Chiedi al coach…" maxlength="300" autocomplete="off"><button class="btn hot sm" id="cGo" aria-label="Invia">' + ico('send') + '</button></div></div>';
}
function coachRedraw(d) { const el = document.getElementById('coachCard'); if (!el) return; const o = document.getElementById('cQ'), q = (o || {}).value || '', foc = o && document.activeElement === o, pos = foc ? o.selectionStart : 0; el.outerHTML = coachHTML(d); const n = document.getElementById('cQ'); if (n) { n.value = q; if (foc) { n.focus({ preventScroll: true }); try { n.setSelectionRange(pos, pos); } catch (e) {} } } coachBind(d); }
function coachBind(d) {
  const go = document.getElementById('cGo'), inp = document.getElementById('cQ'); if (!go) return;
  const send = () => {
    const q = inp.value.trim(); if (!q) return; if (coachBusy.has('q')) return;
    const C = coachSt(); const it = { q, at: Date.now() }; C.qa = (C.qa || []).concat(it).slice(-10); inp.value = ''; save(); coachRedraw(d);
    coachBusy.add('q');
    (async () => { const ad = coachActDay(d); let det = ''; if (ad) { try { det = await coachActDetail(coachDayActs(ad.day), S.plans[ad.day]); } catch (e) {} } return coachChecked(coachCtx(d) + coachCiFacts(d) + coachErrCtx() + (det ? '\n\nUltima attività (' + ad.day + ') nel dettaglio:\n' + det : '') + '\n\nSeduta che SMG propone oggi: ' + coachToday(d), 'Domanda di Fabrizio: ' + q, 700); })()
      .then(r => { it.t = r.t; it.chk = r.chk; }).catch(e => { it.err = aiErr(e); }).finally(() => { coachBusy.delete('q'); save(); coachRedraw(d); });
  };
  go.onclick = send; inp.onkeydown = e => { if (e.key === 'Enter') send(); };
  document.querySelectorAll('[data-cerr]').forEach(b => b.onclick = () => coachReport(d, b.dataset.cerr));
  document.querySelectorAll('[data-chide]').forEach(b => b.onclick = () => { const l = (coachSt().qa || []).slice(-1)[0]; if (l) { l.hide = 1; save(); coachRedraw(d); } });
  document.querySelectorAll('[data-cretry]').forEach(b => b.onclick = () => { const C = coachSt(); if (b.dataset.cretry === 'm') delete C.m[d]; else { const ad = coachActDay(d); if (ad) C.a[ad.id] = { force: 1 }; } coachFill(d, true); });
}
// dettaglio per il coach: dati completi dell'attività su Intervals (con i blocchi) e struttura della seduta prevista
async function coachActDetail(acts, pl) {
  const P = S.profile, out = [];
  if (pl && !pl.rest && pl.tid && E.TEMPLATES[pl.tid] && !pl.free) {
    try {
      const txt = E.toIcu(pl, E.build(pl, P), P).split('\n').filter(l => l.trim()).slice(0, 40).join('\n');
      out.push('SEDUTA PREVISTA (testo inviato a Intervals/MyWhoosh; % = percentuale di FTP ' + P.ftp + ' W o della FC di soglia):\n' + txt);
      // la stessa seduta come sequenza a tempo: serve ad abbinare i blocchi rilevati da Intervals ai passi previsti
      let t = 0; const seq = [];
      E.build(pl, P).forEach(sc => { for (let k = 0; k < (sc.rep || 1); k++) sc.steps.forEach(stp => { seq.push(hms(t) + '–' + hms(t + stp.d) + ' ' + stp.txt + ' (' + stp.z + ')' + ((sc.rep || 1) > 1 ? ' rip. ' + (k + 1) + '/' + sc.rep : '')); t += stp.d; }); });
      if (seq.length <= 100) out.push('SEQUENZA PREVISTA minuto per minuto (inizio–fine dall\'avvio della seduta):\n' + seq.join('\n'));
      // media attesa di una ripetizione completa (passi diversi insieme): è il riferimento giusto quando Intervals unisce sotto e sopra soglia in un solo blocco
      if (pl.sport !== 'run' && pl.sport !== 'walk' && P.ftp) {
        const exp = [];
        E.build(pl, P).forEach(sc => { if ((sc.rep || 1) < 2 || sc.steps.length < 2) return;
          let dw = 0, dt = 0; sc.steps.forEach(stp => { const z = E.ZONES[stp.z]; if (z && z.p) { dw += stp.d * (z.p[0] + z.p[1]) / 2; dt += stp.d; } });
          if (dt) exp.push('"' + sc.title + '": una ripetizione completa (' + sc.steps.map(stp => hms(stp.d) + ' ' + stp.txt).join(' + ') + ') ha media attesa circa ' + Math.round(dw / dt * P.ftp / 100) + ' W'); });
        if (exp.length) out.push('MEDIA ATTESA PER RIPETIZIONE (watt Stages, valori centrali dei target):\n' + exp.join('\n'));
      }
    } catch (e) {}
  }
  for (const a of acts) {
    if (!a.id || !(S.icu && S.icu.key)) continue;
    let x; try { x = await icuAct(encodeURIComponent(a.id) + '?intervals=true'); } catch (e) { out.push('Dettaglio di "' + (a.name || a.id) + '" non leggibile da Intervals (' + (e.status || 'rete') + ').'); continue; }
    const r = v => v == null || v === '' ? null : Math.round(+v);
    const sum = [
      'durata ' + hms(x.moving_time || x.elapsed_time),
      r(x.icu_average_watts || x.average_watts) != null ? (a.sport === 'run' ? 'potenza di corsa stimata dal Fenix (non confrontabile con la bici, nessuna soglia di corsa aggiornata) media ' : 'potenza media ') + r(x.icu_average_watts || x.average_watts) + ' W' : '',
      r(x.icu_weighted_avg_watts || x.weighted_average_watts) != null ? 'NP ' + r(x.icu_weighted_avg_watts || x.weighted_average_watts) + ' W' : '',
      x.icu_intensity ? 'IF ' + (x.icu_intensity > 3 ? x.icu_intensity / 100 : x.icu_intensity).toFixed(2) : '',
      r(x.average_heartrate) != null ? 'FC media ' + r(x.average_heartrate) : '', r(x.max_heartrate) != null ? 'FC max ' + r(x.max_heartrate) : '',
      x.decoupling != null ? 'deriva cardiaca ' + (+x.decoupling).toFixed(1) + '%' : '',
      r(x.average_cadence) != null ? 'cadenza media ' + r(x.average_cadence) : '',
      r(x.icu_training_load) != null ? 'carico ' + r(x.icu_training_load) : ''
    ].filter(Boolean).join(', ');
    const zt = Array.isArray(x.icu_zone_times) ? x.icu_zone_times.filter(z => z && z.id && z.secs).map(z => z.id + ' ' + hms(z.secs)).join(', ') : '';
    const iv = (x.icu_intervals || []).filter(i => i && (i.moving_time || i.elapsed_time) >= 20).slice(0, 100).map((i, k) =>
      (k + 1) + '. ' + (i.type === 'WORK' ? 'LAVORO' : i.type === 'RECOVERY' ? 'recupero' : (i.type || 'tratto')) + (i.label ? ' "' + i.label + '"' : '') + ' ' + hms(i.moving_time || i.elapsed_time) + (isFinite(+i.start_time) && i.start_time !== null ? ' dal min ' + hms(+i.start_time) : '') +
      (r(i.average_watts) != null ? ', ' + r(i.average_watts) + ' W medi' : '') + (r(i.max_watts) != null ? ' (max ' + r(i.max_watts) + ')' : '') +
      (r(i.average_heartrate) != null ? ', FC ' + r(i.average_heartrate) + (r(i.max_heartrate) != null ? '/' + r(i.max_heartrate) : '') : '') +
      (r(i.average_cadence) != null ? ', ' + r(i.average_cadence) + ' rpm' : '')).join('\n');
    out.push('ATTIVITÀ REGISTRATA "' + (x.name || a.name || '') + '" (' + (x.type || a.sport) + ', potenza dai pedali Stages se presente: su MyWhoosh/Tacx la potenza letta è circa ' + Math.round((1 - (P.tacx && P.tacx.s ? P.tacx.t / P.tacx.s : 0.95)) * 100) + '% più bassa): ' + sum + (zt ? '\nTempo nelle zone di potenza: ' + zt : '') + (iv ? '\nBlocchi rilevati da Intervals:\n' + iv : '\nBlocchi: Intervals non ne ha rilevati.'));
    try {
      const ws = await icuAct(encodeURIComponent(a.id) + '/streams.json?types=watts,heartrate,cadence');
      const g = powerGaps(((ws || []).find(y => y.type === 'watts') || {}).data);
      if (g.length) out.push('SEGNALE DELLA POTENZA PERSO (watt a zero o mancanti mentre pedalava, minuto dall\'avvio): ' + gapsTxt(g) + '. In quei tratti la media dei blocchi rilevati da Intervals è abbassata dagli zeri: non è un calo di forma.');
      const f = coachFacts(a, pl, ws, g, x); if (f) out.push(f);
    } catch (e) { /* stream non disponibile */ }
    try { const ct = compareText(await compareData(String(a.id))); if (ct) out.push(ct); } catch (e) { /* confronto non disponibile */ }
  }
  return out.join('\n\n');
}
// FATTI VERIFICATI: calcolati da SMG sui dati secondo per secondo, così il coach non deve fare conti (e non può sbagliarli)
function coachFacts(a, pl, ws, gaps, x) {
  const P = S.profile, get = t => ((ws || []).find(y => y.type === t) || {}).data;
  const W = get('watts'), H = get('heartrate'), C = get('cadence'), L = [];
  const inGap = i => (gaps || []).some(g => i >= g[0] && i < g[0] + g[1]);
  const avg = (arr, a0, a1, skipGap) => { if (!arr) return null; let s = 0, n = 0; for (let i = Math.max(0, a0); i < Math.min(arr.length, a1); i++) { const v = arr[i]; if (v == null || (skipGap && (inGap(i) || !(v > 0)))) continue; s += v; n++; } return n ? s / n : null; };
  const R = v => v == null ? '-' : Math.round(v);
  // media su più finestre [a0, a1) insieme (ripetute brevi)
  const avgM = (arr, rgs, skipGap) => { if (!arr) return null; let s = 0, n = 0; rgs.forEach(([a0, a1]) => { for (let i = Math.max(0, a0); i < Math.min(arr.length, a1); i++) { const v = arr[i]; if (v == null || (skipGap && (inGap(i) || !(v > 0)))) continue; s += v; n++; } }); return n ? s / n : null; };
  // seduta strutturata di SMG fatta così com'era (non "Decido io"), bici con potenza: blocco per blocco, rispetto alla media attesa
  if (pl && !pl.rest && !pl.free && pl.tid && E.TEMPLATES[pl.tid] && pl.sport === a.sport && a.sport !== 'run' && a.sport !== 'walk' && W && P.ftp) {
    let t = 0; const rows = [];
    // per ripetizione: i passi di lavoro consecutivi formano una finestra, i recuperi la chiudono (14/12: SFR 3×(6′ Z3 + 4′ Z2) misurata
    // come un blocco unico di 30′ con dentro i recuperi, 185 W "nei blocchi" quando le ripetizioni erano a 202 W)
    // cadenza prevista di una finestra con passi diversi = media pesata sul tempo; prima valeva quella dell'ultimo passo
    // (28/12: Piramide 70-80-90-100, media 85 "più bassa del previsto 98-102" quando i passi erano giusti)
    const cadTarget = q => { const d = (q || []).reduce((x, c) => x + c.b - c.a, 0); return d ? [0, 1].map(k => Math.round(q.reduce((x, c) => x + c.cad[k] * (c.b - c.a), 0) / d)) : null; };
    // e, se nella finestra ci sono obiettivi diversi, la cadenza vera passo per passo (primi 15 s di ogni passo esclusi: cambio di ritmo)
    const cadSteps = q => { const by = []; (q || []).forEach(c => { if (c.b - c.a < 45) return; const k = c.txt + '|' + c.cad.join('-'); let x = by.find(y => y.k === k); if (!x) by.push(x = { k, txt: c.txt, cad: c.cad, rg: [] }); x.rg.push([c.a + 15, c.b - 3]); });
      return by.length > 1 ? by.map(x => ({ txt: x.txt, cad: x.cad, v: avgM(C, x.rg, true) })) : null; };
    const isHard = st => /^(Z4|Z5|Z6|Z7|O4|SS|Z3)/.test(st.z);
    E.build(pl, P).forEach(sc => {
      const all = sc.steps.reduce((q, st) => q + st.d, 0), hard = sc.steps.filter(isHard).reduce((q, st) => q + st.d, 0), reps = sc.rep || 1;
      // sezione di lavoro: almeno metà del tempo da medio in su (esclude riscaldamento e defaticamento con brevi allunghi)
      // eccezione: serie di sprint o allunghi in bici (tanti recuperi, ma il lavoro sono quelli)
      const spr = pl.sport !== 'run' && reps >= 3 && sc.steps.some(st => /^(Z6|Z7)$/.test(st.z));
      // eccezione: fondo con un tratto lungo (almeno 5′) da medio in su, es. Fondo in crescendo: si misura solo quel tratto
      // (1/1/2027: 11′ a ritmo tempo su 72′, i fatti erano vuoti e il coach si basava sui blocchi di Intervals)
      const lng = hard / all < 0.5 && !spr && sc.steps.some(st => isHard(st) && st.d >= 300);
      if (!all || (hard / all < 0.5 && !spr && !lng)) { t += all * reps; return; }
      // i passi di lavoro di fila (anche a cavallo di due ripetizioni, come nell'over-under) restano una finestra sola
      const out = [], segs = []; let g = null;
      const flush = () => { if (g) { segs.push(g); if (g.t1 - g.t0 >= 120) out.push(g); } g = null; };
      for (let r = 0; r < reps; r++) sc.steps.forEach(st => {
        if (isHard(st)) { if (!g) g = { t0: t, t1: t, dw: 0, dt: 0, cads: [], txt: st.txt }; g.t1 = t + st.d; if (st.cad) g.cads.push({ a: t, b: t + st.d, cad: st.cad, txt: st.txt }); const z = E.ZONES[st.z]; if (z && z.p && st.z !== 'Z7') { g.dw += st.d * (z.p[0] + z.p[1]) / 2; g.dt += st.d; } if (st.z === 'Z7') g.max = true; }
        else flush();
        t += st.d;
      });
      flush();
      // ripetute brevi (tutte sotto i 2′, es. 40/20, 30/30): una riga per serie con la media dei soli tratti forti, più prime e ultime 3
      // (26/12: nel 40/20 nessun blocco superava i 2′, i fatti erano vuoti e il coach leggeva l'elenco di Intervals, tagliato a 40 righe)
      if (!out.length && segs.length >= 3) {
        const rg = q => q.map(x => [x.t0 + 5, x.t1 - 2]), dw = segs.reduce((q, x) => q + x.dw, 0), dt = segs.reduce((q, x) => q + x.dt, 0);
        const w = avgM(W, rg(segs), true), w1 = avgM(W, rg(segs.slice(0, 3)), true), w2 = avgM(W, rg(segs.slice(-3)), true);
        // sprint a tutta: nessun obiettivo in watt; contano i picchi, cercati anche nei 10 s dopo (chi parte in ritardo sull'orologio)
        const pk = segs[0].max ? segs.map(x => { const v = (W || []).slice(x.t0, x.t1 + 10).filter(q => q != null); return v.length ? Math.max(...v) : null; }) : null;
        if (pk) rows.push({ title: sc.title + ' (' + segs.length + ' sprint da ' + hms(segs[0].t1 - segs[0].t0) + ' a tutta, senza obiettivo in watt; picco di ogni sprint: ' + pk.map(v => R(v)).join(', ') + ' W; la media qui accanto è dei soli sprint)',
          t0: segs[0].t0, t1: segs[segs.length - 1].t1, w, exp: null, hr: avgM(H, rg(segs)), cad: avgM(C, rg(segs), true), cadT: null, sprint: true,
          gap: (gaps || []).some(q => q[0] < segs[segs.length - 1].t1 && q[0] + q[1] > segs[0].t0) });
        else rows.push({ title: sc.title + ' (' + segs.length + ' tratti forti da ' + hms(segs[0].t1 - segs[0].t0) + ', media dei soli tratti forti; primi 3: ' + R(w1) + ' W, ultimi 3: ' + R(w2) + ' W, FC ultimi 3: ' + R(avgM(H, rg(segs.slice(-3)))) + ')',
          t0: segs[0].t0, t1: segs[segs.length - 1].t1, w, exp: dt ? dw / dt * P.ftp / 100 : null, hr: avgM(H, rg(segs)), cad: avgM(C, rg(segs), true), cadT: cadTarget(segs[0].cads),
          gap: (gaps || []).some(q => q[0] < segs[segs.length - 1].t1 && q[0] + q[1] > segs[0].t0) });
      }
      out.forEach((g, k) => rows.push({ title: sc.title + (lng ? ', solo il tratto «' + g.txt + '»' : '') + (out.length > 1 ? ' ' + (k + 1) + '/' + out.length : ''), t0: g.t0, t1: g.t1, w: avg(W, g.t0 + 10, g.t1 - 10, true), exp: g.dt ? g.dw / g.dt * P.ftp / 100 : null,
        hr: avg(H, g.t0 + 10, g.t1 - 10), cad: avg(C, g.t0 + 10, g.t1 - 10, true), cadT: cadTarget(g.cads), cadS: cadSteps(g.cads), gap: (gaps || []).some(q => q[0] < g.t1 && q[0] + q[1] > g.t0) }));
    });
    if (rows.length) {
      L.push('Blocchi di lavoro della seduta prevista, una riga per ripetizione e senza i recuperi, misurati sui dati al secondo (finestre dall\'avvio della registrazione, allineamento approssimato di qualche secondo; esclusi i secondi senza segnale):');
      rows.forEach(r => L.push('- ' + r.title + ' (' + hms(r.t0) + '–' + hms(r.t1) + '): ' + R(r.w) + ' W' + (r.exp ? ' contro ' + R(r.exp) + ' W attesi (' + (r.w ? (r.w >= r.exp ? '+' : '') + Math.round((r.w / r.exp - 1) * 100) + '%' : '-') + ')' : '') + ', FC media ' + R(r.hr) + ', cadenza ' + R(r.cad) + (r.cadT ? ' (prevista ' + r.cadT[0] + '-' + r.cadT[1] + (r.cad && r.cad > r.cadT[1] + 5 ? ', PIÙ ALTA del previsto' : r.cad && r.cad < r.cadT[0] - 5 ? ', più bassa del previsto' : '') + ')' : '') + (r.cadS ? '; cadenza passo per passo: ' + r.cadS.map(c => c.txt + ' ' + R(c.v) + ' (prevista ' + c.cad.join('-') + ')').join(', ') : '') + (r.gap ? ', con segnale perso dentro il blocco' : '')));
      const f = rows[0], l = rows[rows.length - 1];
      if (rows.length > 1 && !f.sprint && f.w && l.w && f.hr && l.hr) L.push('Dal primo all\'ultimo blocco: watt ' + (l.w >= f.w ? '+' : '') + Math.round(l.w - f.w) + ' W, FC ' + (l.hr >= f.hr ? '+' : '') + Math.round(l.hr - f.hr) + ' battiti' + (f.cad && l.cad ? ', cadenza ' + (l.cad >= f.cad ? '+' : '') + Math.round(l.cad - f.cad) + ' rpm' : '') + '.');
    }
  }
  // corsa: minuti sopra il tetto del fondo e FC prima/seconda metà
  if (a.sport === 'run' && H && H.length > 300) {
    const cap = Math.round(0.89 * (P.lthrRun || P.lthr)), over = H.filter(v => v > cap).length, half = Math.floor(H.length / 2);
    L.push('Corsa: tetto del fondo ' + cap + ' bpm (89% della soglia di corsa ' + (P.lthrRun || P.lthr) + '); secondi sopra il tetto ' + over + ' (' + Math.round(over / 60) + ' min); FC media prima metà ' + R(avg(H, 0, half)) + ', seconda metà ' + R(avg(H, half, H.length)) + '; FC max ' + R(Math.max(...H.filter(v => v != null))) + '.');
    // dove: tratti sopra il tetto (uniti se a meno di 30 s), al minuto dall'avvio
    const segs = []; H.forEach((v, k) => { if (v > cap) { const g = segs[segs.length - 1]; if (g && k - g[1] <= 30) g[1] = k; else segs.push([k, k]); } });
    // fase della seduta prevista a ogni secondo (v1.96): il 31/12 il coach vedeva solo i primi 5 tratti e ha messo sugli allunghi quelli in salita della corsa facile
    const fas = []; if (pl && !pl.rest && !pl.free && pl.sport === 'run' && pl.tid && E.TEMPLATES[pl.tid]) { let t = 0; E.build(pl, P).forEach(sc => { t += (sc.rep || 1) * sc.steps.reduce((q, st) => q + st.d, 0); fas.push([t, sc.title]); }); }
    const fase = k => { if (!fas.length) return ''; const f = fas.find(q => k < q[0]); return f ? f[1] : 'oltre la durata prevista'; };
    const mmss = k => Math.floor(k / 60) + '′' + String(k % 60).padStart(2, '0') + '″';
    const mx = Math.max(...H.filter(v => v != null)), kx = H.indexOf(mx);
    L.push('FC massima ' + R(mx) + ' al minuto ' + mmss(kx) + (fase(kx) ? ' (' + fase(kx) + ')' : '') + '.');
    if (segs.length) {
      const det = segs.map(g => { const v = H.slice(g[0], g[1] + 1); return { a: g[0], n: v.filter(q => q > cap).length, m: Math.max(...v.filter(q => q != null)) }; });
      const show = det.length > 15 ? det.slice().sort((p, q) => q.n - p.n).slice(0, 15).sort((p, q) => p.a - q.a) : det;
      if (fas.length) { const by = {}; H.forEach((v, k) => { if (v > cap) by[fase(k)] = (by[fase(k)] || 0) + 1; }); L.push('Secondi sopra il tetto per fase della seduta (orari previsti dall\'avvio): ' + Object.keys(by).map(k => k + ' ' + by[k] + ' s').join(', ') + '.'); }
      L.push((show.length < det.length ? 'I 15 tratti più lunghi sopra il tetto su ' + det.length : 'Tutti i tratti sopra il tetto') + ' (minuto di inizio, secondi sopra il tetto, FC massima del tratto): ' +
        show.map(g => mmss(g.a) + (fase(g.a) ? ' ' + fase(g.a) : '') + ' (' + g.n + ' s, max ' + R(g.m) + ')').join(', ') + '; durata della corsa ' + Math.round(H.length / 60) + ' min.');
    }
    if (pl && !pl.rest && pl.dur) L.push('Durata: ' + Math.round((x.moving_time || x.elapsed_time || 0) / 60) + ' min contro ' + pl.dur + ' previsti' + (pl.free ? ' (durata scelta da lui con "Decido io")' : '') + '.');
  }
  return L.length ? 'FATTI VERIFICATI DA SMG (calcolati nel codice sui dati al secondo: sono corretti, usali così come sono e non ricalcolarli diversamente):\n' + L.join('\n') : '';
}
// descrizione di una seduta per il coach: se l'ha scelta Fabrizio con "Decido io", lo dice e riporta la proposta originale di SMG
function coachPlanTxt(pl) {
  if (!pl || pl.rest || !pl.tid || !E.TEMPLATES[pl.tid]) return null;
  const one = x => (x.freeName || E.TEMPLATES[x.tid].name) + ', ' + E.SPORTS[x.sport].name + ', ' + x.dur + ' minuti, ' + E.LEVELS[x.level];
  if (!pl.free) return one(pl) + (E.isKey(pl) ? ', seduta chiave' : '');
  const o = pl.orig && !pl.orig.rest && pl.orig.tid && E.TEMPLATES[pl.orig.tid] ? pl.orig : null;
  return 'scelta da Fabrizio con "Decido io" (' + one(pl) + ', sensazione ' + ((FEEL.find(f => f[0] === pl.freeFeel) || [0, 0, pl.freeFeel || '-'])[2].toLowerCase()) + ')' +
    (o ? '; SMG aveva proposto: ' + one(o) + (E.isKey(o) ? ', seduta chiave' : '') : '');
}
function coachToday(d) {
  const p = S.plans[d]; if (!p || p.rest || !p.tid || !E.TEMPLATES[p.tid]) return p && p.rest ? 'riposo' : 'nessuna';
  const st = p.status === 'skipped' ? '. STATO: SALTATA, Fabrizio ha già scelto "Oggi salto": oggi non la fa' : p.status === 'done' ? '. STATO: GIÀ FATTA' : '. Stato: da fare';
  return coachPlanTxt(p) + (p.reasons && p.reasons.length ? '. Motivi: ' + p.reasons.join('; ') : '') + st;
}
// confronto del check-in di oggi coi 14 giorni precedenti, calcolato nel codice: il coach non deve contare a occhio
// (13/12: "FC a riposo 46, la migliore degli ultimi 14 giorni" quando il 30/11 era 45)
function coachCiFacts(d) {
  const c = S.checkins[d] || {}, L = [];
  [['hrv', 'HRV', 1, ''], ['rhr', 'FC a riposo', -1, ''], ['sleep', 'punteggio sonno', 1, ''], ['sleepH', 'ore di sonno', 1, ' h']].forEach(([k, nm, dir, u]) => {
    if (c[k] == null) return;
    const prev = []; for (let i = 1; i <= 14; i++) { const x = E.addDays(d, -i), v = (S.checkins[x] || {})[k]; if (v != null) prev.push({ x, v }); }
    if (prev.length < 5) return;
    const v = c[k], better = prev.filter(p => dir > 0 ? p.v > v : p.v < v), same = prev.filter(p => p.v === v);
    const best = prev.reduce((a, p) => (dir > 0 ? p.v > a.v : p.v < a.v) ? p : a), worst = prev.reduce((a, p) => (dir > 0 ? p.v < a.v : p.v > a.v) ? p : a);
    const sorted = prev.map(p => p.v).sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)];
    let t = nm + ' ' + v + u + ': ';
    if (!better.length && !same.length) t += 'valore ' + (dir > 0 ? 'più alto' : 'più basso') + ' di tutti i ' + prev.length + ' giorni precedenti (il migliore prima era ' + best.v + u + ' il ' + best.x + ')';
    else if (!better.length) t += 'uguale al migliore dei ' + prev.length + ' giorni precedenti (' + same.map(p => p.x).join(', ') + '), non migliore';
    else t += 'NON è il migliore: in ' + better.length + ' dei ' + prev.length + ' giorni precedenti era ' + (dir > 0 ? 'più alto' : 'più basso') + ' (il migliore: ' + best.v + u + ' il ' + best.x + ')';
    t += '; peggiore ' + worst.v + u + ' il ' + worst.x + '; valore centrale (mediana) ' + med + u + '.';
    L.push(t);
  });
  return L.length ? '\n\nFATTI VERIFICATI DA SMG, CONFRONTO CON I 14 GIORNI PRECEDENTI (calcolato nel codice; per HRV, sonno: più alto è meglio; per FC a riposo: più bassa è meglio). Ogni confronto col passato che fai deve venire da qui:\n' + L.join('\n') : '';
}
// genera ciò che manca (un compito per volta), poi ridisegna solo la card
function coachFill(d, manual) {
  if (!coachOn() || !document.getElementById('coachCard')) return;
  const C = coachSt();
  const mk = coachMornKey(d);
  if (mk && !(C.m[d] && C.m[d].k === mk && (C.m[d].t || cErr(C.m[d]))) && !coachBusy.has('m') && (manual || coachCanTry('m:' + mk))) {
    const c = S.checkins[d] || {}; coachBusy.add('m');
    const ask = 'Check-in di stamattina: ' + (c.pain ? 'ha segnalato un dolore o acciacco. ' : '') + (c.note ? 'Nota: "' + c.note + '". ' : '') +
      'Seduta che SMG propone oggi: ' + coachToday(d) + '.\nDimmi come regolarmi oggi (seduta e, se riguarda il piede, la corsa rispetto al piano di ripresa). Breve. Fai una domanda solo se ha segnalato un dolore che le note di oggi e dei giorni scorsi non spiegano; altrimenti nessuna domanda.';
    coachChecked(coachCtx(d) + coachCiFacts(d) + coachErrCtx(), ask + coachFixAsk('m'), 450).then(r => { C.m[d] = { k: mk, t: r.t, chk: r.chk, at: Date.now() }; coachFixDone('m'); }).catch(e => { C.m[d] = { k: mk, err: aiErr(e), sess: COACH_SESS }; })
      .finally(() => { coachBusy.delete('m'); save(); coachRedraw(d); coachFill(d); });
    return;
  }
  const ad = coachActDay(d);
  if (ad && (C.auto !== false || manual) && !(C.a[ad.id] && (C.a[ad.id].t || cErr(C.a[ad.id]))) && !coachBusy.has('a') && (manual || coachCanTry('a:' + ad.id))) {
    coachBusy.add('a');
    const pl = S.plans[ad.day], acts = coachDayActs(ad.day);
    const ask = 'Commenta le attività di ' + (ad.day === d ? 'oggi' : 'ieri') + ' (' + ad.day + '): ' +
      acts.map(a => (E.SPORTS[a.sport] ? E.SPORTS[a.sport].name : a.sport) + ' "' + (a.name || '') + '", ' + a.min + ' minuti, carico ' + Math.round(a.load || 0) + ', livello ' + (E.LEVELS[a.level] || '-') + (a.rpe ? ', RPE ' + a.rpe : ', RPE non ancora inserito') + (a.feel ? ', sensazione ' + a.feel + '/5' : '')).join('; ') +
      '. Seduta di quel giorno: ' + (coachPlanTxt(pl) || 'nessuna (riposo o giorno libero)') + (pl && pl.free ? '. Confronta l\'attività con quello che ha scelto lui, e solo se serve ricorda cosa proponeva SMG: non dire che SMG proponeva la durata scelta da lui' : '') +
      '.\nDimmi in breve: com\'è andata rispetto al previsto, una cosa da notare, e cosa conta per i prossimi giorni (seduta di domani o settimana). Se c\'è una corsa, dimmi a che punto sono del piano di ripresa.';
    coachActDetail(acts, pl).catch(() => '').then(det => coachChecked(coachCtx(d) + coachErrCtx() + (det ? '\n\n' + det : ''), ask + (det ? ' Usa prima i FATTI VERIFICATI DA SMG, poi i blocchi: confronta con la seduta prevista (watt e FC rispetto agli obiettivi, cali nell\'ultima parte, FC a parità di watt tra i blocchi) e cita i numeri che contano.' : '') + coachFixAsk('a'), 650)).then(r => { C.a[ad.id] = { t: r.t, chk: r.chk, at: Date.now() }; coachFixDone('a'); }).catch(e => { C.a[ad.id] = { err: aiErr(e), sess: COACH_SESS }; })
      .finally(() => {
        coachBusy.delete('a');
        const ks = Object.keys(C.a); if (ks.length > 40) ks.slice(0, ks.length - 40).forEach(k => delete C.a[k]);   // tiene gli ultimi 40
        const km = Object.keys(C.m); if (km.length > 20) km.sort().slice(0, km.length - 20).forEach(k => delete C.m[k]);
        save(); coachRedraw(d);
      });
  }
}
let coachTestRes = null;   // esito dell'ultima prova, mostrato nel Profilo (un avviso a scomparsa si perde facilmente)
async function coachTest() {
  const t0 = Date.now();
  try { const t = await aiAsk('Prova di collegamento da SMG: rispondi solo con una frase breve di saluto per Fabrizio.', 60); coachTestRes = { ok: true, t: t.slice(0, 160), s: Math.round((Date.now() - t0) / 1000) }; }
  catch (e) { coachTestRes = { ok: false, t: aiErr(e), s: Math.round((Date.now() - t0) / 1000) }; }
}

function renderOggi() {
  const d = today(); const rd = E.readiness(S.checkins, d);
  const p = planFor(d);
  const title = p.rest ? 'Oggi si <em>ricarica</em>.' : p.status === 'planned' && p.light === 'red' ? 'Oggi si <em>recupera</em>.' : p.status === 'done' ? 'Sudato. <em>Goduto.</em>' : p.level >= 4 ? 'Oggi si <em>suda</em>.' : p.level === 3 ? 'Oggi si <em>spinge</em> il giusto.' : 'Oggi si <em>gode</em>.';
  let h = '<div class="hello"><div class="d">' + longDate(d) + '</div><h1>' + title + '</h1></div>';
  if (S.welcome) h += welcomeHTML();
  else if (recapDue()) h += recapHTML();
  else if (backupDue()) h += backupHTML();
  h += weatherHTML(d);
  h += stagesBatHTML(true) + hrmBatHTML(true) + calibHTML();
  if (!p.rest || !p.redRest) h += (rd && !editCI) ? lightHTML(rd) : checkinHTML(d);
  else h += lightHTML(rd);
  if (!p.free && (!p.rest || p.redRest) && p.status === 'planned' && p.newLight && p.newLight !== p.keptLight) h += staleHTML(p);
  h += p.rest ? restHTML(p) : workoutHTML(p);
  h += todayActsHTML(d, p);
  h += coachHTML(d);
  const exId = p.rest ? E.EXTRAS[E.hash(d) % E.EXTRAS.length].id : p.extra;
  if (p.status === 'skipped' && p.altExtra) h += extraHTML(p.altExtra, d);
  else if (p.status !== 'skipped' && S.profile.sports.strength && exId && (p.rest || p.level <= 2)) h += extraHTML(exId, d);
  $('#v-oggi').innerHTML = h;
  bindOggi(p);
  coachBind(d); coachFill(d);
}

function bindOggi(p) {
  const d = today();
  const on = (id, fn) => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on('wClose', () => { S.welcome = false; save(); render(); });
  on('wxSet', () => go('profilo'));
  on('rcClose', () => { S.recapSeen = E.monday(d); save(); render(); });
  on('stUpd', () => { const np = planFor(d, true); syncPushState(np); toast('Seduta adeguata al nuovo semaforo'); render(); });
  on('stKeep', () => { const x = S.plans[d]; x.keptLight = x.newLight; save(); render(); });
  on('bkNow', () => { exportBackup(); render(); });
  on('calOk', () => { const c = calibState(); if (c && c.neu) { S.profile.tacx = { t: c.neu, s: S.profile.ftp, date: today() }; save(); toast('FTP per MyWhoosh: ' + c.neu + ' W'); render(); } });
  on('bkLater', () => { S.backupSnooze = Date.now() + 7 * 86400e3; save(); render(); });
  document.querySelectorAll('[data-ill]').forEach(b => b.onclick = () => document.querySelectorAll('[data-ill]').forEach(x => x.classList.toggle('on', x === b)));
  document.querySelectorAll('[data-eve]').forEach(b => b.onclick = () => document.querySelectorAll('[data-eve]').forEach(x => x.classList.toggle('on', x === b)));
  ['hrv', 'rhr', 'sleep', 'garmin'].forEach(k => { const el = document.getElementById('ci_' + k); if (el) el.oninput = () => { el.dataset.typed = 1; }; });
  document.querySelectorAll('[data-feel]').forEach(b => b.onclick = () => {
    document.querySelectorAll('[data-feel]').forEach(x => x.classList.toggle('on', x === b));
  });
  on('ciGo', () => {
    const sel = document.querySelector('[data-feel].on');
    if (!sel) { toast('Dimmi prima come ti senti'); return; }
    const c = S.checkins[d] || {}; c.src = c.src || {};
    c.feel = +sel.dataset.feel;
    ['hrv', 'rhr', 'sleep', 'garmin'].forEach(k => {
      const v = document.getElementById('ci_' + k).value.replace(',', '.').trim();
      const n = v === '' ? null : +v;
      if (n !== c[k]) { if (c.src[k] === 'icu') delete c.src[k]; }
      c[k] = n == null || isNaN(n) ? null : n;
    });
    c.pain = document.getElementById('ci_pain').checked;
    const nEl = document.getElementById('ci_note'); if (nEl) { const nv = nEl.value.trim(); if (nv) c.note = nv; else delete c.note; }
    const illSel = document.querySelector('[data-ill].on'); c.ill = illSel && illSel.dataset.ill || null;
    const eveSel = document.querySelector('[data-eve].on'); if (eveSel && eveSel.dataset.eve) c.eve = eveSel.dataset.eve; else delete c.eve;
    const r0 = E.readiness(Object.assign({}, S.checkins, { [d]: c }), d) || {};
    c.snap = { at: Date.now(), score: r0.score, light: r0.light };
    SNAPK.forEach(k => { c.snap[k] = c[k] == null || c[k] === '' ? null : +c[k]; });
    S.checkins[d] = c; ciDraft = null; leaveEdit(); save();
    const cur = S.plans[d]; const nl = (E.readiness(S.checkins, d) || {}).light;
    refreshToday(!!(cur && cur.status === 'planned' && cur.lightUsed && (cur.lightUsed !== nl || (cur.illUsed || null) !== (c.ill || null)))); render(); window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  on('ciEdit', () => { editCI = true; history.pushState({ view: 'oggi', edit: 1 }, ''); render(); });
  on('ciCancel', () => { ciDraft = null; leaveEdit(); render(); });
  document.querySelectorAll('[data-sport]').forEach(b => b.onclick = () => setOpts((o, pp) => { logChoice('sport', pp, { to: b.dataset.sport || 'auto' }); o.forceSport = b.dataset.sport || undefined; o.forceTid = undefined; o.picked = undefined; o.reroll = 0; o.exclude = []; }));
  document.querySelectorAll('[data-dur]').forEach(b => b.onclick = () => setOpts((o, pp) => { logChoice('dur', pp, { to: b.dataset.dur ? +b.dataset.dur : 'auto' }); o.forceDur = b.dataset.dur ? +b.dataset.dur : undefined; }));
  on('aIndoor', () => {
    const pp = S.plans[d]; const iv = E.indoorVersion(pp, S.profile, S); if (!iv) return;
    logChoice('indoor', pp, { to: iv.tid });
    const from = E.TEMPLATES[pp.tid].name;
    setOpts(o => { o.forceSport = 'indoor'; o.forceTid = iv.tid; o.forceDur = iv.dur; o.picked = undefined; o.exclude = []; });
    toast(iv.same ? from + ': versione rulli pronta' : from + ' → ' + iv.name + ' sui rulli');
  });
  on('aReroll', () => openAltSheet(d, 0));
  on('aPush', () => icuPush(S.plans[d]));
  on('aIcuHow', () => openSheet('<h3 style="margin:0 0 8px;font-size:20px">Inviala a Fenix, Edge e MyWhoosh</h3><p class="t2">Collega Intervals.icu nel Profilo: da lì la seduta arriva da sola su Garmin Connect (e quindi su orologio e ciclocomputer) e nel calendario di MyWhoosh.</p><button class="btn hot full" id="goProf">Vai al Profilo</button>',
    () => { document.getElementById('goProf').onclick = () => { closeSheet('profilo'); }; }));
  on('aDone', () => { const x = S.plans[d]; x.status = 'done'; x.via = 'manual'; save(); render(); if (E.TEMPLATES[x.tid] && E.TEMPLATES[x.tid].test) { openTestSheet(d); return; } toast('Grande! Sudato e goduto 💪'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  on('aTestRes', () => openTestSheet(d));
  on('aTestHow', () => openTestHowSheet(S.plans[d]));
  on('aSkip', () => {
    const x = S.plans[d]; logChoice('skip', x); x.status = 'skipped'; delete x.altExtra;
    if (x.pushed) { x.pushed = false; icuDelete(d); }
    save(); render(); openSkipSheet(d);
  });
  on('aUndo', () => {
    const x = S.plans[d]; const wasSkipped = x.status === 'skipped';
    x.status = 'planned'; delete x.via; delete x.altExtra; save(); render();
    if (wasSkipped && icuOn() && S.icu.auto && x.lightUsed) icuPush(x, true);   // torna anche su Garmin e MyWhoosh
  });
  on('aAlt', () => openSkipSheet(d));
  on('aFriends', () => openFriendsSheet(d));
  on('aFreeUndo', () => {
    const x = S.plans[d]; if (!x || !x.orig) return;
    S.plans[d] = Object.assign({}, x.orig, { status: 'planned', pushed: false, pushedSig: null }); save();
    syncPushState(S.plans[d]); toast('Torna la proposta di SMG'); render();
  });
  on('aExtraDay', () => { const x = S.plans[d]; x.opts = Object.assign({}, x.opts, { extra: true }); save(); const np = planFor(d, true); syncPushState(np); render(); });
  on('aExtra', e => { const id = e.currentTarget.dataset.x; S.extraDone[d] = S.extraDone[d] === id ? null : id; save(); render(); });
}

/* ------------------------------------------------------------------ */
/* Vista: Diario                                                       */
/* ------------------------------------------------------------------ */
function dayDone(d) {
  const p = S.plans[d]; const acts = (S.activities[d] || []).filter(a => a.min >= 10);
  if (acts.length) { const di = E.dayInfo(S, d); return { min: acts.reduce((a, b) => a + b.min, 0), load: acts.reduce((a, b) => a + (b.load || 0), 0), level: Math.max(...acts.map(a => a.level), di ? di.level : 0) }; }
  if (p && !p.rest && p.status === 'done') { const st = E.stats(E.build(p, S.profile), p.sport, S.profile); return { min: st.min, load: st.tss, level: p.level }; }
  return null;
}
const FIT_C = '#1E9BDB', FAT_C = '#E5608E';   // colori verificati per daltonismo sul fondo scuro
const FIT_G = { W: 340, H: 150, L: 26, R: 6, T: 8, B: 22 };
function fitPoints() { const t = today(), pts = []; for (let i = 55; i >= 0; i--) { const d = E.addDays(t, -i); const v = S.fit && S.fit[d]; if (v) pts.push({ d, ctl: v[0], atl: v[1] }); } return pts; }
function fitScale(pts) {
  const g = FIT_G; const all = pts.flatMap(p => [p.ctl, p.atl]);
  let lo = Math.floor(Math.min(...all) / 10) * 10, hi = Math.ceil(Math.max(...all) / 10) * 10; if (hi - lo < 20) hi = lo + 20;
  const n = pts.length - 1;
  return { lo, hi, n, x: i => g.L + (g.W - g.L - g.R) * (n ? i / n : 0), y: v => g.T + (g.H - g.T - g.B) * (1 - (v - lo) / (hi - lo)) };
}
function fitnessHTML() {
  const pts = fitPoints();
  if (pts.length < 7) return '<div class="card"><h3>Andamento della forma</h3><div class="t2" style="font-size:14px">' +
    (icuOn() ? 'Il grafico compare dopo qualche giorno di dati da Intervals.icu.' : 'Collega Intervals.icu nel Profilo per vedere come cresce la tua forma.') + '</div></div>';
  const g = FIT_G, sc = fitScale(pts), { n, x, y } = sc;
  const path = k => pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p[k]).toFixed(1)).join(' ');
  let grid = '';
  for (let k = 0; k <= 2; k++) { const v = sc.lo + (sc.hi - sc.lo) * k / 2; grid += '<line x1="' + g.L + '" x2="' + (g.W - g.R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#22334D" stroke-width="1"/><text x="' + (g.L - 6) + '" y="' + (y(v) + 3.5) + '" text-anchor="end" font-size="10" fill="#7C8DA6">' + Math.round(v) + '</text>'; }
  const dl = d => { const z = E.parse(d); return z.getDate() + ' ' + MM[z.getMonth()].slice(0, 3); };
  const xl = [0, Math.round(n / 2), n].map(i => '<text x="' + x(i) + '" y="' + (g.H - 6) + '" text-anchor="' + (i === 0 ? 'start' : i === n ? 'end' : 'middle') + '" font-size="10" fill="#7C8DA6">' + (i === n ? 'oggi' : dl(pts[i].d)) + '</text>').join('');
  const last = pts[n], ago = pts[Math.max(0, n - 28)];
  const dFit = Math.round(last.ctl - ago.ctl), tsb = Math.round(last.ctl - last.atl);
  const tsbTxt = tsb < -25 ? 'molto affaticato' : tsb < -10 ? 'carico, in costruzione' : tsb <= 5 ? 'in equilibrio' : 'fresco';
  const summary = 'Fitness ' + Math.round(last.ctl) + (n >= 28 ? ', ' + (dFit >= 0 ? '+' : '−') + Math.abs(dFit) + ' in 4 settimane' : '') + '. Forma ' + (tsb > 0 ? '+' : tsb < 0 ? '−' : '') + Math.abs(tsb) + ': ' + tsbTxt + '.';
  return '<div class="card fit"><h3>Andamento della forma</h3><div style="font-size:15px;font-weight:600;margin:-4px 0 8px">' + summary + '</div>' +
    '<div class="legend"><span><i style="background:' + FIT_C + '"></i>Fitness ' + Math.round(last.ctl) + '</span><span><i style="background:' + FAT_C + '"></i>Fatica ' + Math.round(last.atl) + '</span></div>' +
    '<div class="fitwrap"><svg viewBox="0 0 ' + g.W + ' ' + g.H + '" style="width:100%;display:block" role="img" aria-label="' + esc(summary) + '">' + grid + xl +
    '<path d="' + path('atl') + '" fill="none" stroke="' + FAT_C + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>' +
    '<path d="' + path('ctl') + '" fill="none" stroke="' + FIT_C + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' +
    '<circle cx="' + x(n) + '" cy="' + y(last.ctl) + '" r="4" fill="' + FIT_C + '" stroke="#111B2B" stroke-width="2"/><circle cx="' + x(n) + '" cy="' + y(last.atl) + '" r="4" fill="' + FAT_C + '" stroke="#111B2B" stroke-width="2"/>' +
    '<g id="fitHover" style="display:none"><line id="fhL" y1="' + g.T + '" y2="' + (g.H - g.B) + '" stroke="#B3C2D6" stroke-width="1" opacity=".6"/><circle id="fhA" r="4" fill="' + FIT_C + '" stroke="#111B2B" stroke-width="2"/><circle id="fhB" r="4" fill="' + FAT_C + '" stroke="#111B2B" stroke-width="2"/></g>' +
    '<rect id="fitHit" x="' + g.L + '" y="0" width="' + (g.W - g.L - g.R) + '" height="' + g.H + '" fill="transparent"/></svg><div class="fittip" id="fitTip"></div></div>' +
    '<div class="mut" style="font-size:12.5px;margin-top:8px">Fitness: il carico medio delle ultime 6 settimane, sale se ti alleni con costanza. Fatica: quello dell\'ultima settimana. Forma: la differenza tra i due. Tocca il grafico per i valori di ogni giorno.</div></div>';
}
function bindFitness() {
  const hit = document.getElementById('fitHit'); if (!hit) return;
  const svg = hit.ownerSVGElement, tip = document.getElementById('fitTip'), gH = document.getElementById('fitHover');
  const pts = fitPoints(), g = FIT_G, { n, x, y } = fitScale(pts);
  const show = ev => {
    const r = svg.getBoundingClientRect(); const px = (ev.clientX - r.left) / r.width * g.W;
    const i = Math.max(0, Math.min(n, Math.round((px - g.L) / (g.W - g.L - g.R) * n))); const p = pts[i];
    gH.style.display = '';
    const ln = document.getElementById('fhL'); ln.setAttribute('x1', x(i)); ln.setAttribute('x2', x(i));
    const a = document.getElementById('fhA'), b = document.getElementById('fhB');
    a.setAttribute('cx', x(i)); a.setAttribute('cy', y(p.ctl)); b.setAttribute('cx', x(i)); b.setAttribute('cy', y(p.atl));
    tip.textContent = '';
    const z = E.parse(p.d); const head = document.createElement('div'); head.className = 'th'; head.textContent = z.getDate() + ' ' + MM[z.getMonth()]; tip.appendChild(head);
    [['Fitness', p.ctl, FIT_C], ['Fatica', p.atl, FAT_C], ['Forma', p.ctl - p.atl, null]].forEach(([lab, v, c]) => {
      const row = document.createElement('div'); row.className = 'tr';
      const k = document.createElement('i'); if (c) k.style.background = c; else k.style.opacity = 0; row.appendChild(k);
      const b2 = document.createElement('b'); b2.textContent = (lab === 'Forma' && v > 0 ? '+' : '') + Math.round(v); row.appendChild(b2);
      const sp = document.createElement('span'); sp.textContent = lab; row.appendChild(sp); tip.appendChild(row);
    });
    tip.style.display = 'block';
    const left = x(i) / g.W * r.width; tip.style.left = Math.max(0, Math.min(r.width - tip.offsetWidth, left - tip.offsetWidth / 2)) + 'px';
  };
  const hide = () => { gH.style.display = 'none'; tip.style.display = 'none'; };
  hit.addEventListener('pointermove', show); hit.addEventListener('pointerdown', show); hit.addEventListener('pointerleave', hide);
}
// "Ieri sera" anche a posteriori (ultimi 14 giorni, prima di oggi): tiene pulite le medie personali di HRV e FC a riposo
function eveRowHTML(d) {
  const t = today(), c = S.checkins[d];
  if (!c || d >= t || d < E.addDays(t, -14)) return '';
  return '<div class="d mut" style="font-size:13px;font-weight:600;margin:14px 2px 8px">La sera prima</div><div class="chips" style="flex-wrap:wrap">' +
    [['', 'Tranquilla'], ['late', 'A letto tardi'], ['party', 'Goliardica']].map(([v, l]) => '<button class="chip' + ((c.eve || '') === v ? ' on' : '') + '" data-peve="' + v + '">' + l + '</button>').join('') +
    '</div><div class="mut" style="font-size:12.5px;margin:6px 2px 0">Se la segni, HRV e FC a riposo di quella mattina non entrano nelle tue medie. La proposta già fatta resta.</div>';
}
function bindEveRow(d) {
  document.querySelectorAll('[data-peve]').forEach(b => b.onclick = () => {
    const c = S.checkins[d]; if (!c) return;
    if (b.dataset.peve) c.eve = b.dataset.peve; else delete c.eve;
    save(); document.querySelectorAll('[data-peve]').forEach(x => x.classList.toggle('on', x === b));
  });
}
function renderDiario() {
  const t = today(); const mon = E.addDays(E.monday(t), weekOff * 7); const sun = E.addDays(mon, 6);
  const a = E.parse(mon), b = E.parse(sun);
  const label = a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + MM[a.getMonth()].slice(0, 3) : '') + ' – ' + b.getDate() + ' ' + MM[b.getMonth()].slice(0, 3);
  let n = 0, min = 0, load = 0, hard = 0, rows = '';
  for (let i = 0; i < 7; i++) {
    const d = E.addDays(mon, i); const x = E.parse(d); const p = S.plans[d]; const acts = S.activities[d] || []; const dn = dayDone(d);
    if (dn) { n++; min += dn.min; load += dn.load; if (dn.level >= 4) hard++; }
    const cfg = E.dayCfg(S, d);
    let icon = '<div class="sporticon" style="background:var(--s2);color:var(--mut)">' + ico('moon') + '</div>', title = 'Riposo', sub = '', stc = 'rest', stt = '';
    if (p && !p.rest) {
      const tp = E.TEMPLATES[p.tid]; icon = sportIcon(p.sport); title = p.freeName || tp.name; sub = E.SPORTS[p.sport].name + ' · ' + fmtMin(p.dur) + ' · ' + E.LEVELS[p.level];
      stc = p.status === 'done' ? 'done' : p.status === 'skipped' ? 'skip' : 'plan'; stt = p.status === 'done' ? 'Fatta' : p.status === 'skipped' ? 'Saltata' : d < t ? (icuOn() ? 'Non fatta' : 'Non segnata') : 'Da fare';
    } else if (acts.length) {
      icon = sportIcon(acts[0].sport === 'other' ? 'road' : acts[0].sport); title = acts[0].name; sub = fmtMin(acts.reduce((s, y) => s + y.min, 0)) + ' · da Intervals.icu'; stc = 'done'; stt = 'Fatta';
    } else if (d > t && cfg.special === 'off') {
      title = 'Impegno'; sub = 'giorno speciale · niente allenamento'; stc = 'skip'; stt = 'Speciale';
    } else if (d > t && cfg.on) {
      icon = '<div class="sporticon" style="background:var(--s2);color:var(--mut)">' + ico('cal') + '</div>'; title = cfg.long ? 'Giorno lungo' : 'Allenamento'; sub = 'fino a ' + fmtMin(cfg.max) + (cfg.special ? ' · giorno speciale' : ''); stc = 'plan'; stt = cfg.special ? 'Speciale' : 'In arrivo';
    } else if (d < t && cfg.on) { title = 'Nessuna attività'; }
    // se c'è un'attività vera, il diario mostra quella (con la proposta di SMG tra parentesi)
    const real = acts.filter(a => a.sport !== 'strength' && a.min >= 10);
    if (p && !p.rest && real.length && (p.status === 'done' || real.some(a => E.matchesPlan(a, p)))) {
      const a0 = real.slice().sort((a, b) => b.min - a.min)[0], tot = real.reduce((s2, y) => s2 + y.min, 0), di = E.dayInfo(S, d), lv = Math.max(...real.map(a => a.level), di ? di.level : 0);
      icon = sportIcon(a0.sport === 'other' ? 'road' : a0.sport); title = a0.name + (real.length > 1 ? ' + ' + (real.length - 1) : '');
      sub = (E.SPORTS[a0.sport] ? E.SPORTS[a0.sport].name + ' · ' : '') + fmtMin(tot) + ' · ' + E.LEVELS[lv] + ' · proposta: ' + (p.freeName || E.TEMPLATES[p.tid].name);
      stc = 'done'; stt = 'Fatta';
    } else if (p && !p.rest && real.length) {
      // attività che non chiudono la seduta (es. una camminata in un giorno di bici): si vedono comunque
      sub += ' · fatto: ' + real.map(a => (E.SPORTS[a.sport] ? E.SPORTS[a.sport].name : a.name) + ' ' + fmtMin(a.min)).join(', ');
    }
    const kd = p && E.isKey(p);
    rows += '<button class="day' + (d === t ? ' today' : '') + (kd ? ' key' : '') + '" data-day="' + d + '"><div class="dn"><small>' + GG[x.getDay()].slice(0, 3) + '</small><b>' + x.getDate() + '</b></div>' + icon +
      '<div class="info"><b>' + (kd ? '<span class="kstar" title="Seduta chiave">' + ico('key') + '</span>' : '') + esc(title) + '</b><small>' + esc(sub) + '</small></div>' + (stt ? '<span class="st ' + stc + '">' + stt + '</span>' : '') + '</button>';
  }
  // costanza: settimane consecutive con almeno 3 sedute
  let streak = 0;
  for (let k = 0; k < 52; k++) {
    const m0 = E.addDays(E.monday(t), -7 * k); let c = 0;
    for (let i = 0; i < 7; i++) if (dayDone(E.addDays(m0, i))) c++;
    if (c >= 3) streak++; else if (k > 0) break;
  }
  const variety = new Set(); for (let i = 0; i < 30; i++) { const p = S.plans[E.addDays(t, -i)]; if (p && p.status === 'done' && p.tid) variety.add(p.tid); }
  const deload = E.isDeload(S.profile, mon);
  let h = '<div class="hello"><div class="d">Diario</div><h1>La tua <em>settimana</em></h1></div>' +
    '<div class="weeknav"><button id="wPrev">' + ico('left') + '</button><b>' + label + ' <span class="tag">' + (deload ? 'Scarico' : 'Costruzione ' + (E.blockWeek(S.profile, mon) + 1) + '/3') + '</span></b><button id="wNext"' + (weekOff >= 1 ? ' disabled style="opacity:.3"' : '') + '>' + ico('right') + '</button></div>' +
    '<div class="tiles"><div class="tile"><b class="num">' + n + '</b><small>Sedute</small></div><div class="tile"><b class="num">' + fmtMin(min) + '</b><small>Tempo</small></div>' +
    '<div class="tile"><b class="num">' + Math.round(load) + '</b><small>Carico</small></div><div class="tile"><b class="num">' + hard + '</b><small>Dure</small></div></div>' + rows +
    '<div class="card" style="margin-top:14px"><div class="streak"><div class="fire">' + streak + '</div><div><b>' + (streak === 1 ? 'settimana' : 'settimane') + ' di fila con almeno 3 sedute</b><div class="mut" style="font-size:13px">' +
    variety.size + ' sedute diverse negli ultimi 30 giorni</div></div></div></div>' + fitnessHTML();
  $('#v-diario').innerHTML = h;
  bindFitness();
  $('#wPrev').onclick = () => { weekOff--; render(); };
  $('#wNext').onclick = () => { if (weekOff < 1) { weekOff++; render(); } };
  document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
    const d = b.dataset.day; const p = S.plans[d];
    // oggi: se c'è già un'attività registrata si apre come gli altri giorni, altrimenti si va alla schermata Oggi
    if (d === t && !(S.activities[d] || []).some(a => a.min >= 1)) { go('oggi'); return; }
    if (d > t) { openSpecialSheet(d); return; }
    if (!p || p.rest) {
      // giorno di riposo (o senza proposta): si apre con le attività e/o la serata precedente
      const acts = todayActsHTML(d, p || { rest: true }), ev = eveRowHTML(d);
      if (acts || ev) openSheet('<div class="d mut" style="font-size:14px;font-weight:600;margin:0 2px 10px">' + longDate(d) + '</div>' + acts + ev, () => bindEveRow(d));
      return;
    }
    let extra = '';
    if (d < t) extra = '<div class="row" style="margin-top:4px"><button class="btn" data-set="done">' + ico('check') + 'Fatta</button><button class="btn" data-set="skipped">' + ico('x') + 'Saltata</button></div>';
    const acts = todayActsHTML(d, p);
    openSheet('<div class="d mut" style="font-size:14px;font-weight:600;margin:0 2px 10px">' + longDate(d) + '</div>' + acts +
      (acts ? '<div class="d mut" style="font-size:13px;font-weight:600;margin:14px 2px 8px">Proposta di SMG</div>' : '') + workoutHTML(p, true) + extra + eveRowHTML(d), () => {
      bindEveRow(d);
      document.querySelectorAll('[data-set]').forEach(x => x.onclick = () => { p.status = x.dataset.set; save(); closeSheet(); render(); });
    });
  });
}

/* ------------------------------------------------------------------ */
/* Vista: Profilo                                                      */
/* ------------------------------------------------------------------ */
const WNAME = { hrv: 'HRV', restingHR: 'FC a riposo', sleepScore: 'punteggio sonno', sleepSecs: 'ore di sonno', readiness: 'Training Readiness' };
function diagText() {
  const g = S.icu.diag; if (!g) return null;
  if (g.err) return 'Ultimo tentativo non riuscito (' + g.err + ')';
  if (!g.days) return 'Intervals.icu non ha dati di sonno o HRV negli ultimi 28 giorni: controlla che su Intervals sia attivo lo scaricamento dei dati di benessere da Garmin';
  if (!g.today.length) return 'Dati di benessere ricevuti per ' + g.days + ' giorni, ma per oggi ancora niente (ultimo: ' + longDate(g.last) + ')';
  const old = g.first ? ' Storico: ' + g.days + ' giorni con dati, dal ' + longDate(g.first).replace(/^\S+ /, '') + '.' : ' Storico: ' + g.days + ' giorni con dati.';
  return 'Oggi da Intervals: ' + g.today.map(k => WNAME[k]).join(', ') + '.' + old;
}
function diagHTML() { const t = diagText(); return t ? '<div class="help" style="margin-top:8px">' + esc(t) + '</div>' : ''; }
const THEME_TXT = {
  forza: 'Più SFR, sweet spot e tempo: forza e resistenza, la base dell\'inverno. Sedute VO2max rare.',
  soglia: 'Più ripetute alla soglia (classica, lunga, over-under, partenza forte): si alza l\'FTP.',
  libero: 'Settimane delle feste: nessun accento, varietà e quello che riesci a fare.',
  soglia_vo2: 'Soglia e VO2max alternati: si costruisce il margine sopra la soglia.',
  vo2: 'Più VO2max, 30/30, 15/15 e sprint: brillantezza per la primavera.',
  estate: 'Bella stagione: tutto un po\', più strada e uscite lunghe.'
};
function blockCardHTML() {
  const t = today(), mon = E.monday(t), bw = E.blockWeek(S.profile, mon), nd = E.nextDeload(S.profile, t);
  const lab = d => { const a = E.parse(d), b = E.parse(E.addDays(d, 6)); return a.getDate() + (a.getMonth() !== b.getMonth() ? ' ' + MM[a.getMonth()].slice(0, 3) : '') + '–' + b.getDate() + ' ' + MM[b.getMonth()].slice(0, 3); };
  return '<div class="card"><h3>Blocchi e scarico</h3>' +
    (() => { const th = E.blockTheme(S.profile, t), nx = E.blockTheme(S.profile, E.addDays(nd, 7));
      return '<div class="set"><div class="l"><b>Tema del blocco: ' + esc(th.name) + '</b><small>' + esc(THEME_TXT[th.id]) + '</small></div></div>' +
        '<div class="set"><div class="l"><b>Questa settimana</b><small>' + (bw === 3 ? 'Scarico: sedute più corte e leggere' : 'Costruzione ' + (bw + 1) + ' di 3') + '</small></div></div>' +
        (nx.id !== th.id ? '<div class="set"><div class="l"><b>Blocco successivo</b><small>' + esc(nx.name) + ', dal ' + longDate(nx.start).toLowerCase() + '</small></div></div>' : ''); })() +
    '<div class="set"><div class="l"><b>Prossimo scarico</b><small>' + (bw === 3 ? 'in corso, ' + lab(mon) : lab(nd)) + '</small></div></div>' +
    '<div class="mut" style="font-size:12.5px;margin:4px 0 10px">Sposta lo scarico su una settimana di ferie, di lavoro pesante o di trasferta. Vale dalla prossima proposta; quella di oggi resta.</div>' +
    '<div class="row"><button class="btn sm" id="blkEarly">Anticipa</button><button class="btn sm" id="blkLate">Posticipa</button><button class="btn sm" id="blkNow"' + (bw === 3 ? ' disabled style="opacity:.4"' : '') + '>Da questa settimana</button></div></div>';
}
const AT_OPTS = Array.from({ length: 31 }, (_, i) => String(6 + Math.floor(i / 2)).padStart(2, '0') + (i % 2 ? ':30' : ':00'));
function renderProfilo() {
  const P = S.profile;
  const pace = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const sw = (id, on) => '<span class="switch"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><i></i></span>';
  const fromIcu = k => icuOn() && (S.icu.prof || []).includes(k);
  const num = (id, v, unit, k) => '<div class="unit field"><div class="unit"><input inputmode="decimal" id="' + id + '" value="' + v + '"' + (k && fromIcu(k) ? ' disabled style="opacity:.75"' : '') + '><span>' + unit + '</span></div></div>';
  const srcNote = k => fromIcu(k) ? '<small style="color:var(--hot2)">da Intervals.icu</small>' : '';
  let h = '<div class="hello"><div class="d">Profilo</div><h1>Il tuo <em>motore</em></h1></div>';

  h += '<div class="card"><h3>Atleta</h3>' +
    '<div class="set"><div class="l"><b>FTP</b><small>' + (P.ftp / P.weight).toFixed(2).replace('.', ',') + ' W/kg</small>' + srcNote('ftp') + '</div><div class="v">' + num('pFtp', P.ftp, 'W', 'ftp') + '</div></div>' +
    '<div class="set"><div class="l"><b>Peso</b>' + srcNote('weight') + '</div><div class="v">' + num('pW', String(P.weight).replace('.', ','), 'kg', 'weight') + '</div></div>' +
    '<div class="set"><div class="l"><b>FC di soglia bici</b><small>Zone cardio della MTB; si aggiorna col test FTP</small>' + srcNote('lthr') + '</div><div class="v">' + num('pLthr', P.lthr, 'bpm', 'lthr') + '</div></div>' +
    '<div class="set"><div class="l"><b>FC di soglia corsa</b><small>Obiettivi di FC di tutte le sedute di corsa</small>' + srcNote('lthrRun') + '</div><div class="v">' + num('pLthrR', P.lthrRun || P.lthr, 'bpm', 'lthrRun') + '</div></div>' +
    '<div class="set"><div class="l"><b>Passo di soglia</b><small>Solo riferimento: in collina le sedute usano FC e RPE</small>' + srcNote('thrPace') + '</div><div class="v">' + num('pPace', pace(P.thrPace), '/km', 'thrPace') + '</div></div>' +
    ((S.icu.prof || []).length && icuOn() ? '<div class="mut" style="font-size:12.5px;margin-top:8px">I valori da Intervals.icu si aggiornano a ogni sincronizzazione: per cambiarli, modificali su Intervals.</div>' : '') +
    (() => { const nt = E.nextTest(P, today());
      return '<div class="set"><div class="l"><b>Test FTP</b><small>Ultimo: ' + longDate(P.lastTest) + '<br>Prossimo: ' + (P.testSoon ? 'appena hai il semaforo verde in un giorno di qualità' : nt ? 'settimana del ' + longDate(nt).replace(/^\S+ /, '') : '—') + '</small></div></div>' +
        '<div class="row" style="margin-top:6px"><button class="btn sm" id="pTestSoon">' + (P.testSoon ? 'Annulla anticipo' : 'Anticipa: prima possibile') + '</button><button class="btn sm" id="pTest">Inserisci risultato</button></div>'; })() + '</div>';

  h += '<div class="card"><h3>Sport</h3>' +
    [['indoor', 'Rulli e MyWhoosh'], ['mtb', 'Il preferito in autunno e inverno'], ['road', 'Con misuratore di potenza']].map(([s, sub]) =>
      '<div class="set">' + sportIcon(s) + '<div class="l"><b>' + E.SPORTS[s].name + '</b><small>' + sub + '</small></div>' + sw('sp_' + s, P.sports[s]) + '</div>').join('') +
    '<div class="set">' + sportIcon('run') + '<div class="l"><b>Corsa</b><small>' + (P.sports.run ? 'Attiva' : 'In pausa') + '</small></div>' + sw('sp_run', P.sports.run) + '</div>' +
    (P.sports.run ? '<div class="set"><div class="l"><b>Fase di rientro</b><small>Tempi e progressione da concordare con chi ti segue</small></div><div class="v w"><select id="pStage">' +
      ['Cammino e corsa', 'Corsa facile', 'Facile con allunghi', 'Completa'].map((l, i) => '<option value="' + (i + 1) + '"' + (P.runStage === i + 1 ? ' selected' : '') + '>' + l + '</option>').join('') + '</select></div></div>' : '') +
    '<div class="set">' + sportIcon('strength') + '<div class="l"><b>Forza & mobilità</b><small>Extra facoltativi nei giorni leggeri</small></div>' + sw('sp_strength', P.sports.strength) + '</div></div>';

  h += '<div class="card"><h3>La tua settimana</h3>' + [1, 2, 3, 4, 5, 6, 0].map(g => {
    const c = P.days[g] || { on: false, max: 60 };
    return '<div class="dayset"><b>' + cap(GG[g].slice(0, 3)) + '</b>' + sw('d_on_' + g, c.on) +
      '<select id="d_type_' + g + '"' + (c.on ? '' : ' class="off"') + '><option value="0"' + (!c.long ? ' selected' : '') + '>Normale</option><option value="1"' + (c.long ? ' selected' : '') + '>Lungo</option></select>' +
      '<select id="d_max_' + g + '"' + (c.on ? '' : ' class="off"') + '>' + [45, 60, 75, 90, 105, 120, 150, 180].map(m => '<option value="' + m + '"' + (c.max === m ? ' selected' : '') + '>' + fmtMin(m) + '</option>').join('') + '</select>' +
      '<select id="d_at_' + g + '"' + (c.on ? '' : ' class="off"') + '>' + AT_OPTS.map(a => '<option' + ((c.at || E.DEF_AT[g]) === a ? ' selected' : '') + '>' + a + '</option>').join('') + '</select></div>';
  }).join('') + '<div class="mut" style="font-size:12.5px;margin-top:8px">Tipo, durata massima e ora in cui esci di solito. Con l\'ora SMG sa se fuori sarà già buio e guarda il meteo di quelle ore. Ogni quarta settimana è di scarico.</div>' +
    '<div class="set" style="margin-top:6px;border-top:1px solid var(--line)"><div class="l"><b>Massimo sui rulli</b><small>Nei giorni normali</small></div><div class="v"><select id="pIndoorMax">' +
    [45, 60, 70, 75, 90, 105, 120].map(m => '<option value="' + m + '"' + ((P.indoorMax || 70) === m ? ' selected' : '') + '>' + fmtMin(m) + '</option>').join('') + '</select></div></div>' +
    '<div class="set"><div class="l"><b>Massimo sui rulli nei giorni lunghi</b><small>Quando piove o è buio nei giorni lunghi: sedute medie varie, non fondo</small></div><div class="v"><select id="pIndoorMaxL">' +
    [70, 75, 90, 105, 120].map(m => '<option value="' + m + '"' + ((P.indoorMaxLong || 90) === m ? ' selected' : '') + '>' + fmtMin(m) + '</option>').join('') + '</select></div></div>' +
    '<div class="set"><div class="l"><b>Tacx e Stages</b><small>' + esc(tacxText(P.ftp) || 'Confronta una volta i watt medi di una seduta su MyWhoosh e sul Fenix') + (calibTxt() ? '<br>' + esc(calibTxt()) : '') + '</small></div><button class="btn sm" id="pTacx">' + (P.tacx ? 'Rifai' : 'Confronta') + '</button></div>' +
    '<div class="set"><div class="l"><b>Batteria fascia cardio</b><small>' + (() => { const x = S.hrmBat && S.hrmBat.last, lv = hrmLevel(x);
      if (!x) return 'Nessuna lettura ancora: SMG la prende dal file della prossima attività con la fascia.';
      return (lv === 'cambia' ? 'Da ricaricare' : lv === 'presto' ? 'Quasi scarica, ricaricala presto' : 'Carica') + ' · ' + shortDate(x.d) + ': ' + (x.lvl != null ? x.lvl + '%' : '') + (x.st ? ' (' + (BAT_ST[x.st] || x.st) + ')' : '') +
        ((S.hrmBat.hist || []).length > 1 ? ' · prima: ' + S.hrmBat.hist.slice(1, 4).map(h => h.lvl != null ? h.lvl + '%' : '–').join(', ') : ''); })() + '</small></div></div>' +
    '<div class="set"><div class="l"><b>Batterie Stages</b><small>' + (() => { const x = S.stagesBat && S.stagesBat.last, lv = batLevel(x);
      if (!x) return 'Nessuna lettura ancora: SMG la prende dal file della prossima uscita in bici con il Fenix.';
      const L = batSides(x), H = batHistTxt();
      return (lv === 'cambia' ? 'Da cambiare' : lv === 'presto' ? 'Quasi scariche, meglio cambiarle presto' : 'A posto') + ' · ' + shortDate(x.d) + '<br>' + L.map(q => esc(batSideTxt(q))).join('<br>') + (L.length < 2 ? '<br>Destra: non letta in questa uscita' : '') + (H ? '<br>' + esc(H) : ''); })() + '</small></div></div>' +
    '<div class="set"><div class="l"><b>Cadenza come fascia</b><small>' + (P.cadRange ? 'Acceso: la fascia (es. 50–60 rpm) la mostra solo il Fenix; MyWhoosh non la legge e resta senza obiettivo di cadenza.' : 'Spento: a MyWhoosh e al Fenix arriva il valore centrale (es. 55 rpm). Acceso: la fascia intera, ma la legge solo il Fenix, non MyWhoosh.') + '</small></div>' + sw('pCadR', !!P.cadRange) + '</div></div>';

  const st = S.icu.ok ? '<div class="status ok"><i></i>Collegato' + (S.icu.name ? ' · ' + esc(S.icu.name) : '') + '</div>' : S.icu.key ? '<div class="status err"><i></i>Non collegato</div>' : '<div class="status"><i></i>Non collegato</div>';
  h += '<div class="card"><h3>Intervals.icu → Garmin e MyWhoosh</h3>' + st +
    (S.icu.ok ? '<div class="mut" style="font-size:12.5px;margin-top:4px">Ultima sincronizzazione: ' + (S.icu.last ? new Date(S.icu.last).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'mai') + '</div>' + diagHTML() : '') +
    (!S.icu.ok ? '<div class="help"><b>Come collegarlo</b><ol><li>Crea un account gratuito su intervals.icu</li><li>In Settings collega Garmin Connect: spunta il caricamento degli allenamenti pianificati e lo scaricamento dei dati di benessere</li><li>In MyWhoosh, nelle connessioni, collega Intervals.icu</li><li>In Settings → Developer Settings genera la chiave API e incollala qui sotto</li></ol></div>' : '') +
    '<div class="grid2" style="margin-top:10px"><div class="field"><label>ID atleta</label><input id="iAth" value="' + esc(S.icu.athlete) + '" placeholder="0"></div>' +
    '<div class="field"><label>Chiave API</label><input id="iKey" type="password" value="' + esc(S.icu.key) + '" placeholder="incolla qui" autocomplete="off"></div></div>' +
    '<div class="mut" style="font-size:12px;margin:6px 2px 10px">Con ID 0 si usa il tuo account. La chiave resta solo su questo telefono.</div>' +
    '<label class="check" style="margin-top:0">' + sw('iAuto', S.icu.auto) + 'Invia da solo la seduta del giorno dopo il check-in</label>' +
    '<div class="row"><button class="btn hot" id="iGo">' + ico('link') + (S.icu.ok ? 'Ricollega' : 'Collega') + '</button>' +
    (S.icu.ok ? '<button class="btn" id="iSync">' + ico('sync', busy.sync ? 'spin' : '') + 'Aggiorna</button>' : '') + '</div>' +
    (S.icu.ok ? '<button class="btn ghost sm full" id="iOff" style="margin-top:8px">Scollega</button>' : '') + '</div>';

  { const C = coachSt();
    h += '<div class="card"><h3>' + ico('coach') + 'Coach AI</h3><div class="mut" style="font-size:13px;margin-bottom:10px">Commenta le attività, legge dolori e note del check-in (soprattutto per la ripresa della corsa) e risponde alle tue domande. Non cambia la seduta: quella resta alle regole di SMG. Quando lavora manda ad Anthropic il tuo profilo di allenamento e gli ultimi 14 giorni di check-in, sedute e attività. La chiave resta solo su questo telefono e non va nei backup.</div>' +
      '<div class="field"><label>Chiave API Anthropic</label><input id="aiKey" type="password" value="' + esc(aiKey()) + '" placeholder="incolla qui (sk-ant-…)" autocomplete="off"></div>' +
      '<div class="set"><div class="l"><b>Modello</b><small>Sonnet è la scelta normale; Haiku costa circa un terzo ma ragiona peggio; Opus è il più accurato e costa sensibilmente di più (ultima spiaggia)</small></div><div class="v"><select id="aiModel"><option value="sonnet"' + (!C.model || C.model === 'sonnet' ? ' selected' : '') + '>Sonnet</option><option value="haiku"' + (C.model === 'haiku' ? ' selected' : '') + '>Haiku</option><option value="opus"' + (C.model === 'opus' ? ' selected' : '') + '>Opus</option></select></div></div>' +
      '<div class="set"><div class="l"><b>Commento automatico</b><small>Dopo ogni attività arrivata da Intervals</small></div>' + sw('aiAuto', C.auto !== false) + '</div>' +
      '<div class="set"><div class="l"><b>Commento al check-in</b><small>Spento di default: seduta e semaforo li dà già SMG</small></div>' + sw('aiMorn', C.morn === true) + '</div>' +
      (coachTestRes ? '<div class="keynote" style="margin:4px 0 8px;' + (coachTestRes.ok ? 'background:rgba(59,232,137,.08);border-color:rgba(59,232,137,.35)' : 'background:rgba(255,79,94,.08);border-color:rgba(255,79,94,.4)') + '"><span><b>' + (coachTestRes.ok ? 'Collegato' : 'Non collegato') + '</b> (' + coachTestRes.s + ' s): ' + esc(coachTestRes.t) + '</span></div>' : '') +
      '<div class="row" style="margin-top:6px"><button class="btn hot" id="aiSave">Salva e prova</button>' + (aiKey() ? '<button class="btn ghost" id="aiDel">Rimuovi chiave</button>' : '') + '</div></div>'; }
  h += '<div class="card"><h3>Meteo</h3><div class="set"><div class="l"><b>' + esc(S.loc ? S.loc.name : 'Nessuna località') + '</b><small>Con pioggia, freddo o buio nelle tue ore la proposta va sui rulli</small></div><button class="btn sm" id="lHere">' + ico('pin') + 'Qui</button></div>' +
    '<div class="row" style="margin-top:6px"><input id="lQ" placeholder="Cerca un comune…"><button class="btn" id="lFind" style="flex:none">Cerca</button></div><div class="results" id="lRes"></div>' + tripHTML() + '</div>';

  h += '<div class="card"><h3>Dati</h3><div class="mut" style="font-size:13px;margin-bottom:10px">Tutto resta nel telefono. Fai un backup una volta al mese (la chiave API non viene esportata).' +
    (icuOn() ? ' Le sedute inviate e i dati di salute si recuperano comunque da Intervals.icu.' : '') +
    '<br><span style="color:var(--t2)">Ultimo backup: ' + (S.lastBackup ? new Date(S.lastBackup).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) : 'mai') + '</span><br><span id="trSt">' + traceStatus() + '</span></div>' +
    '<div class="row"><button class="btn" id="bExp">Esporta backup</button><button class="btn" id="bImp">Importa</button></div><input type="file" id="bFile" accept="application/json" hidden>' +
    '<button class="btn ghost sm full" id="bReset" style="margin-top:8px;color:var(--red)">Azzera tutto</button></div>' +
    specialCardHTML() + blockCardHTML() +
    '<div class="card"><h3>Guida rapida</h3><div class="t2" style="font-size:14px;margin-bottom:10px">Come funziona SMG, funzione per funzione.</div><button class="btn full" id="guideOpen">Apri la guida</button></div>' +
    '<div class="foot">SMG · スドマゴド · v' + APP_V + '</div>';

  $('#v-profilo').innerHTML = h;
  bindProfilo();
}

function bindProfilo() {
  const P = S.profile; const g = id => document.getElementById(id);
  const numIn = (id, fn) => { const el = g(id); if (el) el.onchange = () => { const v = +el.value.replace(',', '.'); if (!isNaN(v) && v > 0) { fn(v); save(); render(); } else render(); }; };
  numIn('pFtp', v => P.ftp = Math.round(v)); numIn('pW', v => P.weight = v); numIn('pLthr', v => P.lthr = Math.round(v)); numIn('pLthrR', v => P.lthrRun = Math.round(v));
  g('pPace').onchange = () => { const m = g('pPace').value.match(/^(\d{1,2})[:.,'](\d{1,2})$/); if (m) { P.thrPace = +m[1] * 60 + +m[2]; save(); } render(); };
  g('pTest').onclick = () => { const d = Object.keys(S.plans).filter(k => k <= today() && k >= E.addDays(today(), -7) && S.plans[k].tid === 'ftp_test' && S.plans[k].status === 'done').sort().pop(); openTestSheet(d || today()); };
  g('pTestSoon').onclick = () => { P.testSoon = !P.testSoon; save(); toast(P.testSoon ? 'Il test arriva al primo giorno verde di qualità (lun, mer o sab)' : 'Test di nuovo dopo il prossimo scarico'); render(); };
  const changed = () => { save(); const p = S.plans[today()]; if (p && p.status === 'planned') refreshToday(true); render(); };
  g('pCadR').onchange = e => {
    P.cadRange = e.target.checked; save(); render();
    const tp = S.plans[today()];
    if (tp && tp.pushed && tp.status === 'planned' && icuOn()) icuPush(tp, true);   // la seduta di oggi riparte col nuovo formato
    toast(P.cadRange ? 'Cadenza come fascia: guarda cosa mostrano MyWhoosh e il Fenix' : 'Cadenza di nuovo come valore singolo');
  };
  ['indoor', 'mtb', 'road', 'run', 'strength'].forEach(s => g('sp_' + s).onchange = e => {
    P.sports[s] = e.target.checked;
    if (!['indoor', 'mtb', 'road', 'run'].some(x => P.sports[x])) { P.sports[s] = true; toast('Serve almeno uno sport attivo'); }
    if (s === 'run' && e.target.checked) { P.runStage = P.runStage || 1; toast('Corsa attiva: si riparte con calma'); }
    changed();
  });
  if (g('pStage')) g('pStage').onchange = e => { P.runStage = +e.target.value; changed(); };
  [0, 1, 2, 3, 4, 5, 6].forEach(d => {
    const c = P.days[d] || (P.days[d] = { on: false, max: 60 });
    g('d_on_' + d).onchange = e => { c.on = e.target.checked; changed(); };
    g('d_type_' + d).onchange = e => { c.long = e.target.value === '1'; if (c.long && c.max < 90) c.max = 150; if (!c.long && c.max > 90) c.max = 75; changed(); };
    g('d_max_' + d).onchange = e => { c.max = +e.target.value; changed(); };
    g('d_at_' + d).onchange = e => { c.at = e.target.value; changed(); };
  });
  g('aiSave').onclick = async () => { const k = g('aiKey').value.trim(); if (!k) { toast('Incolla la chiave API'); return; } aiSetKey(k); save(); coachTestRes = { ok: true, t: 'prova in corso…', s: 0 }; render(); await coachTest(); render(); };
  if (g('aiDel')) g('aiDel').onclick = () => { aiSetKey(''); toast('Chiave AI rimossa da questo telefono'); render(); };
  g('aiModel').onchange = e => { coachSt().model = e.target.value; save(); };
  g('aiAuto').onchange = e => { coachSt().auto = e.target.checked; save(); };
  g('aiMorn').onchange = e => { coachSt().morn = e.target.checked; save(); };
  g('iGo').onclick = async () => { S.icu.key = g('iKey').value.trim(); S.icu.athlete = g('iAth').value.trim() || '0'; save(); if (!S.icu.key) { toast('Incolla la chiave API'); return; } await icuConnect(); render(); };
  g('iAuto').onchange = e => { S.icu.auto = e.target.checked; save(); };
  if (g('iSync')) g('iSync').onclick = () => icuSync(false);
  if (g('iOff')) g('iOff').onclick = () => { S.icu = { key: '', athlete: '0', auto: S.icu.auto, name: '', last: 0, ok: false }; save(); render(); };
  g('lHere').onclick = locate;
  g('pTacx').onclick = () => openTacxSheet();
  g('pIndoorMax').onchange = e => { P.indoorMax = +e.target.value; P.indoorMaxSet = true; changed(); };
  g('pIndoorMaxL').onchange = e => { P.indoorMaxLong = +e.target.value; changed(); };
  g('guideOpen').onclick = openGuide;
  g('spAdd').onclick = () => openSpecialSheet();
  document.querySelectorAll('[data-spedit]').forEach(b => b.onclick = () => openSpecialSheet(b.dataset.spedit));
  const setAnchor = (d, msg) => { P.deloadAnchor = d; delete P.blockShift; save(); toast(msg); render(); };
  const curMon = E.monday(today());
  g('blkEarly').onclick = () => { const nd = E.nextDeload(P, today()); const d = E.addDays(nd, -7); if (d < curMon) { toast('Lo scarico è già questa settimana'); return; } setAnchor(d, 'Scarico anticipato di una settimana'); };
  g('blkLate').onclick = () => { setAnchor(E.addDays(E.nextDeload(P, today()), 7), 'Scarico posticipato di una settimana'); };
  g('blkNow').onclick = () => setAnchor(curMon, 'Settimana di scarico da oggi');
  bindTrip();
  const find = async () => {
    const q = g('lQ').value.trim(); if (q.length < 2) return;
    try {
      const res = await searchPlace(q);
      g('lRes').innerHTML = res.length ? res.map((r, i) => '<button data-i="' + i + '">' + esc(r.name) + '</button>').join('') : '<div class="mut" style="margin-top:8px">Nessun risultato</div>';
      g('lRes').querySelectorAll('button').forEach(b => b.onclick = async () => { S.loc = res[+b.dataset.i]; save(); await fetchWeather(true); refreshToday(!(S.plans[today()] || {}).lightUsed); toast('Meteo di ' + S.loc.name); render(); });
    } catch (e) { toast('Ricerca non riuscita'); }
  };
  g('lFind').onclick = find; g('lQ').onkeydown = e => { if (e.key === 'Enter') find(); };
  g('bExp').onclick = () => { exportBackup(); render(); };
  g('bImp').onclick = () => g('bFile').click();
  g('bFile').onchange = e => {
    const f = e.target.files[0]; if (!f) return; const r = new FileReader();
    r.onload = () => { try { const x = JSON.parse(r.result); if (!x.profile) throw 0; const key = S.icu; S = Object.assign(fresh(), x); S.icu = Object.assign(S.icu, { key: key.key, ok: key.ok, name: key.name }); save(); toast('Backup importato'); render(); } catch (err) { toast('File non valido'); } };
    r.readAsText(f);
  };
  g('bReset').onclick = () => openSheet('<h3 style="margin:0 0 8px;font-size:20px">Azzerare tutto?</h3><p class="t2">Profilo, check-in e diario verranno cancellati da questo telefono.</p><div class="row"><button class="btn" id="rNo">Annulla</button><button class="btn hot" id="rYes">Azzera</button></div>', () => {
    g('rNo').onclick = () => closeSheet(); g('rYes').onclick = () => { localStorage.removeItem(KEY); S = fresh(); save(); closeSheet('oggi'); };
  });
}

/* ------------------------------------------------------------------ */
/* Navigazione                                                         */
/* ------------------------------------------------------------------ */
/* Navigazione con il tasto Indietro di Android:
   Oggi è la base; Diario/Profilo e le schede aperte sono passi nella cronologia. */
const sheetOpen = () => $('#sheet').classList.contains('on');
/* ------------------------------------------------------------------ */
/* Guida rapida                                                        */
/* ------------------------------------------------------------------ */
const GUIDE = [
  ['check', 'Ogni mattina', `<ol><li>Apri SMG: scarica da solo HRV, FC a riposo, sonno, peso e le attività di ieri da Intervals.icu.</li>
    <li>Tocca la faccina che ti rappresenta e premi <b>Calcola il semaforo</b>. In <b>Ieri sera</b> scegli Tranquilla, A letto tardi o Goliardica (alcol, poco sonno): dopo una serata così HRV e FC a riposo peggiorano per motivi che non sono l'allenamento, quindi quella mattina non entra nelle tue medie personali (che restano pulite per i giorni dopo) e il coach non la scambia per fatica da carico; dopo una serata goliardica SMG propone solo fondo. Se te ne sei dimenticato, puoi segnarla anche dopo (fino a 14 giorni prima): nel <b>Diario</b> tocca il giorno e scegli in <b>La sera prima</b>. Se hai un acciacco, attiva l'interruttore; con il coach attivo puoi anche scrivere una <b>nota per il coach</b> (per esempio com'è il piede ai primi passi) e la sua risposta compare nella card Il coach.</li>
    <li>La seduta parte da sola verso Intervals e arriva su Fenix, Edge e MyWhoosh. Per non aspettare, apri Garmin Connect.</li></ol>
    <p>Se i campi della notte sono vuoti, l'orologio non ha ancora sincronizzato: apri Garmin Connect e lascialo sincronizzare. Poi torna su SMG: finché i dati mancano li ricontrolla da solo ogni minuto (fino a mezzogiorno) e li inserisce appena arrivano, senza perdere quello che hai già scelto. Va bene anche la sola faccina.</p>`],
  ['tl', 'Semaforo e indicatori', `<p><b>Verde</b>: via libera, anche sedute dure. <b>Arancione</b>: al massimo ritmo medio. <b>Rosso</b>: solo recupero; con un punteggio molto basso, riposo.</p>
    <p>Il punteggio unisce sensazione, HRV, FC a riposo, sonno, forma ed eventuali dolori.</p>
    <p><b>Come leggere i riquadri</b>: in alto il valore di stanotte, sotto il confronto in parole (verde se va bene, rosso se no), in basso l'andamento degli ultimi 7 giorni. La <b>linea tratteggiata</b> è il tuo riferimento: se la linea azzurra ci sta sopra o sotto, sei sopra o sotto il tuo solito. <b>Tocca un riquadro</b> per l'andamento a 14, 30 o 60 giorni, con media, minimo, massimo e il valore di ogni giorno (tocca o scorri sul grafico).</p>
    <ul><li><b>HRV</b>: più alta è meglio. Conta la media degli ultimi 7 giorni rispetto alla tua norma (la fascia indicata, calcolata su 60 giorni). Una notte storta pesa poco. Nelle prime settimane il confronto è con la media semplice.</li>
    <li><b>FC a riposo</b>: più bassa è meglio. Qualche battito sopra il solito è un segnale di stanchezza o di malanno in arrivo.</li>
    <li><b>Sonno</b>: il punteggio del Fenix; sotto 65 pesa sul semaforo.</li>
    <li><b>Forma</b>: fitness meno fatica, da Intervals. La linea tratteggiata è lo zero: sopra sei fresco, molto sotto hai carico accumulato.</li>
    <li><b>Training Readiness</b> (facoltativa): il valore della mattina che vedi sul Fenix. Se la inserisci nel check-in, nel semaforo pesa per un quarto e il punteggio di SMG per tre quarti. Fino al 25 ottobre pesava la metà: tende a essere più severa, e il carico recente lo conta già la Forma, così finiva per contare due volte.</li></ul>
    <p><b>Modifica</b> riapre il check-in per correggere sensazione o valori; Indietro lo richiude senza cambiare nulla.</p>
    <p><b>Malanno</b> (nel check-in): con raffreddore o mal di gola solo sedute facili e più corte; con febbre o dolori diffusi riposo. Segnalo ogni giorno finché dura: dopo, 2-3 giorni di rientro graduale prima della qualità.</p>
    <p>Il semaforo segue i dati più recenti: Garmin aggiorna alcuni valori durante la giornata (per esempio la FC a riposo) e Intervals ricalcola la Forma quando arrivano attività. Se il punteggio cambia dopo il check-in, sotto il semaforo vedi il valore del check-in e quali dati sono cambiati. In <b>Come è calcolato il punteggio</b> trovi il contributo di ogni voce.</p>`],
  ['bolt', 'La seduta del giorno', `<ul><li><b>Registro delle scelte</b>: SMG annota quando cambi una proposta (Alternative aperte, scelte o rifiutate, sport o durata cambiati, rulli, "Oggi salto", uscita con gli amici). Resta nel telefono e finisce nel backup: serve a capire quali sedute ti annoiano davvero.</li>
    <li><b>Alternative</b>: se la seduta non ti ispira, ti propone 3 sedute dello <b>stesso livello</b> (stesso stimolo e stesse regole di recupero) tra cui scegliere, con il grafico, la durata e cosa allenano. Prima quelle che non fai da un po' e con stimoli diversi tra loro; gli sport seguono meteo, luce e stagione (in inverno la qualità resta sui rulli). <b>Altre 3</b> ne mostra altre; <b>Automatico</b> nella riga Sport torna alla proposta di SMG.</li>
    <li>Sotto la descrizione l'etichetta dice <b>cosa allena</b> la seduta (fondo, tecnica, tempo, sweet spot, forza, soglia, VO2max…).</li>
    <li>Tocca il <b>grafico della seduta</b> per aprire o chiudere il dettaglio dei blocchi.</li>
    <li><b>Sport</b> e <b>Tempo a disposizione</b>: imponi lo sport o la durata; il resto delle regole resta. Automatico torna alla proposta dell'app.</li>
    <li><b>Falla sui rulli</b>: la stessa seduta con obiettivi in watt per il Tacx. Se esiste solo all'aperto (fartlek, salite, settori, caccia alle salite…) sceglie tra 2-3 gemelle indoor dello stesso livello e stimolo simile, quella che non fai da più tempo: per esempio il Fartlek collinare diventa Sweet spot con strappi, Tempo a blocchi o Piramide di cadenza. Dopo puoi sempre toccare <b>Alternative</b>.</li>
    <li><b>Cadenza</b>: sui rulli in ERG il rullo tiene i watt con qualsiasi rapporto, quindi anche col rapporto più duro puoi scendere di cadenza: è il rullo ad aumentare la resistenza. Nelle sedute con una cadenza da tenere (SFR, giochi e piramide di cadenza, frullini) la cadenza arriva a MyWhoosh e al Fenix come obiettivo in rpm insieme ai watt; in SMG la vedi nel dettaglio della seduta. Di base arriva il valore centrale della fascia (SFR 50–60 → 55 rpm). Con <b>Cadenza come fascia</b> (Profilo, sotto Tacx e Stages) arriva la fascia intera: il Fenix la mostra, MyWhoosh no (provato il 24 ottobre), quindi di base resta spento. In ERG la cadenza la scegli tu: per andare più piano non serve un rapporto più duro, il Tacx aumenta la resistenza da solo.</li>
    <li><b>Fatta</b> / <b>Oggi salto</b>: se è collegato Intervals non serve segnarla, la riconosce da sola. La chiude solo un'attività compatibile: bici per una seduta in bici, corsa per una corsa, e almeno un terzo della durata prevista. Una camminata, un giro corto o una corsa nello stesso giorno restano nel diario e contano nel carico, ma non segnano fatta la seduta. Per decidere i giorni dopo, SMG guarda la giornata intera: se due uscite insieme pesano quanto una lunga, la giornata conta come media o dura; lo sforzo percepito è quello dell'attività principale. Se l'hai accorciata molto, segnala tu con <b>Fatta</b>. Con <b>Oggi salto</b> la seduta sparisce anche da Garmin e MyWhoosh, la settimana si riequilibra (una seduta dura saltata può tornare nei giorni dopo) e puoi scegliere un'alternativa breve di mobilità o forza leggera in base al tempo che hai. <b>Annulla</b> la rimette.</li>
    <li><b>Dettaglio della seduta</b>: blocchi, durate, watt o battiti, cadenze.</li>
    <li><b>Decido io: amici, corsa o camminata</b>: scegli cosa fai (bici, gruppo su MyWhoosh, corsa o camminata), la durata e l'intensità: per bici e corsa "che aria tira" (tranquilla, mista, garosa), per la camminata "che passo" (passeggiata, camminata svelta, escursione con dislivello). La corsa c'è anche se è in pausa nel Profilo, con un avviso per il piede. Sul Fenix non arriva nessun allenamento strutturato: registri l'attività come sempre e SMG legge da Intervals com'è andata (camminate ed escursioni compaiono come Camminata). Per decidere i giorni dopo conta com'è andata davvero, non l'intensità scelta prima di partire: una corsa "mista" fatta tutta facile conta come facile.</li></ul>
    <p>Ogni modifica dopo l'invio sostituisce la seduta su Intervals, Garmin e MyWhoosh.</p>
    <p><b>Dopo il check-in la seduta non cambia più da sola</b>, nemmeno se chiudi e riapri l'app. Se arrivano dati nuovi che cambiano il semaforo (per esempio HRV e sonno sincronizzati in ritardo), compare un avviso: scegli tu se adeguare la seduta o tenere quella di prima.</p>`],
  ['brain', 'Come sceglie', `<ul><li>Il semaforo fissa quanto può essere dura.</li>
    <li>Massimo 2 sedute dure a settimana, mai due giorni duri di fila, una sola dura tra venerdì e domenica.</li>
    <li>Lunedì e mercoledì tendono alla qualità, venerdì al fondo, sabato o domenica alla seduta dura del blocco.</li>
    <li>Col buio le sedute medie e dure sono <b>sempre sui rulli</b>; fuori con le luci solo fondo in MTB (asciutto e non troppo freddo).</li>
    <li>Sport, da ottobre a marzo: <b>qualità sui rulli</b> (sedute dure a potenza, in ERG) e <b>volume fuori</b> (fondo e lunghi in MTB/gravel, rulli solo se piove). Da aprile a settembre più spazio alla strada e meno ai rulli.</li>
    <li>Sui rulli al massimo 70 minuti (si cambia nel Profilo, sotto "La tua settimana").</li>
    <li>Evita le sedute fatte di recente e lo sport di ieri.</li>
    <li><b>Temi dei blocchi</b>: ogni blocco di 4 settimane ha un tema che rende più frequenti certe sedute, senza cambiare le regole di recupero. Fine ottobre–novembre <b>forza e sweet spot</b>; fine novembre–dicembre <b>soglia</b>; le feste <b>varietà</b>; gennaio–febbraio <b>soglia e VO2max</b>; febbraio–marzo <b>VO2max e brillantezza</b>; poi <b>bella stagione</b>. Il tema lo decide la data d'inizio del blocco, quindi segue gli spostamenti dello scarico. Lo vedi nel Profilo (Blocchi e scarico) e tra i motivi della seduta.</li>
    <li><b>Rulli nei giorni lunghi</b>: se piove o è buio, sui rulli si arriva fino a 1h30 (si cambia nel Profilo), con sedute medie varie invece del fondo.</li>
    <li><b>Uscite lunghissime</b>: un'uscita con carico alto (Intervals 100 o più) conta come seduta media, da 140 come dura, anche se l'andatura era tranquilla: il giorno dopo si recupera.</li>
    <li><b>Test FTP</b>: lo propone nella prima settimana dopo lo scarico, quando sei fresco, se sono passate almeno 6 settimane dall'ultimo (oltre 9 settimane anche in altre settimane, mai durante lo scarico). Solo con semaforo verde, di lunedì, mercoledì o sabato, sui rulli o con la bici da strada: sempre con gli <b>Stages</b>. Sui rulli il Tacx resta la sorgente primaria di MyWhoosh: i 20 minuti arrivano senza ERG (se non si spegne da solo, spegnilo tu) e fai fede ai watt degli Stages sul Fenix. Il giorno del test, sotto la seduta, <b>Istruzioni passo passo</b> spiega tutto: preparazione, partenza di Fenix e MyWhoosh, ritmo minuto per minuto (calcolato dall'FTP che ti aspetti) e cosa fare dopo. <b>Alternative</b> ti fa scegliere un'altra seduta dura (il test torna nei giorni successivi). Il test conta sempre come seduta dura, anche se riscaldamento e defaticamento abbassano la media; da lì in poi le sensazioni (RPE) delle sedute fatte con le zone vecchie non contano più per alzare o abbassare l'asticella.</li>
    <li>Se le ultime sedute ti sono sembrate dure (fatica percepita sul Fenix), rallenta; se facili, alza l'asticella. Il confronto è con <b>la tua scala</b>: SMG calcola il tuo RPE abituale per ogni livello (mediana delle tue sedute degli ultimi 4 mesi, almeno 5 valori; finché mancano usa la scala standard: fondo 2–3, medio 4–5, duro 6–7, test 8) e reagisce solo quando ti scosti dal tuo solito di oltre un punto. Dai i voti come hai sempre fatto. La progressione non dipende dai voti: ogni settimana di costruzione aggiunge un gradino e il test FTP a ogni blocco alza le zone.</li></ul>
    <p>Le etichette sotto la seduta spiegano il perché della scelta. Nelle sedute oltre 90 minuti (75 di corsa) trovi anche le indicazioni di <b>rifornimento</b>, adattate al meteo.</p>`],
  ['stairs', 'Blocchi e progressione', `<p>Le settimane vanno a cicli di quattro: tre di <b>costruzione</b>, in cui durate e ripetute crescono un poco, e una di <b>scarico</b>: durate ridotte di circa un terzo, niente uscite lunghe vere e <b>una sola seduta media</b> (sweet spot, tempo, fartlek); fatta quella, il resto della settimana è fondo facile, tecnica o rigenerante. Nel Diario l'etichetta della settimana indica dove sei.</p>
    <p>Nel Profilo, in <b>Blocchi e scarico</b>, vedi quando arriva il prossimo scarico e puoi <b>anticiparlo</b>, <b>posticiparlo</b> o farlo partire <b>da questa settimana</b> (ferie, lavoro pesante, trasferte).</p>
    <p>Il <b>lunedì</b> (e il martedì, finché non lo chiudi) in cima a Oggi trovi il riepilogo della settimana appena chiusa: sedute, tempo, sedute dure, variazione della fitness e cosa ti aspetta.</p>`],
  ['cloud', 'Meteo, luce e domani', `<p>La scheda in alto mostra oggi e domani (con l'ora del tramonto), la seduta probabile di domani e, se piove, la finestra di 3 ore più asciutta. La proposta di domani si conferma col check-in del mattino. La località si imposta nel Profilo.</p>
    <ul><li><b>Meteo delle tue ore</b>: SMG guarda pioggia e temperatura nelle ore in cui esci di solito (Profilo → La tua settimana), non della giornata intera. Se piove al mattino ma alle 18 è asciutto, si può uscire.</li>
    <li><b>Punto di rugiada</b> (nelle ore in cui esci): dice quanto è afosa l'aria, cioè quanto fatichi a smaltire il calore. <span style="color:#4ADE80">●</span> fino a 16° confortevole, <span style="color:#FACC15">●</span> 17–18° si sente, <span style="color:#F87171">●</span> 19–21° pesante: rallenta il ritmo e bevi di più, <span style="color:#C084FC">●</span> da 22° molto pesante: solo sedute facili o rulli con ventilatore. Conta soprattutto per la corsa. Il valore è il <b>massimo nelle ore in cui esci</b>, non quello di adesso: tocca il pallino per vedere ora per ora e il valore attuale.</li>
    <li><b>Trasferta</b> (Profilo → Meteo): in ferie o in viaggio indichi la località e le date. In quei giorni meteo, luce (alba e tramonto) e proposte usano quella località. In <b>Cosa hai con te</b> scegli rulli, MTB, bici da strada e corsa: SMG propone solo quello che hai (all'inizio i rulli sono spenti); senza rulli, con pioggia o buio te lo segnala e decidi tu. Senza niente è una giornata libera, con forza e mobilità a corpo libero. sopra il meteo vedi dove sei e fino a quando. Il giorno dopo la fine torna da sola quella di casa; <b>Sono tornato</b> la chiude prima.</li>
    <li><b>Previsioni dettagliate</b>: tocca il riquadro di oggi o di domani. Si apre la schermata con i grafici ora per ora di temperatura e punto di rugiada, probabilità di pioggia, millimetri previsti ora per ora (con il totale) e vento con raffiche, più la striscia ora per ora. In azzurro le ore in cui esci, in scuro le ore di buio; tocca o scorri un grafico per leggere i valori di quell'ora. In alto scegli oggi, domani o dopodomani e vedi l'ora dell'ultimo aggiornamento: SMG riscarica il meteo quando apri l'app, se è passata più di un'ora (i pollini cambiano una volta al giorno).</li>
    <li><b>Pollini</b>: il pallino prende il polline messo peggio tra graminacee, betulla, ontano, olivo, artemisia e ambrosia (media della giornata, previsione CAMS Europa). Classi della rete italiana POLLnet: <span style="color:#4ADE80">●</span> assenti, <span style="color:#FACC15">●</span> bassi, <span style="color:#FB923C">●</span> medi, <span style="color:#F87171">●</span> alti; grigio = fuori stagione. Tocca il pallino per il dettaglio di ogni polline. Cipresso, nocciolo, ortica e altri non sono previsti: per quelli c'è il bollettino ARPA.</li>
    <li><b>Buio</b>: se all'ora in cui esci è già buio, la bici da strada non viene proposta e di solito si va sui rulli. La MTB con le luci arriva ogni tanto, solo con tempo asciutto, poco vento e almeno 5 gradi; puoi sempre sceglierla tu dal chip Sport. Se parti col sole ma rientri dopo il tramonto, te lo ricorda: porta le luci.</li></ul>`],
  ['cal', 'Diario e grafico', `<ul><li>Settimana per settimana: sedute, tempo, carico, sedute dure. Quando da Intervals arriva l'attività vera, il diario mostra quella (nome, sport, durata, livello) con accanto la proposta di SMG. Tocca un giorno passato per vedere cosa hai fatto e la seduta proposta, o per segnarla.</li>
    <li><b>Dettaglio dell'attività</b>: tocca un'attività (in Oggi o nel giorno del diario) per vedere tutte le statistiche registrate: tempo, distanza, dislivello, velocità (per corsa e camminata il passo al km), potenza media e normalizzata, intensità, carico, FC media e massima, cadenza (a piedi in passi al minuto), calorie, efficienza, deriva cardiaca, sforzo percepito; per la corsa anche il <b>passo corretto per la pendenza (GAP)</b>, cioè il passo equivalente in piano, e il tempo nelle zone di passo; se il misuratore di potenza ha perso il segnale per qualche secondo (watt a zero mentre pedalavi), sotto i riquadri compare un avviso con i minuti, perché quegli zeri abbassano le medie; poi, per le uscite all'aperto e le corse con il GPS, la <b>mappa con la traccia</b> (partenza in verde, arrivo in rosso; in alto a destra puoi passare da Mappa a Rilievo, comoda per la MTB) e il <b>profilo altimetrico</b> in base ai km con il dislivello positivo: tocca o trascina il profilo e il punto si sposta sulla mappa; quindi i grafici di passo (a piedi), potenza, FC e cadenza e il tempo nelle zone. I dati arrivano da Intervals.icu al momento, quindi serve la connessione; in fondo c'è il collegamento per aprirla su Intervals.</li>
    <li><b>Confronto con le volte precedenti</b>: in fondo al dettaglio di un'attività SMG la mette a confronto con le ultime volte (al massimo 4, negli ultimi 42 giorni). Se era una seduta di SMG (non "Decido io"), cerca la <b>stessa seduta</b> e confronta i blocchi di lavoro: watt, FC e <b>watt per battito</b> (più è alto, meno ti costa la stessa potenza), più l'RPE. Se invece era un'uscita all'aperto o una corsa, cerca lo <b>stesso percorso</b>: stesso sport, distanza entro l'8%, dislivello simile e soprattutto <b>tracce GPS sovrapposte</b> (almeno l'80% di ciascuna a meno di 150 m dall'altra), così due giri diversi partiti da casa con numeri simili non vengono confusi. Senza traccia GPS il percorso non viene confrontato. Confronta tempo, velocità o passo, watt, FC, watt per battito e RPE. All'aperto vento, freddo e soste pesano: conta la tendenza su più uscite, non la singola. Nella corsa i watt sono quelli stimati dal Fenix, da confrontare solo tra corse come quelle. Anche il coach riceve il confronto e lo usa nei commenti.</li>
    <li><b>Andamento della forma</b>: fitness (azzurro) e fatica (rosa) delle ultime 8 settimane. Se la fitness sale, stai migliorando. Tocca il grafico per i valori del giorno.</li></ul>`],
  ['link', 'Intervals, Garmin, MyWhoosh', `<ul><li><b>SMG → Intervals → Garmin Connect → Fenix ed Edge</b>; e <b>Intervals → MyWhoosh</b> per le sedute indoor.</li>
    <li>Da Garmin a Intervals arrivano attività, sonno, HRV, FC a riposo e peso. FTP e soglie no.</li>
    <li>FTP, FC e passo di soglia SMG li legge da Intervals: <b>si cambiano lì</b> (e se vuoi anche su Garmin, per le zone dell'orologio).</li></ul>`],
  ['indoor', 'Rulli e potenza', `<ul><li><b>Su MyWhoosh</b> il Tacx è l'unico misuratore e comanda l'ERG. Gli Stages non si collegano a MyWhoosh: restano solo sul <b>Fenix</b>, che registra la stessa seduta. Sul Fenix puoi avviare anche la seduta SMG (stessa durata, passi automatici, autovalutazione a fine allenamento): fai partire insieme Fenix e MyWhoosh e spegni sul Fenix gli avvisi di obiettivo, perché con Tacx e Stages che leggono diverso suonerebbero di continuo. Sul Fenix non abbinare il Tacx come rullo o come potenza. Su Intervals tieni solo l'attività del Fenix (l'importazione da MyWhoosh è disattivata); su Strava tieni quella di MyWhoosh, per il dislivello virtuale.</li>
    <li><b>Prima di ogni seduta</b> azzera gli Stages dal Fenix (Calibra, pedivella ferma in verticale). Ogni tanto calibra anche il Tacx dall'app Tacx.</li>
    <li><b>Taratura Tacx/Stages</b>: il riferimento è uno solo, gli <b>Stages</b>: con loro fai il test FTP, quindi le zone sono le loro. Il Tacx segue un'FTP corretta su MyWhoosh. Dalla v1.92 SMG ricontrolla la taratura da solo dopo ogni seduta sui rulli fatta come da programma: in soglia e sweet spot confronta i watt degli Stages con l'obiettivo. Se nelle ultime sedute lo scarto resta oltre il 3%, in Oggi compare l'avviso con l'FTP da mettere su MyWhoosh; una seduta sola fuori non basta. Il risultato è in Profilo, voce Tacx e Stages, insieme a quanti blocchi erano in zona. A cadenza bassa e nelle sedute medie lo scarto è di solito più alto che in soglia: è normale.</li>
    <li><b>Pile degli Stages</b>: dopo ogni uscita in bici con il Fenix, SMG scarica da Intervals il file originale e legge la tensione della pila che il Fenix registra all'inizio e alla fine. Una CR2032 nuova ha circa 3 V: sotto 2,7 V in Oggi compare l'avviso "meglio cambiarla presto", sotto 2,6 V (o se lo stato è "bassa") "da cambiare". La lettura sta anche nel Profilo (Batterie Stages), sotto Tacx e Stages. Dalla v1.91 legge <b>tutte e due le pile</b>: quella di destra nel file c'è a fine seduta, quando la tensione è più alta che a freddo. Dalla v1.93 le vedi una per riga: per giudicare la destra con le stesse soglie, SMG le toglie il recupero misurato a sinistra nella stessa seduta e scrive "circa", perché è una stima. L'avviso dice quale lato è basso. Conviene comunque cambiarle insieme. Allo stesso modo legge la <b>carica della fascia cardio</b> (HRM 600, in %): sotto il 20% in Oggi compare "ricaricala presto", sotto il 10% (o con stato "bassa") "da ricaricare"; la lettura sta nel Profilo (Batteria fascia cardio). Le soglie sono indicative: con le pile che calano, la trasmissione può cadere anche prima che lo stato diventi "bassa" (12/12: segnale perso per 57″ e 36″ con 2,69 V e stato "ok").</li>
    <li><b>Confronto Tacx / Stages</b>, una volta sola (Profilo → <b>Tacx e Stages</b>): dopo una seduta regolare scrivi i watt medi letti su MyWhoosh e sul Fenix. Entro il 3% non serve niente. Oltre, SMG ti dice quale FTP impostare su MyWhoosh (FTP × watt Tacx ÷ watt Stages), così in ERG pedali ai watt giusti; su Intervals e Garmin resta l'FTP vera. Rifallo solo se cambi qualcosa (batteria degli Stages, aggiornamento del Tacx).</li>
    <li><b>Test FTP</b>: ERG acceso per riscaldamento, allunghi e defaticamento; spento solo per i 20 minuti, in cui regoli lo sforzo con i rapporti guardando i watt sul Fenix. Fenix e MyWhoosh partono insieme e restano attivi tutti e due per tutta la seduta: MyWhoosh comanda il Tacx, il Fenix registra gli Stages e il risultato sono i suoi watt. Scegli un percorso piatto su MyWhoosh. Il Lap del Fenix parte da solo all'inizio dei 20 minuti. I test di Garmin e MyWhoosh hanno protocolli diversi: per confrontare i risultati nel tempo usa sempre quello di SMG.</li></ul>`],
  ['user', 'Profilo', `<ul><li><b>Test FTP</b>: vedi quando arriva il prossimo; <b>Anticipa</b> lo fa proporre al primo giorno verde di qualità. Dopo il test non devi scrivere niente: quando l'attività del Fenix arriva su Intervals, SMG trova da sola i 20 minuti con la potenza media più alta (dagli Stages), ti mostra potenza e FC medie e ti <b>chiede se aggiornare l'FTP</b> (95% della potenza). Puoi correggere i valori, confermare (FTP e FC di soglia vanno anche su Intervals.icu; ti ricorda di aggiornare MyWhoosh e Garmin Connect) oppure tenere l'FTP attuale. Se l'attività non si legge, <b>Inserisci risultato</b> funziona anche a mano, coi valori del Lap del Fenix. Se cambi l'FTP direttamente su Intervals, SMG lo prende come nuovo test.</li>
    <li><b>Corsa</b>: riattivala quando la fascite lo permette. Fasi: cammino e corsa, corsa facile, facile con allunghi, completa. Ogni fase ha le sue sedute: nella <b>corsa facile</b> fondo, fondo in crescendo, corsa nel verde (terreno morbido) e passo corto e veloce (cadenza alta, utile per il piede); in <b>facile con allunghi</b> anche fondo con allunghi e andature e allunghi, con una corsa a settimana fino a 45–50′ (venerdì-domenica) e le altre da 30–40′; nella <b>completa</b> anche lungo lento, tempo, fartlek, progressivo, ripetute lunghe in sweet spot, salite brevi, soglia, piramide e VO2max. Tempi da concordare con chi ti segue. Il passaggio di fase lo decidi tu nel Profilo. Piano di ripresa: fino a metà dicembre 2 corse a settimana da 30–40′ facili; <b>dal 20/12 fase "facile con allunghi"</b>: 2–3 corse, una fino a 45–50′, qualche allungo breve; poi, solo se lo vuoi e dopo 2 settimane stabili, test di corsa e fase completa. Per ora la corsa è un diversivo per il fondo, non per la qualità: conta che il piede stia bene, e restare allo stesso gradino anche a lungo va benissimo. Quando i criteri sono soddisfatti, il coach ti propone il gradino successivo; decidi tu. Si sale solo se i primi passi del mattino dopo non peggiorano, nessun fastidio dura e il gradino regge per 2 settimane; con un fastidio lieve si resta al gradino o si scende, ci si ferma solo con dolore forte o che peggiora. SMG punta a 2 corse a settimana (in fase 3 una terza è possibile ma non spinta) e, se ne mancano, le propone con più insistenza nei giorni di fondo verso la fine della settimana; una corsa facile il giorno prima di una seduta chiave va bene. Una corsa scelta da te va al posto di un giorno di fondo, mai al posto di una seduta chiave o media, mai il giorno dopo un'altra corsa. Se la corsa ti sembra poca per il fiato, aggiungi 30–45′ di bici facile <b>dopo</b> la corsa, mai prima, e non il giorno prima di una seduta chiave se ti lascia le gambe pesanti. Per cuore e fiato 35–45′ di corsa facile valgono circa 50–70′ di bici facile; per piede e tendini no, ed è il piede a decidere i tempi della ripresa.</li>
    <li><b>Obiettivi della corsa</b>: i percorsi sono collinari, quindi il passo non dice quanto stai spingendo. Le sedute di corsa usano la <b>FC di soglia della corsa</b>: fondo sotto un tetto di battiti, tempo, sweet spot e soglia in una fascia di battiti (con l'RPE accanto); le ripetute brevi e forti (VO2max, 30/30, salite brevi) vanno a <b>RPE</b>, perché il cuore non fa in tempo a salire, e sul Fenix arrivano senza obiettivo. Su Intervals tieni aggiornata la FC di soglia della corsa: è quella che il Fenix usa per le fasce.</li>
    <li><b>Avviare la seduta di corsa sul Fenix</b>: Start → Corsa, poi tieni premuto Menu → Allenamento → Allenamenti (o Calendario allenamenti) → la seduta SMG → <b>Esegui allenamento</b>, e solo allora Start. Prima del via in alto devi vedere il primo passo (per esempio "Corsa molto facile 8:00"); se no parte una corsa libera, senza avvisi né fine seduta. Meglio selezionarla all'aperto, subito prima di partire: se la schermata resta ferma a lungo l'orologio può tornare al quadrante e perdere la seduta.</li>
    <li><b>Coach AI</b>: con una chiave API di Anthropic (Profilo → Coach AI, poi <b>Salva e prova</b>: il riquadro verde "Collegato" conferma che funziona, quello rosso dice il motivo) in Oggi compare la card <b>Il coach</b>. Fa tre cose: commenta da solo le attività di oggi o di ieri appena arrivano da Intervals (interruttore <b>Commento automatico</b>); se accendi <b>Commento al check-in</b> (spento di default dal 13/12), quando nel check-in segni un dolore o scrivi una <b>nota per il coach</b> ti dice come regolarti; le note restano comunque nel contesto del coach; risponde alle domande che scrivi in fondo alla card (la risposta resta visibile fino a fine giornata, oppure la togli con <b>Nascondi</b>). Conosce le ultime due settimane, le corse della settimana, le proposte di SMG per i prossimi 4 giorni e il piano di ripresa della corsa; per commentare un'attività legge da Intervals il dettaglio completo (potenza, NP, FC, deriva, zone e i singoli blocchi) e lo confronta blocco per blocco con la seduta prevista (abbinando i blocchi per minuto di inizio, perché Intervals a volte unisce due passi in uno o ne spezza uno in due, e in quel caso te lo dice chiaramente), e ha l'ordine di non contraddirlo e di non inventare dati. Non cambia mai la seduta: per cambiarla ti indica Alternative, Decido io o Oggi salto. Se qualcosa va storto la card mostra il motivo con <b>Riprova</b>; al massimo due tentativi automatici per commento, e i commenti già fatti non si ripagano riaprendo l'app. Ogni risposta costa una frazione di centesimo; la chiave resta solo sul telefono e non va nei backup. Ogni risposta passa da un <b>controllo automatico</b>: un secondo modello, economico, la confronta con i dati e con le regole (giorni, sedute dei prossimi giorni, numeri, corse, piano), e se trova contraddizioni la fa riscrivere una volta. I confronti col passato ("il valore migliore degli ultimi 14 giorni" e simili) li calcola SMG, non il coach: lui può solo citarli. Se hai scelto <b>Oggi salto</b>, il commento del check-in si rifà sapendolo. Anche la sequenza dei prossimi giorni (cosa c'è il giorno prima di una seduta chiave) la controlla SMG, e il coach riceve i motivi di ogni proposta, così se una seduta annunciata prima sparisce può dirti perché: il coach parla di errore del motore solo se SMG lo segnala, e non ti chiede cose che hai già scritto nelle note. Sotto ogni risposta vedi "✓ controllato sui dati" oppure "✓ corretto dopo il controllo automatico". I fatti principali (watt e FC di ogni blocco rispetto all'atteso; nelle ripetute brevi come il 40/20 una riga per serie con la media dei soli tratti forti e il confronto tra le prime e le ultime ripetute, minuti sopra il tetto nella corsa, segnale perso) li calcola SMG nel codice e li passa al coach come <b>fatti verificati</b>, così non deve fare conti. Se trovi comunque un errore, tocca <b>Segnala errore</b> sotto la risposta e scrivi in due parole cosa non va: il commento viene rifatto tenendone conto, e il coach vede gli ultimi errori segnalati per non ripeterli (restano anche nel backup). Nel Profilo puoi scegliere il modello: Sonnet (normale), Haiku (costa meno, ragiona peggio) o Opus (il più accurato, costa sensibilmente di più).</li>
    <li><b>Sprint & agilità</b>: è una seduta <b>facile</b> (livello Fondo; fino alla v1.93 era segnata come dura): otto sprint, meno di 2 minuti a tutta in tutto. Dalla v1.95 dopo ogni sprint recuperi un minuto e mezzo in Z1 e poi torni in Z2, con cadenze diverse: è un fondo con gli sprint dentro. SMG la propone solo a gambe fresche: semaforo verde, niente seduta dura il giorno prima, mai nei giorni lunghi o in scarico.</li>
    <li><b>Sedute chiave</b>: le sedute dure (livello Duro e Molto duro), i test FTP e, nella settimana di scarico, l'unica seduta media hanno una stella gialla: in Oggi l'etichetta <b>Seduta chiave</b> e un bordo dorato, nel Diario la stella accanto al nome. Sono quelle da non saltare: se il tempo è poco si accorcia il fondo degli altri giorni. Col semaforo arancione una seduta chiave dura non viene proposta (l'arancione consente al massimo una seduta media): slitta, e SMG la ripropone al primo giorno verde. Col rosso o quando stai male si saltano.</li>
    <li><b>Livello delle corse</b>: per decidere quanto è stata dura una corsa SMG guarda la frequenza cardiaca rispetto alla FC di soglia della corsa, non l'intensità di Intervals, che può venire dalla potenza stimata dal polso o da soglie di corsa vecchie.</li>
    <li><b>La tua settimana</b>: giorni attivi, giorni lunghi, durata massima e ora in cui esci di solito (serve per buio e meteo).</li>
    <li><b>Forza e mobilità</b>: extra facoltativi nei giorni leggeri. Apri <b>Esercizi</b>: sotto ogni esercizio c'è una riga su come si fa. Nel riepilogo del lunedì vedi quante ne hai fatte (obiettivo: 2 a settimana).</li>
    <li><b>Giorni speciali</b>: per una data precisa segni un impegno (niente allenamento) o un tempo diverso dal solito, anche in un giorno di solito libero. Si aggiungono qui o toccando un giorno futuro nel Diario; l'app ne tiene conto anche nell'anteprima e nella distribuzione delle sedute dure.</li></ul>`],
  ['save', 'Backup e cambio telefono', `<p>Le sedute inviate e i dati di salute si recuperano da Intervals (ultimi 60 giorni). Giorni, sport, località e check-in a mano vivono solo sul telefono: <b>Esporta backup</b> una volta al mese (te lo ricorda l'app). Su un telefono nuovo: installa SMG, <b>Importa</b> il backup e reincolla la chiave di Intervals.</p><p>Dalla v1.89 il backup contiene anche, per le <b>ultime 14 attività</b>, i <b>fatti verificati</b> (gli stessi calcoli che riceve il coach) e la <b>traccia ridotta</b>: FC, potenza, cadenza, velocità e quota, una media ogni 10 secondi. Servono a ricontrollare i commenti del coach. Il percorso GPS non c'è. Prima di esportare controlla in Profilo → Dati la riga <b>Tracce per il backup</b>: deve dire "complete".</p>`],
  ['wrench', 'Se qualcosa non va', `<ul><li><b>Nuova versione</b>: quando è pronta compare in basso la barra <b>Aggiorna</b>: toccala e l'app si ricarica. Se non compare e il numero di versione in fondo al Profilo è vecchio, chiudi del tutto l'app e riaprila.</li>
    <li><b>Seduta non arriva sull'orologio</b>: controlla nel Profilo che Intervals sia collegato (pallino verde) e sincronizza Garmin Connect.</li>
    <li><b>Dati della notte mancanti</b>: guarda il riquadro sotto "Ultima sincronizzazione" nel Profilo, dice dove si ferma il dato.</li>
    <li><b>Installazione</b>: tocca Installa una sola volta e attendi la conferma.</li></ul>`]
];
const GI = {
  check: I.check, indoor: I.indoor, bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>', tl: '<rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="7" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="17" r="1.5"/>',
  brain: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>', stairs: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
  cloud: '<path d="M7 18a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 18 8.5 4.5 4.5 0 0 1 17.5 18z"/>', cal: I.cal, link: I.link,
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', save: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>'
};
function openGuide() {
  const sv = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + GI[k] + '</svg>';
  openSheet('<div class="guide"><h2>Guida rapida</h2><p class="intro">Tocca un argomento per aprirlo.</p>' +
    GUIDE.map(([k, t, b], i) => '<details' + (i === 0 ? ' open' : '') + '><summary><span class="gi">' + sv(k) + '</span>' + t + '<svg class="ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg></summary><div class="gb">' + b + '</div></details>').join('') +
    '<button class="btn full" id="guideClose" style="margin-top:14px">Chiudi</button></div>', () => { document.getElementById('guideClose').onclick = () => closeSheet(); });
}
$('#helpBtn').onclick = openGuide;
// seduta saltata: alternativa breve senza fatica, in base al tempo che hai
const ALT = [
  ['mob_hips', 'Anche e schiena libere', 'Mobilità', 12, 'Scioglie anche e schiena, ideale dopo una giornata seduto.'],
  ['mob_bike', 'Mobilità per ciclisti', 'Mobilità', 15, 'Allunga flessori, femorali e petto, i punti che la bici accorcia.'],
  ['core', 'Core & stabilità', 'Forza leggera', 15, 'Addome e schiena: aiuta la posizione in sella e la schiena.'],
  ['legs', 'Forza gambe a corpo libero', 'Forza', 20, 'Gambe e glutei senza attrezzi, poco stancante per il cuore.']
];
// "Decido io": uscita in compagnia, a sensazione
const FEEL = [
  ['easy', 2, 'Tranquilla', 'Si chiacchiera, nessuno tira'],
  ['mix', 3, 'Mista', 'Qualche tirata sugli strappi o in volata'],
  ['race', 4, 'Garosa', 'Si fa a gara, cartelli e salite a tutta']
];
// camminata: intensità propria (la corsa usa quelle della bici)
const FEEL_WALK = [
  ['stroll', 1, 'Passeggiata', 'Passo tranquillo, si parla e ci si guarda intorno'],
  ['brisk', 2, 'Camminata svelta', 'Passo deciso, respiro un po\' più alto'],
  ['hike', 3, 'Escursione con dislivello', 'Salite vere, sentiero, zaino']
];
const feelList = sp => sp === 'walk' ? FEEL_WALK : FEEL;
const FREE_NAME = { mtb: 'Giro in MTB con gli amici', road: 'Uscita in bici con gli amici', run: 'Corsa a sensazione', walk: 'Camminata', indoor: 'Uscita di gruppo su MyWhoosh' };
const FREE_LAB = { indoor: 'Gruppo su MyWhoosh', walk: 'Camminata', run: 'Corsa' };
function openFriendsSheet(d) {
  const p = S.plans[d] || { date: d }; const base = p.free ? p.orig : p;
  // bici del profilo (anche in trasferta: magari te la prestano), più corsa e camminata sempre
  const sports = ['mtb', 'road', 'indoor'].filter(x => S.profile.sports[x]).concat(['run', 'walk']);
  let sp = p.free ? p.sport : (sports.includes('mtb') ? 'mtb' : sports[0]);
  let dur = p.free ? p.dur : (base && !base.rest && base.dur ? Math.max(60, base.dur) : 120);
  let fe = p.free ? p.freeFeel : 'mix';
  const draw = () => {
    const chip = (attr, val, on, lab) => '<button class="chip' + (on ? ' on' : '') + '" data-' + attr + '="' + val + '">' + lab + '</button>';
    document.getElementById('frBody').innerHTML =
      '<div class="ctl"><div class="lab">Cosa fai</div><div class="chips" style="flex-wrap:wrap">' + sports.map(x => chip('fsp', x, x === sp, FREE_LAB[x] || E.SPORTS[x].name)).join('') + '</div>' +
      (sp === 'run' && !S.profile.sports.run ? '<div class="mut" style="font-size:12.5px;margin:-2px 2px 8px">La corsa è in pausa nel Profilo: vai piano e fermati se il piede si fa sentire.</div>' : '') +
      '<div class="lab">Quanto pensi di stare fuori</div><div class="chips" style="flex-wrap:wrap">' + [30, 45, 60, 90, 120, 150, 180, 240, 300].map(m => chip('fdu', m, m === dur, fmtMin(m))).join('') + '</div>' +
      '<div class="lab">' + (sp === 'walk' ? 'Che passo' : 'Che aria tira') + '</div></div>' +
      feelList(sp).map(f => '<button class="day" data-ffe="' + f[0] + '" style="' + (f[0] === fe ? 'border-color:var(--hot)' : '') + '"><div class="info"><b>' + f[2] + '</b><small>' + f[3] + '</small></div>' + dots(f[1]) + '</button>').join('');
    document.querySelectorAll('[data-fsp]').forEach(b => b.onclick = () => { sp = b.dataset.fsp; if (!feelList(sp).some(f => f[0] === fe)) fe = sp === 'walk' ? 'brisk' : 'mix'; draw(); });
    document.querySelectorAll('[data-fdu]').forEach(b => b.onclick = () => { dur = +b.dataset.fdu; draw(); });
    document.querySelectorAll('[data-ffe]').forEach(b => b.onclick = () => { fe = b.dataset.ffe; draw(); });
  };
  openSheet('<div class="guide"><h2>Oggi decidi tu</h2><p class="intro">Bici, corsa o camminata, da solo o in compagnia, a sensazione. Sul Fenix non arriva nessun allenamento strutturato; da Intervals SMG vedrà com\'è andata e regolerà i prossimi giorni.</p><div id="frBody"></div>' +
    '<button class="btn hot full" id="frGo" style="margin-top:12px">Fatto, divertiti!</button></div>', () => {
      draw();
      document.getElementById('frGo').onclick = () => {
        const f = feelList(sp).find(x => x[0] === fe) || feelList(sp)[1]; const rd = E.readiness(S.checkins, d);
        const np = { date: d, tid: 'friends', sport: sp, level: f[1], dur, free: true, freeFeel: fe, freeName: FREE_NAME[sp], status: 'planned',
          lightUsed: rd ? rd.light : 'free', light: rd ? rd.light : null, score: rd ? rd.score : null, v: ENGINE_V, opts: {},
          reasons: ['Uscita scelta da te: ' + f[2].toLowerCase()], orig: base && !base.free ? JSON.parse(JSON.stringify(base)) : (p.orig || null),
          pushed: !!(p && p.pushed), pushedSig: null };
        logChoice('friends', base && !base.rest ? base : { date: d }, { to: sp, feel: fe });
        S.plans[d] = np; save(); syncPushState(np); closeSheet(); toast(sp === 'walk' ? 'Buona camminata!' : 'Buona uscita!'); render();
      };
    });
}
// Giorni speciali: eccezioni alla settimana tipo per una data precisa
function openSpecialSheet(date) {
  const t = today(); date = date || E.addDays(t, 1);
  S.special = S.special || {};
  const cur = S.special[date];
  const base = S.profile.days[E.dow(date)] || { on: false, max: 60 };
  let type = cur ? cur.type : (base.on ? 'off' : 'on'), max = cur && cur.max || base.max || 60, long = cur ? !!cur.long : !!base.long, dsel = date;
  const draw = () => {
    const chip = (attr, val, on, lab) => '<button class="chip' + (on ? ' on' : '') + '" data-' + attr + '="' + val + '">' + lab + '</button>';
    const b0 = S.profile.days[E.dow(dsel)] || { on: false };
    document.getElementById('spBody').innerHTML =
      '<div class="field"><label>Giorno</label><input type="date" id="spDate" min="' + t + '" value="' + dsel + '"></div>' +
      '<div class="mut" style="font-size:12.5px;margin:6px 2px 0">Di solito: ' + (b0.on ? (b0.long ? 'giorno lungo' : 'allenamento') + ', fino a ' + fmtMin(b0.max) : 'riposo') + '</div>' +
      '<div class="ctl"><div class="lab">Quel giorno</div><div class="chips" style="flex-wrap:wrap">' + chip('spt', 'off', type === 'off', 'Impegnato, niente allenamento') + chip('spt', 'on', type === 'on', 'Posso allenarmi') + '</div>' +
      (type === 'on' ? '<div class="lab">Tempo a disposizione</div><div class="chips" style="flex-wrap:wrap">' + [30, 45, 60, 75, 90, 120, 150, 180, 240].map(m => chip('spm', m, m === max, fmtMin(m))).join('') + '</div>' +
        '<label class="check" style="margin-top:4px"><span class="switch"><input type="checkbox" id="spLong"' + (long ? ' checked' : '') + '><i></i></span>Giorno lungo (fondo e uscite lunghe)</label>' : '') + '</div>';
    document.getElementById('spDate').onchange = e => { if (e.target.value >= t) { dsel = e.target.value; const c2 = S.special[dsel]; if (c2) { type = c2.type; max = c2.max || max; long = !!c2.long; } draw(); } };
    document.querySelectorAll('[data-spt]').forEach(b => b.onclick = () => { type = b.dataset.spt; draw(); });
    document.querySelectorAll('[data-spm]').forEach(b => b.onclick = () => { max = +b.dataset.spm; if (max >= 90 && !long && E.dow(dsel) % 6 === 0) long = true; draw(); });
    const lg = document.getElementById('spLong'); if (lg) lg.onchange = e => { long = e.target.checked; };
  };
  const after = d => { save(); closeSheet(); if (d === today()) { const np = planFor(d, true); syncPushState(np); } render(); };
  openSheet('<div class="guide"><h2>Giorno speciale</h2><p class="intro">Per una data precisa: un impegno, una trasferta, oppure un giorno in cui hai più o meno tempo del solito. Vale solo per quel giorno.</p><div id="spBody"></div>' +
    '<button class="btn hot full" id="spSave" style="margin-top:12px">Salva</button>' + (cur ? '<button class="btn ghost full" id="spDel" style="margin-top:6px">Torna come al solito</button>' : '') + '</div>', () => {
      draw();
      document.getElementById('spSave').onclick = () => { S.special[dsel] = type === 'off' ? { type: 'off' } : { type: 'on', max, long }; toast('Giorno speciale salvato'); after(dsel); };
      const del = document.getElementById('spDel'); if (del) del.onclick = () => { delete S.special[date]; toast('Torna come al solito'); after(date); };
    });
}
function specialCardHTML() {
  const t = today(); const list = Object.keys(S.special || {}).filter(d => d >= t).sort();
  return '<div class="card"><h3>Giorni speciali</h3><div class="mut" style="font-size:12.5px;margin-bottom:6px">Impegni, trasferte o giorni con un tempo diverso dal solito. Anche dal Diario: tocca un giorno futuro.</div>' +
    (list.length ? list.map(d => { const x = S.special[d]; return '<div class="set"><div class="l"><b>' + longDate(d) + '</b><small>' + (x.type === 'off' ? 'Impegno, niente allenamento' : 'Allenamento fino a ' + fmtMin(x.max) + (x.long ? ', giorno lungo' : '')) + '</small></div><button class="btn sm" data-spedit="' + d + '">Modifica</button></div>'; }).join('') : '<div class="t2" style="font-size:14px;padding:6px 0">Nessuno in programma.</div>') +
    '<button class="btn full" id="spAdd" style="margin-top:8px">' + ico('cal') + 'Aggiungi un giorno</button></div>';
}
function openSkipSheet(d) {
  const p = S.plans[d]; if (!p) return;
  const rd = E.readiness(S.checkins, d);
  const tired = rd && rd.light !== 'green';
  const list = ALT.filter(a => !(tired && a[2] === 'Forza'));   // se sei stanco, niente forza vera
  openSheet('<div class="guide"><h2>Ti va un\'alternativa breve?</h2><p class="intro">Niente fatica, solo qualcosa che fa bene' + (tired ? ' (oggi il semaforo non è verde: solo mobilità e core).' : '.') + ' Scegli in base al tempo che hai.</p>' +
    list.map(a => '<button class="day" data-alt="' + a[0] + '"><div class="sporticon" style="background:#3FE0C524;color:#3FE0C5">' + ico('strength') + '</div><div class="info"><b>' + a[1] + '</b><small>' + a[2] + ' · ' + esc(a[4]) + '</small></div><span class="st plan">' + a[3] + "'</span></button>").join('') +
    '<button class="btn full" id="altNone" style="margin-top:6px">No, oggi riposo</button></div>', () => {
      document.querySelectorAll('[data-alt]').forEach(b => b.onclick = () => { p.altExtra = b.dataset.alt; save(); closeSheet(); render(); });
      document.getElementById('altNone').onclick = () => { p.altExtra = null; save(); closeSheet(); render(); };
    });
}
// Tacx (MyWhoosh, ERG) e Stages (Fenix) possono leggere watt diversi: oltre il 3% l'FTP su MyWhoosh va corretta
function tacxRatio() { const t = S.profile.tacx; return t && t.t > 0 && t.s > 0 ? t.t / t.s : null; }
function mwFtp(ftp) { const r = tacxRatio(); return r && Math.abs(r - 1) > 0.03 ? Math.round(ftp * r) : ftp; }
function tacxText(ftp) {
  const r = tacxRatio(); if (!r) return null;
  const pc = Math.round((r - 1) * 1000) / 10;
  return Math.abs(r - 1) <= 0.03 ? 'Tacx e Stages allineati (' + (pc >= 0 ? '+' : '') + String(pc).replace('.', ',') + '%): su MyWhoosh usa la stessa FTP, ' + ftp + ' W'
    : 'Il Tacx legge ' + (pc > 0 ? '+' : '') + String(pc).replace('.', ',') + '% rispetto agli Stages: su MyWhoosh imposta FTP ' + mwFtp(ftp) + ' W (non ' + ftp + ')';
}
const tacxFields = (t, s) => '<div class="set"><div class="l"><b>Watt medi su MyWhoosh</b><small>Letti dal Tacx</small></div><div class="v"><div class="unit field"><div class="unit"><input inputmode="numeric" id="cT" value="' + (t || '') + '"><span>W</span></div></div></div></div>' +
  '<div class="set"><div class="l"><b>Watt medi sul Fenix</b><small>Letti dagli Stages, stessa seduta</small></div><div class="v"><div class="unit field"><div class="unit"><input inputmode="numeric" id="cS" value="' + (s || '') + '"><span>W</span></div></div></div></div>';
function readTacx() { const t = +(document.getElementById('cT') || {}).value, s = +(document.getElementById('cS') || {}).value; return t >= 50 && t <= 600 && s >= 50 && s <= 600 ? { t: Math.round(t), s: Math.round(s), date: today() } : null; }
function openTacxSheet() {
  const P = S.profile, c = P.tacx || {};
  openSheet('<div class="guide"><h2>Tacx e Stages</h2><p class="intro">Dopo una seduta sui rulli regolare (fondo o sweet spot), con gli Stages azzerati dal Fenix prima di partire: scrivi i watt medi della seduta letti da MyWhoosh e dal Fenix.</p>' + tacxFields(c.t, c.s) +
    '<div id="cOut" class="t2" style="margin:12px 2px;font-size:14.5px"></div><button class="btn hot full" id="cSave">Salva</button>' + (P.tacx ? '<button class="btn ghost sm full" id="cDel" style="margin-top:8px">Cancella il confronto</button>' : '') + '</div>', () => {
      const out = document.getElementById('cOut');
      const upd = () => { const v = readTacx(); const old = P.tacx; P.tacx = v; out.textContent = v ? tacxText(P.ftp) : 'Servono tutti e due i valori.'; P.tacx = old; };
      document.getElementById('cT').oninput = upd; document.getElementById('cS').oninput = upd; upd();
      document.getElementById('cSave').onclick = () => { const v = readTacx(); if (!v) { toast('Servono tutti e due i valori'); return; } P.tacx = v; save(); closeSheet(); render(); toast(Math.abs(tacxRatio() - 1) <= 0.03 ? 'Allineati: niente da correggere' : 'FTP per MyWhoosh: ' + mwFtp(P.ftp) + ' W'); };
      const del = document.getElementById('cDel'); if (del) del.onclick = () => { delete P.tacx; save(); closeSheet(); render(); };
    });
}
/* ---------- Test FTP: istruzioni, lettura automatica da Intervals, risultato ---------- */
// FTP che ti aspetti per il test (serve per il ritmo e per l'FTP da mettere su MyWhoosh nel riscaldamento)
function testGuess() { const P = S.profile; return P.testGuess >= 100 && P.testGuess <= 500 ? P.testGuess : P.ftp; }
function testPace(G) {
  const T = G / 0.95, r = x => Math.round(T * x);
  return { T: Math.round(T), a: [r(0.97), r(0.99)], b: [r(0.99), r(1.01)], c: [r(1.01), r(1.04)] };
}
function testPaceHTML(G) {
  const k = testPace(G);
  return '<div class="tiles at" style="margin:8px 0"><div class="tile"><b class="num">' + k.a[0] + '–' + k.a[1] + '</b><small>W · minuti 0–5</small></div>' +
    '<div class="tile"><b class="num">' + k.b[0] + '–' + k.b[1] + '</b><small>W · minuti 5–15</small></div>' +
    '<div class="tile"><b class="num">' + k.c[0] + '+</b><small>W · minuti 15–20</small></div></div>' +
    '<p class="mut" style="font-size:13px;margin:0 2px">Media obiettivo ' + k.T + ' W = FTP ' + G + ' W. I primi 5 minuti devono sembrarti quasi facili: l\'errore classico è partire forte e crollare al minuto 12. Negli ultimi 2 minuti vai a tutta.</p>';
}
function testHowHTML(sport, G) {
  const mw = mwFtp(G), li = a => '<ol style="padding-left:20px;margin:6px 0 12px">' + a.map(x => '<li style="margin-bottom:6px">' + x + '</li>').join('') + '</ol>';
  const ask = '<div class="set"><div class="l"><b>FTP che ti aspetti oggi</b><small>Stima tua: serve solo per il ritmo e per il riscaldamento</small></div><div class="v"><div class="unit field"><div class="unit"><input inputmode="numeric" id="hG" value="' + G + '"><span>W</span></div></div></div></div>';
  const before = li(['Nelle 48 ore prima niente sedute dure; la sera prima cena con carboidrati e sonno regolare.',
    'Al mattino fai il check-in: il test si fa solo col <b>semaforo verde</b>. Se esce arancione o rosso SMG non lo propone, e va bene così: un test fatto stanco ti dà zone troppo basse.',
    '2–3 ore prima un pasto leggero; il caffè se lo prendi di solito.']);
  const after = li(['Defaticamento facile, poi <b>salva</b> l\'attività' + (sport === 'indoor' ? ' su <b>tutti e due</b>, Fenix e MyWhoosh' : '') + '. Nell\'autovalutazione del Fenix segna lo sforzo.',
    'Apri SMG: quando l\'attività del Fenix arriva su Intervals (di solito pochi minuti) SMG trova da sola i 20 minuti migliori, ti mostra potenza e FC medie e ti <b>chiede se aggiornare l\'FTP</b>. Confrontale col Lap del test sul Fenix.',
    'Se confermi: FTP e FC di soglia aggiornate su SMG e Intervals. Poi a mano, come ti ricorda la schermata: FTP su <b>MyWhoosh</b> (corretta per Tacx/Stages) e su <b>Garmin Connect</b>.',
    'Se l\'attività non arriva o non si legge, tocca <b>Inserisci il risultato</b> e scrivi i valori del Lap.']);
  if (sport !== 'indoor') return '<div class="guide"><h2>Test FTP su strada</h2>' + ask +
    '<h3>Prima</h3>' + before +
    '<h3>Preparazione</h3>' + li(['Bici da strada con gli <b>Stages</b>. Scegli una salita lunga e regolare o un rettilineo di almeno 8 km senza incroci né semafori.',
      'Azzera gli Stages dal Fenix (Calibra, pedivella ferma in verticale).',
      'Schermata dati: potenza 3", potenza media del Lap, tempo del Lap, FC.']) +
    '<h3>La seduta</h3>' + li(['Riscaldamento progressivo, 3 allunghi da 1 minuto e 5 minuti facili, arrivando all\'inizio del tratto.',
      'Premi <b>Lap</b> quando parti per i 20 minuti e di nuovo alla fine (se hai avviato la seduta SMG sul Fenix il Lap è automatico).',
      'Pedala sempre, anche in discesa: le pause con pedivelle ferme contano come zeri nella media.']) +
    '<h3>Il ritmo nei 20 minuti</h3><div id="hPace">' + testPaceHTML(G) + '</div>' +
    '<h3>Dopo</h3>' + after + '<button class="btn hot full" id="hOk">Ho capito</button></div>';
  return '<div class="guide"><h2>Test FTP sui rulli</h2>' + ask +
    '<p class="intro"><b>Fenix e MyWhoosh lavorano insieme per tutta la seduta</b>, ognuno col suo compito. MyWhoosh comanda il Tacx: lo frena in ERG nel riscaldamento e gli toglie l\'ERG nei 20 minuti. Il Fenix registra gli Stages: <b>il risultato del test sono i suoi watt</b>, non quelli di MyWhoosh (il Tacx legge diverso).</p>' +
    '<h3>Prima</h3>' + before +
    '<h3>Preparazione (10 minuti)</h3>' + li(['Ventilatore al massimo, borraccia e asciugamano: al caldo perdi 10–15 W.',
      '<b>MyWhoosh</b>: nel profilo metti FTP <b><span id="hMw">' + mw + '</span> W</b>' + (tacxRatio() && Math.abs(tacxRatio() - 1) > 0.03 ? ' (la tua stima corretta per la differenza Tacx/Stages)' : '') + '. Serve solo perché il riscaldamento in ERG abbia i watt giusti; il risultato non dipende da questo.',
      '<b>MyWhoosh</b>: apri la seduta <b>SMG · Test FTP 20 minuti</b> e scegli un <b>percorso piatto</b>. Quando l\'ERG si spegne la resistenza segue la pendenza virtuale: in salita o in discesa i watt ballerebbero.',
      '<b>Fenix</b>: attività Bici indoor, apri la seduta di oggi <b>SMG · Test FTP 20 minuti</b>. Avvisi di obiettivo spenti. Il Tacx sul Fenix non va abbinato come rullo né come potenza.',
      '<b>Fenix</b>: azzera gli Stages (Calibra, pedivella ferma in verticale).',
      '<b>Fenix</b>: una schermata con potenza 3", potenza media del Lap, tempo del Lap e FC. La potenza istantanea oscilla troppo per regolarsi.']) +
    '<h3>Partenza</h3>' + li(['Avvia la seduta su <b>MyWhoosh e sul Fenix nello stesso momento</b>. Qualche secondo di differenza non conta: i passi del Fenix avanzano da soli e restano allineati a quelli di MyWhoosh.']) +
    '<h3>Riscaldamento, allunghi, recupero (ERG acceso)</h3>' + li(['MyWhoosh regola la resistenza, tu pedali e basta.',
      'Nei 5 minuti facili prima del test metti un rapporto con cui pensi di stare a circa <span id="hT">' + testPace(G).T + '</span> W intorno ai 90 rpm (con la catena sulla corona grande, pignone medio).']) +
    '<h3>I 20 minuti (ERG spento)</h3>' + li(['Al blocco <b>Test</b> MyWhoosh toglie l\'ERG da solo. Se vedi ancora un obiettivo di watt e la resistenza si regola da sola, spegni l\'ERG tu dal comando di MyWhoosh. Da qui lo sforzo lo decidi tu, con i rapporti.',
      'Sul <b>Fenix</b> parte da solo un nuovo passo (cioè un nuovo Lap). Guarda solo la potenza media del Lap e la potenza 3" del Fenix. <b>Ignora i watt di MyWhoosh.</b>',
      'Cadenza 85–95, resta seduto, non smettere mai di pedalare: gli zeri contano nella media.',
      'A metà: se la media del Lap è sopra il previsto e stai bene, tienila; se ti sembra troppo, cala di 5 W subito. Un taglio piccolo e presto costa meno di un crollo.']) +
    '<h3>Il ritmo nei 20 minuti</h3><div id="hPace">' + testPaceHTML(G) + '</div>' +
    '<h3>Dopo</h3>' + after +
    '<p class="mut" style="font-size:13px">Usa sempre questo test, non quelli di Garmin o MyWhoosh: hanno protocolli diversi e i risultati non si confrontano.</p><button class="btn hot full" id="hOk">Ho capito</button></div>';
}
function openTestHowSheet(p) {
  const sport = p && p.sport === 'road' ? 'road' : 'indoor';
  openSheet(testHowHTML(sport, testGuess()), () => {
    const $g = document.getElementById('hG');
    $g.oninput = () => { const v = +$g.value; if (v >= 100 && v <= 500) { S.profile.testGuess = v; save(); document.getElementById('hPace').innerHTML = testPaceHTML(v); const m = document.getElementById('hMw'), t = document.getElementById('hT'); if (m) m.textContent = mwFtp(v); if (t) t.textContent = testPace(v).T; } };
    $g.onchange = () => { render(); };
    document.getElementById('hOk').onclick = () => closeSheet();
  });
}
// i 20 minuti con la potenza media più alta (zeri compresi), e la FC media nello stesso tratto
function best20(st) {
  const g = t => { const x = (st || []).find(y => y.type === t); return x && x.data; };
  const w = g('watts'), hr = g('heartrate'), tm = g('time');
  if (!w || w.length < 1100) return null;
  const T = tm && tm.length === w.length ? tm : w.map((_, i) => i);
  let best = null, j = 0, sum = 0;
  for (let i = 0; i < w.length; i++) {
    while (j < w.length && T[j] - T[i] < 1200) { sum += +w[j] || 0; j++; }
    if (T[j - 1] - T[i] >= 1190) { const avg = sum / (j - i); if (!best || avg > best.avg) best = { avg, i, j }; }
    sum -= +w[i] || 0;
  }
  if (!best) return null;
  let hs = 0, hn = 0;
  if (hr) for (let k = best.i; k < best.j; k++) if (hr[k] > 40) { hs += hr[k]; hn++; }
  return { w: Math.round(best.avg), hr: hn > (best.j - best.i) / 2 ? Math.round(hs / hn) : 0, from: Math.round(T[best.i] / 60) };
}
async function readTestFromIcu(d) {
  const p = S.plans[d]; if (!p || !icuOn()) return null;
  const tried = p.testTried || (p.testTried = []);
  const acts = (S.activities[d] || []).filter(a => a.id && a.watts && a.min >= 25 && a.sport !== 'strength' && !tried.includes(a.id)).sort((a, b) => b.min - a.min);
  for (const a of acts) {
    let st = null;
    try { st = await icuAct(encodeURIComponent(a.id) + '/streams.json?types=watts,heartrate,time'); } catch (e) { if (!e.status || e.status >= 500) return null; }
    tried.push(a.id);
    const r = st && best20(st);
    if (r && r.w >= 100) return Object.assign(r, { act: a.id });
  }
  return null;
}
// dopo ogni sincronizzazione: se c'è un test fatto negli ultimi 3 giorni senza risultato, lo legge da Intervals e chiede conferma
async function testAutoCheck() {
  if (!icuOn() || busy.testAuto) return;
  const d = Object.keys(S.plans).filter(k => k <= today() && k >= E.addDays(today(), -3) && S.plans[k].tid === 'ftp_test' && S.plans[k].status === 'done' && !S.plans[k].testRes).sort().pop();
  if (!d) return;
  const p = S.plans[d];
  if (p.testAuto) { if (!p.testAsked && !sheetOpen() && view === 'oggi' && !editCI) { p.testAsked = true; save(); openTestSheet(d); } return; }
  busy.testAuto = true;
  try {
    const r = await readTestFromIcu(d); save();
    if (r) { p.testAuto = r; p.testAsked = !sheetOpen() && view === 'oggi' && !editCI; save(); render(); if (p.testAsked) openTestSheet(d); }
  } catch (e) {}
  busy.testAuto = false;
}
// risultato del test FTP: potenza media e FC media dei 20 minuti (dal Fenix, cioè dagli Stages), letti da Intervals o inseriti a mano
function openTestSheet(d) {
  const P = S.profile; const p = S.plans[d]; const au = p && p.testAuto;
  const intro = au ? 'Ho letto il test dall\'attività del Fenix su Intervals: i 20 minuti migliori partono al minuto ' + au.from + '. Controlla che corrispondano al Lap del test sul Fenix (puoi correggere i valori), poi decidi.'
    : 'Leggi sul Fenix il Lap dei 20 minuti: potenza media (dagli Stages) e FC media.' + (icuOn() && p ? ' <span id="tLoad">' + ico('sync', 'spin') + ' Provo a leggerli da Intervals…</span>' : '');
  openSheet('<div class="guide"><h2>Risultato del test</h2><p class="intro">' + intro + '</p>' +
    '<div class="set"><div class="l"><b>Potenza media 20\'</b></div><div class="v"><div class="unit field"><div class="unit"><input inputmode="numeric" id="tW" placeholder="' + Math.round(testGuess() / 0.95) + '"' + (au ? ' value="' + au.w + '"' : '') + '><span>W</span></div></div></div></div>' +
    '<div class="set"><div class="l"><b>FC media 20\'</b><small>Facoltativa: diventa la FC di soglia della bici</small></div><div class="v"><div class="unit field"><div class="unit"><input inputmode="numeric" id="tH" placeholder="' + P.lthr + '"' + (au && au.hr ? ' value="' + au.hr + '"' : '') + '><span>bpm</span></div></div></div></div>' +
    '<details class="steps"' + (P.tacx ? '' : ' open') + '><summary>Confronto Tacx / Stages (facoltativo) ' + ico('chev') + '</summary><div class="mut" style="font-size:13px;margin:4px 2px 6px">Watt medi dell\'intera seduta di oggi su MyWhoosh e sul Fenix: serve a calcolare l\'FTP da impostare su MyWhoosh.' + (P.tacx ? ' Ultimo confronto: ' + longDate(P.tacx.date) + '.' : '') + '</div>' + tacxFields(P.tacx && P.tacx.t, P.tacx && P.tacx.s) + '</details>' +
    '<div id="tOut" class="t2" style="margin:12px 2px;font-size:14.5px">FTP = 95% della potenza media.</div>' +
    '<button class="btn hot full" id="tSave" disabled>Sì, aggiorna l\'FTP</button>' +
    '<button class="btn full" id="tNo" style="margin-top:8px" disabled>No, tieni FTP ' + P.ftp + ' W</button></div>', () => {
      const $w = document.getElementById('tW'), $h = document.getElementById('tH'), out = document.getElementById('tOut'), btn = document.getElementById('tSave'), no = document.getElementById('tNo');
      const val = () => { const w = +$w.value, hr = +$h.value; return { w: w >= 100 && w <= 700 ? w : 0, hr: hr >= 100 && hr <= 210 ? Math.round(hr) : 0 }; };
      const upd = () => { const v = val(); btn.disabled = !v.w; no.disabled = !v.w;
        if (!v.w) { out.textContent = 'FTP = 95% della potenza media.'; btn.textContent = 'Sì, aggiorna l\'FTP'; return; }
        const f = Math.round(v.w * 0.95), diff = f - P.ftp;
        btn.textContent = 'Sì, aggiorna a ' + f + ' W' + (icuOn() ? ' (anche su Intervals)' : '');
        out.innerHTML = 'Nuova FTP: <b style="color:var(--hot2)">' + f + ' W</b> (' + (diff >= 0 ? '+' : '') + diff + ' W rispetto a ' + P.ftp + ', ' + (f / P.weight).toFixed(2).replace('.', ',') + ' W/kg)' + (v.hr ? '<br>FC di soglia bici: <b>' + v.hr + ' bpm</b> (prima ' + P.lthr + ')' : '') +
          '<br><b>Aggiorno l\'FTP?</b>'; };
      $w.oninput = upd; $h.oninput = upd; upd();
      if (!au && icuOn() && p) readTestFromIcu(d).then(r => {
        save(); const ld = document.getElementById('tLoad'); if (!ld) return;
        if (r) { p.testAuto = r; p.testAsked = true; save();
          if (!$w.value) $w.value = r.w; if (!$h.value && r.hr) $h.value = r.hr; upd();
          ld.innerHTML = '<br>Letti da Intervals: i 20 minuti migliori partono al minuto ' + r.from + '. Controlla col Lap del Fenix.'; }
        else ld.textContent = '(Su Intervals non trovo ancora l\'attività con la potenza: inseriscili a mano o riprova tra qualche minuto.)';
      }).catch(() => { const ld = document.getElementById('tLoad'); if (ld) ld.textContent = ''; });
      no.onclick = () => {
        const v = val(); if (!v.w) return;
        const tc = readTacx(); if (tc) P.tacx = tc;
        P.lastTest = d; P.testSoon = false; delete P.testGuess;
        if (p) p.testRes = { w: v.w, ftp: P.ftp, lthr: null, kept: true };
        save(); closeSheet(); render();
        toast('FTP lasciata a ' + P.ftp + ' W. Per rifare il test: Profilo → Test FTP → Anticipa');
      };
      btn.onclick = async () => {
        const v = val(); if (!v.w) return;
        const ftp = Math.round(v.w * 0.95);
        btn.disabled = true; no.disabled = true; btn.textContent = 'Salvo…';
        let icuOk = null;
        if (icuOn()) {
          try {
            if (S.icu.rideSS == null) await icuProfile();
            if (S.icu.rideSS == null) throw 0;
            await icu('/sport-settings/' + encodeURIComponent(S.icu.rideSS), 'PUT', Object.assign({ ftp }, v.hr ? { lthr: v.hr } : {}));
            icuOk = true;
          } catch (e) { icuOk = false; }
        }
        const tc = readTacx(); if (tc) P.tacx = tc;
        P.ftp = ftp; if (v.hr) P.lthr = v.hr; P.lastTest = d; P.testSoon = false; delete P.testGuess;
        if (p) p.testRes = { w: v.w, ftp, lthr: v.hr || null };
        save();
        const next = '<ul style="margin:6px 0 0;padding-left:18px">' + (icuOk === false ? '<li><b>Intervals.icu</b>: aggiornamento non riuscito, cambiala a mano in Impostazioni → Ciclismo (altrimenti al prossimo sync torna il valore vecchio).</li>' : '') +
          '<li><b>MyWhoosh</b>: imposta FTP ' + mwFtp(ftp) + ' W nel profilo' + (mwFtp(ftp) !== ftp ? ' (corretta per la differenza tra Tacx e Stages, così in ERG pedali ai watt giusti)' : '') + '.</li><li><b>Garmin Connect</b>: aggiorna FTP' + (v.hr ? ' e FC di soglia' : '') + ' nelle zone utente, così Fenix ed Edge si allineano.</li></ul>';
        $('#sheetBody').innerHTML = '<div class="guide"><h2>FTP ' + ftp + ' W</h2><p class="intro">' + (icuOk ? 'Aggiornata su SMG e su Intervals.icu.' : 'Aggiornata su SMG.') + ' Restano due passaggi a mano:</p>' + next +
          '<p class="intro" style="margin-top:10px">Prossimo test dopo il prossimo scarico, tra almeno 6 settimane.</p><button class="btn hot full" id="tOk">Fatto</button></div>';
        document.getElementById('tOk').onclick = () => closeSheet();
        render();
      };
    });
}
// trasferta (ferie, viaggio): località temporanea con date di inizio e fine
const GEAR_N = { indoor: 'Rulli', mtb: 'MTB / Gravel', road: 'Bici da strada', run: 'Corsa' };
const gearList = T => ['indoor', 'mtb', 'road', 'run'].filter(x => S.profile.sports[x] && (!T.gear || T.gear[x]));
let tripEdit = null;   // bozza mentre la imposti: { name, lat, lon, from, to }
function tripHTML() {
  const T = S.trip;
  let h = '<div class="tripbox"><div class="set"><div class="l"><b>Trasferta</b><small>' +
    (T ? (onTrip(today()) ? 'Ora sei a <b style="color:var(--text)">' + esc(T.name) + '</b> fino a ' + longDate(T.to).toLowerCase() : 'A <b style="color:var(--text)">' + esc(T.name) + '</b> da ' + longDate(T.from).toLowerCase() + ' a ' + longDate(T.to).toLowerCase()) +
      '. Con te: ' + (gearList(T).length ? gearList(T).map(x => GEAR_N[x].toLowerCase()).join(', ') : 'niente bici né corsa (solo forza e mobilità)') + '. Poi si torna da sola a casa.' : 'In ferie o in viaggio? Indica dove sei e fino a quando: in quei giorni il meteo è di lì, poi torna da solo quello di casa.') + '</small></div>' +
    (T && !tripEdit ? '<button class="btn sm" id="tEnd">' + (onTrip(today()) ? 'Sono tornato' : 'Annulla') + '</button>' : '') + '</div>';
  if (!tripEdit) return h + '<button class="btn sm full" id="tNew" style="margin-top:6px">' + ico('pin') + (T ? 'Modifica la trasferta' : 'Sono in trasferta') + '</button></div>';
  const e = tripEdit;
  return h + '<div class="row" style="margin-top:6px"><input id="tQ" placeholder="Dove sei? Cerca un comune…" value="' + esc(e.q || '') + '"><button class="btn" id="tFind" style="flex:none">Cerca</button></div><div class="results" id="tRes"></div>' +
    (e.name ? '<div class="src" style="margin:8px 0 0">' + ico('pin') + esc(e.name) + '</div>' : '') +
    '<div class="lab" style="margin-top:10px;font-size:12px;color:var(--mut);font-weight:600">Cosa hai con te</div><div class="chips" style="flex-wrap:wrap">' + ['indoor', 'mtb', 'road', 'run'].filter(x => S.profile.sports[x]).map(x => '<button class="chip' + (e.gear[x] ? ' on' : '') + '" data-gear="' + x + '">' + GEAR_N[x] + '</button>').join('') + '</div>' +
    '<div class="row" style="margin-top:8px"><div class="field"><label>Dal</label><input type="date" id="tFrom" value="' + e.from + '"></div><div class="field"><label>Al (compreso)</label><input type="date" id="tTo" value="' + e.to + '"></div></div>' +
    '<div class="row" style="margin-top:8px"><button class="btn" id="tCancel">Annulla</button><button class="btn hot" id="tSave"' + (e.name ? '' : ' disabled') + '>Salva</button></div></div>';
}
function bindTrip() {
  const g = id => document.getElementById(id);
  const after = async (msg) => { save(); render(); toast(msg); await fetchWeather(true); refreshToday(!(S.plans[today()] || {}).lightUsed); render(); };
  if (g('tNew')) g('tNew').onclick = () => { tripEdit = S.trip ? Object.assign({}, S.trip, { gear: Object.assign({ indoor: true, mtb: true, road: true, run: true }, S.trip.gear) }) : { from: today(), to: E.addDays(today(), 6), gear: { indoor: false, mtb: true, road: true, run: true } }; render(); setTimeout(() => { const q = g('tQ'); if (q && !tripEdit.name) q.focus(); }, 50); };
  if (g('tEnd')) g('tEnd').onclick = () => { const back = onTrip(today()); delete S.trip; after(back ? 'Bentornato: meteo di nuovo di casa' : 'Trasferta annullata'); };
  if (!tripEdit) return;
  const keep = () => { tripEdit.q = g('tQ').value; tripEdit.from = g('tFrom').value || tripEdit.from; tripEdit.to = g('tTo').value || tripEdit.to; };
  const find = async () => {
    keep(); const q = tripEdit.q.trim(); if (q.length < 2) return;
    try {
      const res = await searchPlace(q);
      g('tRes').innerHTML = res.length ? res.map((r, i) => '<button data-i="' + i + '">' + esc(r.name) + '</button>').join('') : '<div class="mut" style="margin-top:8px">Nessun risultato</div>';
      g('tRes').querySelectorAll('button').forEach(b => b.onclick = () => { keep(); Object.assign(tripEdit, res[+b.dataset.i]); render(); });
    } catch (e) { toast('Ricerca non riuscita'); }
  };
  g('tFind').onclick = find; g('tQ').onkeydown = e => { if (e.key === 'Enter') find(); };
  document.querySelectorAll('[data-gear]').forEach(b => b.onclick = () => { keep(); tripEdit.gear[b.dataset.gear] = !tripEdit.gear[b.dataset.gear]; render(); });
  g('tCancel').onclick = () => { tripEdit = null; render(); };
  g('tSave').onclick = () => {
    keep(); const e = tripEdit;
    if (!e.name) { toast('Scegli prima la località'); return; }
    if (!e.from || !e.to || e.to < e.from) { toast('Controlla le date: la fine viene dopo l\'inizio'); return; }
    if (e.to < today()) { toast('La trasferta è già finita'); return; }
    S.trip = { name: e.name, lat: e.lat, lon: e.lon, from: e.from, to: e.to, gear: Object.assign({}, e.gear) }; tripEdit = null;
    after(onTrip(today()) ? 'Meteo di ' + S.trip.name + ' fino a ' + longDate(S.trip.to).toLowerCase() : 'Trasferta salvata: da ' + longDate(S.trip.from).toLowerCase() + ' meteo di ' + S.trip.name);
  };
}
function openSheet(html, bind) {
  $('#sheetBody').innerHTML = html; $('#sheet').classList.add('on'); if (bind) bind();
  history.pushState({ view, sheet: 1 }, '');
}
// thenGo: vista da aprire dopo la chiusura (si apre quando il passo "scheda" è stato tolto)
let pendingGo = null;
function closeSheet(thenGo) {
  if (!sheetOpen()) { if (typeof thenGo === 'string') go(thenGo); return; }
  $('#sheet').classList.remove('on');
  if (history.state && history.state.sheet) { pendingGo = typeof thenGo === 'string' ? thenGo : null; history.back(); }
  else if (typeof thenGo === 'string') go(thenGo);
}
$('#sheet').onclick = e => { if (e.target.id === 'sheet') closeSheet(); };
function show(v) { view = v; document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v)); render(); window.scrollTo(0, 0); }
function go(v) {
  if (v === 'diario') weekOff = 0;
  if (editCI && v !== 'oggi') { editCI = false; if (history.state && history.state.edit) history.replaceState({ view: 'oggi' }, ''); }
  if (v === view) { show(v); return; }
  if (v === 'oggi') { if (history.state && history.state.view && history.state.view !== 'oggi') { history.back(); return; } history.replaceState({ view: 'oggi' }, ''); }
  else if (view === 'oggi') history.pushState({ view: v }, '');
  else history.replaceState({ view: v }, '');
  show(v);
}
function leaveEdit() {
  if (!editCI) return;
  editCI = false;
  if (history.state && history.state.edit) history.back();   // toglie il passo "modifica"
}
window.addEventListener('popstate', e => {
  const st = e.state || { view: 'oggi' };
  if (editCI && !st.edit) { editCI = false; if ((st.view || 'oggi') === view) render(); }
  if (sheetOpen() && !st.sheet) $('#sheet').classList.remove('on');
  if ((st.view || 'oggi') !== view) show(st.view || 'oggi');
  if (pendingGo) { const v = pendingGo; pendingGo = null; go(v); }
});
history.replaceState({ view: 'oggi' }, '');
document.querySelectorAll('nav button').forEach(b => b.onclick = () => go(b.dataset.v));

let renderLater = false;
function render() {
  grabCI();
  // mentre scrivi in un campo di Oggi (valori e nota del check-in, domanda al coach) non si ridisegna: sul telefono la tastiera
  // si chiuderebbe a ogni aggiornamento automatico. Si ridisegna appena esci dal campo.
  const fe = document.activeElement;
  if (view === 'oggi' && fe && fe.id && /^(ci_|cQ$)/.test(fe.id) && fe.type !== 'checkbox' && document.getElementById('v-oggi').contains(fe)) { renderLater = true; return; }
  renderLater = false;
  // se stavi scrivendo in un campo (nota per il coach, valori del check-in, domanda al coach) e la schermata si ridisegna
  // da sola (dati della notte, meteo, sincronizzazione), il campo torna attivo con il cursore dove era (13/12)
  const ae = document.activeElement, keep = ae && ae.id && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.type !== 'checkbox' ? { id: ae.id, a: ae.selectionStart, b: ae.selectionEnd } : null;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + view));
  if (view === 'oggi') renderOggi(); else if (view === 'diario') renderDiario(); else renderProfilo();
  if (keep) { const el = document.getElementById(keep.id); if (el && el !== document.activeElement) { el.focus({ preventScroll: true }); try { el.setSelectionRange(keep.a, keep.b); } catch (e) {} } }
}

/* ------------------------------------------------------------------ */
/* Avvio                                                               */
/* ------------------------------------------------------------------ */
let lastDay = today();
async function boot() {
  // v1.94: gli sprint sono scesi da Duro a livello 2: vale anche per le sedute già in programma o fatte
  let lvCh = false; Object.values(S.plans || {}).forEach(p => { if (p && p.tid === 'sprints' && !p.free && p.level > E.TEMPLATES.sprints.level) { p.level = E.TEMPLATES.sprints.level; lvCh = true; } }); if (lvCh) save();
  calibUpdate(); render();
  const d = today(); const p = S.plans[d];
  const got = await fetchWeather(false);
  if (got) { const q = S.plans[d]; if (q && q.status === 'planned' && !q.lightUsed && !q.wxUsed && !(q.opts && Object.keys(q.opts).length)) refreshToday(true); render(); }
  // finché la seduta di oggi non risulta fatta si ricontrolla più spesso (l'attività arriva da Garmin dopo qualche minuto)
  const waiting = p && p.status === 'planned' && !p.rest;
  if (icuOn() && Date.now() - (S.icu.last || 0) > (nightWaiting() ? 1 : waiting ? 2 : 10) * 60e3) icuSync(true);
  traceSoon(5000);
  void p;
}
// la mattina, prima del check-in, i dati della notte arrivano su Intervals qualche minuto dopo che il Fenix ha sincronizzato
// con Garmin Connect: finché mancano HRV o sonno di oggi, a app aperta si ricontrolla ogni minuto (fino a mezzogiorno, max 40 volte)
function nightWaiting() {
  if (!icuOn()) return false;
  const d = today(), h = new Date().getHours(), c = S.checkins[d] || {}, src = c.src || {};
  if (h < 4 || h >= 12 || c.snap || (S.icu.nightTries || {})[d] >= 40) return false;
  return !(src.hrv === 'icu' && src.sleep === 'icu');
}
setInterval(() => {
  if (document.visibilityState !== 'visible' || busy.sync || !nightWaiting() || Date.now() - (S.icu.last || 0) < 55e3) return;
  const d = today(); S.icu.nightTries = { [d]: ((S.icu.nightTries || {})[d] || 0) + 1 };
  icuSync(true);
}, 60e3);
document.addEventListener('focusout', () => { if (renderLater) setTimeout(() => { const fe = document.activeElement; if (renderLater && !(fe && fe.id && /^(ci_|cQ$)/.test(fe.id))) render(); }, 150); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (today() !== lastDay) { lastDay = today(); editCI = false; ciDraft = null; }
  boot();
});
boot();
// chiede a Chrome di non cancellare i dati dell'app quando manca spazio
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }); } catch (e) {}

// aggiornamenti: quando è pronta una nuova versione compare la barra "Aggiorna"
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const hadCtl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    // l'app installata resta aperta in background: al ritorno controlla se c'è una versione nuova
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 3 * 3600e3);
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadCtl) showUpdate(); });
}
function showUpdate() {
  if (document.getElementById('upd')) return;
  const b = document.createElement('div'); b.id = 'upd'; b.className = 'upd';
  b.innerHTML = '<span>Nuova versione di SMG pronta</span><button class="btn hot sm">Aggiorna</button>';
  b.querySelector('button').onclick = () => { try { sessionStorage.setItem('smg-upd', '1'); } catch (e) {} location.reload(); };
  document.body.appendChild(b);
}
try { if (sessionStorage.getItem('smg-upd')) { sessionStorage.removeItem('smg-upd'); setTimeout(() => toast('SMG aggiornata alla v' + APP_V), 600); } } catch (e) {}

// per i test
window.__smg = { get state() { return S; }, render, go, planFor, refreshToday, save, showUpdate };
})();
