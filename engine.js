/* SMG – Sudo Ma Godo · motore delle sedute
   Logica pura (nessun accesso al DOM): prontezza, scelta della seduta,
   libreria allenamenti, conversione in formato Intervals.icu. */
(function (root) {
'use strict';

/* ------------------------------------------------------------------ */
/* Date                                                                */
/* ------------------------------------------------------------------ */
const pad = n => String(n).padStart(2, '0');
function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); }
function addDays(s, n) { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); }
function dow(s) { return parse(s).getDay(); }                 // 0 = domenica
function monday(s) { const w = dow(s); return addDays(s, w === 0 ? -6 : 1 - w); }
function diffDays(a, b) { return Math.round((parse(b) - parse(a)) / 86400000); }
function month(s) { return parse(s).getMonth() + 1; }

/* ------------------------------------------------------------------ */
/* Numeri casuali riproducibili                                        */
/* ------------------------------------------------------------------ */
function hash(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function pickWeighted(r, items) {            // items: [[valore, peso], ...]
  const tot = items.reduce((s, x) => s + Math.max(0, x[1]), 0);
  if (tot <= 0) return items.length ? items[0][0] : null;
  let v = r() * tot;
  for (const [val, w] of items) { v -= Math.max(0, w); if (v <= 0) return val; }
  return items[items.length - 1][0];
}
const between = (r, a, b) => a + (b - a) * r();
const round5 = m => Math.max(5, Math.round(m / 5) * 5);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ------------------------------------------------------------------ */
/* Sport e zone                                                        */
/* ------------------------------------------------------------------ */
const SPORTS = {
  indoor:   { name: 'Indoor',        sub: 'Tacx · MyWhoosh',  target: 'power', icu: 'VirtualRide' },
  mtb:      { name: 'MTB / Gravel',  sub: 'Outdoor',          target: 'hr',    icu: 'MountainBikeRide' },
  road:     { name: 'Bici da strada', sub: 'Outdoor · potenza', target: 'power', icu: 'Ride' },
  run:      { name: 'Corsa',         sub: 'A piedi',          target: 'pace',  icu: 'Run' },
  walk:     { name: 'Camminata',     sub: 'A piedi · escursione', target: 'hr', icu: 'Walk' },
  strength: { name: 'Forza & mobilità', sub: 'Extra',         target: 'none',  icu: 'WeightTraining' }
};

// p = % FTP · hr = % FC soglia · pace = % velocità di soglia · lvl = intensità per il grafico (0-6)
const ZONES = {
  WALK: { name: 'Cammino',      p: [40, 50],   hr: [55, 70],   pace: [45, 55],  rpe: '1-2', lvl: 0.4 },
  Z1:   { name: 'Recupero',     p: [45, 55],   hr: [65, 80],   pace: [65, 78],  rpe: '2-3', lvl: 1 },
  Z2:   { name: 'Fondo',        p: [60, 75],   hr: [81, 89],   pace: [78, 88],  rpe: '3-4', lvl: 2 },
  Z3:   { name: 'Tempo',        p: [76, 87],   hr: [90, 93],   pace: [88, 94],  rpe: '5-6', lvl: 3 },
  SS:   { name: 'Sweet spot',   p: [88, 94],   hr: [92, 95],   pace: [92, 96],  rpe: '6-7', lvl: 3.5 },
  Z4:   { name: 'Soglia',       p: [95, 102],  hr: [95, 99],   pace: [96, 102], rpe: '7-8', lvl: 4 },
  O4:   { name: 'Sopra soglia', p: [104, 108], hr: [98, 101],  pace: [102, 105], rpe: '8',  lvl: 4.4 },
  Z5:   { name: 'VO2max',       p: [108, 120], hr: [100, 104], pace: [104, 110], rpe: '8-9', lvl: 5 },
  Z6:   { name: 'Anaerobico',   p: [120, 140], hr: [100, 106], pace: [110, 120], rpe: '9',   lvl: 5.6 },
  Z7:   { name: 'Sprint',       p: [150, 250], hr: [100, 106], pace: [120, 135], rpe: '10',  lvl: 6 },
  TEST: { name: 'Test a tutta', p: [100, 110], hr: [99, 104],  pace: [100, 104], rpe: '9',   lvl: 4.8 },
  MIX:  { name: 'A sensazione', p: [60, 110],  hr: [81, 104],  pace: [80, 105], rpe: '3-9', lvl: 2.6 }
};

const LEVELS = ['', 'Rigenerante', 'Fondo', 'Medio', 'Duro', 'Molto duro'];

/* ------------------------------------------------------------------ */
/* Mattoncini per costruire le sedute                                  */
/* ------------------------------------------------------------------ */
const st = (z, min, txt, cad) => ({ z, d: Math.round(min * 60), txt: txt || '', cad: cad || null });
const sec = (title, steps, rep) => ({ title, steps, rep: rep || 1 });
const secLen = s => s.rep * s.steps.reduce((a, x) => a + x.d, 0) / 60;
const totLen = ss => ss.reduce((a, s) => a + secLen(s), 0);

function warmup(sport, min, hard) {
  if (sport === 'run') {
    if (!hard) return sec('Riscaldamento', [st('Z1', min, 'Corsa molto facile')]);
    return sec('Riscaldamento', [st('Z1', Math.max(5, min - 3), 'Corsa facile'), st('Z3', 1.5, 'Progressivo'), st('Z1', 1.5, 'Sciolto')]);
  }
  if (!hard) return sec('Riscaldamento', [st('Z1', Math.ceil(min / 2), 'Agile e leggero', [85, 95]), st('Z2', Math.floor(min / 2), 'Sali di ritmo')]);
  const base = Math.max(4, min - 6);
  return sec('Riscaldamento', [
    st('Z1', Math.ceil(base / 2), 'Agile e leggero', [85, 95]), st('Z2', Math.floor(base / 2), 'Sali di ritmo'),
    st('Z3', 1, 'Apri il motore'), st('Z4', 1, 'Assaggio di soglia'), st('Z5', 0.5, 'Breve accelerata'), st('Z1', 3.5, 'Recupera')
  ]);
}
function cooldown(sport, min) {
  return sec('Defaticamento', [st('Z1', min, sport === 'run' ? 'Corsa sciolta o cammino' : 'Scarica le gambe')]);
}
// riempie il tempo rimasto con fondo, se serve
function filler(total, sections, sport, title) {
  const left = Math.round(total - totLen(sections));
  if (left >= 4) return [sec(title || 'Fondo', [st('Z2', left, sport === 'run' ? 'Corsa facile e regolare' : 'Fondo regolare')])];
  return [];
}
function assemble(total, sport, wu, main, cdMin, fillerTitle, fillerFirst) {
  const cd = cooldown(sport, cdMin);
  const core = [wu, ...main];
  const fill = filler(total, [...core, cd], sport, fillerTitle);
  // arrotondamenti: la differenza di pochi minuti va sul defaticamento (mai sotto 5′), così la seduta dura quanto promesso
  const off = Math.round((total - totLen([...core, ...fill, cd])) * 60);
  if (off && Math.abs(off) < 240) cd.steps[0].d = Math.max(Math.min(300, cd.steps[0].d), cd.steps[0].d + off);
  return fillerFirst ? [wu, ...fill, ...main, cd] : [...core, ...fill, cd];
}

/* ------------------------------------------------------------------ */
/* Libreria sedute                                                     */
/* ------------------------------------------------------------------ */
const BIKE = ['indoor', 'road', 'mtb'];
const OUT = ['road', 'mtb'];

const T = [
  /* ---------- 1 · rigenerante ---------- */
  { id: 'rec_spin', name: 'Giro rigenerante', level: 1, sports: BIKE, dur: [30, 60],
    desc: 'Pedalata facilissima per sciogliere le gambe e far circolare il sangue. Se ti sembra troppo facile, è fatta bene.',
    build(D, s) {
      if (s === 'mtb') return [sec('Rigenerante', [st('Z1', D, 'Leggerissimo, anche in salita')])];
      const agi = sec('Agilità', [st('Z1', 1, 'Frullino', [100, 110]), st('Z1', 2, 'Normale', [85, 90])], 4);
      const first = Math.max(8, Math.round((D - 12) / 2));
      return [sec('Rigenerante', [st('Z1', first, 'Leggerissimo', [85, 95])]), agi, sec('Chiusura', [st('Z1', Math.max(5, D - first - 12), 'Leggerissimo')])];
    } },
  { id: 'rec_run', name: 'Corsetta rigenerante', level: 1, sports: ['run'], dur: [25, 45], runStage: 2,
    desc: 'Corsa lentissima, respiro sempre facile. Serve a recuperare, non ad allenarsi.',
    build(D) { return [sec('Corsa rigenerante', [st('Z1', D, 'Ritmo da chiacchiera')])]; } },
  { id: 'run_walk', name: 'Cammino e corsa', level: 1, sports: ['run'], dur: [25, 40], runStage: 1, runOnly: 1,
    desc: 'Rientro graduale: alterni tratti di corsa facilissima e cammino. Se il piede si fa sentire, fermati e cammina.',
    build(D) {
      const n = clamp(Math.floor((D - 10) / 4), 3, 8);
      return [sec('Riscaldamento', [st('WALK', 5, 'Cammino svelto')]),
        sec('Cammino e corsa', [st('Z1', 2, 'Corsa facilissima'), st('WALK', 2, 'Cammino')], n),
        sec('Defaticamento', [st('WALK', Math.max(3, D - 5 - n * 4), 'Cammino')])];
    } },

  /* ---------- uscita decisa da te (mai proposta in automatico) ---------- */
  { id: 'friends', name: 'Uscita con gli amici', level: 2, sports: ['mtb', 'road', 'run', 'walk', 'indoor'], dur: [30, 360], manual: true,
    desc: 'Oggi decidi tu: niente blocchi da rispettare, si va a sensazione e ci si gode la compagnia. SMG legge da Intervals com\'è andata davvero e regola i giorni successivi.',
    build(D) { return [sec('In compagnia', [st('MIX', D, 'A sensazione, goditi la compagnia')])]; } },

  /* ---------- 2 · fondo ---------- */
  { id: 'end_steady', name: 'Fondo regolare', level: 2, sports: [...BIKE, 'run'], dur: [30, 150], runStage: 2,
    desc: 'Il pane quotidiano della resistenza: ritmo costante, respiro controllato, puoi parlare a frasi intere.',
    build(D, s) {
      const wu = warmup(s, 10); const cdM = s === 'run' ? 5 : 8;
      return assemble(D, s, wu, [], cdM, s === 'run' ? 'Corsa di fondo' : 'Fondo');
    } },
  { id: 'end_cad', name: 'Giochi di cadenza', level: 2, sports: BIKE, dur: [45, 120],
    desc: 'Fondo con cambi di cadenza: agilità alta per la fluidità, cadenza bassa per la forza. Il tempo passa più in fretta.',
    build(D, s) {
      const wu = warmup(s, 10); const n = clamp(Math.floor((D - 18) / 10), 2, 6);
      const main = sec('Cadenze', [st('Z2', 5, 'Agile', [90, 95]), st('Z2', 3, 'Forza resistente', [60, 70]), st('Z2', 2, 'Frullino', [100, 110])], n);
      return assemble(D, s, wu, [main], 8);
    } },
  { id: 'end_strides', name: 'Fondo con allunghi', level: 2, sports: [...BIKE, 'run'], dur: [40, 120], runStage: 3,
    desc: 'Fondo tranquillo con qualche allungo brillante: tiene sveglie le gambe senza stancarti.',
    build(D, s) {
      const wu = warmup(s, 10);
      const al = s === 'run' ? sec('Allunghi', [st('Z6', 20 / 60, 'Allungo sciolto'), st('Z1', 100 / 60, 'Recupero')], 6)
                             : sec('Allunghi', [st('Z6', 15 / 60, 'Allungo in piedi', [100, 110]), st('Z2', 2.75, 'Recupero')], 6);
      return assemble(D, s, wu, [al], s === 'run' ? 5 : 8, 'Fondo', true);
    } },
  { id: 'explorer', name: "L'esploratore", level: 2, sports: OUT, dur: [60, 150],
    desc: 'Fondo senza schemi: prendi una strada o un sentiero che non hai mai fatto e goditi il giro. Ritmo da fondo, salite comprese.',
    challengeKey: 'explore',
    build(D, s) { return assemble(D, s, warmup(s, 10), [], 8, 'Esplorazione'); } },
  { id: 'hilly_long', name: 'Lungo collinare', level: 2, sports: OUT, dur: [90, 150], long: true,
    desc: 'Lungo sulle tue colline: in pianura resta in fondo, in salita puoi salire fino al tempo, mai oltre. Mangia e bevi con regolarità.',
    build(D, s) {
      return [warmup(s, 15), sec('Lungo collinare', [st('Z2', D - 25, 'Fondo, salite in Z3 al massimo')]), cooldown(s, 10)];
    } },
  { id: 'free_ride', name: 'Sudo ma godo', level: 2, sports: OUT, dur: [75, 150], long: true,
    desc: "L'uscita che dà il nome all'app: niente numeri da inseguire, pedali a sensazione e ti godi il giro. Accetta la sfida del giorno, se ti va.",
    build(D, s) { return [warmup(s, 10), sec('Libera', [Object.assign(st('MIX', D - 18, 'A sensazione'), { ifx: 0.68 })]), cooldown(s, 8)]; } },
  { id: 'long_run', name: 'Lungo lento', level: 2, sports: ['run'], dur: [55, 90], runStage: 4, long: true,
    desc: 'Corsa lunga e tranquilla, con gli ultimi minuti un filo più decisi se ti senti bene.',
    build(D, s) { return [warmup(s, 10), sec('Lungo', [st('Z2', D - 25, 'Regolare')]), sec('Finale', [st('Z3', 10, 'Un filo più deciso')]), cooldown(s, 5)]; } },

  { id: 'end_prog', name: 'Fondo in crescendo', level: 2, sports: [...BIKE, 'run'], dur: [45, 150], runStage: 2,
    desc: 'Fondo che cresce piano piano: parti nella parte bassa del fondo e chiudi in quella alta. Insegna a gestire il ritmo e allena la resistenza senza fatica inutile.',
    build(D, s) {
      const cd = s === 'run' ? 5 : 8, body = D - 10 - cd;
      const fin = s === 'run' ? 0 : clamp(Math.round(body * 0.15), 5, 12);
      const a = Math.round((body - fin) / 2), b = body - fin - a;
      const main = [st('Z2', a, 'Parte bassa del fondo'), st('Z2', b, 'Parte alta del fondo')];
      if (fin) main.push(st('Z3', fin, 'Chiudi a ritmo tempo'));
      return [warmup(s, 10), sec('Crescendo', main), cooldown(s, cd)];
    } },
  { id: 'pedal_tech', name: 'Tecnica di pedalata', level: 2, sports: ['indoor'], dur: [45, 70],
    desc: 'Fondo con esercizi di pedalata: una gamba alla volta (l\'altra appoggiata sul supporto del rullo o sul telaio) e frullini. Pedalata più rotonda vuol dire più watt a parità di fatica.',
    build(D, s) {
      const n = clamp(Math.floor((D - 18) / 9), 2, 6);
      const main = sec('Tecnica', [st('Z1', 0.5, 'Solo gamba sinistra, tira su il pedale', [70, 80]), st('Z1', 0.5, 'Solo gamba destra, tira su il pedale', [70, 80]),
        st('Z2', 2, 'Due gambe, pedalata rotonda', [85, 95]), st('Z2', 1, 'Frullino, bacino fermo', [105, 115]), st('Z2', 5, 'Fondo', [85, 95])], n);
      return assemble(D, s, warmup(s, 10), [main], 8);
    } },
  { id: 'run_trail', name: 'Corsa nel verde', level: 2, sports: ['run'], dur: [30, 60], runStage: 2,
    desc: 'Sterrato, parco o sentiero facile: terreno morbido, ritmo da fondo e sguardo in giro. Meno colpi sul piede e testa libera.',
    build(D, s) { return [warmup(s, 8), sec('Nel verde', [st('Z2', D - 13, 'Terreno morbido, a sensazione')]), cooldown(s, 5)]; } },
  { id: 'run_cadence', name: 'Passo corto e veloce', level: 2, sports: ['run'], dur: [30, 50], runStage: 2,
    desc: 'Corsa facile con tratti a cadenza alta (passi corti, 170-180 al minuto): appoggio più leggero sotto il corpo, meno carico su talloni e fascia plantare. Diventa il tuo passo normale.',
    build(D, s) {
      const n = clamp(Math.floor((D - 13) / 5), 3, 8);
      return assemble(D, s, warmup(s, 8), [sec('Cadenza', [st('Z2', 1, 'Passi corti e rapidi'), st('Z2', 4, 'Corsa facile')], n)], 5, 'Corsa facile');
    } },
  { id: 'run_drills', name: 'Andature e allunghi', level: 2, sports: ['run'], dur: [40, 60], runStage: 3,
    desc: 'Corsa facile con andature tecniche (skip, calciata, passo saltellato) e allunghi: corsa più economica ed elastica. Se il piede si fa sentire, salta le andature.',
    build(D, s) {
      return assemble(D, s, warmup(s, 12), [sec('Andature', [st('Z2', 0.5, 'Andatura (alterna skip, calciata, saltellato)'), st('Z1', 1, 'Torna camminando')], 6),
        sec('Allunghi', [st('Z6', 20 / 60, 'Allungo progressivo'), st('Z1', 100 / 60, 'Recupero')], 5)], 5, 'Corsa facile');
    } },

  /* ---------- 3 · medio ---------- */
  { id: 'tempo_blocks', name: 'Tempo a blocchi', level: 3, sports: [...BIKE, 'run'], dur: [50, 120], runStage: 4,
    desc: 'Blocchi a ritmo "tempo": impegnativo ma sostenibile, respiro profondo. Allena la resistenza alla fatica.',
    build(D, s) {
      const L = D >= 90 ? 15 : 10; const R = s === 'run' ? 3 : 4;
      const n = clamp(Math.floor((D - 25) / (L + R)), 2, 4);
      return assemble(D, s, warmup(s, 12), [sec('Blocchi tempo', [st('Z3', L, 'Tempo, regolare'), st('Z2', R, 'Recupero attivo')], n)], s === 'run' ? 6 : 8);
    } },
  { id: 'sweetspot', name: 'Sweet spot', level: 3, sports: ['indoor', 'road'], dur: [50, 120],
    desc: 'La zona più "redditizia": appena sotto la soglia, tanto beneficio con fatica gestibile. Cadenza fluida, busto fermo.',
    build(D, s) {
      const L = D >= 80 ? 15 : 10; const n = clamp(Math.floor((D - 25) / (L + 5)), 2, 4);
      return assemble(D, s, warmup(s, 12, true), [sec('Sweet spot', [st('SS', L, 'Sweet spot', [85, 95]), st('Z1', 5, 'Recupero')], n)], 8);
    } },
  { id: 'tempo_climbs', name: 'Salite in tempo', level: 3, sports: OUT, dur: [60, 150],
    desc: 'Cerca le salite medie della tua zona e falle a ritmo tempo; discese e pianura per recuperare. Usa il tasto Lap a inizio salita.',
    build(D, s) {
      const n = clamp(Math.floor((D - 25) / 14), 2, 7);
      return assemble(D, s, warmup(s, 15), [sec('Salite', [st('Z3', 8, 'Salita in tempo', [70, 85]), st('Z2', 6, 'Discesa e recupero')], n)], 8);
    } },
  { id: 'fartlek', name: 'Fartlek collinare', level: 3, sports: ['mtb', 'road', 'run'], dur: [45, 110], runStage: 4,
    desc: 'Gioco di ritmo sul terreno: acceleri su dossi e strappi, recuperi quando ti va. Divertente e sempre diverso.',
    build(D, s, r) {
      const parts = []; let t = 0; const budget = D - 22;
      while (t < budget - 4) {
        const on = [1, 2, 3, 4][Math.floor(r() * 4)]; const off = on <= 2 ? 2 : 3;
        const z = on === 1 ? 'Z4' : 'Z3';
        parts.push(st(z, on, on === 1 ? 'Strappo deciso' : 'Accelera'), st('Z2', off, 'Recupera'));
        t += on + off;
      }
      return assemble(D, s, warmup(s, 12), [sec('Fartlek', parts)], 8);
    } },
  { id: 'long_finish', name: 'Lungo con finale in tempo', level: 3, sports: [...BIKE], dur: [80, 150], long: true,
    desc: 'Lungo di fondo con un finale deciso: ultimi 20-30 minuti a ritmo tempo, quando la fatica si fa sentire. Allena a chiudere forte.',
    build(D, s) {
      const fin = D >= 120 ? 30 : 20;
      return [warmup(s, 12), sec('Fondo', [st('Z2', D - 12 - fin - 10, 'Fondo regolare')]), sec('Finale', [st('Z3', fin, 'Tempo, chiudi forte')]), cooldown(s, 10)];
    } },

  { id: 'sfr', name: 'Forza resistente (SFR)', level: 3, sports: BIKE, dur: [50, 120],
    desc: 'Blocchi a cadenza bassa (50-60 rpm) e ritmo tempo, seduto col busto fermo: forza specifica per la pedalata, la base dell\'inverno. Fuori si fanno in salita. Sui rulli in ERG il rapporto non aggiunge forza: i watt li tiene il rullo, la cadenza bassa la scegli tu (rapporto lungo, volano più fluido). Se senti le ginocchia, alza a 65-70 rpm.',
    build(D, s) {
      const L = D >= 90 ? 8 : 6, n = clamp(Math.floor((D - 25) / (L + 4)), 3, 6);
      return assemble(D, s, warmup(s, 12), [sec('SFR', [st('Z3', L, s === 'indoor' ? 'ERG: i watt li tiene il rullo, scendi tu a 50-60 rpm; seduto, busto fermo' : 'In salita, rapporto duro, seduto', [50, 60]), st('Z2', 4, 'Agile per sciogliere', [90, 100])], n)], 8);
    } },
  { id: 'ss_surges', name: 'Sweet spot con strappi', level: 3, sports: ['indoor', 'road'], dur: [55, 110],
    desc: 'Sweet spot interrotto ogni 2 minuti da uno strappo di 15 secondi in piedi: come in gruppo o su uno strappo, rilanci e poi torni subito al ritmo senza mollare.',
    build(D, s) {
      const n = clamp(Math.floor((D - 22) / 14), 2, 4), main = [];
      for (let i = 1; i <= n; i++) {
        main.push(sec('Blocco ' + ['uno', 'due', 'tre', 'quattro'][i - 1], [st('SS', 1.75, 'Sweet spot', [85, 95]), st('Z6', 0.25, 'Strappo in piedi', [95, 105])], 5));
        if (i < n) main.push(sec('Recupero', [st('Z1', 4, 'Recupero')]));
      }
      return assemble(D, s, warmup(s, 12, true), main, 8);
    } },
  { id: 'tempo_cad', name: 'Piramide di cadenza', level: 3, sports: BIKE, dur: [50, 120],
    desc: 'Blocchi a ritmo tempo in cui la cadenza sale ogni 2 minuti, da 70 a 100 rpm, a parità di sforzo. Allena forza e agilità insieme e ti fa trovare la cadenza più efficiente.',
    build(D, s) {
      const n = clamp(Math.floor((D - 22) / 11), 2, 6);
      return assemble(D, s, warmup(s, 12), [sec('Piramide di cadenza', [st('Z3', 2, 'Cadenza bassa', [68, 72]), st('Z3', 2, 'Cadenza media', [78, 82]),
        st('Z3', 2, 'Cadenza sciolta', [88, 92]), st('Z3', 2, 'Cadenza alta', [98, 102]), st('Z2', 3, 'Recupero agile')], n)], 8);
    } },
  { id: 'ss_long', name: 'Sweet spot lungo', level: 3, sports: ['indoor', 'road'], dur: [60, 120],
    desc: 'Due blocchi lunghi appena sotto la soglia: il lavoro che alza di più l\'FTP con una fatica che si recupera in fretta. Cadenza fluida, respiro profondo, testa sul ritmo.',
    build(D, s) {
      const L = clamp(Math.floor((D - 27) / 2 / 5) * 5, 15, 30);
      return assemble(D, s, warmup(s, 12, true), [sec('Sweet spot', [st('SS', L, 'Sweet spot costante', [85, 95]), st('Z1', 5, 'Recupero')], 2)], 8);
    } },
  { id: 'progressive', name: 'Progressivo a terzi', level: 3, sports: [...BIKE, 'run'], dur: [45, 120], runStage: 4,
    desc: 'Un unico blocco che accelera: fondo, poi tempo, poi l\'ultimo terzo in sweet spot. Allena a spingere quando sei già stanco, come nel finale di un giro.',
    build(D, s) {
      const cd = s === 'run' ? 5 : 8, body = D - 10 - cd;
      let c = Math.min(20, Math.round(body * 0.25)); const b = Math.round(body * 0.35), a = body - b - c;
      return [warmup(s, 10), sec('Progressivo', [st('Z2', a, 'Fondo'), st('Z3', b, 'Tempo'), st('SS', c, 'Ultimo terzo deciso')]), cooldown(s, cd)];
    } },
  { id: 'run_cruise', name: 'Ripetute lunghe in sweet spot', level: 3, sports: ['run'], dur: [40, 60], runStage: 4,
    desc: 'Ripetute da 5 minuti a ritmo sostenuto con un minuto di recupero: tanto tempo vicino alla soglia senza arrivare a fondo. Il passo deve restare uguale dalla prima all\'ultima.',
    build(D, s) {
      const n = clamp(Math.floor((D - 18) / 6), 3, 6);
      return assemble(D, s, warmup(s, 12, true), [sec('Ripetute', [st('SS', 5, 'Ritmo sostenuto e regolare'), st('Z1', 1, 'Recupero trotterellando')], n)], 6, 'Corsa facile');
    } },

  /* ---------- 4 · duro ---------- */
  { id: 'threshold', name: 'Soglia classica', level: 4, sports: ['indoor', 'road', 'run'], dur: [60, 110], runStage: 4,
    desc: 'Ripetute alla soglia: il cuore dell\'allenamento per andare più forte a lungo. Ritmo costante dal primo all\'ultimo minuto.',
    build(D, s) {
      let L, R, n;
      if (s === 'run') { L = 6; R = 2; n = clamp(Math.floor((D - 25) / 8), 3, 5); }
      else if (D >= 90) { L = 15; R = 6; n = clamp(Math.floor((D - 30) / 21), 2, 3); }
      else { L = 8; R = 4; n = clamp(Math.floor((D - 28) / 12), 3, 4); }
      return assemble(D, s, warmup(s, 15, true), [sec('Soglia', [st('Z4', L, 'Soglia costante', [85, 95]), st('Z1', R, 'Recupero')], n)], 8);
    } },
  { id: 'over_under', name: 'Over-under', level: 4, sports: ['indoor', 'road'], dur: [55, 100],
    desc: 'Alterni poco sotto e poco sopra la soglia senza mai recuperare davvero: insegni al corpo a smaltire l\'acido lattico.',
    build(D, s) {
      const sets = clamp(Math.floor((D - 23) / 14), 2, 4); const main = [];
      for (let i = 1; i <= sets; i++) {
        main.push(sec('Blocco ' + ['uno', 'due', 'tre', 'quattro'][i - 1], [st('Z4', 2, 'Sotto soglia', [85, 95]), st('O4', 1, 'Sopra soglia', [90, 100])], 3));
        if (i < sets) main.push(sec('Recupero', [st('Z1', 5, 'Recupero')]));
      }
      return assemble(D, s, warmup(s, 15, true), main, 8);
    } },
  { id: 'thr_climbs', name: 'Scalate a soglia', level: 4, sports: ['mtb', 'road'], dur: [60, 120],
    desc: 'Scegli una salita di 5-8 minuti e ripetila a soglia, recuperando in discesa. Ritmo regolare: la prima non deve essere la più veloce.',
    build(D, s) {
      const n = clamp(Math.floor((D - 28) / 12), 3, 6);
      return assemble(D, s, warmup(s, 15, true), [sec('Scalate', [st('Z4', 6, 'Salita a soglia', [70, 85]), st('Z1', 6, 'Discesa e recupero')], n)], 8);
    } },
  // livello 2 dal 30/12 (era 4): meno di 2′ a tutta e il resto in Z1-Z2, carico da seduta facile (Fabrizio: "facile e non dura").
  // fresh: gli sprint rendono solo a gambe fresche, quindi mai il giorno dopo una seduta dura (vedi freshOk)
  { id: 'sprints', name: 'Sprint & agilità', level: 2, fresh: true, sports: BIKE, dur: [70, 100],
    desc: 'Fondo con otto sprint brevissimi a tutta: esplosività e brillantezza senza stancarti. Dopo ogni sprint recuperi piano, poi torni a ritmo fondo cambiando cadenza. Qualità, non quantità.',
    build(D, s, r, plan) {
      // fino al 30/12/2026 i recuperi erano tutti in Z1: quella struttura resta per rileggere la seduta fatta quel giorno
      if (plan && plan.date <= '2026-12-30') return assemble(D, s, warmup(s, 15, true), [
        sec('Frullini', [st('Z2', 0.5, 'Frullino', [110, 120]), st('Z1', 1.5, 'Recupero')], 4),
        sec('Sprint', [st('Z7', 15 / 60, 'Sprint a tutta'), st('Z1', 3.75, 'Recupero completo')], 4),
        sec('Pausa', [st('Z2', 5, 'Fondo')]),
        sec('Sprint lanciati', [st('Z7', 12 / 60, 'Sprint lanciato'), st('Z1', 3.8, 'Recupero completo')], 4)], 8, 'Fondo');
      // dal 31/12: 1′30″ di vero recupero, poi fondo a cadenza diversa (chiesto da Fabrizio: "è anche noiosa")
      return assemble(D, s, warmup(s, 15, true), [
        sec('Frullini', [st('Z2', 0.5, 'Frullino', [110, 120]), st('Z2', 1.5, 'Fondo', [85, 95])], 4),
        sec('Sprint', [st('Z7', 15 / 60, 'Sprint a tutta'), st('Z1', 1.5, 'Recupero'), st('Z2', 2.25, 'Fondo agile', [95, 105])], 4),
        sec('Cambio', [st('Z2', clamp(D - 63, 5, 12), 'Fondo a cadenza bassa', [60, 70])]),
        sec('Sprint lanciati', [st('Z7', 12 / 60, 'Sprint lanciato'), st('Z1', 1.5, 'Recupero'), st('Z2', 2.3, 'Fondo', [85, 95])], 4)
      ], 8, 'Fondo');
    } },
  { id: 'pyramid', name: 'Piramide', level: 4, sports: ['indoor', 'road', 'run'], dur: [55, 100], runStage: 4,
    desc: 'Sali e scendi la scala: 1-2-3-4-3-2-1 minuti. La testa pensa solo al prossimo gradino.',
    build(D, s) {
      const steps = [];
      [[1, 'Z5'], [2, 'Z4'], [3, 'Z4'], [4, 'Z4'], [3, 'Z4'], [2, 'Z4'], [1, 'Z5']].forEach(([m, z]) => {
        steps.push(st(z, m, z === 'Z5' ? 'Punta' : 'Gradino'), st('Z1', Math.max(1, m / 2), 'Recupero'));
      });
      return assemble(D, s, warmup(s, 15, true), [sec('Piramide', steps)], 8);
    } },

  { id: 'thr_surge', name: 'Soglia con partenza forte', level: 4, sports: ['indoor', 'road'], dur: [55, 100],
    desc: 'Ogni ripetuta parte con un minuto sopra la soglia e poi si assesta alla soglia: impari a smaltire l\'acido di una partenza veloce senza saltare.',
    build(D, s) {
      const L = D >= 80 ? 8 : 6, n = clamp(Math.floor((D - 28) / (L + 5)), 3, 4);
      return assemble(D, s, warmup(s, 15, true), [sec('Soglia', [st('Z5', 1, 'Partenza forte', [95, 105]), st('Z4', L, 'Assestati alla soglia', [85, 95]), st('Z1', 4, 'Recupero')], n)], 8);
    } },
  { id: 'thr_2x', name: 'Soglia lunga', level: 4, sports: ['indoor', 'road'], dur: [60, 110],
    desc: 'Blocchi lunghi alla soglia, il passo successivo alle ripetute brevi: 2×15 o 2×20 minuti (3×15 se hai tempo). Parti regolare, l\'ultimo blocco deve essere uguale al primo.',
    build(D, s) {
      const n = D >= 90 ? 3 : 2, L = n === 3 ? 15 : clamp(Math.floor((D - 28) / 2 / 5) * 5, 12, 20);
      return assemble(D, s, warmup(s, 15, true), [sec('Soglia', [st('Z4', L, 'Soglia costante', [85, 95]), st('Z1', 5, 'Recupero')], n)], 8);
    } },
  { id: 'mtb_sector', name: 'Settori a soglia', level: 4, sports: ['mtb'], dur: [60, 120],
    desc: 'Scegli uno sterrato scorrevole o una strada bianca di 5 minuti e percorrilo a soglia, recuperando pedalando. Allena la soglia con la guida fuoristrada.',
    build(D, s) {
      const n = clamp(Math.floor((D - 28) / 9), 3, 6);
      return assemble(D, s, warmup(s, 15, true), [sec('Settori', [st('Z4', 5, 'Sterrato scorrevole a soglia'), st('Z2', 4, 'Recupera pedalando')], n)], 8);
    } },
  { id: 'run_hills', name: 'Salite brevi', level: 4, sports: ['run'], dur: [40, 60], runStage: 4,
    desc: 'Ripetute in salita da un minuto: spinta forte, busto alto, braccia attive; giù di corsa lenta. Forza e potenza di corsa con meno colpi della pianura. Solo quando il piede è a posto da settimane.',
    build(D, s) {
      const n = clamp(Math.floor((D - 20) / 3), 6, 10);
      return assemble(D, s, warmup(s, 12, true), [sec('Salite', [st('Z5', 1, 'Salita: spinta e braccia'), st('Z1', 2, 'Giù di corsa lenta')], n)], 6, 'Corsa facile');
    } },

  /* ---------- 5 · molto duro ---------- */
  { id: 'vo2_3', name: 'VO2max 3 minuti', level: 5, sports: ['indoor', 'road', 'run'], dur: [50, 90], runStage: 4,
    desc: 'Ripetute da 3 minuti al massimo sostenibile: alzano il motore aerobico. Dure, ma finiscono presto.',
    build(D, s) {
      const R = s === 'run' ? 2.5 : 3; const n = clamp(Math.floor((D - 28) / (3 + R)), 4, 6);
      return assemble(D, s, warmup(s, 15, true), [sec('VO2max', [st('Z5', 3, 'Forte e costante', [95, 105]), st('Z1', R, 'Recupero')], n)], 8);
    } },
  { id: 'v3030', name: '30/30', level: 5, sports: ['indoor', 'road', 'run'], dur: [45, 90], runStage: 4,
    desc: 'Trenta secondi forte, trenta facili, a raffica. Il cuore resta alto e il tempo vola.',
    build(D, s) {
      const sets = clamp(Math.floor((D - 23) / 13), 2, 3); const main = [];
      for (let i = 1; i <= sets; i++) {
        main.push(sec('Serie ' + ['uno', 'due', 'tre'][i - 1], [st('Z6', 0.5, 'Forte'), st('Z1', 0.5, 'Facile')], 8));
        if (i < sets) main.push(sec('Recupero', [st('Z1', 5, 'Recupero')]));
      }
      return assemble(D, s, warmup(s, 15, true), main, 8);
    } },
  { id: 'v4020', name: '40/20', level: 5, sports: ['indoor'], dur: [45, 80],
    desc: 'Quaranta secondi forte e venti di respiro sui rulli: classico da modalità ERG, cattivo il giusto.',
    build(D, s) {
      const sets = clamp(Math.floor((D - 23) / 15), 2, 3); const main = [];
      for (let i = 1; i <= sets; i++) {
        main.push(sec('Serie ' + ['uno', 'due', 'tre'][i - 1], [st('Z6', 40 / 60, 'Forte', [95, 105]), st('Z1', 20 / 60, 'Respira')], 10));
        if (i < sets) main.push(sec('Recupero', [st('Z1', 5, 'Recupero')]));
      }
      return assemble(D, s, warmup(s, 15, true), main, 8);
    } },
  { id: 'hill_hunt', name: 'Caccia alle salite', level: 5, sports: ['mtb', 'road', 'run'], dur: [55, 120], runStage: 4,
    desc: 'Ogni strappo breve (1-3 minuti) si fa a tutta, poi recuperi in pianura e in discesa finché il fiato torna normale. Usa il tasto Lap.',
    challengeKey: 'hunt',
    build(D, s) {
      const n = clamp(Math.floor((D - 25) / 8), 4, 8);
      return assemble(D, s, warmup(s, 12, true), [sec('Caccia', [st('Z5', 2, 'Strappo a tutta'), st('Z2', 6, 'Recupera')], n)], 8);
    } },
  { id: 'vo2_long', name: 'VO2max lunghi', level: 5, sports: ['indoor', 'road', 'run'], dur: [45, 90], runStage: 4,
    desc: 'Ripetute da 4-5 minuti al massimo sostenibile: il passo successivo ai 3 minuti, più tempo col motore al massimo. La prima deve sembrarti controllata.',
    build(D, s) {
      const L = s === 'run' || D < 75 ? 4 : 5, R = L === 4 ? 3 : 4, n = clamp(Math.floor((D - 28) / (L + R)), 3, 5);
      return assemble(D, s, warmup(s, s === 'run' ? 12 : 15, true), [sec('VO2max', [st('Z5', L, 'Forte e costante', [95, 105]), st('Z1', R, 'Recupero')], n)], s === 'run' ? 6 : 8);
    } },
  { id: 'micro1515', name: '15/15', level: 5, sports: ['indoor', 'road'], dur: [45, 90],
    desc: 'Quindici secondi forte e quindici facili, venti volte di fila: il cuore resta al massimo ma le gambe non si bruciano. Se l\'ERG non fa in tempo, fai le serie a rapporti con l\'ERG spento.',
    build(D, s) {
      const sets = clamp(Math.floor((D - 23) / 15), 2, 3), main = [];
      for (let i = 1; i <= sets; i++) {
        main.push(sec('Serie ' + ['uno', 'due', 'tre'][i - 1], [st('Z6', 0.25, 'Forte', [100, 110]), st('Z1', 0.25, 'Facile')], 20));
        if (i < sets) main.push(sec('Recupero', [st('Z1', 5, 'Recupero')]));
      }
      return assemble(D, s, warmup(s, 15, true), main, 8);
    } },
  { id: 'climb_reps', name: 'Ripetute in salita', level: 5, sports: ['mtb', 'road'], dur: [60, 120],
    desc: 'Una salita di 2-3 minuti, sempre la stessa, ripetuta al massimo sostenibile; giù piano per recuperare. Confronta i tempi col Lap: l\'ultima deve valere la prima.',
    build(D, s) {
      const n = clamp(Math.floor((D - 27) / 7), 5, 8);
      return assemble(D, s, warmup(s, 15, true), [sec('Ripetute', [st('Z5', 2.5, 'Salita forte e costante', [70, 85]), st('Z1', 4.5, 'Discesa e recupero')], n)], 8);
    } },

  { id: 'ftp_test', name: 'Test FTP 20 minuti', level: 5, sports: ['indoor', 'road'], dur: [60, 75], test: true,
    desc: 'Il test per aggiornare le zone: 20 minuti al massimo costante, misurati con gli Stages. FTP = 95% della potenza media dei 20 minuti. Parti prudente e chiudi forte.',
    setup: {
      indoor: ['Conta la potenza degli Stages letta dal Fenix. Su MyWhoosh lascia tutto com\'è: il Tacx resta la sorgente primaria.',
        'Per i 20 minuti spegni l\'ERG su MyWhoosh: il Tacx fa solo da resistenza e decidi tu lo sforzo con i rapporti, guardando i watt sul Fenix.',
        'Sul Fenix premi Lap all\'inizio e alla fine dei 20 minuti (se hai avviato la seduta sul Fenix il Lap è automatico): lì leggi potenza e FC media.'],
      road: ['Usa la bici da strada con gli Stages, su una salita lunga e regolare o un rettilineo senza incroci.',
        'Premi Lap all\'inizio e alla fine dei 20 minuti: lì leggi potenza e FC media.']
    },
    build(D, s) {
      const wu = clamp(D - 44, 15, 20);
      return [sec('Riscaldamento', [st('Z1', Math.ceil(wu / 2), 'Agile e leggero', [85, 95]), st('Z2', Math.floor(wu / 2), 'Progressivo')]),
        sec('Allunghi', [st('Z4', 1, 'Buon ritmo'), st('Z1', 2, 'Recupero')], 3),
        sec('Recupero', [st('Z1', 5, 'Pronto?')]),
        sec('Test', [Object.assign(st('TEST', 20, 'Massimo costante ERG spento'), { free: true })]),
        cooldown(s, Math.max(10, D - wu - 34))];
    } }
];

// cosa allena ogni seduta: serve per variare gli stimoli (e, più avanti, per dare un tema ai blocchi)
const FOCUS = {
  rec_spin: 'rec', rec_run: 'rec', run_walk: 'rec',
  end_steady: 'fondo', explorer: 'fondo', hilly_long: 'fondo', free_ride: 'fondo', long_run: 'fondo', end_prog: 'fondo', run_trail: 'fondo',
  end_cad: 'tecnica', pedal_tech: 'tecnica', run_cadence: 'tecnica', run_drills: 'tecnica', end_strides: 'brio',
  tempo_blocks: 'tempo', tempo_climbs: 'tempo', fartlek: 'tempo', long_finish: 'tempo', tempo_cad: 'tempo', progressive: 'tempo',
  sweetspot: 'ss', ss_surges: 'ss', ss_long: 'ss', run_cruise: 'ss', sfr: 'forza',
  threshold: 'soglia', over_under: 'soglia', thr_climbs: 'soglia', pyramid: 'soglia', thr_surge: 'soglia', thr_2x: 'soglia', mtb_sector: 'soglia',
  sprints: 'sprint', run_hills: 'forza',
  vo2_3: 'vo2', v3030: 'vo2', v4020: 'vo2', hill_hunt: 'vo2', vo2_long: 'vo2', micro1515: 'vo2', climb_reps: 'vo2', ftp_test: 'test'
};
const FOCUS_INFO = {
  rec: ['Recupero', 'Fa circolare il sangue e scioglie le gambe: domani stai meglio.'],
  fondo: ['Fondo aerobico', 'Costruisce il motore di base: più resistenza e grassi usati meglio.'],
  tecnica: ['Tecnica', 'Pedalata o corsa più efficiente: stessi watt con meno fatica.'],
  brio: ['Brillantezza', 'Tiene sveglie le fibre veloci senza stancarti.'],
  tempo: ['Tempo', 'Resistenza alla fatica: ritmi medi tenuti a lungo.'],
  ss: ['Sweet spot', 'Il lavoro più redditizio per alzare l\'FTP con fatica gestibile.'],
  forza: ['Forza specifica', 'Più forza in ogni pedalata (o falcata): la base per salire meglio.'],
  soglia: ['Soglia', 'Alza l\'FTP: andare più forte più a lungo.'],
  vo2: ['VO2max', 'Alza il tetto del motore: più margine sopra la soglia.'],
  sprint: ['Sprint', 'Esplosività e brillantezza.'],
  test: ['Test', 'Misura l\'FTP e aggiorna le zone.']
};
T.forEach(t => { t.focus = FOCUS[t.id] || 'fondo'; });

const TEMPLATES = Object.fromEntries(T.map(t => [t.id, t]));

/* ---------- Forza & mobilità (extra, restano nell'app) ---------- */
const EXTRAS = [
  // [esercizio, dose, come si fa]
  { id: 'mob_bike', name: 'Mobilità per ciclisti', min: 15, kind: 'Mobilità', items: [
    ['Gatto-mucca', '10 ripetizioni lente', 'A quattro zampe: inarca la schiena verso l\'alto espirando, poi lasciala scendere guardando avanti inspirando.'],
    ['Affondo con allungo flessori dell\'anca', '45" per lato', 'Un ginocchio a terra e l\'altro piede avanti: spingi il bacino in avanti finché senti tirare davanti all\'anca della gamba dietro.'],
    ['Rotazioni del busto da quadrupedia', '8 per lato', 'A quattro zampe, una mano dietro la nuca: porta il gomito verso il braccio a terra, poi aprilo verso il soffitto seguendolo con lo sguardo.'],
    ['Piriforme da supino (gambe a «4»)', '45" per lato', 'Sdraiato sulla schiena, appoggia la caviglia destra sul ginocchio sinistro (le gambe disegnano un 4), poi tira verso il petto la coscia sinistra. Senti tirare nel gluteo destro.'],
    ['Allungamento femorali con elastico o asciugamano', '45" per lato', 'Sdraiato, passa l\'elastico sotto il piede e porta la gamba tesa verso l\'alto finché senti tirare dietro la coscia; l\'altra gamba resta a terra.'],
    ['Apertura del petto al muro', '30" per lato', 'Avambraccio appoggiato al muro all\'altezza della spalla, gomito piegato: ruota il busto dalla parte opposta finché senti aprire il petto.'],
    ['Respirazione diaframmatica', '1 minuto', 'Sdraiato, una mano sulla pancia: inspira dal naso gonfiando la pancia, espira lentamente dalla bocca.'] ] },
  { id: 'core', name: 'Core & stabilità', min: 15, kind: 'Forza', items: [
    ['Plank frontale', '3 × 40"', 'Sugli avambracci e sulle punte dei piedi, corpo dritto dalla testa ai talloni: pancia contratta, niente sedere in alto o schiena che cede.'],
    ['Plank laterale', '2 × 30" per lato', 'Su un avambraccio e sul fianco del piede, corpo dritto: tieni il bacino alto.'],
    ['Bird dog', '3 × 8 per lato', 'A quattro zampe: allunga insieme braccio destro in avanti e gamba sinistra indietro, tieni 2", torna e cambia lato. Schiena ferma.'],
    ['Dead bug', '3 × 10', 'Sdraiato sulla schiena, braccia verso il soffitto e ginocchia piegate a 90°: abbassa insieme braccio e gamba opposti senza staccare la schiena da terra, alterna.'],
    ['Ponte glutei', '3 × 12', 'Sdraiato, ginocchia piegate e piedi a terra: solleva il bacino stringendo i glutei finché il corpo è dritto dalle spalle alle ginocchia, poi scendi piano.'],
    ['Superman', '2 × 10', 'A pancia in giù, braccia avanti: solleva insieme braccia, petto e gambe di pochi centimetri, tieni 2" e scendi.'] ] },
  { id: 'legs', name: 'Forza gambe a corpo libero', min: 20, kind: 'Forza', items: [
    ['Squat', '3 × 12', 'Piedi alla larghezza delle spalle: scendi come per sederti, ginocchia in linea con le punte e talloni a terra, poi risali.'],
    ['Affondi indietro', '3 × 8 per gamba', 'Fai un passo lungo indietro e scendi finché il ginocchio dietro sfiora il pavimento; spingi sul piede davanti per tornare su.'],
    ['Ponte glutei a una gamba', '3 × 8 per lato', 'Come il ponte glutei, ma con una gamba tesa in aria: sali spingendo sul tallone della gamba a terra.'],
    ['Step-up su gradino o sedia', '3 × 10 per gamba', 'Sali sul gradino spingendo con la gamba appoggiata sopra, senza aiutarti con quella a terra; scendi piano.'],
    ['Mostri laterali con elastico', '2 × 12 passi per lato', 'Elastico intorno alle caviglie o sopra le ginocchia, gambe semipiegate: fai passi laterali tenendo l\'elastico sempre teso.'],
    ['Wall sit', '2 × 40"', 'Schiena appoggiata al muro, scendi finché le ginocchia sono a 90° (come seduto su una sedia invisibile) e resta lì.'] ] },
  { id: 'total', name: 'Forza total body', min: 25, kind: 'Forza', items: [
    ['Squat', '3 × 12', 'Piedi alla larghezza delle spalle: scendi come per sederti, ginocchia in linea con le punte e talloni a terra, poi risali.'],
    ['Piegamenti (anche sulle ginocchia)', '3 × 8-12', 'Mani poco più larghe delle spalle, corpo dritto: scendi col petto verso terra e spingi su. Sulle ginocchia se serve.'],
    ['Rematore con elastico o zaino', '3 × 12', 'Busto inclinato in avanti a schiena dritta: tira l\'elastico o lo zaino verso la pancia avvicinando le scapole, poi riallunga le braccia.'],
    ['Affondi indietro', '3 × 8 per gamba', 'Fai un passo lungo indietro e scendi finché il ginocchio dietro sfiora il pavimento; spingi sul piede davanti per tornare su.'],
    ['Plank frontale', '3 × 40"', 'Sugli avambracci e sulle punte dei piedi, corpo dritto dalla testa ai talloni: pancia contratta.'],
    ['Ponte glutei', '3 × 12', 'Sdraiato, ginocchia piegate: solleva il bacino stringendo i glutei, poi scendi piano.'] ] },
  { id: 'mob_hips', name: 'Anche e schiena libere', min: 12, kind: 'Mobilità', items: [
    ['Posizione 90/90', '1\' per lato', 'Seduto a terra, una gamba piegata davanti e l\'altra piegata di lato, entrambe a 90°: busto dritto, poi inclinati un po\' sulla gamba davanti.'],
    ['Bambino con braccia avanti', '1 minuto', 'In ginocchio, siediti sui talloni e allunga busto e braccia in avanti a terra, fronte giù. Respira lento.'],
    ['Cobra dolce', '8 ripetizioni', 'A pancia in giù, mani sotto le spalle: solleva piano il petto distendendo le braccia quanto basta, bacino a terra, poi scendi.'],
    ['Rotazioni toraciche a terra (libro aperto)', '8 per lato', 'Sdraiato su un fianco, ginocchia piegate e braccia unite davanti: apri il braccio sopra verso l\'altro lato come una pagina, seguendolo con lo sguardo.'],
    ['Squat profondo assistito', '1 minuto', 'Tieniti a uno stipite o a un tavolo e scendi nello squat più basso possibile, talloni a terra, petto alto.'],
    ['Allungamento quadricipite in piedi', '30" per lato', 'In piedi, tieniti a un appoggio, afferra la caviglia e porta il tallone verso il gluteo, ginocchia vicine.'] ] }
];

/* ---------- Sfide del giorno ---------- */
const CHALLENGES = {
  any: [
    'Borraccia finita entro la prima ora: idratazione da pro.',
    'Mantieni la cadenza media sopra 85 rpm.',
    'Negative split: seconda metà un filo più veloce della prima.',
    'Zero secondi sopra la zona prevista: disciplina da campione.',
    'Respira solo dal naso nei tratti di fondo per 10 minuti.',
    'Scegli una canzone e tieni il ritmo del ritornello per tutto il brano.'
  ],
  out: [
    'Foto panoramica dal punto più alto del giro.',
    'Inserisci almeno un tratto che non hai mai percorso.',
    'Fai la salita più ripida che conosci tutta seduto, senza fretta.',
    'Saluta ogni ciclista che incroci: la gentilezza non consuma watt.',
    'Chiudi il giro con una salita in più rispetto al solito, se le gambe dicono sì.'
  ],
  explore: [
    'Percorri un sentiero o una strada che non hai mai fatto.',
    'Arriva in un paese dove non sei mai passato in bici.',
    'Chiudi un giro ad anello senza ripassare mai sulla stessa strada.'
  ],
  hunt: [
    'Conta gli strappi fatti a tutta: prova a farne uno in più della volta scorsa.',
    'Scegli un segmento Strava in salita e prova a migliorarti.'
  ],
  indoor: [
    'Nessuna pausa, nemmeno per il telefono: tu contro i watt.',
    'Ventilatore al massimo e asciugamano pronto: si suda, si gode.',
    'Durante i recuperi pedala sopra 95 rpm.'
  ],
  run: [
    'Cadenza di corsa sopra 170 passi al minuto nei tratti facili.',
    'Piede leggero: corri senza fare rumore.'
  ]
};

/* ------------------------------------------------------------------ */
/* Profilo predefinito                                                 */
/* ------------------------------------------------------------------ */
function defaultProfile(today) {
  return {
    ftp: 225, weight: 67, lthr: 164, thrPace: 248, age: 46,
    sports: { indoor: true, mtb: true, road: true, run: false, strength: true },
    runStage: 1,                       // 1 cammino/corsa · 2 corsa facile · 3 facile con allunghi, una fino a 45-50′ · 4 completa
    days: { 1: { on: true, max: 75, at: '18:00' }, 2: { on: false, max: 60, at: '18:00' }, 3: { on: true, max: 75, at: '18:00' }, 4: { on: false, max: 60, at: '18:00' },
            5: { on: true, max: 150, long: true, at: '15:00' }, 6: { on: true, max: 150, long: true, at: '09:00' }, 0: { on: true, max: 150, long: true, at: '09:00' } },
    lastTest: today,                   // ultimo test FTP (prossimo dopo ~7 settimane)
    indoorMax: 70,
    start: today
  };
}

/* ------------------------------------------------------------------ */
/* Prontezza                                                           */
/* ------------------------------------------------------------------ */
// mattine dopo una serata (a letto tardi o goliardica): HRV e FC a riposo ne risentono per motivi che non sono l'allenamento,
// quindi non entrano nelle medie personali né nella media della settimana (il dato del giorno stesso invece conta)
const eveOff = c => !!(c && (c.eve === 'late' || c.eve === 'party'));
function baseline(checkins, date, key, days) {
  const vals = [];
  for (let i = 1; i <= (days || 28); i++) {
    const c = checkins[addDays(date, -i)];
    if (eveOff(c)) continue;
    if (c && c[key] != null && c[key] !== '' && !isNaN(+c[key])) vals.push(+c[key]);
    if (vals.length >= 14) break;
  }
  if (vals.length < 3) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

// HRV: media degli ultimi 7 giorni confrontata con la norma personale (media e variabilità di 60 giorni)
function hrvStatus(checkins, date) {
  const val = (d, keep) => { const c = checkins[d]; if (!keep && eveOff(c)) return null; return c && c.hrv != null && c.hrv !== '' && !isNaN(+c.hrv) ? +c.hrv : null; };
  const week = []; for (let i = 0; i < 7; i++) { const v = val(addDays(date, -i), i === 0); if (v != null) week.push(v); }
  const base = []; for (let i = 1; i <= 60; i++) { const v = val(addDays(date, -i)); if (v != null) base.push(v); }
  if (week.length < 3 || base.length < 14) return null;
  const mean = base.reduce((a, b) => a + b, 0) / base.length;
  const sd = Math.sqrt(base.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (base.length - 1));
  const half = Math.max(0.75 * sd, mean * 0.04);
  const w7 = week.reduce((a, b) => a + b, 0) / week.length;
  const today = val(date, true);
  return { week: w7, mean, lo: mean - half, hi: mean + half, status: w7 < mean - half ? 'low' : w7 > mean + half ? 'high' : 'ok',
           dip: today != null && today < mean - 2 * sd, days: base.length };
}

const TR_W = 0.25, GREEN = 68;   // tarati sul backup del 25 ottobre
function readiness(checkins, date) {
  const c = checkins[date];
  if (!c || !c.feel) return null;
  let s = 70; const why = [], parts = [];
  const add = (lab, val, pts) => { s += pts; parts.push({ lab, val, pts }); };
  const r1 = v => Math.round(v * 10) / 10;
  const f = +c.feel;
  add('Sensazione', ['A pezzi', 'Stanco', 'Normale', 'Bene', 'Al top'][f - 1], (f - 3) * 10);
  if (f <= 2) why.push('ti senti stanco'); else if (f >= 4) why.push('ti senti bene');

  const hs = c.hrv ? hrvStatus(checkins, date) : null;
  if (hs) {
    let pts = 0;
    if (hs.status === 'low') { pts -= 10; why.push('HRV della settimana sotto la tua norma'); }
    else if (hs.status === 'high') pts += 2;
    if (hs.dip) { pts -= 6; why.push('HRV di stanotte molto bassa'); }
    add('HRV', c.hrv + ' ms, media 7 gg ' + Math.round(hs.week) + ' (norma ' + Math.round(hs.lo) + '–' + Math.round(hs.hi) + ')', pts);
  } else if (c.hrv) {
    const b = baseline(checkins, date, 'hrv'); let pts = 0;
    if (b) {
      const r = c.hrv / b;
      if (r < 0.85) { pts = -15; why.push('HRV molto sotto la tua media'); }
      else if (r < 0.93) { pts = -7; why.push('HRV un po\' sotto la media'); }
      else if (r > 1.05) { pts = 4; why.push('HRV sopra la media'); }
    }
    add('HRV', c.hrv + ' ms' + (b ? ' (media ' + Math.round(b) + ')' : ' (media in arrivo)'), pts);
  }
  if (c.rhr) {
    const b = baseline(checkins, date, 'rhr'); let pts = 0;
    if (b) {
      const d = c.rhr - b;
      if (d >= 5) { pts = -12; why.push('FC a riposo alta'); }
      else if (d >= 3) { pts = -6; why.push('FC a riposo un po\' alta'); }
      else if (d <= -2) pts = 3;
    }
    add('FC a riposo', c.rhr + ' bpm' + (b ? ' (media ' + r1(b) + ')' : ' (media in arrivo)'), pts);
  }
  if (c.sleep) {
    const v = +c.sleep; let pts = 0;
    if (v < 50) { pts = -12; why.push('sonno scarso'); }
    else if (v < 65) { pts = -6; why.push('sonno così così'); }
    else if (v >= 80) { pts = 5; why.push('dormito bene'); }
    add('Sonno', v + '/100', pts);
  } else if (c.sleepH) {
    const h = +c.sleepH; let pts = 0;
    if (h < 6) { pts = -10; why.push('poche ore di sonno'); } else if (h < 7) pts = -4; else if (h >= 8) pts = 4;
    add('Sonno', String(r1(h)).replace('.', ',') + ' ore', pts);
  }
  if (c.tsb != null && c.tsb !== '') {
    const t = +c.tsb; let pts = 0;
    if (t < -25) { pts = -10; why.push('molta fatica accumulata'); } else if (t < -15) { pts = -5; why.push('un po\' di fatica accumulata'); } else if (t > 5) pts = 3;
    add('Forma', (t > 0 ? '+' : '') + t, pts);
  }
  if (c.pain) { add('Dolori', 'sì', -15); why.push('qualche dolore'); }
  if (c.ill === 'neck') { add('Malanno', 'raffreddore o gola', -10); why.push('raffreddore o mal di gola'); }
  if (c.ill === 'body') { add('Malanno', 'febbre o dolori diffusi', -35); why.push('febbre o malessere'); }
  if (c.eve === 'late') { add('Ieri sera', 'a letto tardi', 0); why.push('serata lunga ieri'); }
  if (c.eve === 'party') { add('Ieri sera', 'goliardica (alcol, poco sonno)', 0); why.push('serata goliardica ieri'); }
  s = clamp(Math.round(s), 5, 100);
  const own = s;
  if (c.garmin) {                                   // Training Readiness, se inserita: pesa il 25% (dal 25/10: col 50% il carico contava due volte)
    s = Math.round(s * (1 - TR_W) + clamp(+c.garmin, 0, 100) * TR_W);
  }
  const light = s >= GREEN ? 'green' : s >= 50 ? 'yellow' : 'red';
  return { score: s, light, why, parts, own, garmin: c.garmin ? +c.garmin : null };
}

/* ------------------------------------------------------------------ */
/* Contesto della settimana                                            */
/* ------------------------------------------------------------------ */
// Un giorno passato conta solo se c'è un'attività registrata (da Intervals) o se la seduta è stata segnata come fatta.
// assume: data la cui seduta pianificata si considera fatta (per l'anteprima di domani).
// Un'attività registrata chiude la seduta prevista solo se è compatibile: stessa famiglia di sport
// (bici con bici, corsa con corsa, camminata con camminata o corsa) e almeno un terzo della durata prevista.
// Così una camminata o un giro corto nello stesso giorno restano nel diario senza segnare fatta la seduta.
function matchesPlan(a, p) {
  if (!a || !p || p.rest || a.sport === 'strength' || !(a.min >= 15)) return false;
  if (a.min < Math.round((p.dur || 0) / 3)) return false;
  if (BIKE.includes(p.sport)) return BIKE.includes(a.sport);
  if (p.sport === 'run') return a.sport === 'run' || (a.sport === 'walk' && p.tid === 'run_walk');
  if (p.sport === 'walk') return a.sport === 'walk' || a.sport === 'run';
  return a.sport === p.sport;
}

function dayInfo(state, d, assume) {
  const p = state.plans[d]; const pv = p && !p.rest && p.tid ? p : null;
  const acts = ((state.activities || {})[d] || []).filter(a => a.sport !== 'strength' && (a.min == null || a.min >= 15));
  if (acts.length) {
    // attività principale: la più dura, a pari livello la più lunga
    const byWeight = (a, b) => ((b.level || 2) - (a.level || 2)) || ((b.min || 0) - (a.min || 0));
    const sorted = acts.slice().sort(byWeight), main = sorted[0];
    const sp = main.sport === 'other' ? 'road' : main.sport;
    // più attività nello stesso giorno: il livello tiene conto anche del carico totale (stesse soglie delle uscite lunghissime)
    const load = acts.reduce((x, a) => x + (+a.load || 0), 0);
    let level = Math.max(...acts.map(a => a.level || 2), acts.length > 1 ? (load >= 140 ? 4 : load >= 100 ? 3 : 0) : 0);
    // RPE e sensazione dall'attività principale (o dalla più importante tra quelle che li hanno)
    const rated = sorted.find(a => a.rpe || a.feel);
    // test FTP fatto: è una seduta dura anche se riscaldamento e defaticamento abbassano l'intensità media dell'attività
    if (pv && pv.status === 'done' && TEMPLATES[pv.tid] && TEMPLATES[pv.tid].test) level = Math.max(level, pv.level || 5);
    // seduta media o dura prevista (livello ≥3; fino al 14/12 solo ≥4) fatta davvero (almeno l'80% della durata): conta come dura anche se riscaldamento,
    // recuperi e defaticamento abbassano l'intensità media (es. soglia 2×15′ in 63′ letta come livello 3 l'8/12; SFR del 14/12 letta come fondo:
    // nello scarico non contava come "la seduta media della settimana" e mercoledì veniva riproposta una chiave)
    // non per le uscite "Decido io": lì il livello è solo la sensazione scelta prima di partire, contano i dati veri
    // (25/12: corsa "mista" 56′ con RPE 2 contata come media, sabato il 40/20 spariva per "due giorni impegnativi di fila")
    const pvL = pv ? Math.min(pv.level || 0, (TEMPLATES[pv.tid] || {}).level || 5) : 0;   // vale il livello di oggi del modello, se nel frattempo è sceso
    if (pv && !pv.free && pv.status === 'done' && pvL >= 3 && (main.min || 0) >= 0.8 * (pv.dur || 0)) level = Math.max(level, pvL);
    return { level, sport: sp, tid: pv && pv.status === 'done' ? pv.tid : null, done: true,
             run: acts.some(a => a.sport === 'run'), runMin: acts.filter(a => a.sport === 'run').reduce((m, a) => Math.max(m, a.min || 0), 0), rpeLvl: rated ? rated.level || 2 : null,
             rpe: rated ? rated.rpe || null : null, feel: rated ? rated.feel || null : null };
  }
  // "come se oggi facessi la seduta prevista", ma non se l'hai già saltata (23/12: soglia saltata, il Domani mostrava una corsetta "perché ieri seduta dura")
  if (pv && (pv.status === 'done' || (d === assume && pv.status !== 'skipped'))) return { level: pv.level, sport: pv.sport, tid: pv.tid, done: true, run: pv.sport === 'run', runMin: pv.sport === 'run' ? pv.dur || 0 : 0, rpe: pv.rpe || null, feel: null };
  return null;
}

// fatica percepita: RPE (1-10) e sensazione (1 forte … 5 debole) delle ultime sedute, rispetto al previsto
// RPE di seduta atteso per livello, scala standard (CR-10): fondo 2-3, medio 4-5, duro 6-7, test/VO2max 8-9
const RPE_EXP = { 1: 2, 2: 2.5, 3: 4.5, 4: 6.5, 5: 8 };
// la tua scala: mediana dei tuoi RPE per livello negli ultimi 120 giorni (almeno 5 valori, ultimi 20),
// tenuta tra standard −2 e standard +1 così non può scivolare troppo in basso
function rpeNorm(state, date) {
  const by = {};
  Object.keys(state.activities || {}).filter(d => d < date && d >= addDays(date, -120)).sort().reverse().forEach(d =>
    (state.activities[d] || []).forEach(a => { if (a.rpe && a.level) (by[a.level] = by[a.level] || []).push(+a.rpe); }));
  const out = {};
  for (const l of [1, 2, 3, 4, 5]) {
    const v = (by[l] || []).slice(0, 20).sort((x, y) => x - y);
    if (v.length >= 5) { const m = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2; out[l] = Math.min(RPE_EXP[l] + 1, Math.max(RPE_EXP[l] - 2, m)); }
    else out[l] = RPE_EXP[l];
  }
  return out;
}
function feedback(state, date, assume) {
  const deltas = [], feels = [], norm = rpeNorm(state, date);
  for (let k = 1; k <= 14 && (deltas.length < 4 || feels.length < 4); k++) {
    const d = addDays(date, -k);
    // dopo un test FTP le sensazioni delle sedute fatte con le zone vecchie non contano più (test compreso)
    if (state.profile && state.profile.lastTest && d <= state.profile.lastTest) break;
    const i = dayInfo(state, d, assume); if (!i) continue;
    if (i.rpe && deltas.length < 4) deltas.push(+i.rpe - norm[i.rpeLvl || i.level || 2]);   // confronto con il TUO solito per il livello dell'attività che ha l'RPE
    if (i.feel && feels.length < 4) feels.push(+i.feel);
  }
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const d = deltas.length >= 2 ? avg(deltas) : null, f = feels.length >= 2 ? avg(feels) : null;
  // soglie 1,2: rispetto al proprio solito anche uno scarto di poco più di un punto è un segnale
  return { tired: (d != null && d >= 1.2) || (f != null && f >= 3.8), easy: (d != null && d <= -1.2) || (f != null && f <= 1.8), rpeDelta: d, feel: f, norm };
}

function context(state, date, assume) {
  const mon = monday(date); const ctx = { weekHard: 0, blockHard: 0, runsWeek: 0, longRunWeek: 0, recent: [], yesterday: null, lastUse: {} };
  for (let d = mon; d < date; d = addDays(d, 1)) {
    const i = dayInfo(state, d, assume); if (!i) continue;
    if (i.level >= 4) ctx.weekHard++;
    if (i.run || i.sport === 'run') ctx.runsWeek++;   // ogni giorno con una corsa, anche se non è l'attività principale
    if (i.runMin >= 44) ctx.longRunWeek++;
    if (dow(d) === 5 || dow(d) === 6) if (i.level >= 4) ctx.blockHard++;
  }
  for (let k = 1; k <= 21; k++) {
    const d = addDays(date, -k); const i = dayInfo(state, d, assume);
    if (k === 1) ctx.yesterday = i;
    if (k <= 3 && i) ctx.recent.push(i.sport);
    if (i && i.tid && ctx.lastUse[i.tid] == null) ctx.lastUse[i.tid] = k;
  }
  ctx.twoAgo = dayInfo(state, addDays(date, -2), assume);
  ctx.fb = feedback(state, date, assume);
  return ctx;
}

// settimana del blocco: 0, 1, 2 costruzione · 3 scarico
// Blocchi di 4 settimane ancorati alla data di uno scarico (deloadAnchor, lunedì).
// Prima dell'ancora: settimane di costruzione che portano allo scarico; dall'ancora in poi il ciclo si ripete.
function deloadAnchor(profile) { return profile.deloadAnchor || addDays(monday(profile.start || ymd(new Date())), 21); }
function blockWeek(profile, date) {
  const w = Math.round(diffDays(deloadAnchor(profile), monday(date)) / 7);
  if (w >= 0) { const i = w % 4; return i === 0 ? 3 : i - 1; }
  return Math.max(0, 3 + w);
}
// la quarta settimana del blocco è di scarico
// seduta chiave: quella da non saltare (dura, test, o l'unica media della settimana di scarico)
function isKey(p) {
  if (!p || p.rest || !p.tid || p.free) return false;
  const t = TEMPLATES[p.tid];
  return !!t && (!!t.test || p.level >= 4 || (!!p.deload && p.level >= 3));
}
function isDeload(profile, date) { return blockWeek(profile, date) === 3; }
function nextDeload(profile, date) {
  let m = monday(date);
  for (let i = 0; i < 5; i++) { if (blockWeek(profile, m) === 3) return m; m = addDays(m, 7); }
  return null;
}

// Temi dei blocchi: il tema dipende dalla data d'inizio del blocco (lunedì della prima settimana di costruzione)
// e pesa la scelta delle sedute per "cosa allenano" (focus). Non obbliga: le regole di recupero restano quelle.
const THEMES = {
  forza:      { name: 'Forza e sweet spot', short: 'forza e sweet spot', w: { forza: 4, ss: 2.5, tempo: 1.1, soglia: 0.8, vo2: 0.5, sprint: 0.7 }, lv: { 3: 3, 4: 0.5, 5: 0.15 } },
  soglia:     { name: 'Soglia', short: 'soglia', w: { soglia: 2.5, ss: 1.4, tempo: 1, forza: 1, vo2: 0.7 }, lv: { 3: 0.9, 4: 1.7, 5: 0.5 } },
  libero:     { name: 'Varietà delle feste', short: 'varietà', w: {}, lv: {} },
  soglia_vo2: { name: 'Soglia e VO2max', short: 'soglia e VO2max', w: { soglia: 1.8, vo2: 1.8, ss: 1 }, lv: { 4: 1.3, 5: 1.3 } },
  vo2:        { name: 'VO2max e brillantezza', short: 'VO2max', w: { vo2: 2.5, sprint: 1.5, brio: 1.5, soglia: 1.2 }, lv: { 4: 0.8, 5: 1.7 } },
  estate:     { name: 'Bella stagione', short: 'bella stagione', w: {}, lv: {} }
};
function blockStart(profile, date) {
  const m = monday(date), bw = blockWeek(profile, m);
  return addDays(m, -7 * (bw === 3 ? 3 : bw));
}
function blockTheme(profile, date) {
  const st = blockStart(profile, date), md = +st.slice(5, 7) * 100 + +st.slice(8, 10);
  const id = md >= 1015 && md <= 1115 ? 'forza' : md >= 1116 && md <= 1215 ? 'soglia' : md >= 1216 || md <= 112 ? 'libero'
    : md <= 209 ? 'soglia_vo2' : md <= 309 ? 'vo2' : 'estate';
  return Object.assign({ id, start: st }, THEMES[id]);
}

// settimana (lunedì) in cui SMG proporrà il prossimo test FTP
function nextTest(profile, date) {
  if (profile.testSoon) return monday(date);
  let m = monday(date);
  for (let i = 0; i < 30; i++, m = addDays(m, 7)) {
    const since = diffDays(profile.lastTest || date, addDays(m, 5));
    if (blockWeek(profile, m) !== 3 && ((since >= 42 && blockWeek(profile, m) === 0) || since >= 63)) return m;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Scelta della seduta                                                 */
/* ------------------------------------------------------------------ */
function sportAllowed(profile, s) { return !!profile.sports[s]; }
// massimo sui rulli: nei giorni lunghi si può salire (di base 90')
function indoorCap(profile, dayLong) { const a = (profile && profile.indoorMax) || 70; return dayLong ? Math.max(a, (profile && profile.indoorMaxLong) || 90) : a; }
// in trasferta valgono solo gli sport per cui hai l'attrezzatura con te (state.trip.gear)
function profileFor(state, date) {
  const P = state.profile, T = state.trip;
  if (!T || !T.gear || T.lat == null || date < T.from || date > T.to) return P;
  const sports = Object.assign({}, P.sports);
  ['indoor', 'mtb', 'road', 'run'].forEach(x => { sports[x] = !!(P.sports[x] && T.gear[x]); });
  return Object.assign({}, P, { sports, onTrip: true });
}
// impostazione del giorno: settimana tipo, oppure eccezione per quella data (state.special)
function dayCfg(state, date) {
  const base = state.profile.days[dow(date)] || { on: false, max: 60 };
  const sp = state.special && state.special[date];
  if (!sp) return base;
  if (sp.type === 'off') return { on: false, max: 0, long: false, special: 'off' };
  return { on: true, max: sp.max || base.max || 60, long: !!sp.long, special: 'on' };
}
// sedute "fresh" (sprint): solo a gambe fresche (semaforo verde, ieri niente di duro, nessun malanno o serata), mai in scarico, nei giorni lunghi (lì va il volume) o come extra
function freshOk(t, f) { return !t.fresh || (f.light === 'green' && !(f.yesterday && f.yesterday.level >= 4) && !f.dayLong && !f.deload && !f.extra && !(f.ci && (f.ci.ill || f.ci.eve === 'party'))); }
function templateOk(t, sport, profile, dayLong) {
  if (t.manual) return false;
  if (!t.sports.includes(sport)) return false;
  if (sport === 'indoor' && t.dur[0] > indoorCap(profile, dayLong)) return false;
  if (t.long && !dayLong) return false;
  if (sport === 'run') {
    const stg = profile.runStage || 1;
    if (t.runOnly && stg !== t.runOnly) return false;
    if (t.runStage && stg < t.runStage) return false;
    if (!t.runStage && !t.runOnly) return false;
    if (stg === 1 && !t.runOnly) return false;
  }
  return true;
}

function durRange(t, sport, dayLong, dayMax, light, level, profile, ctx) {
  let lo, hi;
  if (sport === 'run') {
    const stg = profile.runStage || 1;
    if (stg === 1) { lo = 25; hi = 35; } else if (stg === 2) { lo = 30; hi = 40; }   // piano di ripresa: 30-40′ fino a metà dicembre (il gradino 45-50′ lo decide Fabrizio)
    // fase 3 (dal 20/12): una corsa a settimana fino a 45-50′ nei giorni lunghi, le altre 30-40′
    else if (stg === 3) { if (dayLong && level >= 2 && !(ctx && ctx.longRunWeek)) { lo = 45; hi = 50; } else { lo = 30; hi = 40; } }
    else if (dayLong && level <= 2) { lo = 55; hi = 80; } else { lo = 35; hi = 55; }
  } else if (!dayLong) {
    if (light === 'red') { lo = 30; hi = 40; } else if (light === 'yellow') { lo = 40; hi = dayMax - 15; } else { lo = Math.max(45, dayMax - 20); hi = dayMax; }
  } else {
    if (light === 'red') { lo = 35; hi = 50; }
    else if (level <= 2) { lo = dayMax - 30; hi = dayMax; }
    else if (level === 3) { lo = 90; hi = dayMax - 10; }
    else { lo = 75; hi = 105; }
  }
  if (sport === 'indoor') hi = Math.min(hi, indoorCap(profile, dayLong));
  hi = Math.min(hi, t.dur[1], dayMax); lo = Math.max(lo, t.dur[0]);
  if (lo > hi) lo = hi;
  return [lo, hi];
}

// orario abituale del giorno (minuti dalla mezzanotte)
const DEF_AT = { 0: '09:00', 1: '18:00', 2: '18:00', 3: '18:00', 4: '18:00', 5: '15:00', 6: '09:00' };
function startMin(profile, date) {
  const d = profile.days[dow(date)] || {}; const m = String(d.at || DEF_AT[dow(date)]).match(/^(\d{1,2}):(\d{2})$/);
  return m ? +m[1] * 60 + +m[2] : 18 * 60;
}
// alba e tramonto (minuti, ora locale): da Open-Meteo se c'è, altrimenti calcolati dalla località
function sunMin(date, lat, lon) {
  const x = parse(date); const n = Math.round((x - new Date(x.getFullYear(), 0, 0)) / 864e5);
  const g = 2 * Math.PI / 365 * (n - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const r = lat * Math.PI / 180;
  const ha = Math.acos(Math.cos(90.833 * Math.PI / 180) / (Math.cos(r) * Math.cos(dec)) - Math.tan(r) * Math.tan(dec)) * 180 / Math.PI;
  const tz = -new Date(x.getFullYear(), x.getMonth(), x.getDate(), 12).getTimezoneOffset();
  return { rise: Math.round(720 - 4 * (lon + ha) - eq + tz), set: Math.round(720 - 4 * (lon - ha) - eq + tz) };
}
function daylight(state, date, w) {
  const hm = t => { const m = String(t || '').match(/T(\d{2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
  if (w && w.sunset) { const a = hm(w.sunrise), b = hm(w.sunset); if (a != null && b != null) return { rise: a, set: b }; }
  const L = state.trip && state.trip.lat != null && state.trip.from <= date && date <= state.trip.to ? state.trip : state.loc;
  if (L && L.lat != null) return sunMin(date, +L.lat, +L.lon);
  return null;
}
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.round(m % 60)).padStart(2, '0');
// meteo nelle ore in cui esci (se ci sono i dati orari), altrimenti della giornata
function slotWx(w, at, dur) {
  if (!w || !w.hp) return null;
  const h0 = Math.floor(at / 60), h1 = Math.min(23, Math.floor((at + (dur || 90)) / 60));
  let rain = 0, temp = null, dew = null;
  for (let h = h0; h <= h1; h++) { rain = Math.max(rain, w.hp[h] || 0); if (w.ht && w.ht[h] != null) temp = temp == null ? w.ht[h] : Math.min(temp, w.ht[h]); if (w.hd && w.hd[h] != null) dew = dew == null ? w.hd[h] : Math.max(dew, w.hd[h]); }
  return { rain, temp, dew };
}
function weatherBad(w, slot) {
  if (!w) return 0;
  let bad = 0;
  if (slot) {
    if (slot.rain >= 60) bad = 2; else if (slot.rain >= 40 || w.mm >= 8) bad = 1;
    if (slot.temp != null && slot.temp < 4) bad = Math.max(bad, 1);
    return bad;
  }
  if (w.rain >= 60 || w.mm >= 3) bad = 2; else if (w.rain >= 40) bad = 1;
  if (w.tmax != null && w.tmax < 4) bad = Math.max(bad, 1);
  return bad;
}

/**
 * Propone la seduta per una data.
 * opts: { reroll, forceSport, forceDur, exclude:[tid], extra, weather }
 */
function propose(state, date, opts) {
  opts = opts || {};
  const P = profileFor(state, date); const w = dow(date);
  const cfg = dayCfg(state, date);
  if (!cfg.on && !opts.extra) return { date, rest: true, special: cfg.special, reasons: [cfg.special === 'off' ? 'Oggi hai segnato un impegno: niente allenamento' : 'Oggi è giorno di riposo'] };
  const ci = state.checkins[date] || {};
  if (ci.ill === 'body' && !opts.forceSport && !opts.extra) return { date, rest: true, illRest: true, reasons: ['Febbre o malessere diffuso: oggi solo riposo'] };

  const dayLong = !!cfg.long && !opts.extra;
  const dayMax = opts.extra ? Math.min(60, cfg.max || 60) : cfg.max;
  const rd = readiness(state.checkins, date);
  const light = rd ? rd.light : 'green';
  const r = rng(hash(date + '|' + (opts.reroll || 0) + '|' + (opts.forceSport || '') + '|' + (opts.forceDur || '')));
  const ctx = context(state, date, opts.assumeDone);
  const deload = isDeload(P, date);
  const fb = ctx.fb;
  const reasons = [];

  if (rd) reasons.push(light === 'green' ? 'Semaforo verde: via libera' : light === 'yellow' ? (rd.score >= 60 ? 'Semaforo arancione: niente qualità dura, al massimo un lavoro medio' : 'Semaforo arancione: oggi solo fondo') : 'Semaforo rosso: oggi solo recupero');
  else reasons.push('Proposta provvisoria: fai il check-in per confermarla');

  if (light === 'red' && rd && rd.score < 35 && !opts.forceSport && !opts.extra) {
    return { date, rest: true, redRest: true, reasons: ['Semaforo rosso: oggi il miglior allenamento è riposare'], light, score: rd.score };
  }

  /* --- intensità massima --- */
  let maxL = light === 'green' ? 5 : light === 'yellow' ? (rd && rd.score >= 60 ? 3 : 2) : 1;
  if (((state.checkins || {})[date] || {}).eve === 'party' && maxL > 2) { maxL = 2; reasons.push('Serata goliardica ieri: oggi solo fondo, la qualità renderebbe poco. Si riparte domani'); }
  if (deload) {
    // scarico: una sola seduta media (livello 3) nella settimana, le altre facili
    let med = 0;
    for (let d = monday(date); d < date; d = addDays(d, 1)) { const i = dayInfo(state, d, opts.assumeDone); if (i && i.done && i.level >= 3) med++; }
    maxL = Math.min(maxL, med ? 2 : 3);
    reasons.push(med ? 'Settimana di scarico: la seduta media l\'hai già fatta, oggi si va facile' : 'Settimana di scarico: si recupera per crescere');
  }
  if (ctx.yesterday && ctx.yesterday.level >= 4) { maxL = Math.min(maxL, 2); reasons.push('Ieri seduta dura: oggi si scarica'); }
  else if (ctx.yesterday && ctx.yesterday.level === 3 && ctx.twoAgo && ctx.twoAgo.level >= 3) { maxL = Math.min(maxL, 2); reasons.push('Ieri e l\'altro ieri due sedute impegnative: oggi solo fondo'); }
  if (ctx.weekHard >= 2) { maxL = Math.min(maxL, 3); if (maxL === 3) reasons.push('Già due sedute dure questa settimana'); }
  if ((w === 6 || w === 0) && ctx.blockHard >= 1) maxL = Math.min(maxL, 3);
  // malanno: oggi o nei giorni scorsi
  let illCap = 5, illNote = null;
  if (ci.ill === 'neck') { illCap = 2; illNote = 'Raffreddore o gola: solo una seduta facile'; }
  else for (let k = 1; k <= 3; k++) {
    const pc = state.checkins[addDays(date, -k)];
    if (pc && pc.ill === 'body') { illCap = k <= 2 ? 2 : 3; illNote = 'Rientro dopo il malanno (giorno ' + k + '): con calma'; break; }
    if (pc && pc.ill === 'neck') { if (k === 1) { illCap = 3; illNote = 'Ieri raffreddato: niente sedute dure'; } break; }
  }
  if (illCap < maxL) { maxL = illCap; reasons.push(illNote); }
  if (fb.tired && maxL > 3) { maxL = 3; reasons.push('Le ultime sedute ti sono sembrate più dure del previsto: oggi niente fuorigiri'); }
  if (opts.extra) maxL = Math.min(maxL, 2);

  /* --- intensità desiderata secondo il giorno --- */
  let dist;
  const hardLeft = 2 - ctx.weekHard;
  if (opts.extra) dist = [[1, 0.5], [2, 0.5]];
  else if (w === 1) dist = [[2, 0.3], [3, 0.25], [4, 0.3], [5, 0.15]];
  else if (w === 3) dist = ctx.weekHard === 0 ? [[3, 0.15], [4, 0.45], [5, 0.4]] : [[2, 0.5], [3, 0.35], [4, 0.15]];
  else if (w === 5) dist = [[1, 0.1], [2, 0.7], [3, 0.2]];
  else if (w === 6) dist = (hardLeft > 0 && ctx.blockHard === 0) ? [[2, 0.1], [3, 0.3], [4, 0.35], [5, 0.25]] : [[2, 0.65], [3, 0.35]];
  else if (w === 0) dist = (hardLeft > 0 && ctx.blockHard === 0) ? [[2, 0.55], [3, 0.25], [4, 0.2]] : [[2, 0.7], [3, 0.3]];
  else dist = dayLong ? [[2, 0.6], [3, 0.4]] : [[2, 0.5], [3, 0.3], [4, 0.2]];
  const theme = blockTheme(P, date);
  // il tema sposta anche i livelli (es. blocco forza: più sedute medie, meno VO2max)
  let level = Math.min(pickWeighted(r, dist.map(([l, w]) => [l, w * (theme.lv[l] || 1)])), maxL);

  /* --- test FTP --- */
  // proposto nella prima settimana dopo lo scarico, se sono passate almeno 6 settimane (oltre 9 settimane anche dopo);
  // "prima possibile" (P.testSoon) toglie l'attesa. Solo con semaforo verde, nei giorni da qualità (lun, mer, sab).
  const sinceTest = P.lastTest ? diffDays(P.lastTest, date) : 999;
  const testWindow = P.testSoon || (sinceTest >= 42 && blockWeek(P, date) === 0) || sinceTest >= 63;
  const testDue = testWindow && light === 'green' && rd && !deload && maxL >= 5 && !opts.extra && [1, 3, 6].includes(w)
    && (!opts.forceSport || ['indoor', 'road'].includes(opts.forceSport)) && !(opts.exclude || []).includes('ftp_test')
    && !(opts.forceDur && opts.forceDur < 60) && (sportAllowed(P, 'indoor') || sportAllowed(P, 'road'));
  if (testDue) level = 5;

  /* --- meteo --- */
  const wx = opts.weather;
  const at = startMin(P, date), estDur = opts.forceDur || Math.round((dayMax || 60) * 0.85);
  const slot = slotWx(wx, at, estDur);
  const bad = weatherBad(wx, slot);
  // luce: buio già alla partenza, oppure rientro dopo il tramonto (oltre il crepuscolo)
  const sun = daylight(state, date, wx);
  const dark = !!sun && (at >= sun.set - 10 || at < sun.rise);
  const dusk = !!sun && !dark && at + estDur > sun.set + 20;
  const coldSlot = slot && slot.temp != null ? slot.temp : wx && wx.tmax != null ? wx.tmax - 3 : null;

  // giorno lungo ma fuori non si va (pioggia o buio): sui rulli niente fondo, una seduta media varia
  if (dayLong && level <= 2 && maxL >= 3 && (bad === 2 || dark) && sportAllowed(P, 'indoor') && !opts.forceSport && !opts.extra) { level = 3; reasons.push('Giorno lungo ma fuori non si esce: sui rulli una seduta media invece del fondo'); }

  /* --- sport --- */
  const m = month(date); const winter = m >= 10 || m <= 3;
  const cand = ['indoor', 'mtb', 'road', 'run'].filter(s => sportAllowed(P, s));
  const sportWeight = s => {
    let x = { indoor: 0.8, mtb: 1.0, road: 0.75, run: 0.9 }[s];
    if (winter) {
      // autunno/inverno: qualità sui rulli (a potenza, in ERG), volume fuori
      if (s === 'mtb') x *= 1.4; if (s === 'road') x *= 0.55;
      if (level >= 4) { if (s === 'indoor') x *= 4; if (s === 'mtb') x *= 0.05; if (s === 'road') x *= 0.3; }
      else if (level <= 2 && dayLong && s === 'indoor') x *= 0.1;
      else if (level === 3 && dayLong && s === 'indoor') x *= 0.5;
      else if (s === 'indoor' && !dayLong) x *= 1.3;
    } else {
      if (s === 'road') x *= 1.3;
      if (level >= 4) { if (s === 'indoor') x *= 1.5; if (s === 'road') x *= 1.2; if (s === 'mtb') x *= 0.8; }
      if (dayLong && s === 'indoor') x *= 0.45;
    }
    if (s !== 'indoor' && s !== 'run') { if (bad === 2) x *= 0.03; else if (bad === 1) x *= 0.45; }
    if (s === 'indoor' && opts.forceDur && opts.forceDur > indoorCap(P, dayLong)) x *= 0.1;   // più tempo del massimo sui rulli: meglio fuori
    if (s === 'run' && bad === 2) x *= 0.5;
    if (wx && wx.wind >= 40 && s === 'road') x *= 0.5;
    // col buio: strada quasi mai; MTB con le luci ogni tanto, solo se asciutto e non troppo freddo
    if (dark) {
      if (s === 'road') x *= 0.02;
      if (s === 'mtb') x *= (bad >= 1 || (coldSlot != null && coldSlot < 5) || (wx && wx.wind >= 35)) ? 0.03 : 0.25;
      // seduta media o dura col buio: fuori no, sui rulli (18/12: fartlek collinare in MTB proposto per lunedì alle 18, a notte fatta)
      if (level >= 3 && (s === 'mtb' || s === 'road') && sportAllowed(P, 'indoor')) x *= 0.01;
      if (s === 'run') x *= 0.7;
    } else if (dusk && (s === 'road' || s === 'mtb')) x *= s === 'road' ? 0.5 : 0.85;
    if (ctx.recent[0] === s) x *= 0.55;
    if (ctx.recent[0] === s && ctx.recent[1] === s) x *= 0.5;
    if (s === 'run') {
      const stg = P.runStage || 1;
      if (ctx.yesterday && (ctx.yesterday.run || ctx.yesterday.sport === 'run')) x = 0;
      const target = stg < 3 ? 2 : 3, need2 = stg === 3 ? 2 : target;   // fase 3: 2-3 corse, spinta solo fino alla seconda
      if (ctx.runsWeek >= target) x = 0;
      else {
        // corse che mancano all'obiettivo della settimana: più si avvicina la domenica, più la corsa diventa probabile
        // (vale solo nei giorni di fondo: in fase 1-2 la corsa ha solo sedute facili)
        let rem = 0; for (let d = date; ; d = addDays(d, 1)) { if (dayCfg(state, d).on) rem++; if (dow(d) === 0) break; }
        const need = Math.max(0, need2 - ctx.runsWeek);
        x *= need === 0 ? 0.6 : rem <= need + 1 ? 10 : rem <= need + 2 ? 3 : 1;   // la terza corsa della fase 3 è possibile, non spinta
      }
      if (stg < 3) x *= 0.8;
    }
    return x;
  };

  let sport = opts.forceSport && sportAllowed(P, opts.forceSport) ? opts.forceSport : null;

  const fOk = t => freshOk(t, { light, yesterday: ctx.yesterday, dayLong, deload, extra: opts.extra, ci });
  // prova a trovare la combinazione sport + seduta, scendendo di livello se serve
  let tpl = null;
  // seduta scelta esplicitamente (es. la stessa seduta portata sui rulli)
  if (opts.forceTid && TEMPLATES[opts.forceTid] && sport && TEMPLATES[opts.forceTid].sports.includes(sport)) {
    tpl = TEMPLATES[opts.forceTid]; level = tpl.level;
  }
  for (let lv = level; lv >= 1 && !tpl; lv--) {
    const sportsTry = sport ? [sport] : cand.filter(s => (!testDue || lv !== 5 || ['indoor', 'road'].includes(s)) && T.some(t => t.level === lv && templateOk(t, s, P, dayLong) && fOk(t)));
    if (!sportsTry.length) continue;
    const sp = sport || pickWeighted(r, sportsTry.map(s => [s, sportWeight(s) + 1e-6]));
    let pool = T.filter(t => t.level === lv && templateOk(t, sp, P, dayLong) && fOk(t) && !(opts.exclude || []).includes(t.id));
    if (!pool.length) pool = T.filter(t => t.level === lv && templateOk(t, sp, P, dayLong) && fOk(t));
    if (!pool.length) continue;
    if (opts.forceDur) { const fit = pool.filter(t => t.dur[0] <= opts.forceDur); if (fit.length) pool = fit; else if (lv > 1) continue; }
    if (testDue && lv === 5 && pool.some(t => t.test)) pool = pool.filter(t => t.test);
    else pool = pool.filter(t => !t.test).length ? pool.filter(t => !t.test) : pool;
    const weights = pool.map(t => {
      let x = 1; const last = ctx.lastUse[t.id];
      if (last != null) x *= last <= 3 ? 0.05 : last <= 7 ? 0.25 : last <= 14 ? 0.6 : 1;
      if (t.test) x *= 20;
      if (t.long && dayLong) x *= deload ? 0.02 : 1.3;   // in scarico niente lunghi veri
      x *= theme.w[t.focus] || 1;
      return [t, x];
    });
    tpl = pickWeighted(r, weights); sport = sp; level = lv;
  }
  if (!tpl) return P.onTrip ? { date, rest: true, tripRest: true, reasons: ['In trasferta senza bici né corsa: giornata libera'], extra: P.sports.strength ? EXTRAS[Math.floor(r() * EXTRAS.length)].id : null }
    : { date, rest: true, reasons: ['Nessuna seduta adatta con gli sport attivi'] };

  /* --- durata --- */
  let [lo, hi] = tpl.test ? [tpl.dur[0], Math.min(tpl.dur[1], dayMax)] : durRange(tpl, sport, dayLong, dayMax, light, level, P, ctx);
  // progressione: nelle 3 settimane di costruzione la durata (e quindi il numero di ripetute) sale di un gradino
  const bw = blockWeek(P, date);
  let step = deload ? 0 : bw + (fb.easy ? 1 : 0) - (fb.tired ? 1 : 0);
  step = clamp(step, 0, 3);
  const pos = between(r, step * 0.2, Math.min(1, 0.55 + step * 0.15));
  let dur = round5(lo + (hi - lo) * pos);
  if (!deload && !tpl.test) reasons.push('Blocco ' + theme.short + ': settimana ' + (bw + 1) + ' di 3' + (bw > 0 ? ', un gradino in più' : ''));
  if (fb.easy && !deload) reasons.push('Le ultime sedute ti sono sembrate facili: alziamo un po\' l\'asticella');
  if (fb.tired) dur = round5(Math.max(tpl.dur[0], dur * 0.9));
  if (ci.ill === 'neck') dur = round5(Math.max(tpl.dur[0], dur * 0.8));
  // scarico: durate ridotte di circa un terzo (le sedute facili possono scendere sotto il minimo del modello)
  if (deload) dur = round5(Math.max(level <= 2 ? Math.min(tpl.dur[0], 45) : tpl.dur[0], dur * 0.65));
  // i minimi del modello non superano mai il tetto del giorno o della corsa (16/12: crescendo di corsa 45′ in scarico, con tetto di 40′)
  dur = Math.min(dur, hi);
  if (opts.forceTid && tpl.id === opts.forceTid) reasons.push(opts.picked ? 'Scelta da te tra le alternative' : 'Versione rulli della seduta di oggi');
  if (opts.forceDur) dur = clamp(round5(opts.forceDur), tpl.dur[0], Math.max(tpl.dur[0], sport === 'indoor' ? Math.min(Math.max(opts.forceDur, 30), indoorCap(P, dayLong)) : opts.forceDur));

  /* --- motivi e sfida --- */
  const atTxt = slot ? ' alle ' + hhmm(at) : '';
  if (bad === 2 && sport === 'indoor') reasons.push('Pioggia prevista' + atTxt + ': meglio i rulli');
  else if (bad === 1 && sport === 'indoor') {
    // "incerto" solo se c'è davvero rischio pioggia; se è solo freddo si dice freddo (8/12: asciutto e 1 °C letto come "incerto")
    const wet = slot ? slot.rain >= 40 || wx.mm >= 8 : wx.rain >= 40;
    const tC = slot && slot.temp != null ? slot.temp : wx.tmax;
    reasons.push(wet ? 'Pioggia possibile' + atTxt + ' (' + (slot ? slot.rain : wx.rain) + '%): rulli al riparo'
      : 'Freddo' + atTxt + (tC != null ? ' (' + Math.round(tC) + ' °C)' : '') + ', ma asciutto: rulli al caldo');
  }
  else if (dark && sport === 'indoor') reasons.push('Alle ' + hhmm(at) + ' è già buio (tramonto ' + hhmm(sun.set) + '): rulli');
  if (dark && (sport === 'mtb' || sport === 'road')) reasons.push('Si esce col buio: luci anteriore e posteriore cariche. Se non ti va, scegli Rulli');
  else if (sun && !dark && at + dur > sun.set + 10 && (sport === 'mtb' || sport === 'road')) reasons.push('Tramonto alle ' + hhmm(sun.set) + ': per il rientro porta le luci');
  if (slot && slot.dew != null && slot.dew >= 19 && (sport === 'run' || (sport !== 'indoor' && level >= 3)))
    reasons.push(slot.dew >= 22 ? 'Punto di rugiada ' + slot.dew + '°: aria molto afosa, ritmo più lento del solito e tanta acqua' : 'Punto di rugiada ' + slot.dew + '°: aria afosa, rallenta un po\' e bevi di più');
  if (dark && sport === 'run') reasons.push('Col buio: frontale o luce e qualcosa di riflettente');
  if (P.onTrip && !P.sports.indoor && sport !== 'indoor' && (bad >= 1 || dark)) reasons.push('In trasferta senza rulli: ' + (bad >= 1 ? 'con questo meteo' : 'col buio') + ' valuta tu se uscire, o fai forza e mobilità');
  if (tpl.test) reasons.push(P.testSoon ? 'Test FTP chiesto da te: oggi sei fresco, aggiorniamo le zone' : blockWeek(P, date) === 0 ? 'Prima settimana dopo lo scarico: sei fresco, aggiorniamo le zone' : 'Sono passate più di 9 settimane dall\'ultimo test: aggiorniamo le zone');
  if (level >= 4 && ctx.weekHard === 0) reasons.push('Prima seduta intensa della settimana');
  if (dayLong && level === 2) reasons.push('Giorno lungo: accumula ore di fondo');
  if (winter && sport === 'mtb') reasons.push('Autunno/inverno: fuoristrada, come piace a te');
  if (winter && sport === 'indoor' && level >= 4) reasons.push('Autunno/inverno: la qualità si fa sui rulli, a potenza');

  const cPool = [].concat(
    tpl.challengeKey ? CHALLENGES[tpl.challengeKey] : [],
    sport === 'indoor' ? CHALLENGES.indoor : sport === 'run' ? CHALLENGES.run : CHALLENGES.out,
    level <= 3 ? CHALLENGES.any.filter(c =>
      !(/Borraccia/.test(c) && (dur < 75 || sport === 'run')) &&   // la borraccia entro la prima ora ha senso solo nelle uscite lunghe in bici
      !(/rpm/.test(c) && sport === 'run')) : []);                  // la cadenza in rpm è della bici
  const challenge = !tpl.test && cPool.length && r() < 0.8 ? cPool[Math.floor(r() * cPool.length)] : null;

  // extra forza/mobilità nei giorni facili
  let extra = null;
  if (P.sports.strength && level <= 2 && !dayLong) extra = EXTRAS[Math.floor(r() * EXTRAS.length)].id;

  const sportW = Object.fromEntries(cand.map(x => [x, sportWeight(x)]));
  return { date, tid: tpl.id, sport, level, dur, light, score: rd ? rd.score : null, reasons, challenge, extra, rest: false, dayLong, deload, step, at: hhmm(at), dark, dusk: !!sun && !dark && at + dur > sun.set + 10, sportW, theme: theme.id };
}

/**
 * Alternative alla seduta del giorno: fino a 3 sedute dello stesso livello (stesso stimolo, stesse regole di recupero),
 * con sport sensati per meteo e luce, preferendo cose che non fai da un po' e stimoli diversi tra loro.
 * seed cambia il gruppo proposto ("altre 3").
 */
function alternatives(state, date, plan, opts, seed) {
  opts = Object.assign({}, opts || {}); delete opts.forceTid; delete opts.picked; opts.reroll = 0;
  const P = profileFor(state, date), cfg = dayCfg(state, date);
  const dayLong = !!cfg.long && !opts.extra;
  const ref = propose(state, date, opts);
  if (!plan || plan.rest || ref.rest) return [];
  const W = ref.sportW || {}; const maxW = Math.max(0.0001, ...Object.values(W));
  const sports = opts.forceSport ? [opts.forceSport] : Object.keys(W).filter(x => W[x] >= maxW * 0.12 || x === plan.sport);
  const ctx = context(state, date, opts.assumeDone), thm = blockTheme(P, date);
  const r = rng(hash(date + '|alt|' + (seed || 0)));
  const shown = [];
  const collect = lv => {
    const c = [];
    sports.forEach(sp => T.forEach(t => {
      if (t.level !== lv || t.test || t.id === plan.tid || !templateOk(t, sp, P, dayLong)
        || !freshOk(t, { light: ref.light, yesterday: ctx.yesterday, dayLong, deload: ref.deload, extra: opts.extra, ci: (state.checkins || {})[date] })) return;
      if (t.dur[0] > (opts.forceDur || plan.dur + 10)) return;
      const last = ctx.lastUse[t.id];
      let w = (W[sp] || 0.05) / maxW * (last == null ? 1.3 : last <= 3 ? 0.08 : last <= 7 ? 0.3 : last <= 14 ? 0.7 : 1) * (thm.w[t.focus] || 1);
      if (sp === plan.sport) w *= 1.4;
      c.push({ t, sp, w, lv });
    }));
    return c;
  };
  const out = [];
  const take = (pool, n) => {
    while (out.length < n && pool.length) {
      const pick = pickWeighted(r, pool.map(x => [x, x.w]));
      out.push(pick);
      pool = pool.filter(x => x.t.id !== pick.t.id).map(x => Object.assign({}, x, { w: x.w * (x.t.focus === pick.t.focus ? 0.3 : 1) * (x.sp === pick.sp ? 0.7 : 1) }));
    }
  };
  // "altre 3": i gruppi già visti pesano poco, così escono prima le sedute non ancora mostrate
  const seen = [];
  for (let k = 0; k <= (seed || 0); k++) {
    out.length = 0;
    take(collect(plan.level).map(x => seen.includes(x.t.id) ? Object.assign({}, x, { w: x.w * 0.02 }) : x), 3);
    out.forEach(x => seen.push(x.t.id));
  }
  if (out.length < 3 && plan.level >= 2) take(collect(plan.level - 1), 3);
  return out.map(x => {
    const np = propose(state, date, Object.assign({}, opts, { forceSport: x.sp, forceTid: x.t.id, picked: true, forceDur: opts.forceDur || plan.dur }));
    np.easier = x.lv < plan.level;
    return np;
  }).filter(x => !x.rest && x.tid);
}

/* ------------------------------------------------------------------ */
/* Versione rulli di una seduta all'aperto                             */
/* ------------------------------------------------------------------ */
// sedute equivalenti sui rulli (stesso livello, stimolo simile): si sceglie quella che non fai da più tempo
const INDOOR_EQ = {
  explorer: ['end_steady', 'end_prog', 'end_cad'], hilly_long: ['end_steady', 'end_prog', 'end_cad'], free_ride: ['end_cad', 'end_prog', 'end_strides'],
  tempo_climbs: ['sfr', 'tempo_blocks', 'tempo_cad'], fartlek: ['ss_surges', 'tempo_blocks', 'tempo_cad'], long_finish: ['progressive', 'ss_long', 'tempo_blocks'],
  thr_climbs: ['threshold', 'thr_2x', 'thr_surge'], mtb_sector: ['thr_2x', 'threshold', 'thr_surge'],
  hill_hunt: ['vo2_3', 'v3030', 'vo2_long'], climb_reps: ['vo2_long', 'vo2_3', 'micro1515']
};
function indoorVersion(plan, profile, state) {
  const t = TEMPLATES[plan.tid];
  const cap = indoorCap(profile, state ? !!dayCfg(state, plan.date).long : !!plan.dayLong);
  let tid = null;
  if (t.sports.includes('indoor') && t.dur[0] <= cap) tid = t.id;
  else {
    const list = (INDOOR_EQ[t.id] || []).filter(x => TEMPLATES[x] && TEMPLATES[x].dur[0] <= cap);
    if (!list.length) return null;
    // la meno recente (mai fatta = la migliore); a parità, a rotazione secondo la data
    const lu = state ? context(state, plan.date).lastUse : {};
    const off = hash(plan.date + '|' + t.id) % list.length;
    const ord = list.map((x, i) => list[(i + off) % list.length]);
    tid = ord.reduce((best, x) => ((lu[x] == null ? 999 : lu[x]) > (lu[best] == null ? 999 : lu[best]) ? x : best), ord[0]);
  }
  const tpl = TEMPLATES[tid];
  return { tid, same: tid === t.id, name: tpl.name, dur: Math.max(tpl.dur[0], Math.min(plan.dur, cap)) };
}

/* ------------------------------------------------------------------ */
/* Costruzione e numeri della seduta                                   */
/* ------------------------------------------------------------------ */
// intensità (IF) stimata delle uscite "Decido io": camminata secondo il passo scelto, il resto secondo l'aria che tira
const FREE_IF_WALK = { stroll: 0.40, brisk: 0.47, hike: 0.55 }, FREE_IF = { 1: 0.55, 2: 0.65, 3: 0.75, 4: 0.85 };
function freeIF(plan) { return plan.sport === 'walk' ? FREE_IF_WALK[plan.freeFeel] || 0.47 : FREE_IF[plan.level] || 0.7; }
function build(plan, profile) {
  const t = TEMPLATES[plan.tid];
  const r = rng(hash(plan.date + '|' + plan.tid + '|' + plan.dur));
  const sections = t.build(plan.dur, plan.sport, r, plan).filter(s => s.steps.length && secLen(s) > 0);
  // "Decido io": il carico stimato segue l'intensità scelta, non la zona generica "a sensazione"
  if (plan.free) { const ifx = freeIF(plan); sections.forEach(s => s.steps.forEach(x => { x.ifx = ifx; })); }
  // se la seduta supera la durata (arrotondamenti), accorcia il defaticamento
  return sections;
}

function targetText(z, sport, P) {
  const Z = ZONES[z];
  const tgt = SPORTS[sport].target;
  if (z === 'MIX') return 'A sensazione';
  if (tgt === 'power') {
    if (z === 'Z7') return 'A tutta';
    return Math.round(P.ftp * Z.p[0] / 100) + '–' + Math.round(P.ftp * Z.p[1] / 100) + ' W';
  }
  if (tgt === 'hr') {
    if (z === 'Z6' || z === 'Z7') return 'RPE ' + Z.rpe;
    return Math.round(P.lthr * Z.hr[0] / 100) + '–' + Math.round(P.lthr * Z.hr[1] / 100) + ' bpm';
  }
  if (tgt === 'pace') {
    if (z === 'WALK') return 'Cammino';
    // corsa su percorsi collinari: niente passo (in salita e in discesa non vuol dire nulla), FC di soglia della corsa
    const lt = P.lthrRun || P.lthr;
    if (z === 'Z1' || z === 'Z2') return '< ' + Math.round(lt * Z.hr[1] / 100) + ' bpm';
    if (RUN_RPE[z]) return 'RPE ' + Z.rpe;              // ripetute brevi: la FC non fa in tempo a salire
    return Math.round(lt * Z.hr[0] / 100) + '–' + Math.round(lt * Z.hr[1] / 100) + ' bpm · RPE ' + Z.rpe;
  }
  return '';
}

function stats(sections, sport, P) {
  let sec = 0, tss = 0;
  sections.forEach(s => s.steps.forEach(x => {
    const Z = ZONES[x.z]; const t = x.d * s.rep; sec += t;
    const IF = x.ifx || Math.min(1.3, ((Z.p[0] + Z.p[1]) / 2) / 100) * (x.z === 'Z7' ? 0.8 : 1);
    tss += (t / 3600) * IF * IF * 100;
  }));
  return { min: Math.round(sec / 60), tss: Math.round(tss) };
}

// profilo per il grafico: [{d (s), lvl, z}]
function profileBars(sections) {
  const out = [];
  sections.forEach(s => { for (let i = 0; i < s.rep; i++) s.steps.forEach(x => out.push({ d: x.d, lvl: ZONES[x.z].lvl, z: x.z })); });
  return out;
}

/* ------------------------------------------------------------------ */
/* Formato Intervals.icu                                               */
/* ------------------------------------------------------------------ */
function icuDur(s) {
  s = Math.round(s);
  if (s < 60 || s % 60) return s + 's';          // es. 210s: formato sempre accettato
  const m = s / 60;
  return m >= 60 && m % 60 === 0 ? (m / 60) + 'h' : m + 'm';
}
function icuTarget(z, sport) {
  const Z = ZONES[z]; const tgt = SPORTS[sport].target;
  if (tgt === 'power') return Z.p[0] + '-' + Z.p[1] + '%';
  if (tgt === 'hr') return Z.hr[0] + '-' + Z.hr[1] + '% LTHR';
  // corsa: sempre FC (% LTHR della corsa su Intervals); ripetute brevi e "a sensazione" senza obiettivo, si va a RPE
  if (RUN_RPE[z] || z === 'MIX') return '';
  return Z.hr[0] + '-' + Z.hr[1] + '% LTHR';
}
const RUN_RPE = { Z5: 1, Z6: 1, Z7: 1 };
function cleanTxt(t) { return (t || '').replace(/[0-9%\-]/g, '').replace(/\s+/g, ' ').trim(); }

function toIcu(plan, sections, profile) {
  const lines = [];
  sections.forEach(s => {
    lines.push(s.rep > 1 ? cleanTxt(s.title) + ' ' + s.rep + 'x' : cleanTxt(s.title));
    s.steps.forEach(x => {
      let l = ('- ' + (x.txt ? cleanTxt(x.txt) + ' ' : '') + icuDur(x.d) + ' ' + (x.free && plan.sport === 'indoor' ? 'freeride' : icuTarget(x.z, plan.sport))).trimEnd();
      // cadenza: di base valore singolo (centro della fascia, arrotondato a 5); con profile.cadRange la fascia intera (prova)
      if (x.cad && SPORTS[plan.sport].target === 'power') l += ' ' + (profile && profile.cadRange ? x.cad[0] + '-' + x.cad[1] : Math.round((x.cad[0] + x.cad[1]) / 10) * 5) + 'rpm';
      lines.push(l);
    });
    lines.push('');
  });
  return lines.join('\n').trim();
}

function icuEvent(plan, profile) {
  const t = TEMPLATES[plan.tid];
  const sections = build(plan, profile);
  let desc = t.desc + (t.setup && t.setup[plan.sport] ? '\n\n' + t.setup[plan.sport].map(x => '• ' + x).join('\n') : '') + (plan.challenge ? '\n\nSfida: ' + plan.challenge : '') + '\n\n' + toIcu(plan, sections, profile);
  return {
    category: 'WORKOUT',
    start_date_local: plan.date + 'T00:00:00',
    type: SPORTS[plan.sport].icu,
    name: 'SMG · ' + t.name,
    description: desc,
    external_id: 'smg-' + plan.date,
    indoor: plan.sport === 'indoor'
  };
}

/* ------------------------------------------------------------------ */
/* Attività Intervals → livello                                        */
/* ------------------------------------------------------------------ */
function activitySport(type) {
  type = (type || '').toLowerCase();
  if (type.includes('virtual')) return 'indoor';
  if (type.includes('mountain') || type.includes('gravel')) return 'mtb';
  if (type.includes('walk') || type.includes('hike')) return 'walk';
  if (type.includes('run')) return 'run';
  if (type.includes('weight') || type.includes('workout') || type.includes('yoga')) return 'strength';
  if (type.includes('ride')) return 'road';
  return 'other';
}
function activityLevel(a, P) {
  const h = (a.moving_time || a.elapsed_time || 0) / 3600;
  let IF = a.icu_intensity != null && +a.icu_intensity > 0 ? +a.icu_intensity : null;
  if (IF != null && IF > 3) IF = IF / 100;
  // corsa con la FC: l'intensità di Intervals può venire dalla potenza stimata dal Fenix o da soglie di corsa vecchie,
  // quindi conta la FC (sotto, rispetto alla soglia della corsa); carico e zone cardio restano
  const runHr = activitySport(a.type) === 'run' && a.average_heartrate > 0 && h >= 0.33;
  if (runHr) IF = null;
  // senza potenza: intensità stimata dal carico (che Intervals calcola dalla FC): carico/ora = 100 × IF²
  if (IF == null && !runHr && a.icu_training_load && h > 0.15) IF = Math.sqrt(a.icu_training_load / h / 100);
  let lvl = IF == null ? 2 : IF >= 0.9 ? 4 : IF >= 0.8 ? 3 : IF >= 0.6 ? 2 : 1;
  // tempo nelle zone cardio alte (zone Intervals: 4 = soglia, 5+ = sopra soglia)
  const z = a.icu_hr_zone_times;
  if (Array.isArray(z) && z.length >= 5) {
    const z4 = +z[3] || 0, z5 = z.slice(4).reduce((x, y) => x + (+y || 0), 0);
    if (z5 >= 360 || z4 + z5 >= 1200) lvl = Math.max(lvl, 4); else if (z4 + z5 >= 600) lvl = Math.max(lvl, 3);
  }
  // uscite lunghissime: anche a intensità bassa pesano sul recupero (carico Intervals)
  const ld = +(a.icu_training_load || 0) * (runHr ? 0.8 : 1);   // corsa: carico di Intervals probabilmente gonfiato, si sconta
  if (ld >= 140) lvl = Math.max(lvl, 4); else if (ld >= 100) lvl = Math.max(lvl, 3);
  const lt = P && (activitySport(a.type) === 'run' ? (P.lthrRun || P.lthr) : P.lthr);   // soglia della corsa per le corse, della bici per il resto
  if (a.average_heartrate && lt && h >= 0.33) {
    const r = a.average_heartrate / lt;
    if (r >= 0.92) lvl = Math.max(lvl, 4); else if (r >= 0.87) lvl = Math.max(lvl, 3);
  }
  return lvl;
}

root.SMG = {
  ymd, parse, addDays, dow, monday, diffDays, hash, rng,
  SPORTS, ZONES, LEVELS, TEMPLATES, EXTRAS,
  defaultProfile, profileFor, indoorCap, blockTheme, THEMES, TR_W, GREEN, readiness, propose, alternatives, FOCUS_INFO, indoorVersion, build, stats, profileBars, targetText,
  toIcu, icuEvent, isKey, activitySport, activityLevel, matchesPlan, dayInfo, rpeNorm, isDeload, context, hrvStatus, blockWeek, feedback, nextDeload, dayCfg, nextTest, startMin, daylight, slotWx, DEF_AT
};
})(typeof window !== 'undefined' ? window : globalThis);
