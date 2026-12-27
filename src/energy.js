// Modello energetico, senza interfaccia. Energie in Wh, correnti in mA lato batteria.
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
// Ore di sole pieno al giorno, piano a circa 60° verso sud: valori medi arrotondati, stimati
const SUN = [
  [2.2, 3.1, 4.2, 4.5, 4.9, 5.2, 5.6, 5.2, 4.4, 3.2, 2.2, 1.9],
  [2.9, 3.6, 4.5, 5.0, 5.4, 5.7, 6.1, 5.9, 5.2, 4.2, 3.0, 2.6],
  [3.3, 3.9, 4.8, 5.3, 5.6, 5.8, 6.1, 6.0, 5.4, 4.6, 3.6, 3.0]];
const V = 3.7, LOSS = 0.65, USABLE = 0.85;
// Anno di prova fisso: giorni coperti (12% del sole di un giorno sereno d'inverno, 25% d'estate) a blocchi, media del mese invariata
const SKY = (() => {
  let s = 20261227; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  let cloudy = false; const out = [];
  DAYS.forEach((n, m) => {
    const dark = [0, 1, 10, 11].includes(m), f = [];
    for (let i = 0; i < n; i++) { cloudy = rnd() < (cloudy ? (dark ? 0.75 : 0.5) : (dark ? 0.25 : 0.15)); f.push(cloudy ? (dark ? 0.12 : 0.25) : 1); }
    const avg = f.reduce((a, b) => a + b) / n; f.forEach(x => out.push([m, x / avg]));
  });
  return out;
})();
// Sole visto dal pannello. Le ore di SUN valgono per 60° verso sud: gli altri orientamenti si ricavano dal
// rapporto fra la luce sui due piani in un giorno tipo, diretta + diffusa + riflessa dal suolo
const LAT = [45.3, 42, 38], DECL = [-20.9, -13, -2.4, 9.4, 18.8, 23.1, 21.2, 13.5, 2.2, -9.6, -18.9, -23];
const DIFF = [.5, .48, .45, .45, .42, .4, .36, .37, .42, .47, .52, .53], R = Math.PI / 180, STEP = 0.25;
export const FACE = { sud: 0, ovest: 90, nord: 180, est: -90 };
export function sunAt(zone, m, h) { // altezza e direzione in radianti; direzione 0 = sud, positiva verso ovest
  const f = LAT[zone] * R, d = DECL[m] * R, H = (h - 12) * 15 * R, sa = Math.sin(f) * Math.sin(d) + Math.cos(f) * Math.cos(d) * Math.cos(H);
  return { alt: Math.asin(sa), az: Math.atan2(Math.cos(d) * Math.sin(H), Math.sin(f) * Math.cos(d) * Math.cos(H) - Math.cos(f) * Math.sin(d)) };
}
export const facing = (s, tilt, face) => Math.sin(s.alt) * Math.cos(tilt * R) + Math.cos(s.alt) * Math.sin(tilt * R) * Math.cos(s.az - FACE[face] * R);
const memo = {};
function plane(zone, m, tilt, face) {
  const key = [zone, m, tilt, face].join(); if (memo[key]) return memo[key];
  const pts = []; for (let h = STEP / 2; h < 24; h += STEP) { const s = sunAt(zone, m, h), sa = Math.sin(s.alt); pts.push(sa > 0.01 ? [0.7 ** (sa ** -0.678), sa, Math.max(0, facing(s, tilt, face))] : [0, 0, 0]); }
  const beam = pts.reduce((a, p) => a + p[0] * p[1], 0), sun = pts.reduce((a, p) => a + p[1], 0), D = beam * DIFF[m] / (1 - DIFF[m]), c = Math.cos(tilt * R);
  const hours = pts.map(([b, sa, k]) => { const d = D * sa / sun; return b * k + d * (1 + c) / 2 + 0.2 * (b * sa + d) * (1 - c) / 2; });
  return memo[key] = { hours, sum: hours.reduce((a, b) => a + b, 0) };
}
export const sunHours = (zone, m, tilt = 60, face = 'sud') => SUN[zone][m] * plane(zone, m, tilt, face).sum / plane(zone, m, 60, 'sud').sum;
// Giorno medio di un mese: potenza raccolta (W) ora per ora, con la stessa energia del calcolo annuale
export function dayOf({ panel, zone, shade, chmA, tilt, face }, m) {
  const h = sunHours(zone, m, tilt, face) * (1 - shade / 100), wh = Math.min(panel * h * LOSS, chmA / 1000 * 3.9 * h * 1.3), p = plane(zone, m, tilt, face);
  return { wh, watt: t => p.hours[Math.min(p.hours.length - 1, Math.floor(t / STEP))] / p.sum * wh / STEP };
}
export function energy({ tilt = 60, face = 'sud', n, mAh, load, panel, zone, shade, chmA }) {
  const cap = n * mAh * V / 1000 * USABLE, use = load * 24 * V / 1000;
  const got = (m, f) => { const h = sunHours(zone, m, tilt, face) * f * (1 - shade / 100); return Math.min(panel * h * LOSS, chmA / 1000 * 3.9 * h * 1.3); };
  let q = cap; const soc = []; let off = 0;
  for (let y = 0; y < 2; y++) for (const [m, f] of SKY) { // il primo anno serve solo a stabilizzare
    // Si parte dalla notte: la carica segnata è quella minima, all'alba
    let dead = 0; q -= use;
    if (q < 0) { dead = Math.min(1, -q / use); q = 0; }
    if (y) { soc.push(q / cap); off += dead; }
    q = Math.min(cap, q + got(m, f));
  }
  return { cap, use, days: use ? cap / use : Infinity, dec: got(11, 1), off, soc };
}
// Pannello più piccolo che non spegne mai il nodo nell'anno di prova
export function minPanel(p) { for (let w = 0.5; w <= 100; w += 0.5) if (energy({ ...p, panel: w }).off === 0) return w; return null; }
// Esame automatico: regge l'anno di prova? E un anno con il 30% di sole in meno? Se no, che cosa basta cambiare
const SIZES = [1, 2, 3, 5, 6, 10, 15, 20, 30, 50, 80, 100];
export function exam(p, light = p.load) {
  const hard = q => energy({ ...q, shade: 100 - (100 - q.shade) * 0.7 }).off === 0, now = energy(p), winter = t => [10, 11, 0].reduce((a, m) => a + sunHours(p.zone, m, t, 'sud'), 0);
  let tilt = 0; for (let t = 5; t <= 90; t += 5) if (winter(t) > winter(tilt)) tilt = t;
  const mine = [10, 11, 0].reduce((a, m) => a + sunHours(p.zone, m, p.tilt, p.face), 0), loss = 1 - mine / winter(tilt), low = now.soc.indexOf(Math.min(...now.soc));
  let d = low, month = 0; while (d >= DAYS[month]) d -= DAYS[month++];
  const state = now.off > 0 ? 'no' : hard(p) ? 'ok' : 'poco', fixes = [], best = { ...p, face: 'sud', tilt };
  if (state !== 'ok') {
    const bigger = q => SIZES.find(w => w > q.panel && hard({ ...q, panel: w }));
    if (loss > 0.03 && hard(best)) fixes.push({ face: 'sud', tilt });
    const w1 = bigger(p), w2 = loss > 0.03 ? bigger(best) : 0; if (w1) fixes.push({ panel: w1 });
    if (w2 && w2 !== w1 && !hard(best)) fixes.push({ face: 'sud', tilt, panel: w2 });
    for (let n = p.n + 1; n <= 12; n++) if (hard({ ...p, n })) { fixes.push({ bn: n }); break; }
    // Schede ESP32 sostituite con nRF52840: spesso è la modifica che costa meno
    if (light < p.load && hard({ ...p, load: light })) fixes.unshift({ swap: true });
    // Nessuna modifica singola basta: la combinazione con meno batterie, senza superare mezza capacità in corrente
    const combo = load => {
      for (let n = p.n; n <= 12; n++) for (const chmA of [p.chmA, 1000, 2000, 3000]) for (const w of SIZES)
        if (chmA >= p.chmA && chmA <= n * p.mAh / 2 && w >= p.panel && hard({ ...best, load, chmA, n, panel: w })) return { swap: load < p.load, face: 'sud', tilt, panel: w, bn: n, chmA };
    };
    if (!fixes.length) for (const load of light < p.load ? [light, p.load] : [p.load]) { const f = combo(load); if (f) fixes.push(f); }
  }
  return { state, now, loss, tilt, low: Math.min(...now.soc), month, fixes };
}
export { DAYS };
