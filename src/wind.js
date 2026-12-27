import { nn } from './lang.js';
// Stima del vento, senza interfaccia. Forze in N, momenti in N·m, lunghezze in m, vento in km/h.
// Le capacità sono valori prudenti assunti, non certificati. La sede dell'antenna e gli attacchi
// vengono dalla prova di sforzo fatta sul primo case in PLA, riportata agli altri materiali.
const RHO = 1.25, CD_BOX = 1.3, CD_ROD = 1.2, SAFE = 2.5;
const SMA_MAX = 1.0;                                        // N·m sul connettore SMA
const SEAT = { petg: 2.0, asa: 1.75, pla: 2.2 };            // N·m sulla plastica attorno al connettore
const MOUNT = { petg: 550, asa: 480, pla: 600 };            // N per ramo di fascetta sull'attacco
const TIE = { inox: [800, 200], nylon: [300, 100] };        // tenuta e tiro iniziale, N
// dir: front, back, left o right, il lato da cui arriva il vento
// Punto in cui un appoggio azzera quasi la leva alla base: 58,6% della lunghezza (trave incastrata e appoggiata)
export const HOLD = 2 - Math.SQRT2;
export function wind({ sup, at = HOLD, dir, v, W, H, D, pole, ties, material, ants, len, dia, gps, ble, tieY, portZ, panelW }) {
  const q = 0.5 * RHO * (v / 3.6) ** 2, rod = (L, d) => q * CD_ROD * L * d;
  const lateral = dir === 'left' || dir === 'right', box = q * CD_BOX * (lateral ? D : W) * H, ant = rod(len, dia);
  // Trave incastrata al connettore e appoggiata all'anello, posto alla frazione at della lunghezza.
  // Per giochi e cedimenti si tiene almeno il 15% della leva
  const free = ant * (len / 2 + 0.01), bend = sup ? free * Math.max(0.15, Math.abs(4 * at - 2 - at * at) / 4) : free, held = sup ? ant * (6 - 4 * at + at * at) / (8 * at) : 0, puck = gps ? rod(0.02, 0.03) : 0, low = ble ? rod(0.1, 0.01) : 0;
  const top = ants * Math.abs(ant - held), pull = box + top + puck + low;
  const tip = (sup ? top * H / 2 + ants * bend : top * (H / 2 + len / 2)) + puck * H / 2 + low * (H / 2 + 0.05), [hold, pre] = TIE[ties];
  // Da davanti il vento preme la scatola sul palo; da dietro la stacca; di lato la spinge via dalla V.
  // Le antenne fanno leva in alto e caricano di più una delle due fascette
  const leg = Math.max(0, tip / (2 * tieY) + (dir === 'front' ? -pull / 2 : pull / 2)) / 2;
  // Rotazione attorno al palo. Davanti e dietro conta solo la spinta fuori centro (10% della larghezza)
  const arm = 0.016 + 0.5774 * pole;
  const twist = lateral ? box * (arm + D / 2) + (top + puck + low) * (arm + portZ) : box * 0.1 * W + (ants === 1 && !gps ? top * 0.025 : 0);
  const grip = 2 * 0.2 * 2 * pre * 2 * pole / 2;
  const list = [
    [nn('Connettore SMA dell’antenna', 'Antenna SMA connector'), SMA_MAX / bend], [nn('Plastica attorno all’antenna', 'Plastic around the antenna'), SEAT[material] / bend],
    ...(sup ? [[nn('Supporto dell’antenna sul palo', 'Antenna support on the pole'), grip / 2 / (ants * held * (lateral ? arm + portZ : ants === 1 ? 0.025 : 0.01))]] : []),
    [nn('Fascette e attacchi al palo', 'Pole straps and mounts'), Math.min(hold - pre, MOUNT[material] - pre) / leg], [nn('Presa sul palo, senza girare', 'Grip on the pole, without turning'), grip / twist],
  ].map(([name, margin]) => ({ name, margin, limit: v * Math.sqrt(Math.min(margin, 1e6) / SAFE) })); // la forza cresce col quadrato del vento
  return { q, box, ant, bend, free, held, pull, list, first: list.reduce((a, b) => b.limit < a.limit ? b : a), panel: q * CD_BOX * panelW / 170 };
}
