// Территории стран: растровая карта id (1 байт на пиксель, 4087×3554) + построение плавных контуров.
// Растр правится кистью/карандашом/заливкой, контуры пересчитываются только для затронутых стран.
(function () {
  "use strict";

  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("не удалось загрузить " + url));
      img.src = url;
    });
  }
  async function readPixels(url) {
    const img = await loadImage(url);
    const cv = document.createElement("canvas");
    cv.width = img.naturalWidth; cv.height = img.naturalHeight;
    const ctx = cv.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    return { w: cv.width, h: cv.height, data: ctx.getImageData(0, 0, cv.width, cv.height).data };
  }

  // Компактный растр id (.ids): zlib-поток (deflate) из заголовка 16 байт — «KGID», ширина, высота, байт на пиксель
  // (uint32, little-endian) — и самих id по строкам (1 байт или uint16 little-endian). Пишет ГМ при публикации карты.
  const IDS_HEAD = 16, IDS_MAGIC = 0x4449474b; // «KGID» как uint32 LE
  async function readIds(url, bpp) {
    if (typeof DecompressionStream === "undefined") throw new Error("браузер не умеет распаковывать");
    const r = await fetch(url, { priority: "high" });
    if (!r.ok) throw new Error(r.status + " " + url);
    const buf = await new Response(r.body.pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
    const v = new DataView(buf);
    if (buf.byteLength < IDS_HEAD || v.getUint32(0, true) !== IDS_MAGIC) throw new Error("не растр id");
    const w = v.getUint32(4, true), h = v.getUint32(8, true);
    if (v.getUint32(12, true) !== bpp || buf.byteLength < IDS_HEAD + w * h * bpp) throw new Error("неверный размер растра id");
    return { w, h, buf };
  }
  async function idsBlob(ids, W, H, bpp) {
    const head = new DataView(new ArrayBuffer(IDS_HEAD));
    head.setUint32(0, IDS_MAGIC, true); head.setUint32(4, W, true); head.setUint32(8, H, true); head.setUint32(12, bpp, true);
    const z = new Blob([head.buffer, ids]).stream().pipeThrough(new CompressionStream("deflate"));
    return new Response(z).blob();
  }

  // ---------- контуры (marching squares по центрам пикселей) ----------
  // Для каждой метки L ячейка 2×2 даёт код (tl=8, tr=4, br=2, bl=1). Отрезки ориентированы так,
  // что метка всегда справа по ходу — это позволяет однозначно сцеплять их в замкнутые кольца.
  // Рёбра: T,R,B,L. Седловые случаи (5, 10) трактуются как раздельные углы.
  const TABLE = [
    [], [["L", "B"]], [["B", "R"]], [["L", "R"]], [["R", "T"]], [["L", "B"], ["R", "T"]], [["B", "T"]], [["L", "T"]],
    [["T", "L"]], [["T", "B"]], [["T", "L"], ["B", "R"]], [["T", "R"]], [["R", "L"]], [["R", "B"]], [["B", "L"]], []
  ];

  function trace(ids, W, H, want, bx0, by0, bx1, by1) {
    const S = W + 2;
    const hk = (x, y) => ((y + 1) * S + (x + 1)) * 2;     // ребро между пикселями (x,y)-(x+1,y)
    const vk = (x, y) => ((y + 1) * S + (x + 1)) * 2 + 1; // ребро между пикселями (x,y)-(x,y+1)
    const segs = new Map(); // метка -> Map(начало -> конец)
    const x0 = Math.max(-1, bx0 - 1), y0 = Math.max(-1, by0 - 1);
    const x1 = Math.min(W, bx1), y1 = Math.min(H, by1); // ячейки до W-1 включительно замыкают фигуры у края
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : ids[y * W + x]);
    for (let cy = y0; cy < y1; cy++) {
      const inY = cy >= 0 && cy + 1 < H;
      for (let cx = x0; cx < x1; cx++) {
        let a, b, c, d;
        if (inY && cx >= 0 && cx + 1 < W) {
          const i = cy * W + cx;
          a = ids[i]; b = ids[i + 1]; d = ids[i + W]; c = ids[i + W + 1];
        } else {
          a = at(cx, cy); b = at(cx + 1, cy); c = at(cx + 1, cy + 1); d = at(cx, cy + 1);
        }
        if (a === b && b === c && c === d) continue;
        const labels = [a, b, c, d];
        for (let q = 0; q < 4; q++) {
          const L = labels[q];
          if (L === 0 || labels.indexOf(L) !== q) continue;
          if (want && !want.has(L)) continue;
          const code = (a === L ? 8 : 0) | (b === L ? 4 : 0) | (c === L ? 2 : 0) | (d === L ? 1 : 0);
          const ent = TABLE[code];
          if (!ent.length) continue;
          let m = segs.get(L);
          if (!m) { m = new Map(); segs.set(L, m); }
          for (const [f, t] of ent) {
            const key = e => (e === "T" ? hk(cx, cy) : e === "B" ? hk(cx, cy + 1) : e === "L" ? vk(cx, cy) : vk(cx + 1, cy));
            m.set(key(f), key(t));
          }
        }
      }
    }
    // сцепка отрезков в кольца
    const out = new Map();
    for (const [L, m] of segs) {
      const rings = [];
      for (const [k0] of m) {
        if (!m.has(k0)) continue;
        const pts = [];
        let k = k0, guard = 0;
        while (k !== undefined && m.has(k)) {
          const idx = k >> 1, yy = Math.floor(idx / S) - 1, xx = (idx % S) - 1;
          if ((k & 1) === 0) pts.push(xx + 1, yy + 0.5); else pts.push(xx + 0.5, yy + 1);
          const nk = m.get(k); m.delete(k); k = nk;
          if (++guard > 5e6) break;
        }
        if (pts.length >= 6) rings.push(pts);
      }
      out.set(L, rings);
    }
    return out;
  }

  // сглаживание Чайкина (замкнутое кольцо)
  function chaikin(p, iter) {
    for (let it = 0; it < iter; it++) {
      const n = p.length / 2, q = new Array(n * 4);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const ax = p[2 * i], ay = p[2 * i + 1], bx = p[2 * j], by = p[2 * j + 1];
        q[4 * i] = 0.75 * ax + 0.25 * bx; q[4 * i + 1] = 0.75 * ay + 0.25 * by;
        q[4 * i + 2] = 0.25 * ax + 0.75 * bx; q[4 * i + 3] = 0.25 * ay + 0.75 * by;
      }
      p = q;
    }
    return p;
  }
  // упрощение Дугласа—Пекера для замкнутого кольца
  function simplify(p, tol) {
    const n = p.length / 2;
    if (n < 8) return p;
    const keep = new Uint8Array(n + 1);
    let far = 0, fd = -1;
    for (let i = 1; i < n; i++) {
      const dx = p[2 * i] - p[0], dy = p[2 * i + 1] - p[1], d = dx * dx + dy * dy;
      if (d > fd) { fd = d; far = i; }
    }
    keep[0] = keep[far] = keep[n] = 1;
    const X = i => p[2 * (i % n)], Y = i => p[2 * (i % n) + 1];
    const stack = [[0, far], [far, n]], t2 = tol * tol;
    while (stack.length) {
      const [i0, i1] = stack.pop();
      if (i1 <= i0 + 1) continue;
      const x0 = X(i0), y0 = Y(i0), dx = X(i1) - x0, dy = Y(i1) - y0, l2 = dx * dx + dy * dy || 1e-9;
      let bi = -1, bd = -1;
      for (let i = i0 + 1; i < i1; i++) {
        const t = Math.max(0, Math.min(1, ((X(i) - x0) * dx + (Y(i) - y0) * dy) / l2));
        const ex = x0 + t * dx - X(i), ey = y0 + t * dy - Y(i), d = ex * ex + ey * ey;
        if (d > bd) { bd = d; bi = i; }
      }
      if (bd > t2) { keep[bi] = 1; stack.push([i0, bi], [bi, i1]); }
    }
    const out = [];
    for (let i = 0; i < n; i++) if (keep[i]) out.push(p[2 * i], p[2 * i + 1]);
    return out;
  }
  // площадь кольца (px²) — чтобы отбрасывать одиночные пиксели на береговой линии
  function ringArea(r) {
    let a = 0;
    for (let i = 0, n = r.length; i < n; i += 2) { const j = (i + 2) % n; a += r[i] * r[j + 1] - r[j] * r[i + 1]; }
    return Math.abs(a) / 2;
  }
  function ringsToPath(rings, tol) {
    const parts = [];
    for (const r0 of rings) {
      const r = simplify(chaikin(r0, 2), tol || 0.28);
      if (r.length < 6) continue;
      let s = "M" + r[0].toFixed(1) + " " + r[1].toFixed(1);
      for (let i = 2; i < r.length; i += 2) s += "L" + r[i].toFixed(1) + " " + r[i + 1].toFixed(1);
      parts.push(s + "Z");
    }
    return parts.join("");
  }

  // ---------- модель ----------
  // wide = false: id стран (1 байт, серый PNG); wide = true: id провинций (2 байта: R + G·256)
  function make(wide) {
  const Arr = wide ? Uint16Array : Uint8Array;
  const T = {
    wide,
    W: 0, H: 0, ids: null, land: null, bbox: [],
    async load(idsUrl, land) {
      // растр id и маска суши грузятся одновременно; id — из компактного .ids или из PNG.
      // land == null — маску не грузим (карта Земли берёт её позже через loadLand: первому показу она не нужна)
      const compact = /\.ids(\?|$)/.test(idsUrl);
      const [a, b] = await Promise.all([compact ? readIds(idsUrl, wide ? 2 : 1) : readPixels(idsUrl), land == null || land instanceof Uint8Array ? null : readPixels(land)]);
      T.W = a.w; T.H = a.h;
      const N = a.w * a.h;
      if (compact) T.ids = new Arr(a.buf.slice(IDS_HEAD, IDS_HEAD + N * Arr.BYTES_PER_ELEMENT));
      else {
        T.ids = new Arr(N);
        if (wide) for (let i = 0; i < N; i++) T.ids[i] = a.data[i * 4] + a.data[i * 4 + 1] * 256;
        else for (let i = 0; i < N; i++) T.ids[i] = a.data[i * 4];
      }
      if (land instanceof Uint8Array) T.land = land; // общая маска суши
      else if (b) {
        T.land = new Uint8Array(N);
        if (b.w === a.w && b.h === a.h) for (let i = 0; i < N; i++) T.land[i] = b.data[i * 4 + 3] >= 128 ? 1 : 0;
      } else T.land = null;
      T.mark = null; // метки мазка (4 байта на пиксель) — только когда ГМ рисует: у игроков не занимают память
      T.strokeNo = 0;
      T.computeBBoxes();
    },
    // маска суши отдельно от растра (растр уже загружен load)
    async loadLand(url) {
      const b = await readPixels(url), N = T.W * T.H, land = new Uint8Array(N);
      if (b.w === T.W && b.h === T.H) for (let i = 0; i < N; i++) land[i] = b.data[i * 4 + 3] >= 128 ? 1 : 0;
      T.land = land;
      return land;
    },
    computeBBoxes() {
      const { W, H, ids } = T;
      T.bbox = [];
      for (let y = 0; y < H; y++) {
        const row = y * W;
        for (let x = 0; x < W; x++) {
          const v = ids[row + x];
          if (!v) continue;
          const b = T.bbox[v];
          if (!b) T.bbox[v] = [x, y, x + 1, y + 1];
          else { if (x < b[0]) b[0] = x; if (x >= b[2]) b[2] = x + 1; if (y >= b[3]) b[3] = y + 1; }
        }
      }
    },
    // все контуры: Map id -> path d
    allPaths() {
      const res = trace(T.ids, T.W, T.H, null, 0, 0, T.W, T.H);
      const out = new Map();
      for (const [L, rings] of res) out.set(L, ringsToPath(rings));
      return out;
    },
    // контуры только для заданных меток
    pathsFor(labels) {
      const want = new Set([...labels].filter(v => v > 0));
      if (!want.size) return new Map();
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const L of want) {
        const b = T.bbox[L]; if (!b) continue;
        x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
      }
      const out = new Map();
      for (const L of want) out.set(L, "");
      if (x0 === Infinity) return out;
      const res = trace(T.ids, T.W, T.H, want, x0, y0, x1, y1);
      for (const [L, rings] of res) out.set(L, ringsToPath(rings));
      return out;
    },
    // береговая линия по маске суши
    coastPath() { return T.coastTiles().join(""); },
    // береговая линия кусками по квадратам tile×tile (это только обводка, поэтому кольца можно резать
    // на открытые ломаные): браузер рисует лишь видимые куски. Островки меньше minArea px² — шум растра.
    coastTiles(tile, minArea) {
      tile = tile || 384; minArea = minArea == null ? 6 : minArea;
      const rings = trace(T.land, T.W, T.H, null, 0, 0, T.W, T.H).get(1) || [];
      const tiles = new Map();
      const put = (key, str) => { const a = tiles.get(key); if (a) a.push(str); else tiles.set(key, [str]); };
      const kOf = (x, y) => Math.floor(x / tile) + "," + Math.floor(y / tile);
      for (const r0 of rings) {
        if (ringArea(r0) < minArea) continue;
        const r = simplify(chaikin(r0, 2), 0.4);
        const n = r.length / 2;
        if (n < 3) continue;
        const pt = i => r[2 * (i % n)].toFixed(1) + " " + r[2 * (i % n) + 1].toFixed(1);
        let key = kOf(r[0], r[1]), cur = "M" + pt(0);
        for (let i = 1; i <= n; i++) {
          cur += "L" + pt(i);
          const k = kOf(r[2 * (i % n)], r[2 * (i % n) + 1]);
          if (k !== key) { put(key, cur); key = k; cur = "M" + pt(i); }
        }
        if (cur.indexOf("L") > 0) put(key, cur);
      }
      return Array.from(tiles.values(), a => a.join(""));
    },
    at(x, y) {
      x = Math.floor(x); y = Math.floor(y);
      if (x < 0 || y < 0 || x >= T.W || y >= T.H) return 0;
      return T.ids[y * T.W + x];
    },
    isLand(x, y) {
      x = Math.floor(x); y = Math.floor(y);
      return !!T.land && x >= 0 && y >= 0 && x < T.W && y < T.H && T.land[y * T.W + x] === 1;
    },

    // ---------- рисование ----------
    beginStroke() { if (!T.mark || T.mark.length !== T.W * T.H) T.mark = new Uint32Array(T.W * T.H); T.strokeNo++; return { idx: [], old: [], val: [], labels: new Set(), x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }; },
    _set(i, v, ch) {
      const old = T.ids[i];
      if (old === v) return;
      if (T.mark[i] !== T.strokeNo) { T.mark[i] = T.strokeNo; ch.idx.push(i); ch.old.push(old); ch.val.push(v); }
      else ch.val[ch.idx.lastIndexOf(i)] = v;
      T.ids[i] = v;
      ch.labels.add(old); ch.labels.add(v);
      const x = i % T.W, y = (i - x) / T.W;
      if (x < ch.x0) ch.x0 = x; if (y < ch.y0) ch.y0 = y; if (x + 1 > ch.x1) ch.x1 = x + 1; if (y + 1 > ch.y1) ch.y1 = y + 1;
    },
    // круглый штамп радиуса r (в пикселях карты)
    stamp(cx, cy, r, v, opt, ch, onPixel) {
      const { W, H, ids, land } = T;
      const r2 = r * r, xa = Math.max(0, Math.floor(cx - r)), xb = Math.min(W - 1, Math.ceil(cx + r));
      const ya = Math.max(0, Math.floor(cy - r)), yb = Math.min(H - 1, Math.ceil(cy + r));
      for (let y = ya; y <= yb; y++) {
        const dy = y + 0.5 - cy;
        for (let x = xa; x <= xb; x++) {
          const dx = x + 0.5 - cx;
          if (dx * dx + dy * dy > r2 && !(r < 0.8 && x === Math.floor(cx) && y === Math.floor(cy))) continue;
          const i = y * W + x;
          if (opt.land && (!land || !land[i])) continue; // «только по суше»: без маски (ещё грузится) не рисуем
          if (opt.keep && ids[i] !== 0 && ids[i] !== v) continue;
          if (opt.only != null && ids[i] !== opt.only) continue; // ластик «не трогать соседей»: только эта метка
          if (ids[i] !== v) { T._set(i, v, ch); if (onPixel) onPixel(x, y, v); }
        }
      }
    },
    line(ax, ay, bx, by, r, v, opt, ch, onPixel) {
      const d = Math.hypot(bx - ax, by - ay), step = Math.max(0.5, r * 0.35), n = Math.max(1, Math.ceil(d / step));
      for (let k = 1; k <= n; k++) T.stamp(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, r, v, opt, ch, onPixel);
    },
    // заливка связной области того же значения (пустая область — только по суше)
    fill(sx, sy, v, opt, ch, onPixel) {
      const { W, H, ids, land } = T;
      sx = Math.floor(sx); sy = Math.floor(sy);
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) return 0;
      const start = sy * W + sx, target = ids[start];
      if (target === v) return 0;
      const needLand = opt.land || target === 0;
      if (needLand && (!land || !land[start])) return 0; // нет маски суши (ещё грузится) — заливку «по суше» не делаем
      const stack = new Int32Array(W * H);
      const seen = new Uint8Array(W * H);
      let sp = 0, n = 0;
      stack[sp++] = start; seen[start] = 1;
      while (sp) {
        const i = stack[--sp];
        T._set(i, v, ch); n++;
        if (onPixel) onPixel(i % W, (i / W) | 0, v);
        const x = i % W;
        const nb = [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i >= W ? i - W : -1, i < W * (H - 1) ? i + W : -1];
        for (const j of nb) {
          if (j < 0 || seen[j] || ids[j] !== target) continue;
          if (needLand && !land[j]) continue;
          seen[j] = 1; stack[sp++] = j;
        }
      }
      return n;
    },
    endStroke(ch) {
      const res = { idx: Int32Array.from(ch.idx), old: Arr.from(ch.old), val: Arr.from(ch.val), labels: ch.labels, wide };
      // расширяем рамки затронутых стран
      for (const L of ch.labels) {
        if (!L || ch.x0 === Infinity) continue;
        const b = T.bbox[L];
        if (!b) T.bbox[L] = [ch.x0, ch.y0, ch.x1, ch.y1];
        else { b[0] = Math.min(b[0], ch.x0); b[1] = Math.min(b[1], ch.y0); b[2] = Math.max(b[2], ch.x1); b[3] = Math.max(b[3], ch.y1); }
      }
      return res;
    },
    // применить/откатить сохранённый мазок
    apply(stroke, useOld) {
      const arr = useOld ? stroke.old : stroke.val;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let k = 0; k < stroke.idx.length; k++) {
        const i = stroke.idx[k];
        T.ids[i] = arr[k];
        const x = i % T.W, y = (i - x) / T.W;
        if (x < x0) x0 = x; if (y < y0) y0 = y; if (x + 1 > x1) x1 = x + 1; if (y + 1 > y1) y1 = y + 1;
      }
      for (const L of stroke.labels) {
        if (!L || x0 === Infinity) continue;
        const b = T.bbox[L];
        if (!b) T.bbox[L] = [x0, y0, x1, y1];
        else { b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], y0); b[2] = Math.max(b[2], x1); b[3] = Math.max(b[3], y1); }
      }
    },
    // площадь и «полюс недоступности» (для подписи) — грубо, по сетке с шагом 4
    labelPoint(L) {
      const b = T.bbox[L]; if (!b) return null;
      let best = null, bd = -1;
      const { W, ids } = T;
      for (let y = b[1]; y < b[3]; y += 4) for (let x = b[0]; x < b[2]; x += 4) {
        if (ids[y * W + x] !== L) continue;
        let d = 0;
        while (d < 200) {
          d += 3;
          if (T.at(x + d, y) !== L || T.at(x - d, y) !== L || T.at(x, y + d) !== L || T.at(x, y - d) !== L) break;
        }
        if (d > bd) { bd = d; best = [x, y]; }
      }
      return best;
    },
    // PNG (серый) для публикации
    toIdsBlob() { return idsBlob(T.ids, T.W, T.H, wide ? 2 : 1); },
    toPngBlob() {
      const cv = document.createElement("canvas");
      cv.width = T.W; cv.height = T.H;
      const ctx = cv.getContext("2d");
      const img = ctx.createImageData(T.W, T.H), d = img.data;
      for (let i = 0, n = T.W * T.H; i < n; i++) {
        const v = T.ids[i];
        if (wide) { d[i * 4] = v & 255; d[i * 4 + 1] = v >> 8; d[i * 4 + 2] = 0; } else d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v;
        d[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return new Promise(res => cv.toBlob(res, "image/png"));
    }
  };

  return T;
  }

  const PATHS_VER = 4; // поднять при изменении алгоритма контуров или маски суши
  // отпечаток растра id (FNV-1a по 32-битным словам) — ключ кэша контуров
  function idsHash(a) {
    const n4 = a.byteLength >> 2, u = new Uint32Array(a.buffer, a.byteOffset, n4), b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    let h = 0x811c9dc5 ^ a.length;
    for (let i = 0; i < n4; i++) h = Math.imul(h ^ u[i], 16777619);
    for (let i = n4 << 2; i < b.length; i++) h = Math.imul(h ^ b[i], 16777619);
    return (h >>> 0).toString(36) + "." + a.length;
  }
  // Готовые контуры лежат в репозитории: data/paths.bin (страны и берег) и data/paths_prov.bin (провинции). Их собирает ГМ
  // при публикации карты (pathsFiles), поэтому у игрока контуры не считаются совсем. Файл годится, только если отпечаток растра
  // (kc для стран, kp для провинций) совпал с загруженным — иначе считаем сами, как раньше. IndexedDB остаётся быстрым кэшем.
  // Формат .bin (втрое легче JSON, без потерь): gzip( «KGPB», 1, varint длины заголовка, заголовок JSON, тело ). Тело: для каждого
  // раздела — varint числа путей; путь — [varint id] и команды: 0 = M, 1 = L (за ними zigzag-varint dx, dy в десятых пикселя), 2 = Z,
  // 3 = конец. Строки путей выходят ровно такими же, как из territory.js (toFixed(1)). Перевод JSON → .bin: Лор/контуры_дубля.py.
  const KGPB = [75, 71, 80, 66, 1];
  function decodePathsBin(u8) {
    if (KGPB.some((v, k) => u8[k] !== v)) throw new Error("не контуры KGPB");
    let i = KGPB.length;
    const rd = () => { let r = 0, m = 1, b; do { b = u8[i++]; r += (b & 127) * m; m *= 128; } while (b & 128); return r; };
    const num = v => (v < 0 ? "-" + num(-v) : ((v / 10) | 0) + "." + (v % 10)); // то же, что toFixed(1) для десятых
    const hl = rd(), head = JSON.parse(new TextDecoder().decode(u8.subarray(i, i + hl))); i += hl;
    const res = {};
    for (const [name, hasIds] of head.sections) {
      const n = rd(), list = new Array(n);
      for (let k = 0; k < n; k++) {
        const id = hasIds ? rd() : 0;
        let s = "", x = 0, y = 0;
        for (;;) {
          const t = u8[i++];
          if (t === 3) break;
          if (t === 2) { s += "Z"; continue; }
          let dx = rd(), dy = rd();
          x += dx & 1 ? -(dx + 1) / 2 : dx / 2; y += dy & 1 ? -(dy + 1) / 2 : dy / 2;
          s += (t ? "L" : "M") + num(x) + " " + num(y);
        }
        list[k] = hasIds ? [id, s] : s;
      }
      res[name] = list;
    }
    return Object.assign({ pv: head.pv }, head.keys, { [head.key]: res });
  }
  // obj — { pv, kc|kp, c|p: { paths: [[id, d]…], coast?: [d…] } } → Blob .bin
  async function encodePathsBin(obj) {
    let buf = new Uint8Array(1 << 20), n = 0;
    const put = b => { if (n === buf.length) { const nb = new Uint8Array(buf.length * 2); nb.set(buf); buf = nb; } buf[n++] = b; };
    const vi = v => { while (v >= 128) { put((v % 128) | 128); v = Math.floor(v / 128); } put(v); };
    const zz = v => (v >= 0 ? v * 2 : -v * 2 - 1);
    const enc = d => {
      let x = 0, y = 0;
      for (const m of d.matchAll(/([MLZ])(?:(-?\d+\.\d) (-?\d+\.\d))?/g)) {
        if (m[1] === "Z") { put(2); continue; }
        const nx = Math.round(parseFloat(m[2]) * 10), ny = Math.round(parseFloat(m[3]) * 10);
        put(m[1] === "M" ? 0 : 1); vi(zz(nx - x)); vi(zz(ny - y)); x = nx; y = ny;
      }
      put(3);
    };
    const key = Object.keys(obj).find(k => obj[k] && typeof obj[k] === "object");
    const keys = {}; for (const k in obj) if (k !== "pv" && typeof obj[k] === "string") keys[k] = obj[k];
    const sections = Object.entries(obj[key]).map(([name, list]) => [name, list.length && Array.isArray(list[0]) ? 1 : 0]);
    KGPB.forEach(put);
    const head = new TextEncoder().encode(JSON.stringify({ pv: obj.pv, keys, key, sections }));
    vi(head.length); head.forEach(put);
    for (const [name, hasIds] of sections) {
      const list = obj[key][name];
      vi(list.length);
      for (const it of list) { if (hasIds) { vi(it[0]); enc(it[1]); } else enc(it); }
    }
    return new Response(new Blob([buf.subarray(0, n)]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
  }
  // The atlas, browser workers and the local publication worker use one format.
  globalThis.KGPathCodec = { PATHS_VER, idsHash, decodePathsBin, encodePathsBin };
  globalThis.KGTerritory = make(false);
  globalThis.KGProvinces = make(true);
  globalThis.KGTerritoryMake = make;
})();
