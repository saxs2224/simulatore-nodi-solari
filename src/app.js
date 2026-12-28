import Module from './manifold.js';
import { Geo } from './geo.js';
import { energy, exam, minPanel, DAYS, sunAt, facing, dayOf, FACE } from './energy.js';
import { wind } from './wind.js';
import { tt, nn, getLang, putLang, PAGE } from './lang.js';

const calm = matchMedia('(prefers-reduced-motion:reduce)');
const $ = id => document.getElementById(id), T = window.THREE;
const nf = (x, d = 0) => x.toLocaleString(tt('it-IT', 'en-GB'), { maximumFractionDigits: d, minimumFractionDigits: 0 });

// Ingombri in mm: w larghezza, h altezza, t spessore. I valori sono stime da confermare col calibro.
const BAT = { b18: [nn('18650 con portapila', '18650 with holder'), 22, 82, 21, 3000], b21: [nn('21700 con portapila', '21700 with holder'), 26, 90, 25, 5000], lipo: [nn('LiPo piatta', 'Flat LiPo'), 50, 70, 10, 5000] };
// Schede: chiave: [nome, w, h, t, mA, chip, misura, watt]. chip decide consigli e punte di corrente.
// misura: 0 da scheda tecnica o disegno del produttore, 1 stimata o da catalogo, 2 non trovata (numeri solo di partenza).
// w, h, t hanno già un po' di margine per connettori e presa USB.
const m = (name, w, h, t, mA, chip, how = 0, watt = 0) => [name, Math.ceil(w + 1), Math.ceil(h + 1.5), Math.ceil(t + 3), mA, chip, how, watt];
const BOARD = {
  promicro: ['Pro Micro nRF52840 + HT-RA62', 24, 55, 15, 10, 'nrf', 1, 0], rak: [nn('RAK4631 su base RAK19007', 'RAK4631 on RAK19007 base'), 32, 62, 16, 10, 'nrf', 0, 0],
  t114: ['Heltec T114', 24, 52, 14, 10, 'nrf', 0, 0], v3: ['Heltec V3 (ESP32)', 27, 53, 14, 70, 'esp', 0, 0], tbeam: [nn('T-Beam (ESP32 e GPS)', 'T-Beam (ESP32 and GPS)'), 35, 102, 24, 80, 'esp', 0, 0],
  v4: ['Heltec V4', 25.4, 51.7, 10.7, 70, 'esp', 0, 1], v4r8: ['Heltec V4 R8', 25.4, 51.7, 10.7, 70, 'esp', 1, 1], wsl3: ['Heltec Wireless Stick Lite V3', 22.6, 58.1, 8.2, 70, 'esp'], wtr: ['Heltec Wireless Tracker V1.1', 28.1, 65.5, 13.5, 90, 'esp'], wtr2: ['Heltec Wireless Tracker V2', 25.4, 53, 9.4, 90, 'esp', 0, 1],
  paper: ['Heltec Wireless Paper', 30, 72, 10, 70, 'esp', 1], t096: ['Heltec Mesh Node T096', 25.4, 52, 10.3, 10, 'nrf', 0, 1], e213: ['Heltec Vision Master E213', 30.4, 66.8, 10, 70, 'esp'], e290: ['Heltec Vision Master E290', 36.6, 88, 12, 70, 'esp'], t190: ['Heltec Vision Master T190', 25.4, 60, 10.2, 70, 'esp'],
  rc32: ['Heltec RC32', 23.8, 40.1, 12.5, 70, 'esp'], rcc6: ['Heltec RCC6', 23.8, 40.1, 12.5, 60, 'esp'], rc52: ['Heltec RC52', 23.8, 40.1, 12.5, 10, 'nrf'], ht62: [nn('Heltec HT62 (solo modulo)', 'Heltec HT62 (bare module)'), 17.8, 17.8, 2.8, 60, 'esp'],
  tsup: ['LILYGO T-Beam Supreme', 33, 114, 28, 90, 'esp'], t1w: ['LILYGO T-Beam 1W', 46, 116.6, 20, 90, 'esp', 0, 1], t3v21: ['LILYGO T-LoRa V2.1-1.6 (T3)', 30, 64.5, 11, 80, 'esp'], t3s3: ['LILYGO T3-S3', 30, 64.5, 11, 70, 'esp', 1], t3s3e: ['LILYGO T3-S3 E-Ink', 30, 66, 13, 70, 'esp', 1], tc6: ['LILYGO T-LoRa C6', 29, 33, 6, 60, 'esp', 1], elite: ['LILYGO T-Echo Lite', 30, 50, 8, 10, 'nrf', 1],
  rakm: [nn('RAK4631 su base mini RAK19003', 'RAK4631 on RAK19003 mini base'), 30, 37, 13, 10, 'nrf'], rak3312: [nn('RAK3312 su base RAK19007', 'RAK3312 on RAK19007 base'), 30, 60, 13, 70, 'esp'], rak11200: [nn('RAK11200 su base RAK19007', 'RAK11200 on RAK19007 base'), 30, 60, 13, 80, 'esp'], rak11310: [nn('RAK11310 su base RAK19007', 'RAK11310 on RAK19007 base'), 30, 60, 13, 30, 'rp'], rak3401: [nn('RAK3401 1W su base RAK19007', 'RAK3401 1W on RAK19007 base'), 30, 60, 17, 10, 'nrf', 1, 1],
  xs3: ['Seeed XIAO ESP32-S3 + Wio-SX1262', 17.8, 21, 15, 70, 'esp', 1], xnrf: ['Seeed XIAO nRF52840 + Wio-SX1262', 17.8, 21, 15, 10, 'nrf', 1], wl1: ['Seeed Wio Tracker L1', 48, 52, 12, 12, 'nrf', 1], wl1e: ['Seeed Wio Tracker L1 E-Ink', 50, 66, 16, 12, 'nrf', 1], wm1110: ['Seeed Wio Tracker 1110', 35, 85, 14, 12, 'nrf', 2],
  pico: [nn('Raspberry Pi Pico + modulo SX1262', 'Raspberry Pi Pico + SX1262 module'), 21, 51, 20, 30, 'rp', 1], picow: [nn('Raspberry Pi Pico W + modulo SX1262', 'Raspberry Pi Pico W + SX1262 module'), 21, 51, 20, 40, 'rp', 1], wsrp: ['Waveshare RP2040-LoRa', 21, 41, 8, 30, 'rp', 1], eora: ['EBYTE EoRa-S3', 27, 64, 12, 70, 'esp', 1], c6l: ['M5Stack Unit C6L', 24, 62, 8, 60, 'esp', 1], muzi: ['muzi BASE', 32, 42, 10, 10, 'nrf', 1],
  meteor: ['NomadStar Meteor Pro', 35, 70, 14, 10, 'nrf', 2], w10: ['Meshnology W10', 30, 65, 14, 70, 'esp', 2], diy1: [nn('DIY V1 (ESP32)', 'DIY V1 (ESP32)'), 50, 80, 20, 80, 'esp', 2], hydra: ['Hydra (ESP32)', 45, 65, 20, 80, 'esp', 2], mia: [nn('Altra scheda, misure mie', 'Another board, my own sizes'), 30, 60, 15, 70, 'mia', 2] };
for (const k of Object.keys(BOARD).slice(5)) BOARD[k] = m(...BOARD[k]); // le prime cinque hanno già il margine
const MAKER = [['Heltec', 't114 v3 v4 v4r8 wsl3 wtr wtr2 paper t096 e213 e290 t190 rc32 rcc6 rc52 ht62'], ['LILYGO', 'tbeam tsup t1w t3v21 t3s3 t3s3e tc6 elite'], ['RAK WisBlock', 'rak rakm rak3312 rak11200 rak11310 rak3401'], ['Seeed', 'xs3 xnrf wl1 wl1e wm1110'],
  [nn('Altre marche', 'Other brands'), 'wsrp eora c6l muzi meteor w10'], [nn('Fai da te', 'DIY'), 'promicro pico picow diy1 hydra mia']].map(([n, l]) => [n, l.split(' ')]);
let pick = 'promicro'; // scheda scelta nel menù
const mounted = () => Object.keys(BOARD).filter(k => S.boards[k] > 0), heavy = k => ['esp', 'rp'].includes(BOARD[k][5]);
const OPT = { bed: [nn('Piatto stampante (mm)', 'Printer bed (mm)'), 180, 120, 400, 10], nozzle: [nn('Ugello (mm)', 'Nozzle (mm)'), 0.4, 0.2, 0.8, 0.1], lines: [nn('Gioco per lato (ugelli, al massimo 0,5 mm)', 'Play per side (nozzle widths, 0.5 mm at most)'), 1, 0.5, 1.5, 0.5],
  gap: [nn('Gioco piastra interna per lato (mm)', 'Inner plate play per side (mm)'), 5, 1, 10, 0.5], bolt: [nn('Bulloni attacchi (mm)', 'Mount bolts (mm)'), 5, 4, 6, 1], tie: [nn('Passaggio fascetta (mm)', 'Strap slot (mm)'), 14, 8, 14, 1], pole: [nn('Diametro palo (mm)', 'Pole diameter (mm)'), 40, 15, 80, 1], cord: [nn('Cordino guarnizione (mm)', 'Gasket cord (mm)'), 3, 2.5, 3.2, 0.1], insert: [nn('Foro inserti M3 (mm)', 'M3 insert hole (mm)'), 4, 2.5, 4.6, 0.1], tap: [nn('Foro viti nella plastica (mm)', 'Screw hole in plastic (mm)'), 2.5, 2.2, 2.8, 0.1],
  gland: [nn('Foro pressacavo (mm)', 'Cable gland hole (mm)'), 12.6, 8, 16, 0.1], vent: [nn('Foro sfiato (mm)', 'Vent hole (mm)'), 12.2, 6, 16, 0.1], sma: [nn('Fori antenne (mm)', 'Antenna holes (mm)'), 6.5, 6, 12, 0.1] };
const NUT = { 4: [7, 5], 5: [8, 5], 6: [10, 6] };

const fresh = () => ({ src: 'sun', vent: false, iron: true, bt: 'b18', bn: 3, boards: { ...Object.fromEntries(Object.keys(BOARD).map(k => [k, 0])), promicro: 2 }, chg: 1, gps: false, ble: false, gpsD: 6.5, bleD: 6.5,
  size: Object.fromEntries([...Object.entries(BAT), ...Object.entries(BOARD), ['chg', ['', 25, 45, 10, 0]]].map(([k, v]) => [k, v.slice(1, 5)])),
  opt: Object.fromEntries(Object.entries(OPT).map(([k, v]) => [k, v[1]])), tab: 'modello', eview: 'alto', manual: false, tilt: 60, face: 'sud', month: 11, v: 120, dir: 'front', ant: 'stilo', antL: 20, antD: 10, sup: false, at: 59, ties: 'inox', mat: 'petg',
  panel: 3, zone: 0, shade: 0, chmA: 1000 });
const KEY = 'nodi-solari-1';
const merge = d => { const f = fresh(); return d && d.size ? { ...f, ...d, boards: { ...f.boards, ...d.boards }, size: { ...f.size, ...d.size }, opt: { ...f.opt, ...d.opt } } : f; };
let S = fresh(), past = [], G = null, out = null;
const ext = () => S.src === 'usb'; // corrente da fuori: niente batteria, pannello e caricatore
const hasVent = () => !ext() || S.vent;
const nBoards = () => Object.values(S.boards).reduce((a, b) => a + b, 0);

function change(f) {
  past.push(JSON.stringify(S)); if (past.length > 50) past.shift();
  f(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  draw();
}

// ---- comandi
function rows() {
  const step = (id, n, min, max, name) => `<div class="step"><button data-step="${id}" data-d="-1" aria-label="${tt('Togli', 'Remove')} ${name}" ${n <= min ? 'disabled' : ''}>−</button><output>${n}</output><button data-step="${id}" data-d="1" aria-label="${tt('Aggiungi', 'Add')} ${name}" ${n >= max ? 'disabled' : ''}>+</button></div>`;
  const nb = nBoards(), foc = document.activeElement?.dataset;
  const was = foc?.step ? `[data-step="${foc.step}"][data-d="${foc.d}"]` : foc?.hole || foc?.src || foc?.own || ['bmod', 'badd'].includes(document.activeElement?.id) ? '#' + document.activeElement.id : null;
  $('rows').innerHTML = `<div class="row" style="grid-template-columns:1fr;border-top:0;padding-top:0"><div><b>${tt('Da dove prende corrente', 'Where the power comes from')}</b><small>${ext() ? tt('solo la scheda, senza batteria, con un alimentatore da 5 V', 'board only, no battery, with a 5 V power supply') : tt('il pannello carica la batteria', 'the panel charges the battery')}</small></div><div class="yes" style="flex-wrap:wrap">${[['sun', tt('Pannello e batteria', 'Panel and battery')], ['usb', tt('Corrente di casa', 'House power')]].map(([v, t]) => `<button id="src-${v}" data-src="${v}" aria-pressed="${S.src === v}">${t}</button>`).join('')}</div></div>`
    + (ext() ? '' : `<div class="row"><label>${tt('Batterie, tutte uguali e in parallelo', 'Batteries, all the same and in parallel')}<select id="bt">${Object.entries(BAT).map(([k, v]) => `<option value="${k}" ${k === S.bt ? 'selected' : ''}>${v[0]}, ${nf(S.size[k][3])} mAh</option>`).join('')}</select></label>${step('bn', S.bn, 1, 12, tt('batteria', 'battery'))}</div>`)
    + mounted().map(k => { const v = BOARD[k], how = k === 'mia' ? tt('metti le tue misure', 'enter your own sizes') : [null, tt('misura stimata, controllala', 'estimated size, check it'), tt('misura non trovata, mettila tu', 'size not found, enter yours')][v[6]]; return `<div class="row"><div><b>${v[0]}</b><small>${tt('circa', 'about')} ${nf(S.size[k][3])} mA${how ? ', ' + how : ''}</small></div>${step(k, S.boards[k], nb === 1 && S.boards[k] === 1 ? 1 : 0, nb >= 4 ? S.boards[k] : 4, v[0])}${v[6] === 2 ? `<div style="grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${[[tt('Largh. (mm)', 'Width (mm)'), 10, 90], [tt('Altezza (mm)', 'Height (mm)'), 15, 130], [tt('Spess. (mm)', 'Thick. (mm)'), 4, 45]].map(([l, a, b], i) => `<label>${l}<input id="own-${k}-${i}" data-own="${k}.${i}" type="number" min="${a}" max="${b}" step="any" value="${S.size[k][i]}"></label>`).join('')}</div>` : ''}</div>`; }).join('')
    + `<div class="row"><label>${tt('Aggiungi una scheda Meshtastic', 'Add a Meshtastic board')}<select id="bmod">${MAKER.map(([n, l]) => `<optgroup label="${n}">${l.map(k => `<option value="${k}" ${k === pick ? 'selected' : ''}>${BOARD[k][0]}${k === 'mia' ? '' : BOARD[k][6] === 2 ? tt(' (misura da mettere)', ' (size to be entered)') : ` (${nf(BOARD[k][1])} × ${nf(BOARD[k][2])} mm)`}</option>`).join('')}</optgroup>`).join('')}</select></label><button id="badd" class="main" style="align-self:end" ${nb >= 4 ? 'disabled' : ''}>${tt('Aggiungi', 'Add')}</button>${nb >= 4 ? `<small style="grid-column:1/-1">${tt('Sei a 4 schede, il massimo: togline una per aggiungerne un’altra.', 'You have 4 boards, the maximum: remove one to add another.')}</small>` : ''}</div>`
    + (ext() ? '' : `<div class="row"><div><b>${tt('Caricatore solare', 'Solar charger')}</b><small>${tt('con sensore di temperatura', 'with temperature sensor')}</small></div>${step('chg', S.chg, 0, 2, tt('caricatore', 'charger'))}</div>`)
    + [['gps', tt('Foro GPS', 'GPS hole'), tt('sopra, verso il cielo', 'on top, facing the sky')], ['ble', tt('Foro Bluetooth', 'Bluetooth hole'), tt('sotto, al riparo dalla pioggia', 'underneath, out of the rain')], ...(ext() ? [['vent', tt('Foro sfiato', 'Vent hole'), tt('sotto, contro la condensa', 'underneath, against condensation')]] : [])].map(([k, name, where]) => `<div class="row"><div><b>${name}</b><small>${where}</small></div><div class="yes">${[[false, 'No'], [true, tt('Sì', 'Yes')]].map(([v, t]) => `<button id="${k}-${v ? 1 : 0}" data-hole="${k}" aria-pressed="${S[k] === v}" aria-label="${name}: ${t}">${t}</button>`).join('')}</div>${S[k] && k !== 'vent' ? `<label style="grid-column:1/-1">${tt('Diametro del foro (mm)', 'Hole diameter (mm)')}<input id="${k}D" data-dia="${k}D" type="number" min="4" max="12" step="0.1" value="${S[k + 'D']}"></label>` : ''}</div>`).join('');
  if (was) { const el = document.querySelector(was); (el && !el.disabled ? el : foc?.step in BOARD && !el || was === '#badd' ? $('bmod') : el)?.focus(); }
  $('undo').disabled = !past.length;
}
$('rows').addEventListener('click', e => { const c = e.target.closest('[data-src]'); if (c) { if (S.src !== c.dataset.src) change(() => S.src = c.dataset.src); return; }
  const h = e.target.closest('[data-hole]'); if (h) { const v = h.id.endsWith('1'); if (S[h.dataset.hole] !== v) change(() => S[h.dataset.hole] = v); return; }
  if (e.target.id === 'badd') { if (nBoards() >= 4) return; change(() => S.boards[pick]++); if (BOARD[pick][6] === 2) { $(`own-${pick}-0`).focus(); $(`own-${pick}-0`).select(); } return; }
  const b = e.target.closest('[data-step]'); if (!b) return; const k = b.dataset.step, d = +b.dataset.d;
  change(() => { if (k in S) S[k] += d; else S.boards[k] += d; }); });
$('rows').addEventListener('change', e => { if (e.target.id === 'bmod') pick = e.target.value; if (e.target.id === 'bt') change(() => S.bt = e.target.value); const own = e.target.dataset.own; if (own) { const [k, i] = own.split('.'), v = parseFloat(e.target.value), t = e.target; setTimeout(() => { change(() => { if (isFinite(v)) S.size[k][i] = Math.min(+t.max, Math.max(+t.min, v)); }); forms(); const on = document.activeElement; if (on?.dataset.own) on.select(); }); return; } const d = e.target.dataset.dia; if (d) { const v = parseFloat(e.target.value); change(() => { if (isFinite(v)) S[d] = Math.min(12, Math.max(4, v)); }); } });
$('undo').onclick = () => { if (!past.length) return; S = { ...JSON.parse(past.pop()), tab: S.tab }; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} forms(); draw(); };
$('reset').onclick = () => { change(() => S = fresh()); forms(); };

// I campi numerici accettano solo valori nei limiti; quelli fuori vengono riportati al limite
function num(el, set) { el.addEventListener('change', () => { let v = parseFloat(el.value); if (!isFinite(v)) { forms(); return; } v = Math.min(+el.max, Math.max(+el.min, v)); el.value = v; change(() => set(v)); }); }
function forms() {
  for (const k of ['panel', 'zone', 'shade', 'chmA']) $(k).value = S[k];
  for (const el of document.querySelectorAll('[data-size]')) { const [k, i] = el.dataset.size.split('.'); el.value = S.size[k][i]; }
  for (const k in OPT) $('o-' + k).value = S.opt[k];
  windForms();
}
function words() {
  const group = (k, name, last) => `<fieldset data-part="${k}"><legend>${name}</legend>${[[tt('Larghezza', 'Width'), 10, 90], [tt('Altezza', 'Height'), 15, 130], [tt('Spessore', 'Thickness'), 4, 45], ...(last ? [[last, 1, 30000]] : [])].map(([l, a, b], i) => `<label>${l}${i < 3 ? ' (mm)' : ''}<input id="s-${k}-${i}" data-size="${k}.${i}" type="number" min="${a}" max="${b}" step="any"></label>`).join('')}</fieldset>`;
  $('sizes').innerHTML = `<small>${tt('Le misure delle schede comprendono già qualche millimetro per connettori e presa USB. Se hai la scheda in mano, misurala e correggi qui.', 'Board sizes already include a few millimetres for connectors and the USB socket. If you have the board at hand, measure it and correct it here.')}</small>` + Object.entries(BAT).map(([k, v]) => group(k, v[0], tt('Capacità (mAh)', 'Capacity (mAh)'))).join('') + Object.entries(BOARD).map(([k, v]) => group(k, v[0], tt('Consumo (mA)', 'Current draw (mA)'))).join('') + group('chg', tt('Caricatore solare', 'Solar charger'));
  $('opts').innerHTML = Object.entries(OPT).filter(([k]) => k !== 'pole').map(([k, v]) => `<label>${v[0]}<input id="o-${k}" type="number" min="${v[2]}" max="${v[3]}" step="${v[4]}"></label>`).join('');
  for (const el of document.querySelectorAll('[data-size]')) { const [k, i] = el.dataset.size.split('.'); num(el, v => S.size[k][i] = v); }
  for (const k in OPT) if (k !== 'pole') num($('o-' + k), v => S.opt[k] = k === 'bolt' ? Math.round(v) : v);
  $('face').innerHTML = Object.keys(FACE).sort((a, b) => 'sud est ovest nord'.indexOf(a) - 'sud est ovest nord'.indexOf(b)).map(f => `<button id="face-${f}">${cap1(String(FN[f]))}<small></small></button>`).join('');
  for (const f in FACE) $('face-' + f).onclick = () => { if (f !== S.face) change(() => S.face = f); };
  $('from').innerHTML = Object.entries(SIDE).map(([d, n]) => `<button id="from-${d}">${n[0]}<small></small></button>`).join('');
  for (const d in SIDE) $('from-' + d).onclick = () => { if (d !== S.dir) change(() => S.dir = d); };
  $('ant').innerHTML = Object.entries(ANT).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
  for (const k in NAMES) $('dl-' + k).innerHTML = `${NAMES[k][0]} (STL)<small>${NAMES[k][2]}</small>`;
}
function build() {
  words(); num($('o-pole'), v => S.opt.pole = v);
  for (const k of ['panel', 'shade', 'chmA']) num($(k), v => S[k] = v);
  windControls(); solarControls(); $('zone').onchange = e => change(() => S.zone = +e.target.value);
}

// Con il saldatore: inserti a caldo. Senza: dadi per il coperchio e viti che fanno il filetto nella piastra
function irons() {
  const foc = document.activeElement?.id; $('o-insert').closest('label').hidden = !S.iron; $('o-tap').closest('label').hidden = S.iron;
  $('iron').innerHTML = `<div><b>${tt('Ho il saldatore', 'I have a soldering iron')}</b><small>${S.iron ? tt('inserti M3 a caldo nella plastica', 'M3 heat-set inserts in the plastic') : tt('dadi M3 per il coperchio, per la piastra viti dirette nella plastica', 'M3 nuts for the lid, screws straight into the plastic for the plate')}</small></div><div class="yes">${[[false, 'No'], [true, tt('Sì', 'Yes')]].map(([v, t]) => `<button id="iron-${v ? 1 : 0}" aria-pressed="${S.iron === v}" aria-label="${tt('Ho il saldatore', 'I have a soldering iron')}: ${t}">${t}</button>`).join('')}</div>`;
  for (const v of [false, true]) $('iron-' + (v ? 1 : 0)).onclick = () => { if (S.iron !== v) { st = 0; pr = rest = 0; change(() => S.iron = v); } };
  if (foc?.startsWith('iron-')) $(foc).focus();
}
// Nelle misure restano solo i pezzi di questo nodo
const used = k => k === 'chg' ? !ext() && S.chg > 0 : k in BAT ? !ext() && k === S.bt : S.boards[k] > 0;
function onlyUsed() { for (const f of document.querySelectorAll('[data-part]')) f.hidden = !used(f.dataset.part); }

// ---- energia
let soc = [];
function power() {
  $('t-energia').hidden = ext(); if (ext()) return; // con la corrente di casa non c'è niente da simulare
  const load = Object.entries(S.boards).reduce((a, [k, n]) => a + n * S.size[k][3], 0);
  const p = { n: S.bn, mAh: S.size[S.bt][3], load, panel: S.panel, zone: S.zone, shade: S.shade, chmA: S.chmA, tilt: S.tilt, face: S.face }, e = energy(p), need = minPanel(p);
  const light = mounted().filter(heavy).reduce((a, k) => a - S.boards[k] * Math.max(0, S.size[k][3] - S.size.t114[3]), load);
  judge(p, exam(p, light), need);
  soc = e.soc; chart(); solar(p, e);
}
// Corrente di casa a 5 V. Punte per scheda stimate: 200 mA con nRF52840 e RP2040, 500 mA con ESP32, 1 A con le radio potenti.
// reach: metri di cavo da 0,5 mm² che perdono al massimo 0,4 V durante la punta
function supply() {
  const peak = Object.entries(S.boards).reduce((a, [k, n]) => a + n * Math.max(S.size[k][3] * 2, !BOARD[k] || BOARD[k][7] ? 1000 : ['esp', 'mia'].includes(BOARD[k][5]) ? 500 : 200), 0) / 1000;
  return { amp: [1, 2, 3].find(a => peak * 1.5 <= a) || Math.ceil(peak * 1.5), reach: Math.max(1, Math.floor(.4 * .5 / (2 * peak * .0178))) };
}
// Il simulatore decide da solo e dice perché; i consigli si applicano con un tocco
function judge(p, x, need) {
  const e = x.now, name = f => tt('a ' + FN[f], 'facing ' + FN[f]), one = d => Math.round(d) === 1, days = d => d < 1 ? tt('meno di 1 giorno', 'less than 1 day') : tt('circa ', 'about ') + nf(d) + (one(d) ? tt(' giorno', ' day') : tt(' giorni', ' days')), bats = n => n === 1 ? tt('1 batteria', '1 battery') : n + tt(' batterie', ' batteries');
  if (p.chmA > p.n * p.mAh / 2 && x.state === 'ok') x.state = 'poco', x.fast = true;
  $('judge').className = x.state; $('verdict').textContent = { ok: tt('Va bene', 'It works'), poco: tt('Va bene, ma con poco margine', 'It works, but with little margin'), no: tt('Così non va bene', 'This won’t work') }[x.state];
  $('why').textContent = { ok: tt('Il nodo resta acceso tutto l’anno, anche in un anno con il 30% di sole in meno.', 'The node stays on all year, even in a year with 30% less sun.'), poco: x.fast ? tt('L’energia basta, ma la corrente di carica è troppo alta per queste batterie: abbassala.', 'There is enough energy, but the charging current is too high for these batteries: lower it.') : tt('In un anno normale resta acceso, ma con il 30% di sole in meno si spegnerebbe.', 'It stays on in a normal year, but with 30% less sun it would shut down.'), no: tt(`Nell’anno di prova il nodo resta spento ${days(e.off)}.`, `In the test year the node is off for ${days(e.off)}.`) }[x.state];
  const row = (ok, t, d) => `<li class="${ok ? 'si' : 'no'}"><b>${t}</b><span>${d}</span></li>`, aut = e.days < 1 ? nf(e.days * 24) + tt(' ore', ' hours') : nf(e.days, e.days < 10 ? 1 : 0) + tt(' giorni', ' days');
  $('checks').innerHTML = row(e.off === 0, tt('Acceso tutto l’anno', 'On all year'), e.off === 0 ? tt('sì', 'yes') : tt('no, spento ', 'no, off for ') + days(e.off)) + row(x.low >= .3, tt('Batteria nel giorno peggiore', 'Battery on the worst day'), nf(x.low * 100) + tt('%, a ', '%, in ') + MONTHS[x.month])
    + row(e.days >= 5, tt('Autonomia senza sole', 'Run time without sun'), aut) + row(x.loss <= .1, tt('Direzione del pannello', 'Panel direction'), `${name(p.face)}, ${nf(p.tilt)}°: ` + (x.loss <= .03 ? tt('ottima', 'excellent') : tt(`in inverno perdi il ${nf(x.loss * 100)}%`, `you lose ${nf(x.loss * 100)}% in winter`)))
    + row(need && p.panel >= need, tt('Potenza del pannello', 'Panel power'), need ? tt(`${nf(p.panel, 1)} W, il minimo è ${nf(need, 1)} W`, `${nf(p.panel, 1)} W, the minimum is ${nf(need, 1)} W`) : tt(`${nf(p.panel, 1)} W: qui non basta nemmeno 100 W`, `${nf(p.panel, 1)} W: not even 100 W is enough here`));
  const fast = p.chmA > p.n * p.mAh / 2; if (fast) $('checks').innerHTML += row(false, tt('Corrente di carica', 'Charging current'), tt(`troppo alta per ${bats(p.n)}: al massimo ${nf(p.n * p.mAh / 2)} mA`, `too high for ${bats(p.n)}: ${nf(p.n * p.mAh / 2)} mA at most`));
  const say = f => [f.swap && (mounted().some(k => BOARD[k][5] === 'rp') ? tt('sostituisci le schede ESP32 e RP2040 con schede nRF52840', 'replace the ESP32 and RP2040 boards with nRF52840 boards') : tt('sostituisci le schede ESP32 con schede nRF52840', 'replace the ESP32 boards with nRF52840 boards')), f.face && tt(`gira il pannello a ${f.face} e inclinalo di ${f.tilt}°`, `turn the panel to face ${FN[f.face]} and tilt it ${f.tilt}°`), f.panel && f.panel !== p.panel && tt(`usa un pannello da ${nf(f.panel)} W`, `use a ${nf(f.panel)} W panel`), f.bn && f.bn !== p.n && tt(`metti ${bats(f.bn)}`, `fit ${bats(f.bn)}`), f.chmA && f.chmA !== p.chmA && tt(`usa un caricatore da ${nf(f.chmA)} mA`, `use a ${nf(f.chmA)} mA charger`)].filter(Boolean).join(', ');
  const box = $('fixes'); box.hidden = x.state === 'ok' || !!x.fast; if (box.hidden) return;
  box.innerHTML = `<h3>${x.fixes.length > 1 ? tt('Basta una di queste modifiche', 'Any one of these changes is enough') : x.fixes.length ? tt('Per sistemarlo', 'To fix it') : tt('Non basta cambiare pannello o batterie', 'Changing the panel or batteries is not enough')}</h3>` + (x.fixes.length ? x.fixes.map((f, i) => `<div><span>${cap1(say(f))}</span><button class="main" id="fix-${i}">${tt('Applica', 'Apply')}</button></div>`).join('') : `<p>${tt('Usa meno schede o schede che consumano meno, come quelle nRF52840.', 'Use fewer boards, or boards that draw less, such as the nRF52840 ones.')}</p>`);
  x.fixes.forEach((f, i) => $('fix-' + i).onclick = () => { change(() => { for (const k in f) if (k !== 'swap') S[k] = f[k]; if (f.swap) for (const k of mounted().filter(heavy)) { S.boards.t114 += S.boards[k]; S.boards[k] = 0; } }); forms(); });
}

// Modellino: pannello, sole, batteria e schede in un giorno medio del mese scelto
const EN_M = 'January February March April May June July August September October November December'.split(' ');
const MONTHS = 'gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ').map((m, i) => nn(m, EN_M[i]));
const FN = { sud: nn('sud', 'south'), est: nn('est', 'east'), ovest: nn('ovest', 'west'), nord: nn('nord', 'north') };
let E0 = null, clock = 10, playing = true;
function solar(p, e) {
  const from = MONTHS.slice(0, S.month).reduce((a, _, i) => a + DAYS[i], 0), days = e.soc.slice(from, from + DAYS[S.month]), day = dayOf(p, S.month);
  E0 = { p, day, use: e.use, cap: e.cap };
  // Solo cambiando mese si riparte dalla carica tipica di quel mese; per il resto la batteria continua da dov'era
  if (shownMonth !== S.month) { const avg = days.reduce((a, b) => a + b, 0) / days.length; night = { lev: avg, on: avg > .05 }; dayN = 1; shownMonth = S.month; }
  let peak = 0; for (let h = 0; h < 24; h += .25) peak = Math.max(peak, day.watt(h)); E0.peak = peak;
  for (const f in FACE) { const b = $('face-' + f); b.setAttribute('aria-pressed', f === S.face); b.querySelector('small').textContent = nf(dayOf({ ...p, face: f }, S.month).wh, 1) + tt(' Wh al giorno', ' Wh a day'); }
  const hrs = Array.from({ length: 24 }, (_, i) => [0, 1, 2, 3].reduce((a, q) => a + day.watt(i + q / 4), 0) / 4), mx = Math.max(...hrs) || 1; $('bars').innerHTML = hrs.map(x => `<i style="height:${Math.max(3, x / mx * 100)}%"></i>`).join('');
  for (const v of ['alto', 'lato']) $('ev-' + v).setAttribute('aria-pressed', S.eview === v);
  $('tilt-now').textContent = nf(S.tilt) + '°'; $('month-now').textContent = MONTHS[S.month];
  $('e-figs').innerHTML = [[nf(day.wh, 1) + '\u00a0Wh', tt('raccolti in un giorno medio', 'collected on an average day')], [nf(e.use, 1) + '\u00a0Wh', tt('consumati al giorno', 'used per day')], [nf(peak, 1) + '\u00a0W', tt('punta massima', 'highest peak')]].map(([a, b]) => `<div><strong>${a}</strong><span>${b}</span></div>`).join('');
  const ok = day.wh >= e.use; $('e-tip').textContent = ok ? tt(`In un giorno medio di ${MONTHS[S.month]} raccogli ${nf(day.wh / e.use, 1)} volte quello che consumi.`, `On an average day in ${MONTHS[S.month]} you collect ${nf(day.wh / e.use, 1)} times what you use.`) : tt(`In un giorno medio di ${MONTHS[S.month]} raccogli meno di quello che consumi: la batteria scende.`, `On an average day in ${MONTHS[S.month]} you collect less than you use: the battery drains.`); $('e-tip').className = ok ? '' : 'bad';
  scene2();
}
// Batteria del modellino: carica (0-1) e schede accese a mezzanotte, portate da un giorno al successivo.
// Le schede si spengono a zero e ripartono quando la batteria è tornata al 5%
let night = null, dayN = 1, shownMonth = -1;
function level(h) {
  const { day, use, cap } = E0; let q = night.lev * cap, on = night.on;
  for (let t = 0; t < h - 1e-9; t += .1) {
    const d = Math.min(.1, h - t); q = Math.min(cap, q + (day.watt(t) - (on ? use / 24 : 0)) * d);
    if (q <= 0) { q = 0; on = false; } else if (q >= .05 * cap) on = true;
  }
  return { lev: q / cap, on };
}
function refill() { night = { lev: 1, on: true }; dayN = 1; }
function nextDay() { night = level(24); dayN++; }

let flow = 0;
const low1 = n => { const t = String(n); return /^[A-Z]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1); };
const cap1 = t => t[0].toUpperCase() + t.slice(1), hhmm = t => Math.floor(t) + ':' + String(Math.floor(t % 1 * 4) * 15).padStart(2, '0');
function scene2() {
  const s = $('e-draw'); if (!out || !E0 || !s.clientWidth) return; const now = sunAt(S.zone, S.month, clock), watt = E0.day.watt(clock), { lev, on } = level(clock), eat = on ? E0.use / 24 : 0, up = now.alt > .01, hit = up && facing(now, S.tilt, S.face) > .02;
  const dark = Math.max(0, Math.min(.55, .3 - now.alt * 2)), w = s.clientWidth, h = s.clientHeight;
  s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.setAttribute('class', dark > .28 ? 'night' : '');
  s.innerHTML = `<rect width="${w}" height="${h}" fill="#0c0c12" opacity="${dark}"/>` + (S.eview === 'lato' ? fromSide : fromTop)(w, h, now, up, hit, watt, lev);
  // Una riga che si legge da sola: quanto entra, quanto c'è, quanto esce
  $('now-p').textContent = up ? nf(watt, 2) + ' W' : '0 W'; $('now-b').textContent = nf(lev * 100) + '%'; $('now-l').textContent = on ? nf(eat, 2) + ' W' : tt('Spente', 'Off'); $('go-out').className = on ? 'go' : '';
  $('now-bar').style.width = lev * 100 + '%'; $('now-bar').style.background = lev < .2 ? '#e2572e' : '#67ea94'; $('go-in').className = watt > .005 ? 'go' : '';
  $('now-t').className = on ? '' : 'bad'; $('now-t').textContent = !on ? (watt > .005 ? tt('Batteria scarica, nodo spento: si riaccende quando torna al 5%.', 'Battery empty, node off: it comes back on at 5%.') : tt('Batteria scarica: il nodo è spento fino al ritorno del sole.', 'Battery empty: the node is off until the sun returns.')) : lev > .995 && watt > eat ? tt('Batteria piena: il sole in più non serve.', 'Battery full: the extra sun is not needed.') : !up ? tt('È notte: le schede vanno a batteria.', 'It is night: the boards run on the battery.') : hit && Math.cos(now.az - FACE[S.face] * Math.PI / 180) < 0 ? tt('Il sole è dietro ma alto: illumina il pannello di striscio.', 'The sun is behind but high: it grazes the panel.') : hit ? (watt > eat ? tt('Il sole è davanti al pannello: ricarica la batteria.', 'The sun is in front of the panel: it charges the battery.') : tt('Il sole è davanti ma debole: la batteria aiuta.', 'The sun is in front but weak: the battery helps.')) : (watt > eat ? tt('Il sole è dietro il pannello: arriva solo luce diffusa, ma basta.', 'The sun is behind the panel: only diffuse light arrives, but it is enough.') : tt('Il sole è dietro il pannello: la luce diffusa non basta.', 'The sun is behind the panel: diffuse light is not enough.'));
  $('hour').value = clock; $('hour-now').textContent = hhmm(clock) + tt(', giorno ', ', day ') + dayN; $('bars').querySelectorAll('i').forEach((e, i) => e.classList.toggle('on', i === Math.floor(clock)));
}
// Dall'alto: bussola con il nord in su. Il sole sta sul bordo quando è basso e verso il centro quando è alto
function fromTop(w, h, now, up, hit) {
  const cx = w / 2, cy = h / 2, R0 = Math.min(w / 2 - 44, h / 2 - 34), at = a => { const r = R0 * Math.cos(Math.max(0, a.alt)); return [cx - Math.sin(a.az) * r, cy + Math.cos(a.az) * r]; };
  const pts = []; for (let t = 0; t <= 24; t += .1) { const a = sunAt(S.zone, S.month, t); if (a.alt >= 0) pts.push([t, ...at(a)]); }
  const line = q => q.map(p => p[1].toFixed(1) + ',' + p[2].toFixed(1)).join(' '), rise = pts[0], set = pts.at(-1), sun = at(now), f = FACE[S.face];
  const u = R0 / 100, tilt = S.tilt * Math.PI / 180, deep = Math.max(5, 34 * Math.cos(tilt)) * u, half = 27 * u, y0 = 13 * u; // disegno orientato a sud, poi ruotato
  const text = (x, y, t, a = 'middle', big) => `<text x="${x}" y="${y}" text-anchor="${a}"${big ? ' style="font-size:20px"' : ''}>${t}</text>`;
  const away = p => { const dx = p[1] - cx; return text(p[1] + (dx > 0 ? -10 : 10), p[2] + 24, (p === rise ? tt('alba ', 'sunrise ') : tt('tramonto ', 'sunset ')) + hhmm(p[0]), dx > 0 ? 'end' : 'start'); };
  const ant = out.L.top.filter(t => t.kind === 'lora').length, wedge = R0 * .985;
  return `<circle cx="${cx}" cy="${cy}" r="${R0}" fill="var(--bg)" opacity=".28"/><circle cx="${cx}" cy="${cy}" r="${R0}" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/>`
    + `<g transform="rotate(${f} ${cx} ${cy})"><path d="M${cx} ${cy}L${cx - wedge * .94} ${cy + wedge * .342}A${wedge} ${wedge} 0 0 0 ${cx + wedge * .94} ${cy + wedge * .342}Z" fill="#ffcf33" opacity="${hit ? .3 : .12}"/></g>`
    + `<polyline points="${line(pts)}" fill="none" stroke="#e08a00" stroke-width="2.5" stroke-dasharray="3 7" stroke-linecap="round"/>` + (up ? `<polyline points="${line(pts.filter(p => p[0] <= clock))}" fill="none" stroke="#e08a00" stroke-width="4" stroke-linecap="round"/>` : '')
    + (hit ? `<line x1="${sun[0]}" y1="${sun[1]}" x2="${cx - Math.sin(f * Math.PI / 180) * (y0 + deep / 2)}" y2="${cy + Math.cos(f * Math.PI / 180) * (y0 + deep / 2)}" stroke="#ffcf33" stroke-width="7" stroke-dasharray="12 10" stroke-dashoffset="${-flow * 45}"/>` : '')
    + `<g transform="rotate(${f} ${cx} ${cy})"><rect x="${cx - 3 * u}" y="${cy}" width="${6 * u}" height="${y0 + deep / 2}" fill="#5d6975"/><rect x="${cx - half}" y="${cy + y0}" width="${2 * half}" height="${deep}" rx="2" fill="#14151d" stroke="${hit ? '#ffcf33' : '#dfe6ee'}" stroke-width="${hit ? 4 : 2}"/>`
    + (deep > 12 * u ? [1, 2, 3].map(i => `<path d="M${cx - half + half * i / 2} ${cy + y0}v${deep}" stroke="#4b4e66" stroke-width="1.5"/>`).join('') : '')
    + `<rect x="${cx - 21 * u}" y="${cy - 25 * u}" width="${42 * u}" height="${21 * u}" rx="${4 * u}" fill="#e6e2d6" stroke="#14151d" stroke-width="1.5"/>` + Array.from({ length: ant }, (_, i) => `<circle cx="${cx + (i - (ant - 1) / 2) * 11 * u}" cy="${cy - 14 * u}" r="${2.6 * u}" fill="#1d232b" stroke="#d8b04a" stroke-width="2"/>`).join('')
    + `<circle cx="${cx}" cy="${cy}" r="${7 * u}" fill="#8d99a5" stroke="#14151d" stroke-width="1.5"/></g>`
    + (up ? `<circle cx="${sun[0]}" cy="${sun[1]}" r="25" fill="#ffcf33" opacity=".35"/><circle cx="${sun[0]}" cy="${sun[1]}" r="16" fill="#ffcf33" stroke="#e08a00" stroke-width="2"/>` : '')
    + text(cx, cy - R0 - 9, tt('Nord', 'North'), 'middle', 1) + text(cx, cy + R0 + 25, tt('Sud', 'South'), 'middle', 1) + text(cx + R0 + 10, cy + 7, w > 460 ? tt('Est', 'East') : 'E', 'start', 1) + text(cx - R0 - 10, cy + 7, w > 460 ? tt('Ovest', 'West') : tt('O', 'W'), 'end', 1) + away(rise) + away(set);
}
// Di lato: pannello da una parte del palo, case dall'altra, all'ombra
function fromSide(w, h, now, up, hit, watt, lev) {
  const { L } = out, R = Math.PI / 180, b = S.tilt * R, Lp = Math.sqrt(S.panel / 170 * 1.3) * 1000, A = Math.min(120, S.antL * 10), gap = 16 + S.opt.pole * .5774, vert = Lp * Math.sin(b), left = Lp * Math.cos(b) + 30 + S.opt.pole / 2, right = gap + L.depth;
  const k = Math.min((h - 110) / Math.max(L.H + A + 10, vert), w * .72 / (left + right)), px = w / 2 + (left - right) * k / 2, tall = Math.max((L.H / 2 + A + 10), vert / 2), py = Math.max(60 + tall * k, h / 2), pr = S.opt.pole / 2 * k, top = py - L.H * k / 2, base = py + L.H * k / 2, X = px + gap * k, D = L.depth * k;
  const half = Lp / 2 * k, dx = Math.cos(b) * half, dy = Math.sin(b) * half, cx = px - pr - 18 * k - dx, P = [[cx - dx, py + dy], [cx + dx, py - dy]], nx = -Math.sin(b), ny = -Math.cos(b), th = Math.max(6, 12 * k);
  const rel = now.az - FACE[S.face] * R, Rs = Math.min(w * .46, h * .7), sx = Math.min(w - 34, Math.max(34, cx - Math.cos(rel) * Math.cos(now.alt) * Rs)), sy = Math.max(44, py - Math.sin(now.alt) * Rs * 1.1 - 20), ax = X + L.portZ * k, p0 = Math.min(top, py - 30 * k) + 4, p1 = base - 4;
  const text = (x, y, t, a = 'middle', big) => `<text x="${x}" y="${y}" text-anchor="${a}"${big ? ' style="font-size:20px"' : ''}>${t}</text>`, lid = X + (L.rim + 8) * k, bw = D * .5, bh = L.H * k * .5, bx = X + D * .5 - bw / 2 - 2, by = py - bh / 2;
  return (up ? `<circle cx="${sx}" cy="${sy}" r="30" fill="#ffcf33" opacity=".3"/><circle cx="${sx}" cy="${sy}" r="19" fill="#ffcf33"/>` + (hit ? `<line x1="${sx}" y1="${sy}" x2="${cx + nx * th}" y2="${py + ny * th}" stroke="#ffcf33" stroke-width="7" stroke-dasharray="12 10" stroke-dashoffset="${-flow * 45}"/>` : '') : '')
    + `<rect x="${px - pr}" y="${p0}" width="${2 * pr}" height="${p1 - p0}" fill="#8d99a5"/><path d="M${px} ${py}H${cx}" stroke="#5d6975" stroke-width="${Math.max(6, 14 * k)}"/>`
    + [-1, 1].map(m => { const y = py + m * L.tie * k; return `<rect x="${px + pr}" y="${y - 20 * k}" width="${X - px - pr}" height="${40 * k}" fill="#9db3a7"/><rect x="${px - pr - 2}" y="${y - 6 * k}" width="${2 * pr + 4}" height="${12 * k}" fill="#14151d"/>`; }).join('')
    + `<path d="M${P[0]}L${P[1]}L${P[1][0] + nx * th} ${P[1][1] + ny * th}L${P[0][0] + nx * th} ${P[0][1] + ny * th}Z" fill="#14151d" stroke="${hit ? '#ffcf33' : '#dfe6ee'}" stroke-width="${hit ? 4 : 2}"/>`
    + `<path d="M${X} ${top}H${X + D}Q${lid} ${(top + base - 40 * k) / 2} ${lid} ${base - 40 * k}V${base}H${X}Z" fill="#e6e2d6" stroke="#14151d" stroke-width="1.5"/><path d="M${ax} ${top}V${top - A * k}" stroke="#b9bed0" stroke-width="${Math.max(4, S.antD * k)}" stroke-linecap="round"/>`
    + `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="3" fill="#24303d"/><rect x="${bx + bw * .3}" y="${by - 5}" width="${bw * .4}" height="5" fill="#24303d"/><rect x="${bx + 3}" y="${by + 3 + (bh - 6) * (1 - lev)}" width="${bw - 6}" height="${(bh - 6) * lev}" fill="${lev < .2 ? '#e2572e' : '#67ea94'}"/>`
    + `<g class="quote">${quoteAlong(P, nx, ny, nf(Math.round(Lp / 10) * 10) + ' mm')}${angle(P[0], half, b, nf(S.tilt) + '°')}</g>` + text(12, 26, cap1(String(FN[S.face])), 'start', 1) + text(w - 12, 26, cap1(String(FN[{ sud: 'nord', nord: 'sud', est: 'ovest', ovest: 'est' }[S.face]])), 'end', 1);
}
// Quota lungo il pannello, dal lato in ombra, e angolo dall'orizzontale
function quoteAlong(P, nx, ny, t) {
  const o = 46, a = [P[0][0] - nx * o, P[0][1] - ny * o], b = [P[1][0] - nx * o, P[1][1] - ny * o], e = [a[0] - b[0], a[1] - b[1]], n = Math.hypot(...e) || 1, u = [e[0] / n * 16, e[1] / n * 16];
  return `<path d="M${P[0][0] - nx * 4} ${P[0][1] - ny * 4}L${a[0] - nx * 5} ${a[1] - ny * 5}M${P[1][0] - nx * 4} ${P[1][1] - ny * 4}L${b[0] - nx * 5} ${b[1] - ny * 5}" opacity=".4"/><path d="M${a}L${b}M${a[0] - 5} ${a[1] + 5}l10 -10M${b[0] - 5} ${b[1] + 5}l10 -10"/><text x="${(a[0] + b[0]) / 2 + 10}" y="${(a[1] + b[1]) / 2 + 20}" text-anchor="start">${t}</text>`;
}
function angle(p, half, b, t) {
  const r = Math.min(30, half * .9), x = p[0], y = p[1]; if (b < .09) return `<text x="${x - 8}" y="${y + 5}" text-anchor="end">${t}</text>`;
  return `<path d="M${x} ${y}H${x + r + 10}" opacity=".4"/><path d="M${x + r} ${y}A${r} ${r} 0 0 0 ${x + r * Math.cos(b)} ${y - r * Math.sin(b)}"/><text x="${x - 10}" y="${y + 5}" text-anchor="end">${t}</text>`;
}
function manual() { $('manual').hidden = !S.manual; $('manual-b').textContent = S.manual ? tt('Chiudi il manuale', 'Close manual mode') : tt('Prova tu in manuale', 'Try it by hand'); $('manual-b').setAttribute('aria-expanded', S.manual); scene2(); }
function solarControls() {
  $('manual-b').onclick = () => { S.manual = !S.manual; save(); manual(); };
  for (const v of ['alto', 'lato']) $('ev-' + v).onclick = () => { S.eview = v; save(); power(); };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  for (const k of ['tilt', 'month']) { $(k).oninput = e => { S[k] = +e.target.value; power(); }; $(k).onchange = save; }
  $('hour').oninput = e => { clock = Math.min(23.99, +e.target.value); play(false); scene2(); };
  $('full').onclick = () => { refill(); clock = 0; scene2(); };
  $('play').onclick = () => play(!playing); if (calm.matches) { clock = 12; play(false); }
  let on = false, t0 = 0; const run = t => { if (!on) return; if (t - t0 > 33) { const d = Math.min(.1, (t - t0) / 1000); t0 = t; if (!calm.matches) flow += d; if (playing) { clock += d * 1.6; if (clock >= 24) { nextDay(); clock -= 24; } } if (playing || !calm.matches) scene2(); } requestAnimationFrame(run); };
  const io = new IntersectionObserver(e => { const v = e.at(-1).isIntersecting; if (v && !on) { on = true; t0 = performance.now(); requestAnimationFrame(run); } on = v; }); io.observe($('e-draw'));
  const ro = new ResizeObserver(scene2); ro.observe($('e-draw'));
}
function play(v) { playing = v; $('play').textContent = v ? tt('Ferma', 'Pause') : tt('Fai scorrere il giorno', 'Play the day'); $('play').setAttribute('aria-pressed', v); }
function chart() {
  const s = $('chart'), w = s.clientWidth, h = 240, l = 44, r = 8, t = 12, b = 28; if (!w || !soc.length) return;
  const x = i => l + (w - l - r) * i / (soc.length - 1), y = v => t + (h - t - b) * (1 - v);
  let d = 0; const mon = tt('gen feb mar apr mag giu lug ago set ott nov dic', 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec').split(' ').map((m, i) => { const c = x(d + DAYS[i] / 2 - 1); d += DAYS[i]; return w > 520 || i % 2 === 0 ? `<text x="${c}" y="${h - 8}" text-anchor="middle">${m}</text>` : ''; }).join('');
  const line = soc.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const dead = soc.map((v, i) => v <= 0 ? `<rect x="${x(i) - 1}" y="${t}" width="${Math.max(2, (w - l - r) / 365 + .6)}" height="${h - t - b}" fill="var(--bad)" opacity=".35"/>` : '').join('');
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML = [0, .5, 1].map(v => `<line x1="${l}" x2="${w - r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${l - 6}" y="${y(v) + 4}" text-anchor="end">${v * 100}%</text>`).join('')
    + dead + `<polygon points="${x(0)},${y(0)} ${line} ${x(soc.length - 1)},${y(0)}" fill="#67ea94" opacity=".85"/><polyline points="${line}" fill="none" stroke="var(--ink)" stroke-width="1.5"/>` + mon;
}
const chartSize = new ResizeObserver(chart); chartSize.observe($('chart'));

// ---- vento
const ANT = { corta: [nn('Corta, 10 cm', 'Short, 10 cm'), 10, 9], stilo: [nn('Stilo, 20 cm', 'Whip, 20 cm'), 20, 10], fibra40: [nn('Fibra, 40 cm', 'Fibreglass, 40 cm'), 40, 18], fibra60: [nn('Fibra, 60 cm', 'Fibreglass, 60 cm'), 60, 20], mia: [nn('Misure mie', 'My own size')] };
const SIDE = { front: [nn('Davanti', 'Front'), nn('da davanti', 'from the front')], back: [nn('Dietro', 'Back'), nn('da dietro', 'from the back')], left: [nn('Sinistra', 'Left'), nn('da sinistra', 'from the left')], right: [nn('Destra', 'Right'), nn('da destra', 'from the right')] };
const SEATS = { petg: 2, asa: 1.75, pla: 2.2 };
let W0 = null;
function blow() {
  if (!out) return; const { L } = out, mm = x => x / 1000;
  const from = (dir, sup = S.sup) => wind({ dir, v: S.v || 1, sup, at: S.at / 100, W: mm(L.W), H: mm(L.H), D: mm(L.depth), pole: mm(S.opt.pole), ties: S.ties, material: S.mat, ants: nBoards(), len: S.antL / 100, dia: S.antD / 1000, gps: S.gps, ble: S.ble, tieY: mm(L.tie), portZ: mm(L.portZ), panelW: S.panel });
  const cap = 250, km = x => Math.floor(x / 5) * 5, w = W0 = from(S.dir), lim = km(w.first.limit), all = Object.keys(SIDE).map(d => [d, km(from(d).first.limit)]), least = Math.min(...all.map(a => a[1]));
  for (const [d, l] of all) { const b = $('from-' + d); b.setAttribute('aria-pressed', d === S.dir); b.querySelector('small').textContent = l >= cap ? tt('oltre ', 'over ') + cap + ' km/h' : tt('fino a ', 'up to ') + nf(l) + ' km/h'; b.querySelector('small').className = l < S.v ? 'over' : ''; }

  $('w-title').textContent = lim >= cap ? tt(`Vento ${SIDE[S.dir][1]}: nessun punto debole sotto ${cap} km/h`, `Wind ${SIDE[S.dir][1]}: no weak point below ${cap} km/h`) : tt(`Vento ${SIDE[S.dir][1]}, primo punto debole: ${low1(w.first.name)}, oltre circa ${nf(lim)} km/h`, `Wind ${SIDE[S.dir][1]}, first weak point: ${low1(w.first.name)}, above about ${nf(lim)} km/h`);
  $('v-now').textContent = nf(S.v) + ' km/h';
  $('w-figs').innerHTML = [[nf(w.box, 1) + '\u00a0N', tt('spinta sulla scatola', 'push on the box')], [nf(w.ant, 1) + '\u00a0N', nBoards() > 1 ? tt('spinta su ogni antenna', 'push on each antenna') : tt('spinta sull’antenna', 'push on the antenna')], [nf(w.bend, 2) + '\u00a0N·m', tt('leva alla base dell’antenna', 'bending load at the antenna base')]].map(([a, b]) => `<div><strong>${a}</strong><span>${b}</span></div>`).join('');
  $('w-bars').innerHTML = w.list.map(r => { const ok = r.margin >= 2.5, bad = r.margin < 1, l = Math.min(cap, r.limit);
    return `<div class="bar"><div><b>${r.name}</b><span class="${ok ? '' : 'bad'}">${bad ? tt('può cedere', 'may fail') : ok ? tt('dentro il margine', 'within margin') : tt('margine scarso', 'thin margin')}</span></div><div class="track"><i style="width:${l / cap * 100}%"></i><u style="left:${S.v / cap * 100}%"></u></div><small>${r.limit >= cap ? tt('oltre ', 'over ') + cap : tt('fino a circa ', 'up to about ') + nf(Math.floor(r.limit / 5) * 5)} km/h</small></div>`; }).join('');
  const alone = Math.min(1, SEATS[S.mat]) / w.free, long = S.antL >= 30 || S.antL * 10 / S.antD > 30, weak = !S.sup && alone < 2.5, tie = w.list.slice(2).some(r => r.margin < 2.5), up = S.antL * S.at / 100 + 1;
  // Proposta del supporto: antenna che fa troppa leva, lunga o sottile
  $('at-box').hidden = !S.sup; $('at-now').textContent = tt(`${nf(S.antL * S.at / 100)} cm dalla base dell’antenna`, `${nf(S.antL * S.at / 100)} cm from the antenna base`); $('at-best').disabled = Math.abs(S.at - 59) < 1;
  $('prop').hidden = false; $('prop-b').textContent = S.sup ? tt('Togli il supporto', 'Remove the support') : tt('Aggiungi il supporto', 'Add the support');
  $('prop-t').textContent = S.sup ? tt(`Supporto aggiunto, a ${nf(up)} cm sopra la scatola, fissato al palo con la sua fascetta.`, `Support added, ${nf(up)} cm above the box, held to the pole by its own strap.`) + (S.at < 40 ? tt(' È basso: la parte di antenna che resta libera fa ancora molta leva.', ' It is low: the free part of the antenna still puts a lot of load on it.') : '')
    : weak ? tt(`Con questo vento un’antenna da ${nf(S.antL)} cm fa troppa leva sul connettore. Ti propongo un supporto stampato che la tiene ferma al palo.`, `In this wind a ${nf(S.antL)} cm antenna puts too much load on the connector. A printed support can hold it steady against the pole.`) : !long ? tt('Con questa antenna e questo vento il supporto non serve, ma puoi aggiungerlo lo stesso.', 'With this antenna and wind the support is not needed, but you can still add it.') : tt(`Un’antenna da ${nf(S.antL)} cm è lunga o sottile: per ora regge, ma un supporto stampato la tiene ferma e la protegge.`, `A ${nf(S.antL)} cm antenna is long or thin: it holds for now, but a printed support keeps it steady and protects it.`);
  $('w-tip').textContent = (weak ? tt('Senza supporto usa un’antenna più corta, oppure fissala da sola al palo con un cavetto. ', 'Without the support, use a shorter antenna, or tie it to the pole separately with a cord. ') : '') + (tie ? (S.ties === 'nylon' ? tt('La presa sul palo è scarsa: usa fascette inox. ', 'The grip on the pole is weak: use stainless steel straps. ') : tt('La presa sul palo è scarsa: accorcia le antenne o riduci il case. ', 'The grip on the pole is weak: shorten the antennas or make the case smaller. ')) : '') + (ext() ? '' : tt(`Il pannello da ${nf(S.panel, 1)} W, non compreso qui, prende circa ${nf(w.panel)} N: fissalo al palo con un suo supporto.`, `The ${nf(S.panel, 1)} W panel, not included here, takes about ${nf(w.panel)} N: fix it to the pole with its own bracket.`));
  if (S.sup) $('w-tip').textContent += tt(' Un palo di metallo accanto all’antenna indebolisce il segnale da quel lato: se puoi usa un palo in vetroresina, o tieni l’antenna più in alto del palo e senza supporto.', ' A metal pole next to the antenna weakens the signal on that side: if you can, use a fibreglass pole, or keep the antenna above the pole with no support.');
  sketch();
}
// Davanti e dietro si vede il case di profilo, dai lati lo si vede di fronte. La piega è solo illustrativa
let gust = 0;
function sketch() {
  const s = $('w-draw'); if (!out || !W0 || !s.clientWidth) return; const { L } = out, w = s.clientWidth, h = s.clientHeight, A = S.antL * 10;
  const lateral = S.dir === 'left' || S.dir === 'right', g = S.dir === 'back' || S.dir === 'right' ? -1 : 1; // verso del vento nel disegno
  const wide = lateral ? L.W : L.depth + 40 + S.opt.pole, k = Math.min((h - 66) / (L.H + A + 30), w * (w > 520 ? .42 : .34) / wide), base = h - 46, top = base - L.H * k, mid = (top + base) / 2, pr = S.opt.pole / 2 * k;
  const sway = 1 + .12 * Math.sin(gust * 3.1) + .06 * Math.sin(gust * 7.3), soft = S.antD < 14;
  const up = 10 * k + A * k * S.at / 100, b = (S.sup ? .12 : 1) * (S.v ? Math.min(soft ? .85 : .2, W0.bend * (soft ? 1.6 : .05)) * sway * A * k * .6 : 0), y0 = top - 10 * k, tipY = y0 - A * k * (1 - .25 * Math.min(1, b / (A * k)) ** 2);
  const line = i => { const y = h * (.06 + .88 * ((i * .381) % 1)), len = 26 + 30 * ((i * .618) % 1), t = ((i * 97 + gust * 150 * S.v / 120) % (w + 80)) - 60, x = g > 0 ? t : w - t - len; return S.v ? `<line x1="${x}" x2="${x + len}" y1="${y}" y2="${y}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" opacity=".3"/>` : ''; };
  const arrow = (y, n, x) => { const l = Math.min(w * .2, 14 + n * 1.6), e = x - g * 8; return S.v ? `<path d="M${e - g * l} ${y}H${e}m${-8 * g} -6l${8 * g} 6l${-8 * g} 6" fill="none" stroke="var(--sun)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><text x="${e - g * (l + 6)}" y="${y + 5}" text-anchor="${g > 0 ? 'end' : 'start'}">${nf(n, 1)} N</text>` : ''; };
  const rod = x => `<rect x="${x - 4}" y="${y0}" width="8" height="${top - y0}" fill="#d8b04a"/><path d="M${x} ${y0}Q${x} ${(top + tipY) / 2} ${x + g * b} ${tipY}" fill="none" stroke="#b9bed0" stroke-width="${Math.max(4, S.antD * k)}" stroke-linecap="round"/>`;
  const p0 = S.sup ? top - up - 14 * k : mid - (L.tie + 30) * k, p1 = mid + (L.tie + 30) * k; // il palo solo dove serve
  const pole = x => `<rect x="${x - pr}" y="${p0}" width="${2 * pr}" height="${p1 - p0}" fill="#8d99a5"/>`;
  let art, hit, rods;
  if (lateral) {
    const c = w / 2, W = L.W * k, r = 14 * k, m = 4 * k; rods = L.top.filter(t => t.kind === 'lora').map(t => c + t.x * k); hit = c - g * W / 2;
    art = pole(c) + `<rect x="${c - W / 2}" y="${top}" width="${W}" height="${L.H * k}" rx="${r}" fill="#e6e2d6" stroke="#14151d" stroke-width="1.5"/><rect x="${c - W / 2 + m}" y="${top + m}" width="${W - 2 * m}" height="${L.H * k - 2 * m}" rx="${r - m * .5}" fill="#f6f3ea" stroke="#14151d" stroke-width="1"/>`;
  } else {
    const X = w * .5 + (L.depth / 2 - 10) * k, lid = X - (L.rim + 8) * k, y40 = base - 40 * k, px = X + (16 + S.opt.pole * .5774) * k; rods = [X - L.portZ * k]; hit = g > 0 ? X - L.depth * k : px + pr;
    art = pole(px) + [-1, 1].map(m => `<rect x="${X}" y="${mid + m * L.tie * k - 20 * k}" width="${Math.max(6, 14 * k)}" height="${40 * k}" fill="#9db3a7"/><rect x="${px - pr - 2}" y="${mid + m * L.tie * k - 6 * k}" width="${2 * pr + 4}" height="${12 * k}" fill="#14151d"/>`).join('')
      + `<path d="M${X} ${top}H${X - L.depth * k}Q${lid} ${(top + y40) / 2} ${lid} ${y40}V${base}H${X}Z" fill="#e6e2d6" stroke="#14151d" stroke-width="1.5"/>`;
  }
  if (S.sup) { // come nel pezzo vero: V sul palo, fascetta a metà del blocco, braccio e anello
    const y = top - up, x = w / 2, X = x + (L.depth / 2 - 10) * k, px = X + (16 + S.opt.pole * .5774) * k, bar = (x0, x1) => `<rect x="${x0}" y="${y - 8 * k}" width="${x1 - x0}" height="${16 * k}" rx="2" fill="#9db3a7"/>`, hv = L.halfV * k;
    art += lateral ? `<rect x="${x - hv - 5 * k}" y="${y - 8 * k}" width="${2 * hv + 10 * k}" height="${40 * k}" fill="#8aa396"/><rect x="${x - Math.max(pr, hv) - 3}" y="${y + 6 * k}" width="${2 * Math.max(pr, hv) + 6}" height="${12 * k}" fill="#14151d"/>` + bar(Math.min(x, ...rods) - 12 * k, Math.max(x, ...rods) + 12 * k)
      : `<rect x="${X - 14 * k}" y="${y - 8 * k}" width="${28 * k}" height="${40 * k}" fill="#8aa396"/><rect x="${X + 3 * k}" y="${y + 6 * k}" width="${px + pr + 2 - X - 3 * k}" height="${12 * k}" fill="#14151d"/>` + bar(rods[0] - 12 * k, X);
  }
  const near = g > 0 ? Math.min(...rods) : Math.max(...rods);
  // Quote in mm, dal lato opposto al vento: scatola, antenna o supporto, altezza totale, e larghezza sotto
  const X0 = w * .5 + (L.depth / 2 - 10) * k, box0 = lateral ? w / 2 - L.W * k / 2 : X0 - L.depth * k, box1 = lateral ? w / 2 + L.W * k / 2 : X0;
  const edge = g > 0 ? (lateral ? box1 : X0 + (16 + S.opt.pole * .5774) * k + pr) : box0, step = w > 520 ? 74 : 62, tick = (x, y) => `M${x - 5} ${y + 5}l10 -10`;
  const quote = (n, ya, yb, mm, from) => { const x = edge + g * (24 + n * step); return `<path d="M${from} ${ya}H${x + g * 6}M${from} ${yb}H${x + g * 6}" opacity=".35"/><path d="M${x} ${ya}V${yb}${tick(x, ya)}${tick(x, yb)}"/><text x="${x + g * 7}" y="${(ya + yb) / 2 + 5}" text-anchor="${g > 0 ? 'start' : 'end'}">${nf(mm)}</text>`; };
  const tip0 = y0 - A * k, e = edge + g * 4, r0 = rods[0], qs = [quote(0, top, base, L.H, e), S.sup ? quote(0, top - up, top, 10 + A * S.at / 100, e) : quote(0, tip0, y0, A, r0)];
  let n = 1; if (S.sup && w > 520) qs.push(quote(n++, tip0, y0, A, r0)); qs.push(quote(n, tip0, base, L.H + 10 + A, e));
  const yq = base + 18, wide0 = lateral ? L.W : L.depth;
  const quotes = `<g class="quote">${qs.join('')}<path d="M${box0} ${base + 3}V${yq + 6}M${box1} ${base + 3}V${yq + 6}" opacity=".35"/><path d="M${box0} ${yq}H${box1}${tick(box0, yq)}${tick(box1, yq)}"/><text x="${(box0 + box1) / 2}" y="${yq + 20}" text-anchor="middle">${nf(wide0)} mm</text></g>`;
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML = Array.from({ length: 16 }, (_, i) => line(i)).join('') + art + rods.map(rod).join('') + arrow(mid, W0.box, hit) + arrow((top + tipY) / 2, W0.ant, near - g * 4) + quotes;
}
let seen = false, last = 0;
function loop(t) { if (!seen || calm.matches) return; if (t - last > 33) { gust += Math.min(.1, (t - last) / 1000); last = t; sketch(); } requestAnimationFrame(loop); }
const inView = new IntersectionObserver(e => { const v = e.at(-1).isIntersecting; if (v && !seen) { seen = true; last = performance.now(); requestAnimationFrame(loop); } seen = v; }); inView.observe($('w-draw'));
const drawSize = new ResizeObserver(sketch); drawSize.observe($('w-draw'));
function windForms() {
  manual(); $('tilt').value = S.tilt; $('month').value = S.month; $('v').value = S.v; $('at').value = S.at; for (const k of ['ant', 'ties', 'mat', 'antL', 'antD']) $(k).value = S[k];
}
function windControls() {
  $('prop-b').onclick = () => { change(() => { S.sup = !S.sup; }); windForms(); };
  $('at').oninput = e => { S.at = +e.target.value; blow(); show(); }; $('at').onchange = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  $('at-best').onclick = () => { change(() => S.at = 59); windForms(); };
  $('v').oninput = e => { S.v = +e.target.value; blow(); }; $('v').onchange = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  $('ant').onchange = e => { change(() => { S.ant = e.target.value; const a = ANT[S.ant]; if (a[1]) { S.antL = a[1]; S.antD = a[2]; } }); windForms(); };
  for (const k of ['ties', 'mat']) $(k).onchange = e => change(() => S[k] = e.target.value);
  for (const k of ['antL', 'antD']) num($(k), v => { S[k] = v; S.ant = 'mia'; $('ant').value = 'mia'; });
}

// ---- case
const options = () => { const o = S.opt, [nutAF, nutH] = NUT[o.bolt] || NUT[5]; return { ...o, vent: hasVent() ? o.vent : 0, cold: !S.iron, gps: S.gps ? S.gpsD : 0, ble: S.ble ? S.bleD : 0, play: Math.min(0.5, o.nozzle * o.lines), // oltre 0,5 mm per lato i dadi girerebbero a vuoto
    nutAF, nutH, sup: S.sup, antD: S.antD }; };
function items() {
  const it = (k, kind) => { const [w, h, t] = S.size[k]; return { kind, w, h, t, key: k }; };
  return [...Array(ext() ? 0 : S.bn).fill(0).map(() => it(S.bt, 'bat')), ...Object.entries(S.boards).flatMap(([k, n]) => Array(n).fill(0).map(() => it(k, 'board'))), ...Array(ext() ? 0 : S.chg).fill(0).map(() => it('chg', 'chg'))];
}
function lists() {
  const o = S.opt, n = nBoards();
  const li = (id, a) => { $(id).innerHTML = a.map(x => `<li>${x}</li>`).join(''); };
  const extra = [S.gps && tt('Antenna GPS attiva con connettore da pannello e O-ring', 'Active GPS antenna with panel connector and O-ring'), S.ble && tt('Antenna da 2,4 GHz per il Bluetooth con connettore da pannello e O-ring', '2.4 GHz antenna for Bluetooth with panel connector and O-ring')].filter(Boolean);
  li('bom', [tt(`8 bulloni M${o.bolt} × 25 inox con rondella e 8 dadi autobloccanti M${o.bolt}, per i due attacchi`, `8 stainless M${o.bolt} × 25 bolts with washers and 8 M${o.bolt} lock nuts, for the two mounts`), !S.iron ? tt('4 viti M3 × 12 a testa bassa e 4 dadi M3, tutto inox, per il coperchio; 4 viti M3 × 8 per la piastra. Il saldatore non serve per il case', '4 low-head M3 × 12 screws and 4 M3 nuts, all stainless, for the lid; 4 M3 × 8 screws for the plate. No soldering iron needed for the case') : tt('4 viti M3 × 12 a testa bassa per il coperchio, 4 viti M3 × 8 per la piastra, 8 inserti M3 a caldo', '4 low-head M3 × 12 screws for the lid, 4 M3 × 8 screws for the plate, 8 M3 heat-set inserts'),
    `<span id="cordlen"></span>`,
    tt(`${n} ${n === 1 ? 'antenna' : 'antenne'} 868 MHz da circa ${nf(S.antL)} cm con ${n === 1 ? 'connettore' : 'connettori'} SMA da pannello e O-ring`, `${n} × 868 MHz ${n === 1 ? 'antenna' : 'antennas'}, about ${nf(S.antL)} cm, with panel SMA ${n === 1 ? 'connector' : 'connectors'} and O-ring`), ...extra, ext() ? (S.vent ? tt('1 pressacavo per il cavo di alimentazione, 1 valvola di sfiato', '1 cable gland for the power cable, 1 vent valve') : tt('1 pressacavo per il cavo di alimentazione', '1 cable gland for the power cable')) : tt('1 pressacavo per il cavo del pannello, 1 valvola di sfiato', '1 cable gland for the panel cable, 1 vent valve'), tt(`Fascette inox larghe fino a ${nf(Math.min(12, o.tie - 2))} mm e un cavetto di sicurezza attorno al palo`, `Stainless steel straps up to ${nf(Math.min(12, o.tie - 2))} mm wide and a safety cord around the pole`), ...(S.sup ? [tt('Per il supporto antenne: 1 fascetta inox come quelle della scatola e una striscia di gomma da 1 mm dentro ogni anello', 'For the antenna support: 1 stainless strap like the ones on the box and a strip of 1 mm rubber inside each ring')] : []), tt('Fascette piccole per legare i pezzi alla piastra, due per pezzo', 'Small zip ties to fasten the parts to the plate, two per part'), ext() ? (p => tt(`Alimentatore da 5 V e almeno ${p.amp} A. Con un cavo da 2 × 0,5 mm² arrivi a circa ${p.reach} m; per distanze maggiori porta 12 V e metti un convertitore da 12 a 5 V vicino al case, al riparo dall’acqua`, `5 V power supply, at least ${p.amp} A. A 2 × 0.5 mm² cable reaches about ${p.reach} m; for longer runs carry 12 V and put a 12 to 5 V converter near the case, sheltered from water`))(supply()) : tt(`Fusibile da circa 2 A sul positivo ${S.bn > 1 ? 'di ogni batteria' : 'della batteria'}`, `Fuse of about 2 A on the positive wire of ${S.bn > 1 ? 'each battery' : 'the battery'}`)]);
  const w = [];
  if (ext()) w.push(tt('Nel case entra solo bassa tensione: mai la 230 V. L’alimentatore resta al coperto, collegato a una presa protetta da salvavita.', 'Only low voltage enters the case: never mains. The power supply stays sheltered, on an outlet protected by a residual-current breaker.'),
    tt('Dai i 5 V dalla presa USB della scheda o dal suo pin 5V, mai sui pin della batteria (B+ o BAT) o sui 3,3 V: la romperesti. Controlla + e − con il multimetro prima di collegare.', 'Feed the 5 V through the board’s USB socket or its 5V pin, never through the battery pins (B+ or BAT) or 3.3 V: that would break it. Check + and − with a multimeter before connecting.'),
    tt('La spina USB non passa dal pressacavo: infila prima il cavo e monta dopo il connettore. Fagli fare una curva verso il basso, così l’acqua gocciola via.', 'The USB plug does not fit through the cable gland: pass the cable first and fit the connector afterwards. Give it a downward loop so water drips off.'),
    tt('Senza batteria il nodo si spegne appena manca la corrente e riparte da solo quando torna.', 'Without a battery the node turns off as soon as the power fails and restarts by itself when it returns.'));
  else {
  if (S.bn > 1) w.push(tt('Batterie in parallelo: stesso modello, stessa età, ognuna con la sua protezione. Collegale solo quando hanno la stessa tensione (differenza sotto 0,05 V), altrimenti passa una corrente pericolosa.', 'Batteries in parallel: same model, same age, each with its own protection. Connect them only when they are at the same voltage (less than 0.05 V apart), otherwise a dangerous current flows.'));
  w.push(S.chg ? tt('Il caricatore deve misurare la temperatura della cella (sensore NTC) e fermarsi sotto 0 °C e sopra 45 °C.', 'The charger must measure the cell temperature (NTC sensor) and stop below 0 °C and above 45 °C.') : tt('Hai tolto il caricatore solare: quello della scheda spesso dà solo 100 mA e può non misurare la temperatura. Imposta la sua corrente nella vista Energia.', 'You removed the solar charger: the one on the board often gives only 100 mA and may not measure temperature. Set its current in the Energy view.'));
  }
  if (!S.iron) w.push(tt('Le viti della piastra fanno il filetto nella plastica: vanno dritte, piano e senza forzare. Se le rimonti, girale prima al contrario finché ritrovano lo stesso filetto. Prova prima su un pezzetto stampato: se girano a vuoto riduci il foro, se si spacca allargalo.', 'The plate screws cut their own thread in the plastic: drive them straight, slowly and without forcing. When refitting them, first turn them backwards until they find the same thread. Try it on a small printed piece first: if they spin freely make the hole smaller, if it cracks make it larger.'));
  if (n > 1) w.push(tt('Più radio LoRa vicine sulla stessa frequenza si disturbano quando una trasmette. Distanzia le antenne il più possibile, meglio se una fuori dal case.', 'LoRa radios close together on the same frequency disturb each other when one transmits. Keep the antennas as far apart as you can, ideally with one away from the case.'));
  if (S.sup) w.push(tt('Supporto antenne: infila gli anelli dall’alto sulle antenne già avvitate e solo dopo stringi la fascetta, senza forzarle di lato.', 'Antenna support: slide the rings from above onto the antennas once they are screwed in, and only then tighten the strap, without forcing them sideways.'));
  if (S.gps || S.ble) w.push(tt('Per GPS e Bluetooth esterni la scheda deve avere la presa per l’antenna. Non scambiarle con quella LoRa, che è da 868 MHz.', 'For external GPS and Bluetooth the board must have an antenna socket. Do not mix them up with the LoRa antenna, which is 868 MHz.'));
  w.push(tt('Stampa in PETG o ASA: il PLA al sole si ammorbidisce.', 'Print in PETG or ASA: PLA softens in the sun.'), tt('Il calcolo del vento è una stima e non sostituisce una prova: più il case è grande, più vento prende. Provalo a terra e sotto l’acqua, vuoto, prima di metterlo in alto.', 'The wind figures are an estimate and do not replace a test: the bigger the case, the more wind it catches. Try it empty, on the ground and under water spray, before putting it up high.'), hasVent() ? tt('Lascia asciugare del tutto il silicone nella cava prima di chiudere, altrimenti incolla il coperchio. Metti silicone attorno alle antenne e lascia liberi lo sfiato e le due tacche in basso.', 'Let the silicone in the groove cure fully before closing, or it will glue the lid shut. Put silicone around the antennas, and keep the vent and the two notches at the bottom clear.') : tt('Lascia asciugare del tutto il silicone nella cava prima di chiudere, altrimenti incolla il coperchio. Metti silicone attorno alle antenne e lascia libere le due tacche in basso. Senza sfiato chiudi il case in una giornata asciutta e mettici una bustina di silica gel.', 'Let the silicone in the groove cure fully before closing, or it will glue the lid shut. Put silicone around the antennas, and keep the two notches at the bottom clear. With no vent, close the case on a dry day and put a silica gel sachet inside.'), tt('Misura i pezzi veri: gli ingombri qui sono stime. Prima dell’uso fai controllare il progetto a una persona competente.', 'Measure the real parts: the sizes here are estimates. Have a competent person check the project before you use it.'));
  li('warn', w);
}
const NAMES = { body: [nn('Corpo', 'Body'), { toString: () => S.iron ? tt('corpo_scatola.stl', 'case_body.stl') : tt('corpo_scatola_senza_saldatore.stl', 'case_body_no_soldering.stl') }, nn('appoggiato sul retro', 'lying on its back')], lid: [nn('Coperchio', 'Lid'), nn('coperchio.stl', 'lid.stl'), nn('faccia esterna sul piatto', 'outer face on the bed')], tray: [nn('Piastra interna', 'Inner plate'), nn('piastra_interna.stl', 'inner_plate.stl'), nn('piatta', 'flat')],
  mount: [nn('Attacco al palo', 'Pole mount'), nn('attacco_palo_stampane_2.stl', 'pole_mount_print_2.stl'), nn('stampane 2, in piedi', 'print 2, standing up')], support: [nn('Supporto antenne', 'Antenna support'), nn('supporto_antenne.stl', 'antenna_support.stl'), nn('piatto, senza supporti di stampa', 'flat, no print supports')] };
$('dl').innerHTML = Object.entries(NAMES).map(([k, v]) => `<button class="main" id="dl-${k}" disabled></button>`).join('');
// STL in testo: stesso modello, per chi non può scaricare
function ascii(t) { const r = v => +v.toFixed(4), o = ['solid case']; for (let i = 0; i < t.length; i += 9) { o.push('facet normal 0 0 0\nouter loop'); for (let j = i; j < i + 9; j += 3) o.push(`vertex ${r(t[j])} ${r(t[j + 1])} ${r(t[j + 2])}`); o.push('endloop\nendfacet'); } return o.join('\n') + '\nendsolid case\n'; }
let saver = null;
for (const k in NAMES) $('dl-' + k).onclick = async () => {
  if (!out) return;
  const manual = why => { $('msg').textContent = why + tt(' Copia il pezzo come testo, incollalo in un editor e salvalo come ', ' Copy the part as text, paste it into an editor and save it as ') + NAMES[k][1] + '. '; const c = document.createElement('button'); c.id = 'copy'; c.textContent = tt('Copia ', 'Copy ') + String(NAMES[k][0]).toLowerCase();
    c.onclick = async () => { try { await navigator.clipboard.writeText(ascii(out.parts[k].tris)); c.textContent = tt('Copiato', 'Copied'); } catch { c.textContent = tt('Il browser blocca anche la copia', 'The browser blocks copying too'); } }; $('msg').append(c); };
  if (!saver) return manual(tt('Qui il salvataggio diretto non è disponibile.', 'Saving directly is not available here.'));
  try { await saver.save({ filename: String(NAMES[k][1]), data: G.stl(out.parts[k].tris) }); $('msg').textContent = NAMES[k][1] + tt(' inviato al browser: guarda nei download.', ' sent to the browser: check your downloads.'); }
  catch (e) { if (e.code === 'declined') $('msg').textContent = tt('Salvataggio annullato.', 'Save cancelled.'); else if (e.code === 'rate_limited') $('msg').textContent = tt('C’è già una richiesta aperta. Chiudila e riprova.', 'A request is already open. Close it and try again.'); else manual(tt('Il browser ha bloccato il salvataggio.', 'The browser blocked the save.')); }
};
window.claude?.use?.('downloads').then(d => { saver = d; }, () => {});
// Fuori da Claude: download normale del browser
if (!window.claude) saver = { save: async ({ filename, data }) => { const u = URL.createObjectURL(new Blob([data], { type: 'model/stl' })), l = document.createElement('a'); l.href = u; l.download = filename; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };

// ---- scena 3D
let ren, scene, cam, orb, model, openLid = true, pole = true, first = true, rear = false;
function setup() {
  try { ren = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { ren = softRenderer(); }
  ren.setPixelRatio(Math.min(2, devicePixelRatio)); $('stage').prepend(ren.domElement);
  // Se la scheda video si blocca a pagina aperta, si continua in software
  ren.domElement.addEventListener('webglcontextlost', () => { orb.dispose(); ren.domElement.remove(); ren = softRenderer(); $(mode === 'monta' ? 'mstage' : 'stage').prepend(ren.domElement); controls(); fitStage(); });
  scene = new T.Scene(); cam = new T.PerspectiveCamera(32, 1, 10, 20000);
  scene.add(new T.HemisphereLight(0xffffff, 0x8093a8, .75)); const sun = new T.DirectionalLight(0xfff1d0, .75); sun.position.set(-300, 500, 500); scene.add(sun);
  const back = new T.DirectionalLight(0xffffff, .3); back.position.set(300, 100, -500); scene.add(back);
  controls(); const stageSize = new ResizeObserver(fitStage); stageSize.observe($('stage')); stageSize.observe($('mstage'));
}
function controls() {
  const at = orb?.target.clone(); orb = new T.OrbitControls(cam, ren.domElement); if (at) orb.target.copy(at);
  orb.enablePan = false; orb.enableZoom = false; orb.addEventListener('change', render); ren.domElement.style.touchAction = 'pan-y';
}
function fitStage() { if (!ren.domElement.clientWidth) return; const w = ren.domElement.clientWidth || 1, h = ren.domElement.clientHeight || 1; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (mode === 'monta') { eye = null; act(); } else { frame(); render(); } }
// Disegno 3D senza WebGL, per i browser che lo bloccano. Scrive i pixel e non li rilegge mai:
// le protezioni contro il tracciamento via canvas quindi non lo disturbano.
function softRenderer() {
  const cv = document.createElement('canvas'), cx = cv.getContext('2d'); let img, px, zb, w = 1, h = 1;
  const M = new T.Matrix4(), sun = new T.Vector3(-300, 500, 500).normalize(), back = new T.Vector3(300, 100, -500).normalize();
  const load = (o, cam) => { // vertici sullo schermo (x, y, profondità) e nel mondo
    const p = o.geometry.attributes.position, n = p.count, a = p.array, s = new Float32Array(n * 3), g = new Float32Array(n * 3), e = o.matrixWorld.elements;
    M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(o.matrixWorld); const m = M.elements;
    for (let i = 0; i < n * 3; i += 3) {
      const x = a[i], y = a[i + 1], z = a[i + 2], k = m[3] * x + m[7] * y + m[11] * z + m[15];
      s[i] = ((m[0] * x + m[4] * y + m[8] * z + m[12]) / k + 1) * w / 2; s[i + 1] = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / k) * h / 2; s[i + 2] = k > 1 ? (m[2] * x + m[6] * y + m[10] * z + m[14]) / k : NaN;
      for (let j = 0; j < 3; j++) g[i + j] = e[j] * x + e[4 + j] * y + e[8 + j] * z + e[12 + j];
    }
    return { s, g, n, ix: o.geometry.index?.array };
  };
  function mesh(o, cam) {
    const { s, g, n, ix } = load(o, cam), c = o.material.color, N = Math.min(ix ? ix.length : n, o.geometry.drawRange.count);
    for (let t = 0; t < N; t += 3) {
      const A = 3 * (ix ? ix[t] : t), B = 3 * (ix ? ix[t + 1] : t + 1), C = 3 * (ix ? ix[t + 2] : t + 2);
      const ax = s[A], ay = s[A + 1], bx = s[B], by = s[B + 1], qx = s[C], qy = s[C + 1], area = (bx - ax) * (qy - ay) - (by - ay) * (qx - ax);
      if (!(area < 0)) continue; // faccia girata di spalle
      const ux = g[B] - g[A], uy = g[B + 1] - g[A + 1], uz = g[B + 2] - g[A + 2], vx = g[C] - g[A], vy = g[C + 1] - g[A + 1], vz = g[C + 2] - g[A + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const f = Math.min(1.05, .52 + .1 * ny + .42 * Math.max(0, nx * sun.x + ny * sun.y + nz * sun.z) + .14 * Math.max(0, nx * back.x + ny * back.y + nz * back.z));
      const col = 0xff000000 | Math.min(255, c.b * 255 * f) << 16 | Math.min(255, c.g * 255 * f) << 8 | Math.min(255, c.r * 255 * f);
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, qx) - .5)), x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, qx) - .5));
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, qy) - .5)), y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, qy) - .5));
      const d1x = (qy - ay) / area, d1y = -(qx - ax) / area, d2x = -(by - ay) / area, d2y = (bx - ax) / area, az = s[A + 2], zb1 = s[B + 2] - az, zc1 = s[C + 2] - az;
      for (let y = y0; y <= y1; y++) {
        let k1 = (x0 + .5 - ax) * d1x + (y + .5 - ay) * d1y, k2 = (x0 + .5 - ax) * d2x + (y + .5 - ay) * d2y;
        for (let x = x0, i = y * w + x0; x <= x1; x++, i++, k1 += d1x, k2 += d2x) {
          if (k1 < 0 || k2 < 0 || k1 + k2 > 1) continue;
          const z = az + k1 * zb1 + k2 * zc1; if (z < zb[i]) { zb[i] = z; px[i] = col; }
        }
      }
    }
  }
  function lines(o, cam) {
    const { s, n } = load(o, cam);
    for (let i = 0; i < n * 3; i += 6) {
      const dx = s[i + 3] - s[i], dy = s[i + 4] - s[i + 1], dz = s[i + 5] - s[i + 2], k = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))); if (!(k < 5000)) continue;
      for (let j = 0; j <= k; j++) {
        const f = k ? j / k : 0, x = s[i] + dx * f | 0, y = s[i + 1] + dy * f | 0; if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const q = y * w + x; if (s[i + 2] + dz * f > zb[q] + 1e-4 || zb[q] > 1) continue;
        const v = px[q]; px[q] = 0xff000000 | ((v >> 16 & 255) * .68 + 15) << 16 | ((v >> 8 & 255) * .68 + 8) << 8 | ((v & 255) * .68 + 4); zb[q] -= 2e-4;
      }
    }
  }
  return { domElement: cv, soft: true, setPixelRatio() {},
    setSize(a, b) { const r = Math.min(1.5, devicePixelRatio || 1); w = cv.width = Math.max(1, a * r | 0); h = cv.height = Math.max(1, b * r | 0); img = cx.createImageData(w, h); px = new Uint32Array(img.data.buffer); zb = new Float32Array(w * h); },
    render(sc, cam) {
      if (!img) return; sc.updateMatrixWorld(); cam.updateMatrixWorld(); px.fill(0); zb.fill(2);
      sc.traverseVisible(o => { if (o.isMesh) mesh(o, cam); }); sc.traverseVisible(o => { if (o.isLineSegments) lines(o, cam); });
      cx.putImageData(img, 0, 0);
    } };
}
let asked = 0; const render = () => { if (ren && !asked) asked = requestAnimationFrame(() => { asked = 0; ren.render(scene, cam); labels(); }); };
function frame(dir) {
  if (!out) return; const { W, H } = out.L;
  const v = dir || cam.position.clone().sub(orb.target).normalize(); if (first && !dir) return;
  const wide = openLid && !rear && !boom, tall = Math.min(S.sup ? 420 : 200, S.antL * 10), g = W * .47 + 16, z0 = -2 * g - 56, z1 = out.L.rim + 4 * g + 34;
  let span = Math.max(H + tall + 75, (W * (wide ? 2.25 : 1.15) + 60) / cam.aspect), y = (tall - 27) / 2;
  if (boom) { // teleobiettivo: i pezzi lontani restano della stessa grandezza e non si coprono; spazio per i nomi sopra e sotto
    const top = H / 2 + Math.max(40 + Math.min(260, S.antL * 10), S.sup ? 40 + S.antL * S.at / 10 : 0), low = -H / 2 - 40; span = Math.max(top - low + 150, ((z1 - z0) * .93 + W * .5 + 60) / cam.aspect); y = (top + low) / 2 - 12;
  }
  cam.fov = boom ? 10 : 32; orb.target.set(wide ? W * .52 : 0, y, boom ? (z0 + z1) / 2 : 10); cam.position.copy(orb.target).addScaledVector(v, span / 2 / Math.tan(cam.fov / 2 * Math.PI / 180) + (boom ? 0 : 80));
  const far = cam.position.distanceTo(orb.target); cam.near = far * .3; cam.far = far * 3; cam.updateProjectionMatrix(); orb.update();
}
function mesh(tris, color, line) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(tris, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, roughness: .75, flatShading: true }));
  if (line !== false) m.add(new T.LineSegments(new T.EdgesGeometry(g, 30), new T.LineBasicMaterial({ color: 0x14151d, transparent: true, opacity: .35 })));
  return m;
}
function prim(geo, color, x, y, z, rx = 0) { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color, roughness: .6 })); m.position.set(x, y, z); m.rotation.x = rx; return m; }
// Ogni oggetto sa dove sta montato (home) e di quanto si sposta quando si smonta (out)
let path = null;
// Pistola per silicone: la punta sta nell'origine e il corpo va verso +Y
function gun() {
  const g = new T.Group(), add = (geo, c, x, y, z, rz = 0) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c, roughness: .55 })); m.position.set(x, y, z); m.rotation.z = rz; g.add(m); }, C = (a, b, h) => new T.CylinderGeometry(a, b, h, 20), B = (x, y, z) => new T.BoxGeometry(x, y, z);
  add(C(4.5, 1.3, 34), 0xe9ecf2, 0, 17, 0); add(C(6, 6, 5), 0xe9ecf2, 0, 36, 0); add(C(13, 13, 76), 0xf4f6f8, 0, 76, 0); add(C(13.4, 13.4, 34), 0x67ea94, 0, 78, 0);
  add(C(14.5, 14.5, 4), 0x4b4e66, 0, 39, 0); add(C(14.5, 14.5, 5), 0x4b4e66, 0, 116, 0); add(B(5, 80, 9), 0x4b4e66, 0, 77, -15);
  add(B(12, 15, 13), 0x4b4e66, 0, 126, 0); add(B(11, 52, 11), 0x4b4e66, 24, 131, 0, 1.25); add(B(7, 42, 7), 0x9aa0b5, 22, 112, 0, 1.05); add(C(2.2, 2.2, 52), 0x9aa0b5, 0, 158, 0); add(B(16, 4, 4), 0x9aa0b5, 5, 184, 0);
  return g;
}
let G3 = {}, K = 0, boom = false, mode = 'modello';
const FRONT = [-.5, .3, .82], BACK = [.6, .3, -.75], SPLIT = [-.9, .3, .42], SPLITB = [-.9, .3, -.42], vec = a => new T.Vector3(...a).normalize();
function show() {
  if (!ren || !out) return; const { L, parts } = out;
  if (model) { scene.remove(model); model.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  model = new T.Group(); G3 = {}; const cyl = (r, h, n = 28) => new T.CylinderGeometry(r, r, h, n);
  const put = (name, m, x = 0, y = 0, z = 0) => { m.userData = { home: m.position.clone(), out: new T.Vector3(x, y, z) }; (G3[name] ||= []).push(m); model.add(m); return m; };
  put('body', mesh(parts.body.tris, 0xe6e2d6));
  const tr = mesh(parts.tray.tris, 0xc9d3dc); tr.position.z = L.back + 5; put('tray', tr, 0, 0, 80);
  for (const [n, t, c, l] of [['lid', parts.lid.tris, 0xf6f3ea], ['cord', parts.cord.tris, 0xcf6a43, false]]) { const m = mesh(t, c, l); m.position.z = L.rim + L.lidT; put(n, m, 0, 0, n === 'lid' ? 190 : 160); }
  const quad = (x, y) => [[-x, -y], [x, -y], [-x, y], [x, y]], brass = 0xd8b04a, steel = 0x8d969f, lx = L.lidW / 2 - 6, ly = L.lidH / 2 - 6, tx = L.trayW / 2 - 11.5, ty = L.trayH / 2 - 6.5;
  for (const [x, y] of quad(lx, ly)) { if (S.iron) put('inserts', prim(cyl(2.4, 6, 14), brass, x, y, L.rim - 2.9, Math.PI / 2), 0, 0, 45); else put('lidnuts', prim(cyl(3.175, 2.4, 6), steel, x, y, L.rim - 4.2, Math.PI / 2), Math.sign(x) * 34, 0, 0); put('lscrews', prim(cyl(2.9, 2.4, 14), steel, x, y, L.rim + L.lidT - 1.2, Math.PI / 2), 0, 0, 235); put('lscrews', prim(cyl(1.5, 12, 10), steel, x, y, L.rim + L.lidT - 8, Math.PI / 2), 0, 0, 235); }
  for (const [x, y] of quad(tx, ty)) { if (S.iron) put('inserts', prim(cyl(2.4, 5.5, 14), brass, x, y, L.back + 2.1, Math.PI / 2), 0, 0, 45); put('tscrews', prim(cyl(2.8, 2, 14), steel, x, y, L.back + 9, Math.PI / 2), 0, 0, 105); put('tscrews', prim(cyl(1.5, 8, 10), steel, x, y, L.back + 4.5, Math.PI / 2), 0, 0, 105); }
  const op = options();
  for (const m of [-1, 1]) {
    const a = mesh(parts.mount.tris, 0x9db3a7); a.rotation.x = -Math.PI / 2; a.position.y = m * L.tie - 20; put('mounts', a, 0, 0, -60);
    const t = mesh(parts.strapBox.tris, 0x14151d, false); t.rotation.x = -Math.PI / 2; t.position.y = a.position.y; put('straps', t, 0, 0, -150);
    for (const [x, q] of quad(35, 12)) {
      const y = m * L.tie + q; put('bolts', prim(cyl(4.2, 5), steel, x, y, -13.5, Math.PI / 2), 0, 0, -105); put('bolts', prim(cyl(op.bolt / 2, 25, 14), steel, x, y, 1.5, Math.PI / 2), 0, 0, -105);
      const n = prim(cyl(op.nutAF / 2 / .866, op.nutH, 6), steel, x, y, 7 + L.nutT / 2, Math.PI / 2); put('nuts', n, Math.sign(x) * (L.W / 2 - 35 + 28), 0, 0);
    }
  }
  const slots = G.tieSlots(L);
  L.placed.forEach((p, i) => {
    const from = [G3.comps?.length || 0, G3.ties?.length || 0], z = L.back + 8, box = (w, h, t, c, dx = 0, dy = 0, dz = 0) => put('comps', prim(new T.BoxGeometry(w, h, t), c, p.x + dx, p.y + dy, z + dz + t / 2), 0, 0, 115); let high = p.t;
    if (p.kind === 'bat' && p.key !== 'lipo') {
      const long = Math.max(p.w, p.h), d = Math.min(p.w, p.h) - 3; box(p.w, p.h, p.t * .35, 0x24303d); high = p.t / 2 + 1 + d / 2;
      const c = prim(cyl(d / 2, long - 8), 0xe2572e, p.x, p.y, z + p.t / 2 + 1); if (p.w > p.h) c.rotation.z = Math.PI / 2; put('comps', c, 0, 0, 115);
    } else if (p.kind === 'bat') box(p.w, p.h, p.t, 0xb9c4ce);
    else if (p.kind === 'board') { high = 2 + Math.max(2, p.t * .45); box(p.w, p.h, 2, 0x167a4a); box(p.w * .7, p.h * .3, Math.max(2, p.t * .3), 0xc8ccd0, 0, p.h * .28, 2); box(p.w * .7, p.h * .45, Math.max(2, p.t * .45), 0x1d232b, 0, -p.h * .18, 2); }
    else { box(p.w, p.h, 2, 0x2456b8); box(p.w * .5, p.h * .3, Math.max(2, p.t - 2), 0x1d232b, 0, 0, 2); }
    for (let j = 0; j < 4; j += 2) { // fascette piccole: due fianchi e un ponte sopra il pezzo
      const [u, v] = [slots[i * 4 + j], slots[i * 4 + j + 1]], across = Math.abs(u.x - v.x) > Math.abs(u.y - v.y), len = across ? v.x - u.x : v.y - u.y, tie = (w, h, t, x, y, zc) => put('ties', prim(new T.BoxGeometry(w, h, t), 0x14151d, x, y, zc), 0, 0, 150);
      tie(across ? len + 1.2 : 2.5, across ? 2.5 : len + 1.2, 1.2, (u.x + v.x) / 2, (u.y + v.y) / 2, z + high + .7);
      for (const e of [u, v]) tie(across ? 1.2 : 2.5, across ? 2.5 : 1.2, high + 3, e.x, e.y, z + high / 2 - 1);
    }
    G3.comps.slice(from[0]).concat(G3.ties.slice(from[1])).forEach(m => m.userData.turn = i);
  });
  // Solo per il montaggio: fili indicativi, cordone di silicone e pistola
  const cells = L.placed.filter(p => p.kind === 'bat'), bats = cells.length ? cells : [{ x: L.low[0].x, y: 16 - L.H / 2, h: 0, t: 0 }], zt = L.back + 8;
  const wire = (a, b, c, o) => { const p = (q, dx) => new T.Vector3(q.x + dx, q.y + Math.min(q.h, 60) * .3, zt + q.t * .8), u = p(a, o), v = p(b, o), mid = u.clone().add(v).multiplyScalar(.5); mid.z += 16; mid.y += o * 2; const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([u, mid, v]), 14, 1.1, 5), new T.MeshStandardMaterial({ color: c, roughness: .6 })); put('wires', m, 0, 0, 60); };
  L.placed.forEach(p => { if (p.kind === 'bat') return; const b = bats.reduce((x, q) => Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(x.x - p.x, x.y - p.y) ? q : x); wire(p, b, 0xd23b2f, -3); wire(p, b, 0x14151d, 3); });
  for (let i = 1; i < bats.length; i++) { wire(bats[i - 1], bats[i], 0xd23b2f, -3); wire(bats[i - 1], bats[i], 0x14151d, 3); }
  const gw = (L.lidW - 7.4) / 2, gh = (L.lidH - 7.4) / 2, gr = 22, loop = [];
  for (const [sx, sy, a0] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (let i = 0; i <= 8; i++) { const a = (a0 + i * 11.25) * Math.PI / 180; loop.push(new T.Vector3(sx * (gw - gr) + gr * Math.cos(a), sy * (gh - gr) + gr * Math.sin(a), L.lidT - .4)); }
  path = new T.CatmullRomCurve3(loop, true, 'catmullrom', .1); const bd = new T.Mesh(new T.TubeGeometry(path, 160, 1.9, 7, true), new T.MeshStandardMaterial({ color: 0xcf6a43, roughness: .3 })); put('bead', bd);
  put('gun', gun());
  for (const { x, kind } of L.top) {
    const up = m => put('tops', m, 0, 60, 0);
    if (kind === 'lora') { up(prim(cyl(4.5, 14), brass, x, L.H / 2 + 7, L.portZ)); const h = S.antL * 10, r = S.antD / 2; up(prim(new T.CylinderGeometry(r * .8, r, h, 24), 0x8f94ab, x, L.H / 2 + 13 + h / 2, L.portZ)); }
    else { up(prim(cyl(4.5, 8), brass, x, L.H / 2 + 5, L.portZ)); up(prim(cyl(9, 12), 0xf4f6f8, x, L.H / 2 + 14, L.portZ)); }
  }
  for (const { x, kind } of L.low) {
    const dn = m => put('ports', m, 0, -45, 0);
    if (kind === 'gland') dn(prim(cyl(8, 14), 0x3b3f4d, x, -L.H / 2 - 7, L.portZ)); else if (kind === 'vent') dn(prim(cyl(8, 6), 0x5c6470, x, -L.H / 2 - 3, L.portZ));
    else { dn(prim(cyl(4.5, 8), brass, x, -L.H / 2 - 4, L.portZ)); dn(prim(cyl(4, 34), 0x8f94ab, x, -L.H / 2 - 25, L.portZ)); }
  }
  const hi = L.H / 2 + 10 + S.antL * S.at / 10, roof = S.sup ? hi + 14 : L.tie + 30, foot = -L.tie - 30; // il palo solo dove è attaccato
  if (S.sup) { const a = mesh(parts.support.tris, 0x9db3a7); a.rotation.x = Math.PI / 2; a.position.set(0, hi + 8, -16); put('support', a, 0, 60, 0); const t = mesh(parts.strapSup.tris, 0x14151d, false); t.rotation.x = Math.PI / 2; t.position.copy(a.position); put('strapSup', t, 0, 0, -150); }
  put('pole', prim(cyl(S.opt.pole / 2, roof - foot), 0x9aa5b0, 0, (roof + foot) / 2, -(16 + S.opt.pole * .5774)), 0, 0, -150);
  scene.add(model);
  if (mode === 'monta') { act(); return; }
  pose(); if (first) { frame(vec(FRONT)); first = false; } else frame(); render();
}
const place = (name, k, dx = 0, dy = 0, dz = 0) => { for (const m of G3[name] || []) { m.visible = true; m.position.copy(m.userData.home).addScaledVector(m.userData.out, k); m.position.x += dx; m.position.y += dy; m.position.z += dz; } };
const hide = name => { for (const m of G3[name] || []) m.visible = false; };
// Coperchio e cordino: k = 0 aperto di fianco con la guarnizione in vista, k = 1 chiuso
function lidAt(k, name, lift = 0) {
  const { L } = out; for (const m of G3[name] || []) {
    const u = Math.min(1, k / .6), v = Math.max(0, (k - .6) / .4), side = L.W * 1.12, z0 = L.rim - 10, z1 = L.rim + L.lidT + 90;
    m.visible = true; m.rotation.y = -.35 + (Math.PI + .35) * u; m.position.set(side * (1 - u), 0, (z0 + (z1 - z0) * u) * (1 - v) + (L.rim + L.lidT) * v + lift);
  }
}
// Vista normale ed esploso
function pose() {
  const split = K > 0, far = spread(); for (const n in G3) { place(n, 0); if (split) for (const m of G3[n]) { const d = far[n] || [0, 0, 0]; m.position.set(m.position.x + d[0] * K, m.position.y + d[1] * K, m.position.z + d[2] * K); } }
  if (split) for (const n of ['nuts', 'inserts', 'lidnuts', 'bolts', 'tscrews', 'lscrews', 'ties']) hide(n); // la minuteria si vede nel montaggio
  for (const n of ['lid', 'cord']) { if (split || !openLid) for (const m of G3[n]) m.rotation.y = Math.PI; else lidAt(0, n); }
  for (const n of ['bead', 'gun', 'wires']) hide(n);
  if (openLid && !split) hide('lscrews'); if (!pole) for (const n of ['pole', 'straps', 'strapSup']) hide(n);
}
function explode(on) {
  boom = on; const k0 = K, t0 = performance.now(), end = on ? 1 : 0; frame(vec(on ? SPLIT : rear ? BACK : FRONT));
  const go = t => { if (mode !== 'modello' || boom !== on) return; const u = calm.matches ? 1 : Math.min(1, (t - t0) / 700), e = u * u * (3 - 2 * u); K = k0 + (end - k0) * e; pose(); render(); if (u < 1) requestAnimationFrame(go); }; requestAnimationFrame(go);
}
// Esploso: tutto in fila lungo l'asse davanti-dietro, con spazio sufficiente perché nessun pezzo copra l'altro
function spread() {
  const { L } = out, g = L.W * .47 + 16, front = L.rim + 18;
  return { pole: [0, 0, -2 * g], straps: [0, 0, -2 * g], support: [0, 0, -2 * g], strapSup: [0, 0, -2 * g], mounts: [0, 0, -g], tops: [0, 30, 0], ports: [0, -22, 0],
    tray: [0, 0, front + g - L.back - 5], comps: [0, 0, front + 2 * g - L.back - 8], cord: [0, 0, front + 3 * g - L.rim], lid: [0, 0, front + 4 * g - L.rim] };
}
// I nomi stanno sopra o sotto il pezzo, alternati. La linea parte dal bordo del pezzo e va verso l'esterno, senza attraversarlo
const NAMED = [['pole', nn('Palo', 'Pole'), 1], ['mounts', nn('Attacchi', 'Mounts'), -1], ['body', nn('Corpo', 'Body'), -1], ['tray', nn('Piastra', 'Plate'), 1], ['comps', nn('Batterie e schede', 'Batteries and boards'), -1], ['cord', nn('Guarnizione', 'Gasket'), 1], ['lid', nn('Coperchio', 'Lid'), -1]];
function labels() {
  const s = $('labels'); if (mode !== 'modello' || K < .98 || !G3.body) { if (s.innerHTML) s.innerHTML = ''; return; }
  const w = ren.domElement.clientWidth, h = ren.domElement.clientHeight, size = w > 520 ? 15 : 12, boxOf = n => {
    const r = [1e9, 1e9, -1e9, -1e9]; for (const m of G3[n] || []) { if (!m.visible) continue; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; m.updateMatrixWorld();
      for (let i = 0; i < 8; i++) { const v = new T.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).project(cam), x = (v.x + 1) * w / 2, y = (1 - v.y) * h / 2; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); } } return r; };
  const all = NAMED.map(([n, t, side]) => ({ n, t: n === 'comps' && ext() ? tt('Schede', 'Boards') : String(t), side, b: boxOf(n) })).map(o => size < 15 && o.n === 'comps' && !ext() ? { ...o, t: tt('Elettronica', 'Electronics') } : o).filter(o => o.b[0] < 1e8), draw = [];
  for (const side of [1, -1]) {
    const row = all.filter(o => o.side === side).map(o => ({ ...o, x: (o.b[0] + o.b[2]) / 2, half: o.t.length * size * .29 })).sort((a, b) => a.x - b.x), rows = [-1e9, -1e9, -1e9];
    // Una quota comune, oltre il più sporgente dei pezzi di quel lato; se due nomi si toccano, il secondo scala di una riga
    const edge = side > 0 ? Math.min(...all.map(o => o.n === 'pole' && S.sup ? 1e9 : o.b[1])) : Math.max(...all.map(o => o.b[3]));
    for (const o of row) { const x = Math.max(o.half + 4, Math.min(w - o.half - 4, o.x)); let i = rows.findIndex(e => x - o.half > e + 3); if (i < 0) i = 2; rows[i] = x + o.half;
      const y0 = side > 0 ? o.b[1] - 4 : o.b[3] + 4, y = side > 0 ? Math.min(edge, o.b[1]) - 20 - i * (size + 6) : Math.max(edge, 0) + 22 + i * (size + 6); draw.push([x, y0, side > 0 ? y + 5 : y - size, y, o.t]); }
  }
  // Nomi sempre dentro il riquadro
  for (const d of draw) { const up = Math.max(0, d[3] - (h - 5)), dn = Math.max(0, size + 2 - d[3]); d[2] += dn - up; d[3] += dn - up; }
  const tp = boxOf('tops'); s.setAttribute('viewBox', `0 0 ${w} ${h}`); s.style.height = h + 'px';
  s.innerHTML = draw.map(([x, y0, y1, y, t]) => `${Math.abs(y1 - y0) > 5 ? `<path d="M${x} ${y0}V${y1}"/>` : ''}<text x="${x}" y="${y}" text-anchor="middle" style="font-size:${size}px">${t}</text>`).join('') + `<text x="${tp[2] + 8}" y="${Math.max(size + 2, tp[1] + size + 4)}" style="font-size:${size}px">${tt('Antenne', 'Antennas')}</text>`;
}
const viewNames = () => { $('v-open').textContent = openLid ? tt('Coperchio aperto', 'Lid open') : tt('Coperchio chiuso', 'Lid closed'); $('v-back').textContent = rear ? tt('Gira sul davanti', 'Turn to front') : tt('Gira sul retro', 'Turn to back'); };
const press = (id, f) => $(id).onclick = () => { const v = $(id).getAttribute('aria-pressed') !== 'true'; $(id).setAttribute('aria-pressed', v); f(v); };
const refresh = () => { if (out && ren) { pose(); frame(); render(); } };
press('v-open', v => { openLid = v; viewNames(); if (boom) { boom = false; K = 0; $('v-boom').setAttribute('aria-pressed', false); frame(vec(rear ? BACK : FRONT)); } refresh(); }); press('v-pole', v => { pole = v; refresh(); });
press('v-boom', v => { if (out && ren) explode(v); });
$('v-back').onclick = () => { if (!out || !ren) return; rear = !rear; viewNames(); frame(vec(boom ? rear ? SPLITB : SPLIT : rear ? BACK : FRONT)); render(); };

// ---- come si monta: stessi pezzi del modello, un passo alla volta
const VIEW = { front: [FRONT, 0, 0, 1.15, 90], back: [BACK, 0, 0, 1.15, 110], low: [[-.45, -.42, .8], 0, -.1, 1.15, 110], tall: [[-.5, .12, .85], 0, .5, 1.15, 90], side: [[-.28, .3, .91], .56, 0, 2.5, 70], lid: [[-.2, .2, .96], 1.2, .12, 1.5, 130] };
const steps = () => [
  S.iron ? { k: 'inserts', t: tt('Inserti M3', 'M3 inserts'), d: tt('Con il saldatore caldo spingi 4 inserti sul bordo e 4 sulle colonnine in fondo, dritti e a filo.', 'With a hot soldering iron, push 4 inserts into the rim and 4 into the posts at the back, straight and flush.'), v: 'front' }
    : { k: 'lidnuts', t: tt('Dadi del coperchio', 'Lid nuts'), d: tt('Infila 4 dadi M3 inox nelle fessure dei fianchi, vicino al bordo, fino in fondo. Una goccia di silicone li tiene fermi.', 'Slide 4 stainless M3 nuts into the slots in the sides, near the rim, all the way in. A drop of silicone keeps them in place.'), v: 'front' },
  { k: 'nuts', t: tt('Dadi nei fianchi', 'Nuts in the sides'), d: tt(`Infila gli 8 dadi M${options().bolt} nelle fessure, 4 per lato, fino in fondo.`, `Slide the 8 M${options().bolt} nuts into the slots, 4 per side, all the way in.`), v: 'front' },
  { k: 'mounts', t: tt('Attacchi al palo', 'Pole mounts'), d: tt('Appoggia i due attacchi sul retro e allinea i fori.', 'Place the two mounts on the back and line up the holes.'), v: 'back' },
  { k: 'bolts', t: tt('Bulloni', 'Bolts'), d: tt(`Avvita 8 bulloni M${options().bolt} × 25 con rondella, in diagonale, senza schiacciare la plastica.`, `Screw in 8 M${options().bolt} × 25 bolts with washers, diagonally, without crushing the plastic.`), v: 'back' },
  { k: 'ports', t: hasVent() ? tt('Pressacavo e sfiato', 'Cable gland and vent') : tt('Pressacavo', 'Cable gland'), d: hasVent() ? tt('Vanno sotto, con la guarnizione all’esterno e il dado all’interno.', 'They go underneath, with the seal outside and the nut inside.') : tt('Va sotto, con la guarnizione all’esterno e il dado all’interno.', 'It goes underneath, with the seal outside and the nut inside.'), v: 'low' },
  { k: 'tops', t: tt('Antenne', 'Antennas'), d: tt('Monta i connettori sopra con O-ring e avvita le antenne. Fallo prima di dare corrente.', 'Fit the connectors on top with O-rings and screw on the antennas. Do this before powering up.'), v: 'tall' },
  { k: 'comps', t: tt('Pezzi sulla piastra', 'Parts on the plate'), d: ext() ? tt('Appoggia le schede al loro posto, una alla volta.', 'Put the boards in place, one at a time.') : tt('Appoggia batterie, schede e caricatore al loro posto, uno alla volta.', 'Put the batteries, boards and charger in place, one at a time.'), v: 'side', s: 5 },
  { k: 'ties', t: tt('Fascette piccole', 'Small zip ties'), d: ext() ? tt('Due per pezzo, di traverso, nelle asole sui lati lunghi, senza stringere troppo.', 'Two per part, across it, through the slots on the long sides, without overtightening.') : tt('Due per pezzo, di traverso, nelle asole sui lati lunghi. Sulle batterie non stringere troppo.', 'Two per part, across it, through the slots on the long sides. Do not overtighten on the batteries.'), v: 'side', s: 5 },
  { k: 'wires', t: tt('Fili', 'Wires'), d: ext() ? tt('Passa il cavo dal pressacavo e porta i 5 V alla presa USB o al pin 5V di ogni scheda, con l’alimentatore staccato. Controlla + e − con il multimetro. Qui i fili sono indicativi.', 'Pass the cable through the gland and bring 5 V to the USB socket or 5V pin of each board, with the power supply unplugged. Check + and − with a multimeter. The wires here are only indicative.') : tt('Collega tutto con le batterie staccate e controlla + e − con il multimetro. Qui i fili sono indicativi, non uno schema.', 'Wire everything with the batteries disconnected and check + and − with a multimeter. The wires here are only indicative, not a wiring diagram.'), v: 'side' },
  { k: 'tray', t: tt('Piastra nel case', 'Plate into the case'), d: tt('Collega il cavetto di ogni antenna alla sua scheda e infila la piastra dal davanti.', 'Connect each antenna lead to its board and slide the plate in from the front.'), v: 'side' },
  { k: 'tscrews', t: tt('Viti della piastra', 'Plate screws'), d: !S.iron ? tt('4 viti M3 × 8, dritte e piano: fanno da sole il filetto nella plastica. Fermati appena la piastra è ferma, poi prova il nodo prima di chiudere.', '4 M3 × 8 screws, straight and slowly: they cut their own thread in the plastic. Stop as soon as the plate is held, then test the node before closing.') : tt('Fissala con 4 viti M3 × 8. Poi prova il nodo, prima di chiudere.', 'Fix it with 4 M3 × 8 screws. Then test the node before closing.'), v: 'side' },
  { k: 'bead', t: tt('Silicone nella cava', 'Silicone in the groove'), d: tt('Con la pistola stendi un cordone continuo di silicone neutro nella cava del coperchio, alto circa 1 mm più del bordo.', 'With the gun, lay a continuous bead of neutral silicone in the lid groove, about 1 mm higher than the edge.'), v: 'lid', s: 8 },
  { k: 'dry', t: tt('Lascia asciugare', 'Let it cure'), d: tt('Aspetta almeno 24 ore a coperchio aperto, o il tempo scritto sul tubetto. Asciutto fa da guarnizione e non incolla il coperchio.', 'Wait at least 24 hours with the lid open, or the time written on the tube. Once cured it works as a gasket and does not glue the lid.'), v: 'lid', s: 5 },
  { k: 'lid', t: tt('Inserisci il coperchio', 'Fit the lid'), d: tt('Quando il silicone è asciutto, gira il coperchio e infilalo dritto nella sua sede.', 'When the silicone has cured, turn the lid over and push it straight into its seat.'), v: 'side', s: 4.5 },
  { k: 'lscrews', t: tt('Viti del coperchio', 'Lid screws'), d: !S.iron ? tt('4 viti M3 × 12 nei dadi, prima tutte imboccate a mano, poi poco alla volta e in diagonale, finché il silicone è schiacciato ovunque.', '4 M3 × 12 screws into the nuts: start them all by hand, then tighten a little at a time and diagonally, until the silicone is compressed all round.') : tt('4 viti M3 × 12, poco alla volta e in diagonale, finché il silicone è schiacciato ovunque.', '4 M3 × 12 screws, a little at a time and diagonally, until the silicone is compressed all round.'), v: 'front' },
  { k: 'pole', t: tt('Sul palo', 'On the pole'), d: tt('Appoggia le due V al palo, con le antenne in alto.', 'Rest the two V shapes against the pole, antennas up.'), v: 'back' },
  { k: 'straps', t: tt('Fascette sul palo', 'Pole straps'), d: tt('Passane una dietro ogni attacco e stringi. Tira la scatola: non deve muoversi.', 'Pass one behind each mount and tighten. Pull on the box: it must not move.'), v: 'back' },
  ...(S.sup ? [{ k: 'support', t: tt('Supporto antenne', 'Antenna support'), d: tt('Infila gli anelli dall’alto sulle antenne già avvitate.', 'Slide the rings from above onto the antennas once they are screwed in.'), v: 'tall' }, { k: 'strapSup', t: tt('Fascetta del supporto', 'Support strap'), d: tt('Stringila attorno al palo, senza forzare le antenne di lato.', 'Tighten it around the pole, without forcing the antennas sideways.'), v: 'tall' }] : [])];
let st = 0, pr = 0, rolling = true, eye = null, tick0 = 0, looping = false;
const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, SLOW = 3.4;
function act() {
  if (!out || !ren || !G3.body || mode !== 'monta') return; const all = steps(), { L } = out; st = Math.min(st, all.length - 1); const now = all[st], at = Object.fromEntries(all.map((x, i) => [x.k, i]));
  const q = ease(pr / .85), part = k => at[k] === undefined || at[k] > st ? -1 : at[k] < st ? 1 : q; // -1 non ancora, 1 montato
  for (const n in G3) hide(n); place('body', 0);
  for (const n of ['inserts', 'lidnuts', 'nuts', 'mounts', 'bolts', 'ports', 'tops', 'tscrews', 'lscrews', 'pole', 'straps', 'support', 'strapSup']) if (part(n) >= 0) place(n, (1 - part(n)) * (n === 'tops' ? 1.4 : 1));
  // La piastra si prepara di fianco, un pezzo alla volta, poi entra dal davanti
  if (st >= at.comps) {
    const u = Math.max(0, part('tray')), m = Math.min(1, u / .55), v = Math.max(0, (u - .55) / .45), d = [L.W * 1.14 * (1 - m), 0, (20 + 70 * m) * (1 - v)], n = L.placed.length; place('tray', 0, ...d);
    for (const g of ['comps', 'ties']) { if (part(g) < 0) continue; place(g, 0, ...d); if (st === at[g]) for (const o of G3[g]) { const e = ease(pr / .9 * n - o.userData.turn); o.visible = pr / .9 * n > o.userData.turn; o.position.addScaledVector(o.userData.out, (1 - e) * .7); } }
    if (part('wires') >= 0) place('wires', 1 - part('wires'), ...d);
  }
  // Coperchio di fianco: silicone, attesa, poi si chiude
  $('m-clock').hidden = now.k !== 'dry';
  if (st >= at.bead) {
    const c = Math.max(0, part('lid')), b = G3.bead[0], f = st === at.bead ? Math.min(1, Math.max(0, (pr - .08) / .84)) : 1, total = b.geometry.index.count, dry = st > at.dry ? 1 : st === at.dry ? pr : 0; lidAt(c, 'lid'); lidAt(c, 'bead');
    b.geometry.setDrawRange(0, Math.floor(f * 160) * 42); if (f >= 1) b.geometry.setDrawRange(0, total); b.visible = f > 0;
    b.material.color.setHex(0xf09a70).lerp(new T.Color(0xb9532f), dry); b.material.roughness = .15 + .75 * dry;
    if (st === at.bead) { const g = G3.gun[0], tip = path.getPointAt(f % 1); b.updateMatrixWorld(); tip.applyMatrix4(b.matrixWorld); const away = pr < .08 ? 1 - pr / .08 : pr > .92 ? (pr - .92) / .08 : 0; g.visible = away < .98; g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(.5, .42, .76).normalize()); g.position.copy(tip).add(new T.Vector3(90, 60, 120).multiplyScalar(away)); g.position.z += 1; }
    if (st === at.dry) { const h = Math.round(24 * Math.min(1, pr / .9)); $('m-hours').textContent = h + tt(' ore', ' hours'); $('m-hand').setAttribute('transform', `rotate(${pr / .9 * 720 % 360} 24 24)`); }
  }
  // Camera: scivola da una vista alla successiva
  const [dir, fx, fy, fw, pad] = VIEW[now.v], tall = Math.min(S.sup && st >= at.support ? 700 : 200, S.antL * 10), rise = now.v === 'tall' ? tall : 0, off = now.v === 'side' || now.v === 'lid', want = { d: vec(dir), x: off ? L.W * fx : 0, y: now.v === 'tall' ? rise * fy : L.H * fy, s: Math.max(L.H + rise + pad, (L.W * fw + 40) / cam.aspect) };
  const f = eye && !calm.matches && rolling ? Math.min(1, .02 + pr * .35) : 1; if (!eye) eye = want; else { eye.d = eye.d.clone().lerp(want.d, f).normalize(); for (const c of ['x', 'y', 's']) eye[c] += (want[c] - eye[c]) * f; }
  cam.fov = 32;
  if (!byHand) { orb.target.set(eye.x, eye.y, 20); cam.position.copy(orb.target).addScaledVector(eye.d, eye.s / 2 / Math.tan(16 * Math.PI / 180) + 80); const far = cam.position.distanceTo(orb.target); cam.near = far * .2; cam.far = far * 3; cam.updateProjectionMatrix(); orb.update(); }
  render();
  $('m-count').textContent = tt(`Passo ${st + 1} di ${all.length}`, `Step ${st + 1} of ${all.length}`); $('m-title').textContent = now.t; if ($('m-desc').textContent !== now.d) $('m-desc').textContent = now.d;
  const over = st === all.length - 1 && pr >= 1; $('m-play').textContent = over ? tt('Rivedi', 'Replay') : rolling ? tt('Ferma', 'Pause') : tt('Avvia', 'Play'); $('m-prev').disabled = st === 0; $('m-next').disabled = st === all.length - 1;
  $('m-bar').innerHTML = all.map((_, i) => `<i><b style="width:${i < st ? 100 : i === st ? Math.min(100, pr * 100) : 0}%"></b></i>`).join('');
}
let byHand = false, rest = 0;
function roll() {
  if (looping) return; looping = true; tick0 = performance.now();
  const go = t => {
    if (mode !== 'monta' || !rolling || !G3.body) { looping = false; return; } const d = Math.min(.1, (t - tick0) / 1000); tick0 = t;
    if (pr < 1) { pr = Math.min(1, pr + d / (steps()[st].s || SLOW)); act(); } else if ((rest += d) > 2) { if (st < steps().length - 1) { st++; pr = rest = 0; byHand = false; act(); } else { rolling = false; looping = false; act(); return; } }
    requestAnimationFrame(go);
  }; requestAnimationFrame(go);
}
const jump = i => { st = i; rest = 0; byHand = false; pr = rolling && !calm.matches ? 0 : 1; act(); };
$('m-prev').onclick = () => jump(Math.max(0, st - 1)); $('m-next').onclick = () => jump(Math.min(steps().length - 1, st + 1));
$('m-play').onclick = () => { if (st === steps().length - 1 && pr >= 1) { st = 0; pr = rest = 0; eye = null; rolling = true; } else rolling = !rolling; act(); if (rolling) roll(); };
$('mstage').addEventListener('pointerdown', () => { byHand = true; });
// Un solo disegno 3D per tutta la pagina: si sposta nella vista aperta
function dock(t) {
  if (!ren) return; const m = t === 'stampa' ? 'monta' : 'modello', box = $(m === 'monta' ? 'mstage' : 'stage'); if (t !== 'stampa' && t !== 'modello') { mode = t; return; }
  if (ren.domElement.parentNode !== box) box.prepend(ren.domElement); mode = m; if (!out || !G3.body) return;
  if (m === 'monta') { eye = null; byHand = false; if (calm.matches) { rolling = false; pr = 1; } fitStage(); if (rolling) roll(); } else { pose(); frame(vec(boom ? SPLIT : rear ? BACK : FRONT)); fitStage(); }
}

function shape() {
  if (!G) return;
  try { out = G.make(items(), options()); } catch (e) { console.error(e); out = null; }
  for (const k in NAMES) { $('dl-' + k).disabled = !out; $('dl-' + k).hidden = k === 'support' && !S.sup; }
  if (!out) { $('dim').textContent = tt('Con queste misure il case non si può generare. Annulla l’ultima modifica.', 'The case cannot be generated with these sizes. Undo the last change.'); $('bedmsg').textContent = ''; return; }
  const { L } = out, grams = Object.entries(out.parts).reduce((a, [k, p]) => a + p.cc * ({ mount: 2, cord: 0, strapBox: 0, strapSup: 0 }[k] ?? 1), 0) * 1.27 * .75;
  $('dim').textContent = tt(`${nf(L.W)} × ${nf(L.H)} × ${nf(L.depth)} mm, circa ${nf(Math.round(grams / 10) * 10)} g di PETG`, `${nf(L.W)} × ${nf(L.H)} × ${nf(L.depth)} mm, about ${nf(Math.round(grams / 10) * 10)} g of PETG`);
  $('bedmsg').textContent = L.fit ? tt(`Sta sul piatto da ${nf(S.opt.bed)} mm`, `Fits the ${nf(S.opt.bed)} mm bed`) : tt(`Troppo grande per il piatto da ${nf(S.opt.bed)} mm: togli pezzi o dividi il nodo in due case`, `Too big for the ${nf(S.opt.bed)} mm bed: remove parts or split the node into two cases`);
  $('bedmsg').style.color = L.fit ? '' : 'var(--bad)';
  if ($('cordlen')) $('cordlen').textContent = tt(`Silicone neutro e pistola, per la guarnizione nella cava del coperchio (circa ${nf(L.cord / 10)} cm). In alternativa un cordino morbido in silicone espanso da ${nf(S.opt.cord, 1)} mm`, `Neutral silicone and a caulking gun, for the gasket in the lid groove (about ${nf(L.cord / 10)} cm). Or a soft ${nf(S.opt.cord, 1)} mm silicone foam cord`);
  blow(); scene2(); show();
}
// ---- menu: una vista alla volta, senza scorrere
const TABS = ['modello', 'vento', 'energia', 'stampa'];
function tab(t, focus) {
  if (!TABS.includes(t) || (ext() && t === 'energia')) t = 'modello'; S.tab = t; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  for (const x of TABS) { const b = $('t-' + x), on = x === t; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); }
  for (const e of document.querySelectorAll('[data-tab]')) e.hidden = e.dataset.tab !== t;
  scrollTo(0, 0); chart(); sketch(); scene2(); dock(t);
}
for (const t of TABS) $('t-' + t).onclick = () => tab(t);
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); { const on = TABS.filter(t => !$('t-' + t).hidden); tab(on[(on.indexOf(S.tab) + d + on.length) % on.length], true); }; } };

// ---- lingua: i testi fissi della pagina si ricordano in italiano e si riscrivono a ogni cambio
const fixed = [];
{ const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const k = n.nodeValue.trim(); if (k in PAGE && !/^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) { const v = n.nodeValue; fixed.push(() => { n.nodeValue = v.replace(k, () => tt(k, PAGE[k])); }); } }
  for (const e of document.querySelectorAll('[aria-label]')) { const k = e.getAttribute('aria-label'); if (k in PAGE) fixed.push(() => e.setAttribute('aria-label', tt(k, PAGE[k]))); } }
function speak() {
  document.documentElement.lang = getLang(); document.title = tt('Simulatore nodi solari', PAGE['Simulatore nodi solari']); for (const f of fixed) f();
  $('lang').textContent = tt('EN', 'IT'); $('lang').title = tt('Switch to English', 'Passa all’italiano'); $('lang').setAttribute('aria-label', $('lang').title); $('lang').lang = tt('en', 'it'); viewNames(); play(playing); $('msg').textContent = '';
}
$('lang').onclick = () => { putLang(tt('en', 'it')); try { if (/[?&]lang=/.test(location.search)) history.replaceState(null, '', location.pathname); } catch {} speak(); words(); forms(); draw(); };

let timer; function draw() { rows(); irons(); onlyUsed(); power(); lists(); clearTimeout(timer); timer = setTimeout(shape, 60); }

function start(d) {
  let old = null; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (d?.lang) putLang(d.lang); S = merge(d?.size ? d : old); speak(); build(); forms(); tab(S.tab); draw();
}
window.claude?.hot?.snapshot(() => ({ ...S, lang: getLang() }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
try { setup(); dock(S.tab); } catch (e) { console.error(e); ren = null; $('wait').textContent = tt('Vista 3D non disponibile in questo browser. Calcoli e file funzionano lo stesso.', '3D view not available in this browser. Calculations and files still work.'); }
(async () => {
  try {
    const { default: b64 } = await import('./manifold-wasm.js');
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const M = await Module({ instantiateWasm: (imp, ok) => { WebAssembly.instantiate(bytes, imp).then(r => ok(r.instance, r.module)); return {}; } });
    M.setup?.(); G = Geo(M); if (ren) $('wait').remove(); shape();
  } catch (e) { console.error(e); $('wait').textContent = typeof WebAssembly === 'undefined' || /wasm|WebAssembly/i.test(e?.message) ? tt('Il browser blocca WebAssembly, che serve a creare il case. Consentilo per questo sito e ricarica. I calcoli di energia funzionano lo stesso.', 'The browser blocks WebAssembly, which is needed to create the case. Allow it for this site and reload. The energy calculations still work.') : tt('Il generatore del case non è partito: ', 'The case generator did not start: ') + (e?.message || e); }
})();
