// Geometria del case: usata dalla pagina e dalle prove. Unità: mm.
// Assi di stampa: X larghezza, Y altezza (alto = +), Z profondità (retro = 0).
export function Geo(M) {
  const { Manifold, CrossSection } = M;
  // Ogni solido creato viene liberato a fine calcolo, per non riempire la memoria
  let bin = [];
  const own = g => (bin.push(g), g);
  const free = () => { bin.forEach(g => g.delete()); bin = []; };
  const union = (...g) => own(Manifold.union(g));
  const subtract = (a, ...c) => own(Manifold.difference([a, ...c]));
  const hull = (...g) => own(Manifold.hull(g));
  const move = (v, g) => own(g.translate(v));
  const turn = (v, g) => own(g.rotate(v));
  const poly = (pts, h) => own(own(new CrossSection([pts], 'NonZero')).extrude(h));

  const GAP = 8, HOOD = 18, LID_T = 8, BEAD = 2.5, GROOVE = 2.2, MOUNT_X = 35, MOUNT_Y = 12, TALL = 40;

  // Mattone da coordinate minime e massime
  const box = (x0, y0, z0, x1, y1, z1) => move([x0, y0, z0], own(Manifold.cube([x1 - x0, y1 - y0, z1 - z0])));
  const cyl = (x, y, z0, z1, d) => move([x, y, z0], own(Manifold.cylinder(z1 - z0, d / 2, d / 2, 40)));
  // Foro lungo Y (pareti sopra e sotto)
  const cylY = (x, z, y0, y1, d) => move([x, y1, z], turn([90, 0, 0], own(Manifold.cylinder(y1 - y0, d / 2, d / 2, 40))));
  const slab = (w, h, r, z0, z1) => {
    const p = [];
    [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => {
      for (let i = 0; i <= 10; i++) { const a = (q + i / 10) * Math.PI / 2; p.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]); }
    });
    return move([0, 0, z0], poly(p, z1 - z0));
  };
  const loft = (w0, h0, r0, z0, w1, h1, r1, z1) => hull(slab(w0, h0, r0, z0, z0 + 0.01), slab(w1, h1, r1, z1 - 0.01, z1));

  // Prova larghezze, ordini e versi diversi. Ogni pezzo va nel punto più alto libero (le schede per
  // prime, vicino alle antenne). Vince la scatola più compatta che sta sul piatto.
  // o.gps e o.ble: diametro del foro in mm, oppure 0 se non serve
  function layout(items, o) {
    const n = items.filter(i => i.kind === 'board').length;
    const gps = o.gps ? 1 : 0, ble = o.ble ? 1 : 0, nTop = n + gps, vent = o.vent ? 1 : 0, nLow = 1 + ble + vent; // LoRa e GPS sopra; pressacavo, Bluetooth e sfiato sotto
    const slack = 21.8 + 2 * (o.gap ?? 5); // bocca (21,8 mm meno della scatola) più il gioco della piastra sui due lati
    const minW = Math.max(104, (nTop - 1) * 28 + 48, nLow * 25 + 29);
    const orders = [(a, b) => b.h - a.h || b.w - a.w, (a, b) => b.w - a.w || b.h - a.h, (a, b) => b.w * b.h - a.w * a.h];
    let best = null;
    for (const lieBat of [0, 1]) for (const lieChg of [0, 1]) for (const boardFirst of [1, 0]) for (const ord of orders) {
      const list = items.map(i => (lieBat && i.kind === 'bat') || (lieChg && i.kind === 'chg') ? { ...i, w: i.h, h: i.w, lying: true } : i)
        .sort((a, b) => boardFirst * ((b.kind === 'board') - (a.kind === 'board')) || ord(a, b));
      const widest = Math.max(...list.map(i => i.w));
      for (let lim = widest; lim <= Math.max(widest, 360); lim += 6) {
        const put = [];
        for (const it of list) {
          let spot = null;
          for (const x of [0, ...put.map(p => p.l + p.w + GAP)]) {
            if (x + it.w > lim) continue;
            const top = Math.max(0, ...put.filter(p => p.l < x + it.w + GAP - 0.01 && x < p.l + p.w + GAP - 0.01).map(p => p.d + p.h + GAP));
            if (!spot || top < spot.d - 0.01 || (top < spot.d + 0.01 && x < spot.l)) spot = { l: x, d: top };
          }
          put.push({ ...it, ...spot });
        }
        const cw = Math.max(...put.map(p => p.l + p.w)), ch = Math.max(...put.map(p => p.d + p.h));
        // La piastra passa dalla bocca con gioco, con le viti nelle strisce sopra e sotto
        const W = Math.ceil(Math.max(minW, cw + 11 + slack - 1e-6)), H = Math.ceil(Math.max(134, ch + 22 + slack - 1e-6));
        const fit = W <= o.bed - 4 && H <= o.bed - 4;
        const score = (fit ? 0 : 1e6 + 1e3 * Math.max(W, H)) + W * H + 12 * Math.abs(H - W * 1.25) + (boardFirst ? 0 : 600);
        if (!best || score < best.score) best = { score, fit, W, H, put, cw, ch };
      }
    }
    const placed = best.put.map(p => ({ ...p, x: p.l + p.w / 2 - best.cw / 2, y: best.ch / 2 - p.d - p.h / 2 }));
    const tall = Math.max(...items.map(i => i.t));
    // Retro pieno: 7 mm davanti al dado, dado con gioco, 2 mm di fondo per la punta, 3 mm verso l'interno
    const play = 2 * o.play, nutW = o.nutAF + play, nutT = o.nutH + play, bolt = o.bolt + play;
    const back = Math.ceil(7 + nutT + 2 + 3), rim = back + Math.max(38, Math.ceil(tall + 19));
    // Il foro GPS sta in mezzo, così le antenne LoRa restano distanti
    const kinds = Array(nTop).fill('lora'); if (gps) kinds[Math.floor(nTop / 2)] = 'gps';
    const top = kinds.map((kind, i) => ({ kind, x: nTop === 1 ? 25 : (i - (nTop - 1) / 2) * Math.min(60, (best.W - 48) / (nTop - 1)) }));
    const low = ['gland', ...Array(ble).fill('ble'), ...Array(vent).fill('vent')].map((kind, i) => ({ kind, x: (i - (nLow - 1) / 2) * (nLow === 2 ? 50 : 25) }));
    const lidW = best.W - 7.4, lidH = best.H - 7.4;
    return { ...best, placed, back, rim, depth: rim + HOOD, nutW, nutT, bolt, top, low, portZ: rim - 22, tie: best.H / 2 - 26,
      lidW, lidH, openW: lidW - 14.4, openH: lidH - 14.4, trayW: best.W - slack, trayH: best.H - slack, lidT: LID_T,
      halfV: Math.max(17, o.pole / 4 + 3.4), cord: Math.ceil((2 * (lidW - 7.4 + lidH - 7.4) - 8 * 22 + 2 * Math.PI * 22) / 10) * 10 };
  }
  const four = (x, y) => [[-x, -y], [x, -y], [-x, y], [x, y]];
  const lidScrews = L => four(L.lidW / 2 - 6, L.lidH / 2 - 6);
  const trayScrews = L => four(L.trayW / 2 - 11.5, L.trayH / 2 - 6.5);

  // Corpo: stampa sdraiato sul retro. Coperchio incassato, visiera che scende sui fianchi
  function body(L, o) {
    const { W, H, back: B, rim: R } = L, bot = -H / 2, c = [];
    // Il bordo davanti arretra verso il basso con una curva
    const y0 = bot + 40, y1 = H / 2 + 1, curve = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [y0 + (y1 - y0) * t, R + LID_T + (HOOD - LID_T) * (0.28 * t + 0.72 * t * t)]; });
    c.push(move([-W, 0, 0], turn([90, 0, 90], poly([[bot - 5, R + HOOD + 5], [bot - 5, R + LID_T], ...curve, [y1, R + HOOD + 5]], 2 * W))));
    c.push(slab(L.lidW + 1, L.lidH + 1, 10.8, R, R + HOOD + 1));                       // sede del coperchio
    c.push(slab(L.openW, L.openH, 18.5, R - 6.01, R + 1));                               // bocca
    c.push(loft(W - 8, H - 8, 25.4, R - 12.91, L.openW, L.openH, 18.5, R - 6));         // raccordo a 45°, senza supporti
    c.push(slab(W - 8, H - 8, 25.4, B, R - 12.9));                                       // vano
    for (const x of [-20, 20]) c.push(box(x - 4, bot - 1, R - 1.5, x + 4, bot + 5, R + HOOD + 1)); // scolo e leva
    const floor = Math.max(20, L.low.at(-1).x + 12); c.push(box(-floor, bot + 4, B, floor, bot + 22, R - 10));                                  // fondo piano per i dadi
    c.push(box(-41, -L.tie + 20, 5, 41, L.tie - 20, B + 1));                             // alleggerimento
    for (const { x } of L.top) c.push(box(x - 9, H / 2 - 15, R - 28, x + 9, H / 2 - 3, R - 10));
    for (const [x, y] of lidScrews(L)) {
      if (!o.cold) { c.push(cyl(x, y, R - 9, R + 1, o.insert)); continue; }
      // Senza saldatore: dado M3 infilato dal fianco. La fessura resta fuori dalla guarnizione e non tocca il vano
      const w = 5.5 + 2 * o.play, s = Math.sign(x), a = x - s * w * 0.5774, z = s * (W / 2 + 1);
      c.push(cyl(x, y, R - 9, R + 1, 3.4), box(Math.min(a, z), y - w / 2, R - 5.4 - 2 * o.play, Math.max(a, z), y + w / 2, R - 3));
    }
    for (const m of [-1, 1]) for (const [x, q] of four(MOUNT_X, MOUNT_Y)) {
      const y = m * L.tie + q, s = Math.sign(x), a = x - s * L.nutW * 0.5774, z = s * (W / 2 + 1);
      c.push(cyl(x, y, -1, B - 3, L.bolt), box(Math.min(a, z), y - L.nutW / 2, 7, Math.max(a, z), y + L.nutW / 2, 7 + L.nutT));
    }
    for (const { x, kind } of L.low) c.push(cylY(x, L.portZ, bot - 1, bot + 5, kind === 'ble' ? o.ble : o[kind]));
    let g = subtract(slab(W, H, 14, 0, R + HOOD), ...c);
    const posts = trayScrews(L).map(([x, y]) => cyl(x, y, B - 1, B + 5, 9));
    const collars = L.top.map(({ x, kind }) => cylY(x, L.portZ, H / 2 - 1, H / 2 + 1.5, Math.max(16, (kind === 'gps' ? o.gps : o.sma) + 5)));      // collarino: l'acqua non ristagna
    return subtract(union(g, ...posts, ...collars), ...trayScrews(L).map(([x, y]) => cyl(x, y, B - 2, B + 6, o.cold ? o.tap : o.insert)),
      ...L.top.map(({ x, kind }) => cylY(x, L.portZ, H / 2 - 6, H / 2 + 2, kind === 'gps' ? o.gps : o.sma)));
  }

  // Coperchio: faccia esterna sul piatto (Z = 0), guarnizione e labbro verso l'alto
  const ring = (L, g, z0, z1) => subtract(slab(L.lidW - 7.4 + g, L.lidH - 7.4 + g, 22 + g / 2, z0, z1), slab(L.lidW - 7.4 - g, L.lidH - 7.4 - g, 22 - g / 2, z0 - 1, z1 + 1));
  function lid(L, o) {
    const T = LID_T, c = [ring(L, o.cord + 0.8, T - GROOVE, T + 1)]; // cava del cordino, all'interno delle viti
    for (const [x, y] of lidScrews(L)) c.push(cyl(x, y, -1, T + 1, 3.4), cyl(x, y, -1, T - 5.5, 6.2));
    const wy = -L.lidH / 2 + 18, wave = [[27.5, 25], [19.5, 17], [11.5, 9]].map(([a, b]) => subtract(cyl(0, wy, -1, 0.6, 2 * a), cyl(0, wy, -2, 1, 2 * b)));
    c.push(own(union(...wave).intersect(move([0, wy, -1], poly([[0, 0], [40, 40], [-40, 40]], 1.6)))), cyl(0, wy + 2, -1, 0.6, 6));
    const plate = union(loft(L.lidW - 2 * BEAD, L.lidH - 2 * BEAD, 10.3 - BEAD, 0, L.lidW, L.lidH, 10.3, BEAD), slab(L.lidW, L.lidH, 10.3, BEAD - 0.005, T),
      subtract(slab(L.openW - 1, L.openH - 1, 18, T - 1, T + 4), slab(L.openW - 7, L.openH - 7, 15, T - 2, T + 5)));
    return subtract(plate, ...c);
  }
  // Cordino schiacciato, solo da mostrare: si compra
  const cord = L => ring(L, 3.4, LID_T - GROOVE, LID_T);

  // Due fascette per pezzo, sempre messe di traverso: le quattro asole stanno sui lati lunghi.
  // Ogni fascetta si sposta un po' se la sua asola cadrebbe su una vite, su un pezzo o su un'altra asola
  function tieSlots(L) {
    const out = [], screws = trayScrews(L), hit = (r, q, m) => Math.abs(r.x - q.x) < (r.w + q.w) / 2 + m && Math.abs(r.y - q.y) < (r.h + q.h) / 2 + m;
    for (const it of L.placed) {
      const tall = it.h >= it.w, long = Math.max(it.w, it.h), off = Math.min(it.w, it.h) / 2 + 1.9, mine = [];
      for (const f of [-1, 1]) {
        const pair = c => [-1, 1].map(s => tall ? { x: it.x + s * off, y: it.y + f * c, w: 2.4, h: 4.8 } : { x: it.x + f * c, y: it.y + s * off, w: 4.8, h: 2.4 });
        const free = p => p.every(r => out.concat(mine).every(q => !hit(r, q, 1.4)) && screws.every(([x, y]) => !hit(r, { x, y, w: 6.4, h: 6.4 }, 0.6)) && L.placed.every(q => q === it || !hit(r, q, 0.1)));
        const tries = [.28, .32, .24, .36, .2, .4, .16, .44, .12].map(k => Math.max(4.4, k * long));
        mine.push(...pair(tries.find(c => free(pair(c))) ?? tries[0]));
      }
      out.push(...mine);
    }
    return out;
  }
  function tray(L) {
    const cut = trayScrews(L).map(([x, y]) => cyl(x, y, -1, 4, 3.4));
    for (const r of tieSlots(L)) cut.push(box(r.x - r.w / 2, r.y - r.h / 2, -1, r.x + r.w / 2, r.y + r.h / 2, 4));
    return subtract(slab(L.trayW, L.trayH, 18, 0, 3), ...cut);
  }

  // Attacco al palo, in piedi sul piatto: Y va verso il palo, Z è l'altezza
  function mount(L, o) {
    const hv = L.halfV, a = hv - 3.4, top = 16 + a * 0.5774, w = 44, F = 10;
    const cs = own(new CrossSection([[[-w, 0], [w, 0], [w, F], [hv, F], [hv, top], [a, top], [0, 16], [-a, top], [-hv, top], [-hv, F], [-w, F]]], 'NonZero'));
    // Raccordi: 2,5 mm negli angoli interni, 1 mm negli spigoli
    const round = own(own(own(cs.offset(2.5, 'Round')).offset(-3.5, 'Round')).offset(1, 'Round'));
    const bevel = [-1, 1].flatMap(sx => [0, 1].map(k => { const z = k ? TALL : 0, d = k ? -7 : 7, e = k ? 1 : -1;
      return hull(box(sx * w - 7, -1, z - 0.01, sx * w + 7, 60, z + 0.01), box(sx > 0 ? w - 0.01 : -w - 1, -1, Math.min(z, z + d), sx > 0 ? w + 1 : -w + 0.01, 60, Math.max(z, z + d))); }));
    // La fascetta gira dietro la V e la stringe contro il palo
    const core = own(own(own(new CrossSection([[[-hv, 4], [hv, 4], [hv, 80], [-hv, 80]]], 'NonZero')).offset(-10, 'Round')).offset(10, 'Round'));
    const z0 = (TALL - o.tie) / 2, z1 = (TALL + o.tie) / 2;
    const channel = subtract(box(-hv - 6, -1, z0, hv + 6, 40, z1), move([0, 0, -1], own(core.extrude(TALL + 2))));
    const slope = move([-hv - 6, 0, 0], turn([90, 0, 90], poly([[-1, z0 - 5], [4, z0], [4, z1], [-1, z1 + 5]], 2 * hv + 12)));
    const holes = four(MOUNT_X, MOUNT_Y).map(([x, z]) => cylY(x, TALL / 2 + z, -1, F + 1, L.bolt));
    return subtract(own(round.extrude(TALL)), ...bevel, channel, slope, ...holes);
  }

  const CS = CrossSection, disc = (x, y, d) => own(own(CS.circle(d, 64)).translate([x, y]));
  // Supporto antenne, sdraiato sul piatto: stesso attacco a V con feritoia per la fascetta della scatola,
  // più un braccio e un anello per ogni antenna LoRa. Y = 0 è il fondo della V, le antenne stanno a portZ + 16
  function support(L, o) {
    const hv = L.halfV, a = hv - 3.4, up = a * 0.5774, ya = L.portZ + 16, r = o.antD / 2 + 1;
    const block = own(new CS([[[-hv - 5, 30], [-hv - 5, 17], [-hv, 17], [-hv, -up], [-a, -up], [0, 0], [a, -up], [hv, -up], [hv, 17], [hv + 5, 17], [hv + 5, 30]]], 'NonZero'));
    const xs = L.top.filter(t => t.kind === 'lora').map(t => t.x);
    const arms = xs.map(x => own(own(CS.hull([disc(Math.max(-10, Math.min(10, x)), 23, 8), disc(x, ya, r + 5)])).extrude(16)));
    // Feritoia passante, aperta sui due fianchi: la fascetta gira dietro la V e attorno al palo
    const core = own(own(own(new CS([[[-hv, -60], [hv, -60], [hv, 12], [-hv, 12]]], 'NonZero')).offset(-8, 'Round')).offset(8, 'Round'));
    const z0 = (TALL - o.tie) / 2, z1 = z0 + o.tie, channel = subtract(box(-hv - 6, -40, z0, hv + 6, 17, z1), move([0, 0, -1], own(core.extrude(TALL + 2))));
    return subtract(union(own(block.extrude(TALL)), ...arms), channel, ...xs.map(x => cyl(x, ya, -1, 17, 2 * r)));
  }
  // Fascette strette attorno al palo, solo da mostrare: y0 è il dorso della V su cui premono, s il verso del palo
  function strap(L, o, y0, yp, s) {
    const hv = L.halfV - 0.5, w = Math.min(12, o.tie - 2), corner = x => disc(x, y0 + s * 9, 9), inner = own(CS.hull([corner(hv - 9), corner(9 - hv), disc(0, yp, o.pole / 2)]));
    return move([0, 0, (TALL - w) / 2], own(own(own(inner.offset(1.4, 'Round')).subtract(inner)).extrude(w)));
  }

  // Triangoli del pezzo
  function tris(g) {
    const m = g.getMesh(), k = m.numProp, v = m.vertProperties, out = new Float32Array(m.triVerts.length * 3);
    m.triVerts.forEach((i, j) => { out[j * 3] = v[i * k]; out[j * 3 + 1] = v[i * k + 1]; out[j * 3 + 2] = v[i * k + 2]; });
    return out;
  }
  function stl(t) {
    const n = t.length / 9, buf = new ArrayBuffer(84 + 50 * n), d = new DataView(buf); d.setUint32(80, n, true);
    for (let i = 0; i < n; i++) {
      const a = t.subarray(i * 9, i * 9 + 9), u = [a[3] - a[0], a[4] - a[1], a[5] - a[2]], w = [a[6] - a[0], a[7] - a[1], a[8] - a[2]];
      const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1;
      for (let k = 0; k < 3; k++) d.setFloat32(84 + i * 50 + k * 4, m[k] / l, true);
      for (let k = 0; k < 9; k++) d.setFloat32(96 + i * 50 + k * 4, a[k], true);
    }
    return buf;
  }
  const volume = t => { let v = 0; for (let i = 0; i < t.length; i += 9) v += (t[i] * (t[i + 4] * t[i + 8] - t[i + 5] * t[i + 7]) - t[i + 1] * (t[i + 3] * t[i + 8] - t[i + 5] * t[i + 6]) + t[i + 2] * (t[i + 3] * t[i + 7] - t[i + 4] * t[i + 6])) / 6; return v; };

  // Tutto il case in una volta: triangoli e volume (cm³) di ogni pezzo
  function make(items, o) {
    const L = layout(items, o), parts = {};
    try {
      for (const [k, f] of Object.entries({ body, lid, tray, mount, cord, strapBox: () => strap(L, o, 4, 16 + 0.5774 * o.pole, 1),
        ...(o.sup ? { support, strapSup: () => strap(L, o, 12, -0.5774 * o.pole, -1) } : {}) })) {
        const g = f(L, o);
        parts[k] = { tris: tris(g), cc: g.volume() / 1000, pieces: 0 };
      }
    } finally { free(); }
    return { L, parts };
  }

  return { make, layout, tieSlots, stl, volume };
}
