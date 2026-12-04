/*
 * Luna Buzz — procedural fruit models.
 * Builds a strawberry and a grape cluster in the browser and hands them to
 * <model-viewer> as binary glTF (GLB) blob URLs, so no extra files are needed.
 */
(function () {
  const LB = (window.LB = window.LB || {});
  const TAU = Math.PI * 2;

  /* ---------- small vector helpers ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const lin = (c) => Math.pow(c / 255, 2.2); // sRGB -> linear (glTF vertex colors are linear)
  const rgb = (r, g, b) => [lin(r), lin(g), lin(b)];
  const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- mesh building ---------- */
  const newMesh = () => ({ pos: [], col: [], idx: [] });

  // Parametric grid. fn(u, v) -> { p: [x,y,z], c: [r,g,b] }
  function grid(m, nu, nv, fn) {
    const base = m.pos.length / 3;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const o = fn(i / nu, j / nv);
        m.pos.push(o.p[0], o.p[1], o.p[2]);
        m.col.push(o.c[0], o.c[1], o.c[2]);
      }
    }
    const row = nu + 1;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * row + i, b = a + row, c = a + 1, d = b + 1;
        m.idx.push(a, c, b, c, d, b);
      }
    }
  }

  // Ellipsoid with orthonormal axes X, Y (pole), Z and radii a, b, c.
  function ellipsoid(m, center, X, Y, Z, a, b, c, nu, nv, colorFn) {
    grid(m, nu, nv, (u, v) => {
      const th = u * TAU, ph = v * Math.PI;
      const sx = Math.sin(ph) * Math.cos(th), sy = Math.cos(ph), sz = Math.sin(ph) * Math.sin(th);
      const p = [0, 1, 2].map((k) => center[k] + X[k] * sx * a + Y[k] * sy * b + Z[k] * sz * c);
      return { p, c: colorFn(u, v) };
    });
  }

  // Tube along a polyline with per-point radii; optional cap at the end.
  function tube(m, pts, radii, seg, color, capEnd) {
    const base = m.pos.length / 3;
    let prevN = null;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const t = norm(sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
      let n = prevN ? sub(prevN, mul(t, dot(prevN, t))) : cross(t, Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
      n = norm(n);
      const b = cross(t, n);
      prevN = n;
      for (let s = 0; s <= seg; s++) {
        const a = (s / seg) * TAU, ca = Math.cos(a), sa = Math.sin(a), r = radii[i];
        m.pos.push(p[0] + (n[0] * ca + b[0] * sa) * r, p[1] + (n[1] * ca + b[1] * sa) * r, p[2] + (n[2] * ca + b[2] * sa) * r);
        m.col.push(color[0], color[1], color[2]);
      }
    }
    const row = seg + 1;
    for (let i = 0; i < pts.length - 1; i++) {
      for (let s = 0; s < seg; s++) {
        const a = base + i * row + s, bb = a + row, c = a + 1, d = bb + 1;
        m.idx.push(a, bb, c, c, bb, d);
      }
    }
    if (capEnd) {
      const last = pts[pts.length - 1];
      const ci = m.pos.length / 3;
      m.pos.push(last[0], last[1], last[2]);
      m.col.push(color[0], color[1], color[2]);
      const r0 = base + (pts.length - 1) * row;
      for (let s = 0; s < seg; s++) m.idx.push(ci, r0 + s, r0 + s + 1);
    }
  }

  // Smooth normals: area-weighted face normals, welded across seams and poles.
  function normals(m) {
    const P = m.pos, I = m.idx, n = new Float32Array(P.length);
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
      const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      n[a] += nx; n[a + 1] += ny; n[a + 2] += nz;
      n[b] += nx; n[b + 1] += ny; n[b + 2] += nz;
      n[c] += nx; n[c + 1] += ny; n[c + 2] += nz;
    }
    const groups = new Map();
    for (let i = 0; i < P.length; i += 3) {
      const key = Math.round(P[i] * 2e4) + ',' + Math.round(P[i + 1] * 2e4) + ',' + Math.round(P[i + 2] * 2e4);
      const g = groups.get(key);
      if (g) g.push(i); else groups.set(key, [i]);
    }
    groups.forEach((g) => {
      if (g.length < 2) return;
      let x = 0, y = 0, z = 0;
      g.forEach((i) => { x += n[i]; y += n[i + 1]; z += n[i + 2]; });
      g.forEach((i) => { n[i] = x; n[i + 1] = y; n[i + 2] = z; });
    });
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
    }
    return n;
  }

  /* ---------- GLB writer ---------- */
  function toGLB(parts) {
    const chunks = [], bufferViews = [], accessors = [];
    let offset = 0;
    const view = (typed, target) => {
      const pad = (4 - (offset % 4)) % 4;
      if (pad) { chunks.push(new Uint8Array(pad)); offset += pad; }
      const bytes = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength);
      bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.byteLength, target });
      chunks.push(bytes);
      offset += bytes.byteLength;
      return bufferViews.length - 1;
    };
    const materials = [];
    const primitives = parts.map(({ mesh, material }) => {
      const pos = new Float32Array(mesh.pos);
      const nrm = normals(mesh);
      const col = new Float32Array(mesh.col);
      const count = pos.length / 3;
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < pos.length; i += 3) {
        for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], pos[i + k]); max[k] = Math.max(max[k], pos[i + k]); }
      }
      accessors.push({ bufferView: view(pos, 34962), componentType: 5126, count, type: 'VEC3', min, max });
      const POSITION = accessors.length - 1;
      accessors.push({ bufferView: view(nrm, 34962), componentType: 5126, count, type: 'VEC3' });
      const NORMAL = accessors.length - 1;
      accessors.push({ bufferView: view(col, 34962), componentType: 5126, count, type: 'VEC3' });
      const COLOR_0 = accessors.length - 1;
      const big = count > 65535;
      const idx = big ? new Uint32Array(mesh.idx) : new Uint16Array(mesh.idx);
      accessors.push({ bufferView: view(idx, 34963), componentType: big ? 5125 : 5123, count: idx.length, type: 'SCALAR' });
      materials.push(material);
      return { attributes: { POSITION, NORMAL, COLOR_0 }, indices: accessors.length - 1, material: materials.length - 1 };
    });
    const binPad = (4 - (offset % 4)) % 4;
    const binLength = offset + binPad;
    const json = {
      asset: { version: '2.0', generator: 'Luna Buzz fruit generator' },
      extensionsUsed: ['KHR_materials_clearcoat', 'KHR_materials_sheen'],
      scene: 0,
      scenes: [{ nodes: [0] }],
      nodes: [{ mesh: 0 }],
      meshes: [{ primitives }],
      materials,
      accessors,
      bufferViews,
      buffers: [{ byteLength: binLength }],
    };
    const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
    const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
    const total = 12 + 8 + jsonBytes.length + jsonPad + 8 + binLength;
    const out = new ArrayBuffer(total);
    const dv = new DataView(out), u8 = new Uint8Array(out);
    dv.setUint32(0, 0x46546c67, true); // 'glTF'
    dv.setUint32(4, 2, true);
    dv.setUint32(8, total, true);
    dv.setUint32(12, jsonBytes.length + jsonPad, true);
    dv.setUint32(16, 0x4e4f534a, true); // 'JSON'
    u8.set(jsonBytes, 20);
    for (let i = 0; i < jsonPad; i++) u8[20 + jsonBytes.length + i] = 0x20;
    let p = 20 + jsonBytes.length + jsonPad;
    dv.setUint32(p, binLength, true);
    dv.setUint32(p + 4, 0x004e4942, true); // 'BIN\0'
    p += 8;
    chunks.forEach((c) => { u8.set(c, p); p += c.byteLength; });
    return out;
  }

  const material = (name, roughness, extra) =>
    Object.assign({ name, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: roughness } }, extra || {});

  /* ---------- strawberry ---------- */
  function strawberry() {
    const R = rng(11);
    const body = newMesh(), seeds = newMesh(), green = newMesh();

    const radiusAt = (v) => {
      const s = Math.sin(Math.PI * Math.pow(v, 0.8));
      return 0.62 * Math.pow(Math.max(s, 0), 0.65) * (1 - 0.42 * v);
    };
    const yAt = (v) => 0.45 - 1.25 * v + 0.1 * Math.sin(Math.PI * Math.min(v / 0.25, 1)) - 0.05 * Math.exp(-Math.pow(v / 0.04, 2));
    const lobes = (v, th) => 1 + 0.035 * Math.sin(3 * th + 0.6) * Math.sin(Math.PI * v) + 0.02 * Math.sin(5 * th + 2) * v;

    // Seeds (achenes): blue-noise scatter over the surface.
    const list = [];
    for (let tries = 0; list.length < 210 && tries < 9000; tries++) {
      const v = 0.12 + R() * 0.85, th = R() * TAU, r = radiusAt(v);
      if (R() > r / 0.52) continue; // density follows surface area
      let ok = true;
      for (const s of list) {
        const dv = (v - s.v) * 1.3, dth = angDiff(th, s.th) * (r + s.r) * 0.5;
        if (dv * dv + dth * dth < 0.098 * 0.098) { ok = false; break; }
      }
      if (ok) list.push({ v, th, r });
    }
    const dimple = (v, th, r) => {
      let d = 0;
      for (const s of list) {
        const dv = (v - s.v) * 1.3;
        if (dv > 0.07 || dv < -0.07) continue;
        const dth = angDiff(th, s.th) * r;
        const q = (dv * dv + dth * dth) / (0.024 * 0.024);
        if (q < 9) d += Math.exp(-q);
      }
      return Math.min(d, 1.2) * 0.017;
    };
    const pointAt = (v, th, dimpled) => {
      let r = radiusAt(v) * lobes(v, th);
      if (dimpled) r -= dimple(v, th, r);
      return [r * Math.cos(th), yAt(v), r * Math.sin(th)];
    };

    const red = rgb(214, 22, 38), deep = rgb(150, 6, 22), pale = rgb(240, 132, 104);
    grid(body, 168, 120, (u, v) => {
      const th = u * TAU;
      let c = lerp3(red, deep, Math.pow(v, 2.2) * 0.85);
      if (v < 0.17) c = lerp3(c, pale, Math.pow(1 - v / 0.17, 1.6) * 0.6);
      return { p: pointAt(v, th, true), c };
    });

    const seedA = rgb(246, 210, 96), seedB = rgb(214, 158, 58);
    list.forEach((s) => {
      const e = 0.002;
      const p = pointAt(s.v, s.th, true);
      const tu = norm(sub(pointAt(s.v, s.th + e, false), pointAt(s.v, s.th - e, false)));
      const tv = norm(sub(pointAt(s.v + e, s.th, false), pointAt(s.v - e, s.th, false)));
      let n = norm(cross(tv, tu));
      if (dot(n, sub(p, [0, -0.15, 0])) < 0) n = mul(n, -1);
      const c = lerp3(seedA, seedB, R() * 0.7);
      ellipsoid(seeds, add(p, mul(n, 0.003)), norm(cross(n, tv)), n, tv, 0.0125, 0.0105, 0.021, 8, 6, () => c);
    });

    // Calyx: pointed sepals draped over the shoulders.
    const leafA = rgb(46, 104, 30), leafB = rgb(92, 160, 52);
    const K = 9;
    for (let k = 0; k < K; k++) {
      const phi = (k / K) * TAU + (R() - 0.5) * 0.3, len = 0.82 + R() * 0.32, lift = 0.55 + R() * 0.7;
      const radial = [Math.cos(phi), 0, Math.sin(phi)], side = [-Math.sin(phi), 0, Math.cos(phi)];
      grid(green, 14, 4, (s, w) => {
        const t = w * 2 - 1;
        const surf = pointAt(0.004 + s * 0.3 * len, phi, false);
        const width = 0.088 * Math.sin(Math.PI * Math.pow(s, 0.62)) * (1 - 0.3 * s);
        const up = norm(add(mul([0, 1, 0], 1 - s * 0.85), mul(radial, s * 0.85)));
        const h = 0.02 + lift * 0.075 * Math.pow(s, 2.2) - 0.012 * t * t;
        return { p: add(add(surf, mul(side, t * width)), mul(up, h)), c: lerp3(leafA, leafB, Math.min(1, s * 1.3)) };
      });
    }
    tube(green, [[0, 0.41, 0], [0.012, 0.48, 0.004], [0.03, 0.56, 0.01], [0.058, 0.63, 0.02]], [0.034, 0.03, 0.027, 0.024], 12, rgb(96, 138, 50), true);

    return toGLB([
      { mesh: body, material: material('Strawberry', 0.34, { extensions: { KHR_materials_clearcoat: { clearcoatFactor: 0.65, clearcoatRoughnessFactor: 0.14 } } }) },
      { mesh: seeds, material: material('Seeds', 0.5) },
      { mesh: green, material: material('Calyx', 0.62) },
    ]);
  }

  /* ---------- grape cluster ---------- */
  function grape() {
    const R = rng(23);
    const fruit = newMesh(), stem = newMesh();
    const stemCol = rgb(112, 98, 48);
    const centers = [
      [0, 0.22, 0.24], [0.208, 0.22, -0.12], [-0.208, 0.22, -0.12],
      [0.173, -0.13, 0.1], [-0.173, -0.13, 0.1], [0, -0.13, -0.2],
      [0, -0.46, 0.02],
    ];
    const base = rgb(60, 18, 84), dark = rgb(34, 10, 50), warm = rgb(90, 28, 94);
    centers.forEach((c) => {
      const r = 0.2 + (R() - 0.5) * 0.022;
      const tint = lerp3(base, R() > 0.5 ? warm : dark, R() * 0.65);
      const pole = norm([-c[0] * 0.5, 1, -c[2] * 0.5]);
      const X = norm(cross(pole, [0, 0, 1])), Z = cross(X, pole);
      ellipsoid(fruit, c, X, pole, Z, r, r * 1.1, r, 44, 30, (u, v) => {
        let col = tint;
        if (v < 0.07) col = lerp3(col, rgb(96, 74, 44), 1 - v / 0.07);
        if (v > 0.965) col = lerp3(col, rgb(36, 18, 28), (v - 0.965) / 0.035);
        return col;
      });
      const top = add(c, mul(pole, r * 1.08));
      const attach = [0, Math.min(0.42, Math.max(-0.2, c[1] + 0.2)), 0];
      const mid = add(lerp3(attach, top, 0.55), [0, 0.03, 0]);
      tube(stem, [attach, mid, top], [0.022, 0.02, 0.017], 8, stemCol, false);
    });
    tube(stem, [[0, -0.2, 0], [0, 0.1, 0], [0, 0.42, 0], [0.03, 0.6, 0.01], [0.09, 0.72, 0.02], [0.16, 0.76, 0.02]],
      [0.03, 0.032, 0.034, 0.03, 0.026, 0.024], 10, stemCol, true);

    return toGLB([
      { mesh: fruit, material: material('Grape', 0.46, { extensions: {
        KHR_materials_sheen: { sheenColorFactor: [0.34, 0.32, 0.5], sheenRoughnessFactor: 0.6 },
        KHR_materials_clearcoat: { clearcoatFactor: 0.35, clearcoatRoughnessFactor: 0.25 },
      } }) },
      { mesh: stem, material: material('Stem', 0.85) },
    ]);
  }

  /* ---------- public API ---------- */
  const builders = { strawberry, grape };
  const urls = {};
  LB.fruitModelURL = function (kind) {
    if (!urls[kind]) {
      const glb = builders[kind]();
      urls[kind] = URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
    }
    return urls[kind];
  };
  LB.fruitSrc = function (kind) {
    if (kind === 'cherry') return LB.MODELS.cherry;
    if (kind === 'blueberry') return LB.MODELS.blueberry;
    return LB.fruitModelURL(kind);
  };
})();
