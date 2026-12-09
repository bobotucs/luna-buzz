/*
 * Luna Buzz — can label generator (used by tools/asset-studio.html).
 * Paints the Luna Buzz label (gray moon logo, "Luna / Buzz" wordmark, flavor,
 * nutrition panel) onto the can's texture with a 2D canvas, plus a matching
 * metal/roughness map so the white ink and the moon print matte while the
 * colored can stays metallic. The studio saves the results to assets/img/.
 *
 * UV facts measured from the can model (deit_soda2.glb):
 *  - texture u (image x) runs down the can: u 0 = neck, u 0.10 = top of the wall, u 0.583 = bottom of the label
 *  - texture v (image y) runs around the can: v 0.999 -> 0.083 is one full turn; front (facing the camera) is v 0.312
 *  - the label prints about 113 texels/cm down the can and 96 texels/cm around it
 */
(function () {
  const LB = (window.LB = window.LB || {});

  const TEX = 2048;
  const STRIP_W = 2208;              // one full turn, in "can units" (1 unit ~ 1/113 cm)
  const STRIP_H = 1194;              // label height in texels (u 0 -> 0.583)
  const V_TOP = 0.999, V_BOT = 0.083;
  const SX = ((V_TOP - V_BOT) * TEX) / STRIP_W; // texels per can unit around the can
  const FRONT = 1656, BACK = 552, LEFT = 1104;  // strip x of the front, back and left side
  const WALL_TOP = 205;              // strip y where the straight wall starts

  const MR = {                       // metal/roughness encodings: G = roughness, B = metalness
    metal: 'rgb(255,86,255)',
    label: 'rgb(255,76,255)',
    ink: 'rgb(255,92,0)',
    moon: 'rgb(255,150,0)',
    panel: 'rgb(255,120,0)',
  };

  let basePromise = null, fontPromise = null;

  function loadBase() {
    if (!basePromise) {
      basePromise = new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = LB.TEX_BASE;
      });
    }
    return basePromise;
  }

  function loadFonts() {
    if (!fontPromise) {
      const wanted = ['400 200px Galada', '800 48px Outfit', '700 40px Outfit', '600 30px Outfit', '600 20px Inter'];
      fontPromise = Promise.race([
        Promise.all(wanted.map((f) => document.fonts.load(f))).catch(() => {}),
        new Promise((r) => setTimeout(r, 3000)),
      ]);
    }
    return fontPromise;
  }

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const wrapDist = (a, b) => { let d = (a - b) % STRIP_W; if (d > STRIP_W / 2) d -= STRIP_W; if (d < -STRIP_W / 2) d += STRIP_W; return d; };

  /* ---------- drawing primitives ---------- */
  function sparkle(ctx, x, y, s, fill) {
    ctx.beginPath();
    ctx.moveTo(x, y - s);
    ctx.quadraticCurveTo(x, y, x + s, y);
    ctx.quadraticCurveTo(x, y, x, y + s);
    ctx.quadraticCurveTo(x, y, x - s, y);
    ctx.quadraticCurveTo(x, y, x, y - s);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  // Letter-spaced text centered on cx.
  function spaced(ctx, text, cx, y, font, spacing, fill) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const chars = Array.from(text);
    const widths = chars.map((ch) => ctx.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
    let x = cx - total / 2;
    chars.forEach((ch, i) => { ctx.fillText(ch, x, y); x += widths[i] + spacing; });
    ctx.restore();
    return total;
  }

  function wrapText(ctx, text, x, y, maxW, lineH, font, fill) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = fill;
    ctx.textAlign = 'left';
    let line = '';
    text.split(' ').forEach((word) => {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, y); y += lineH; line = word; }
      else line = test;
    });
    if (line) ctx.fillText(line, x, y);
    ctx.restore();
    return y;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function crater(ctx, x, y, r) {
    ctx.fillStyle = 'rgba(118,118,126,0.5)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.2);
    ctx.strokeStyle = 'rgba(66,66,74,0.5)';
    ctx.beginPath(); ctx.arc(x, y, r * 0.9, Math.PI * 0.95, Math.PI * 1.85); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(x, y, r * 1.04, -Math.PI * 0.1, Math.PI * 0.8); ctx.stroke();
  }

  // The gray moon logo.
  function moon(ctx, cx, cy, R, P, ring) {
    ctx.save();
    if (P.mr) {
      if (ring) { ctx.lineWidth = R * 0.045; ctx.strokeStyle = MR.ink; ctx.beginPath(); ctx.arc(cx, cy, R * 1.1, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = MR.moon;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    if (ring) {
      const halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.65);
      halo.addColorStop(0, 'rgba(255,255,255,0.3)');
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.65, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = R * 0.045;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.1, 0, Math.PI * 2); ctx.stroke();
    }
    const g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.08, cx, cy, R);
    g.addColorStop(0, '#f2f2f3');
    g.addColorStop(0.55, '#c6c6c9');
    g.addColorStop(1, '#8b8b91');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.filter = 'blur(' + Math.round(R * 0.06) + 'px)';
    [[-0.28, -0.12, 0.42, 0.3], [0.3, 0.16, 0.3, -0.5], [0.02, 0.48, 0.24, 0.2], [-0.5, 0.4, 0.18, 0]].forEach(([dx, dy, s, rot]) => {
      ctx.fillStyle = 'rgba(112,112,120,0.32)';
      ctx.beginPath(); ctx.ellipse(cx + dx * R, cy + dy * R, s * R, s * R * 0.75, rot, 0, Math.PI * 2); ctx.fill();
    });
    ctx.filter = 'none';
    [[-0.42, -0.4, 0.16], [0.36, -0.32, 0.11], [0.08, 0.04, 0.19], [-0.32, 0.38, 0.12], [0.46, 0.4, 0.09],
      [-0.04, -0.6, 0.07], [0.62, -0.02, 0.07], [-0.62, 0.04, 0.08], [0.2, 0.64, 0.07], [-0.15, -0.22, 0.05]]
      .forEach(([dx, dy, s]) => crater(ctx, cx + dx * R, cy + dy * R, s * R));
    const shade = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.55, cx - R * 0.1, cy - R * 0.1, R * 1.25);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(18,18,28,0.42)');
    ctx.fillStyle = shade;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    ctx.restore();
    ctx.restore();
  }

  function barcode(ctx, x, y, w, h, P) {
    ctx.save();
    ctx.fillStyle = P.mr ? MR.panel : '#ffffff';
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    if (!P.mr) {
      const r = rng(5);
      let bx = x + 14;
      ctx.fillStyle = '#111';
      while (bx < x + w - 16) { const bw = 2 + Math.floor(r() * 4); if (r() > 0.35) ctx.fillRect(bx, y + 12, bw, h - 42); bx += bw + 2 + Math.floor(r() * 3); }
      ctx.font = '600 18px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('0 81234 56789 2', x + w / 2, y + h - 12);
    }
    ctx.restore();
  }

  // Recycle mark: three chasing arrows.
  function recycle(ctx, cx, cy, r, fill) {
    ctx.save();
    ctx.strokeStyle = fill;
    ctx.fillStyle = fill;
    ctx.lineWidth = r * 0.22;
    for (let i = 0; i < 3; i++) {
      const a0 = (i / 3) * Math.PI * 2 - Math.PI / 2 + 0.25, a1 = a0 + Math.PI * 2 / 3 - 0.6;
      ctx.beginPath(); ctx.arc(cx, cy, r, a0, a1); ctx.stroke();
      const ax = cx + Math.cos(a1) * r, ay = cy + Math.sin(a1) * r, t = a1 + Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(ax + Math.cos(t) * r * 0.32, ay + Math.sin(t) * r * 0.32);
      ctx.lineTo(ax + Math.cos(a1) * r * 0.26, ay + Math.sin(a1) * r * 0.26);
      ctx.lineTo(ax - Math.cos(a1) * r * 0.26, ay - Math.sin(a1) * r * 0.26);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- the label, drawn flat in can space ---------- */
  function drawStrip(ctx, f, P) {
    const W = STRIP_W, H = STRIP_H;
    const ink = P.mr ? MR.ink : '#ffffff';
    const metalText = (alpha) => (P.mr ? MR.label : 'rgba(255,255,255,' + alpha + ')');

    // background
    if (P.mr) {
      ctx.fillStyle = MR.label;
      ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, f.label.deep);
      g.addColorStop(0.24, f.label.base);
      g.addColorStop(0.6, f.label.light);
      g.addColorStop(1, f.label.deep);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(FRONT, 500, 40, FRONT, 500, 560);
      glow.addColorStop(0, 'rgba(255,255,255,0.2)');
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(FRONT - 600, 0, 1200, H);
    }

    // ---- printed-can texture: brushed aluminum, print grain, halftone bands, darker crimps ----
    const r = rng(7);
    if (P.mr) {
      // uneven shine: roughness varies streak by streak like brushed metal
      for (let y = 0; y < H; y += 2) {
        const g = 66 + Math.round(r() * 26);
        ctx.fillStyle = 'rgba(255,' + g + ',255,0.55)';
        ctx.fillRect(0, y, W, 2);
      }
    } else {
      for (let y = 0; y < H; y += 3) {            // brushed streaks run around the can
        const a = r() * 0.04;
        ctx.fillStyle = (r() > 0.5 ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + a.toFixed(3) + ')';
        ctx.fillRect(0, y, W, 3);
      }
      const grain = document.createElement('canvas');   // fine print grain, tiled
      grain.width = grain.height = 128;
      const gx2 = grain.getContext('2d'), img = gx2.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = r() > 0.5 ? 255 : 0;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = Math.round(r() * 9);
      }
      gx2.putImageData(img, 0, 0);
      ctx.fillStyle = ctx.createPattern(grain, 'repeat');
      ctx.fillRect(0, 0, W, H);
      // halftone dot bands just inside the pinstripes (wrap-safe spacing)
      const step = W / 184;
      [[WALL_TOP + 40, 1], [H - 70, -1]].forEach(([y0, dir]) => {
        for (let row = 0; row < 7; row++) {
          const rad = 5.2 * (1 - row / 7);
          const y = y0 + dir * row * 12;
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          for (let x = (row % 2) * step / 2; x < W; x += step) {
            if (Math.abs(wrapDist(x, FRONT)) < 330 || Math.abs(wrapDist(x, BACK)) < 260) continue;
            ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
          }
        }
      });
      // darker crimp shading at the shoulder and the base
      const crimp = ctx.createLinearGradient(0, 0, 0, H);
      crimp.addColorStop(0, 'rgba(0,0,0,0.35)');
      crimp.addColorStop(0.06, 'rgba(0,0,0,0)');
      crimp.addColorStop(0.93, 'rgba(0,0,0,0)');
      crimp.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = crimp;
      ctx.fillRect(0, 0, W, H);
    }

    // shoulder band: repeated small caps, tiled so it meets itself at the seam
    ctx.save();
    ctx.font = '700 34px Outfit';
    const phrase = 'ZERO SUGAR   •   LUNA BUZZ   •   ENERGY   •   200 MG CAFFEINE   •   ';
    let pw = 0;
    Array.from(phrase).forEach((ch) => { pw += ctx.measureText(ch).width + 7; });
    const reps = Math.max(1, Math.round(W / pw));
    for (let k = 0; k < reps; k++) spaced(ctx, phrase, (k + 0.5) * (W / reps), 134, '700 34px Outfit', 7, P.mr ? MR.ink : 'rgba(255,255,255,0.85)');
    ctx.restore();

    // pinstripes
    ctx.fillStyle = P.mr ? MR.ink : 'rgba(255,255,255,0.6)';
    ctx.fillRect(0, WALL_TOP + 22, W, 4);
    ctx.fillRect(0, H - 48, W, 4);

    // ---- front: gray moon + Luna / Buzz ----
    // Kept in the upper part of the can so the page's side headline never covers the wordmark.
    moon(ctx, FRONT, 400, 135, P, true);
    ctx.save();
    ctx.font = '400 190px Galada';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const w1 = ctx.measureText('Luna').width, w2 = ctx.measureText('Buzz').width;
    const x0 = FRONT - Math.max(w1, w2) / 2;
    if (!P.mr) { ctx.shadowColor = 'rgba(0,0,0,0.28)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; }
    ctx.fillStyle = ink;
    ctx.fillText('Luna', x0, 715);
    ctx.fillText('Buzz', x0, 865);
    ctx.restore();
    spaced(ctx, f.name.toUpperCase(), FRONT, 952, '700 40px Outfit', 9, metalText(0.95));
    spaced(ctx, 'ENERGY DRINK  •  200 MG CAFFEINE', FRONT, 1012, '600 28px Outfit', 6, metalText(0.8));

    // ---- back: mini logo, nutrition facts, ingredients, barcode ----
    ctx.save();
    ctx.font = '400 92px Galada';
    const tw = ctx.measureText('Luna Buzz').width;
    const gx = BACK - (100 + 26 + tw) / 2;
    ctx.restore();
    moon(ctx, gx + 50, 336, 50, P, false);
    ctx.save();
    ctx.font = '400 92px Galada';
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.fillText('Luna Buzz', gx + 126, 368);
    ctx.restore();

    const px = BACK - 210, py = 420, pw2 = 420, ph = 500;
    ctx.save();
    ctx.fillStyle = P.mr ? MR.panel : '#ffffff';
    roundRect(ctx, px, py, pw2, ph, 22);
    ctx.fill();
    if (!P.mr) {
      const d = (LB.INGREDIENTS && LB.INGREDIENTS[f.id]) || { nutrition: [] };
      ctx.fillStyle = '#111';
      ctx.textAlign = 'left';
      ctx.font = '800 46px Outfit';
      ctx.fillText('Nutrition Facts', px + 28, py + 66);
      ctx.font = '600 21px Inter';
      ctx.fillText('Serving size', px + 28, py + 102);
      ctx.textAlign = 'right';
      ctx.fillText('1 can (355 mL)', px + pw2 - 28, py + 102);
      ctx.fillRect(px + 28, py + 118, pw2 - 56, 12);
      let y = py + 168;
      d.nutrition.forEach(([k, v], i) => {
        ctx.textAlign = 'left';
        ctx.font = i === 0 ? '800 34px Outfit' : '600 22px Inter';
        ctx.fillText(k, px + 28, y);
        ctx.textAlign = 'right';
        ctx.fillText(v, px + pw2 - 28, y);
        ctx.fillRect(px + 28, y + (i === 0 ? 16 : 13), pw2 - 56, i === 0 ? 6 : 2);
        y += i === 0 ? 54 : 44;
      });
    }
    ctx.restore();
    const d = LB.INGREDIENTS && LB.INGREDIENTS[f.id];
    if (d) {
      const text = 'INGREDIENTS: ' + d.items.map((it) => it.name).join(', ').toUpperCase() + '.';
      wrapText(ctx, text, px, py + ph + 40, pw2, 21, '600 15px Inter', metalText(0.88));
    }
    barcode(ctx, BACK + 262, 800, 150, 118, P);

    // ---- left side: recycle mark + size ----
    recycle(ctx, LEFT, 1000, 34, P.mr ? MR.ink : 'rgba(255,255,255,0.85)');
    spaced(ctx, '12 FL OZ  •  355 mL', LEFT, 1092, '600 24px Outfit', 5, metalText(0.75));
  }

  // Paste the flat strip onto the texture: strip x -> texture y (around), strip y -> texture x (down).
  function blit(t, strip) {
    t.save();
    t.setTransform(0, -SX, 1, 0, 0, V_TOP * TEX);
    t.imageSmoothingEnabled = true;
    t.imageSmoothingQuality = 'high';
    t.drawImage(strip, 0, 0);
    t.restore();
  }

  function shrink(src, size) {
    const c = canvas(size, size), x = c.getContext('2d');
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, size, size);
    return c;
  }

  // Full-size (2048) and small (1024) label canvases for one flavor.
  LB.labelCanvases = async function (fid) {
    const [base] = await Promise.all([loadBase(), loadFonts()]);
    const f = LB.FLAVORS[fid];
    const strip = canvas(STRIP_W, STRIP_H);
    drawStrip(strip.getContext('2d'), f, { mr: false });
    const tex = canvas(TEX, TEX), t = tex.getContext('2d');
    t.drawImage(base, 0, 0, TEX, TEX);
    t.fillStyle = f.label.base;
    t.fillRect(0, Math.floor(V_BOT * TEX) - 6, STRIP_H + 3, TEX);
    blit(t, strip);
    return { big: tex, small: shrink(tex, 1024) };
  };

  // Matching metal/roughness map (shared by every flavor).
  LB.mrCanvases = async function () {
    await loadFonts();
    const strip = canvas(STRIP_W, STRIP_H);
    drawStrip(strip.getContext('2d'), LB.FLAVORS.classic, { mr: true });
    const tex = canvas(TEX, TEX), t = tex.getContext('2d');
    t.fillStyle = MR.metal;
    t.fillRect(0, 0, TEX, TEX);
    t.fillStyle = MR.label;
    t.fillRect(0, 0, STRIP_H + 3, TEX);
    blit(t, strip);
    return { big: tex, small: shrink(tex, 1024) };
  };
})();
