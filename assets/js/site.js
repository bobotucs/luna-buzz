/* Luna Buzz — shared behavior: header, bubbles, cart, the 3D scene and the flavor carousel. */
(function () {
  const LB = (window.LB = window.LB || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  LB.$ = $;
  LB.$$ = $$;
  const root = document.documentElement;
  const body = document.body;

  /* ---------- crisp 3D: render model-viewer at full resolution, supersample on low-density screens ---------- */
  const dpr = window.devicePixelRatio || 1;
  root.style.setProperty('--ss', dpr >= 1.75 ? '1' : dpr >= 1.25 ? '1.25' : '1.5');
  if (window.customElements) {
    customElements.whenDefined('model-viewer').then(() => {
      try { customElements.get('model-viewer').minimumRenderScale = 1; } catch (e) { /* older versions */ }
    });
  }

  /* ---------- flavor memory (shared across pages) ---------- */
  LB.currentFlavor = () => (LB.FLAVORS[root.dataset.flavor] ? root.dataset.flavor : 'classic');
  LB.storeFlavor = (f) => { try { localStorage.setItem('lb-flavor', f); } catch (e) { /* private mode */ } };

  /* ---------- toast ---------- */
  let toastTimer = 0;
  LB.toast = function (msg) {
    const t = $('.toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  };

  /* ---------- cart (demo, stored locally) ---------- */
  const CART_KEY = 'lb-cart';
  LB.cart = {
    get() {
      try { return JSON.parse(localStorage.getItem(CART_KEY)) || { items: 0, total: 0 }; } catch (e) { return { items: 0, total: 0 }; }
    },
    set(c) {
      try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ }
      LB.cart.render(true);
    },
    add(qty, price) {
      const c = LB.cart.get();
      c.items += qty;
      c.total = Math.round((c.total + qty * price) * 100) / 100;
      LB.cart.set(c);
      return c;
    },
    clear() { LB.cart.set({ items: 0, total: 0 }); },
    render(bump) {
      const c = LB.cart.get();
      $$('.cart-badge').forEach((b) => {
        b.hidden = !c.items;
        b.textContent = c.items;
        if (bump && c.items) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
      });
      document.dispatchEvent(new CustomEvent('lb:cart', { detail: c }));
    },
  };
  LB.cart.render(false);

  /* ---------- header: mobile menu + smooth page exits ---------- */
  const header = $('.header');
  const menuBtn = $('.menu-btn');
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      const open = header.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!/^[\w-]+\.html$/.test(href)) return;
    e.preventDefault();
    if (a.getAttribute('aria-current') === 'page') { header && header.classList.remove('open'); return; }
    body.classList.add('is-leaving');
    setTimeout(() => { window.location.href = href; }, 280);
  });
  window.addEventListener('pageshow', () => body.classList.remove('is-leaving'));
  document.addEventListener('animationend', (e) => {
    if (e.animationName === 'revealIn') e.target.classList.remove('reveal');
  });

  /* ---------- rising bubbles ---------- */
  const bubblesContainer = document.getElementById('bubbles-container');
  function createBubble() {
    if (!bubblesContainer || document.hidden) return;
    const bubble = document.createElement('img');
    bubble.src = LB.BUBBLE;
    bubble.alt = '';
    bubble.className = 'bubble-img';
    bubble.style.width = Math.random() * 20 + 10 + 'px';
    bubble.style.height = 'auto';
    bubble.style.left = Math.random() * 100 + '%';
    bubble.style.bottom = '-50px';
    bubble.style.opacity = Math.random() * 0.4 + 0.2;
    const duration = Math.random() * 6 + 4;
    bubble.style.animation = `floatUpImg ${duration}s linear forwards`;
    bubblesContainer.appendChild(bubble);
    setTimeout(() => bubble.remove(), duration * 1000);
  }
  setInterval(createBubble, 400);

  /* ---------- the 3D scene: can, floating fruit, leaves ---------- */
  function createScene() {
    const mv = $('#product-model');
    const heroCenter = $('.hero-center');
    const fg = $('.berries-container');
    const bg = $('.berries-container-bg');
    const leavesBox = $('.leaves-container');
    const berries = $$('.berry');
    const leaves = $$('.leaf');
    const S = { flavor: LB.currentFlavor(), switching: false, spin: 0 };
    const mouse = { x: 0, y: 0, px: -9999, py: -9999 };
    const cur = { x: 0, y: 0 };
    const radius = mv ? parseFloat(mv.dataset.radius || '322') : 0;
    const stacked = matchMedia('(max-width: 900px), (max-height: 560px)');
    const unit = () => (stacked.matches ? Math.min(innerWidth / 760, innerHeight / 900) : Math.min(innerWidth / 1440, innerHeight / 920));

    berries.forEach((b) => {
      b.dataset.rx = 0;
      b.dataset.ry = 0;
      b.dataset.angle = Math.random() * 360;
      b.dataset.baseX = 0;
      b.dataset.baseY = 0;
      b.dataset.op = getComputedStyle(b).opacity;
    });
    const firstFruit = LB.fruitSrc(LB.FLAVORS[S.flavor].fruit);
    berries.forEach((b) => b.setAttribute('src', firstFruit));

    // The can fades in once its Luna Buzz label is on.
    function prewarm() {
      [LB.MODELS.cherry, LB.MODELS.blueberry].forEach((u) => fetch(u, { mode: 'cors' }).catch(() => {}));
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
      idle(() => { LB.fruitSrc('strawberry'); idle(() => LB.fruitSrc('grape')); });
      if (mv) {
        LB.FLAVOR_ORDER.filter((f) => f !== S.flavor)
          .reduce((p, f) => p.then(() => LB.prepareSkin(mv, f, false)).catch(() => {}), Promise.resolve());
      }
    }
    if (mv) {
      let revealed = false;
      const reveal = () => { if (!revealed) { revealed = true; if (heroCenter) heroCenter.classList.add('is-ready'); } };
      const onLoad = async () => {
        try { await LB.applySkin(mv, S.flavor, false); } catch (e) { console.warn('Luna Buzz label failed', e); }
        requestAnimationFrame(() => requestAnimationFrame(reveal));
        setTimeout(prewarm, 1200);
      };
      if (mv.loaded) onLoad(); else mv.addEventListener('load', onLoad, { once: true });
      setTimeout(reveal, 9000);
    } else {
      setTimeout(prewarm, 1200);
    }

    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
      mouse.px = e.clientX;
      mouse.py = e.clientY;
    }, { passive: true });
    document.addEventListener('mouseleave', () => { mouse.px = -9999; mouse.py = -9999; });

    /* --- keep fruit clear of text, cards and panels --- */
    function zones() {
      return $$('[data-keepout]')
        .filter((el) => el.getClientRects().length)
        .map((el) => {
          const r = el.getBoundingClientRect();
          const m = 14, top = parseFloat(el.dataset.keepout) || 0;
          return { l: r.left - m, t: r.top - m - top, r: r.right + m, b: r.bottom + m };
        });
    }
    function box(b, dx, dy) {
      const w = b.offsetWidth, h = b.offsetHeight, k = 0.36;
      const cx = b.offsetLeft + w / 2 + dx, cy = b.offsetTop + h / 2 + dy;
      return { l: cx - w * k, t: cy - h * k, r: cx + w * k, b: cy + h * k };
    }
    const overlap = (a, z) => {
      const x = Math.min(a.r, z.r) - Math.max(a.l, z.l), y = Math.min(a.b, z.b) - Math.max(a.t, z.t);
      return x > 0 && y > 0 ? x * y : 0;
    };
    function cost(b, dx, dy, Z) {
      const bx = box(b, dx, dy);
      let c = 0;
      Z.forEach((z) => { c += overlap(bx, z); });
      const out = Math.max(0, -bx.l) + Math.max(0, bx.r - innerWidth) + Math.max(0, 60 - bx.t) + Math.max(0, bx.b - innerHeight);
      return c + out * (bx.b - bx.t);
    }
    function pick(b, Z, random) {
      const U = unit();
      const tries = [];
      if (random) {
        for (let i = 0; i < 36; i++) tries.push([(Math.random() - 0.5) * 220 * U, (Math.random() - 0.5) * 220 * U]);
      } else {
        tries.push([0, 0]);
        for (let r = 24; r <= 336; r += 24) {
          for (let a = 0; a < 16; a++) tries.push([Math.cos((a / 16) * Math.PI * 2) * r * U, Math.sin((a / 16) * Math.PI * 2) * r * U]);
        }
      }
      let best = null;
      for (const [dx, dy] of tries) {
        const c = cost(b, dx, dy, Z) + (random ? 0 : Math.hypot(dx, dy) * 0.4);
        if (!best || c < best.c) best = { dx, dy, c };
        if (random && c === 0) break;
      }
      return best;
    }
    function settle() {
      if (S.switching) return;
      const Z = zones();
      berries.forEach((b) => {
        const o = pick(b, Z, false);
        b.dataset.baseX = o.dx;
        b.dataset.baseY = o.dy;
      });
    }
    let resizeTimer = 0;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(settle, 220); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(settle, 80));

    /* --- per-frame motion: can tilt, parallax, pointer repulsion, floating --- */
    let lastOrbit = '';
    function animate() {
      const time = Date.now() * 0.001;
      cur.x += (mouse.x - cur.x) * 0.05;
      cur.y += (mouse.y - cur.y) * 0.05;

      if (mv) {
        const orbit = `${(cur.x * 40 + S.spin).toFixed(2)}deg ${(90 + cur.y * 20).toFixed(2)}deg ${mv.dataset.radius || radius}%`;
        if (orbit !== lastOrbit) { mv.setAttribute('camera-orbit', orbit); lastOrbit = orbit; }
      }
      if (fg) fg.style.transform = `translate(${cur.x * 60}px, ${cur.y * 60}px)`;
      if (bg) bg.style.transform = `translate(${cur.x * -30}px, ${cur.y * -30}px)`;
      if (leavesBox) leavesBox.style.transform = `translate(${cur.x * -15}px, ${cur.y * -15}px)`;

      if (!S.switching) {
        const rects = berries.map((b) => b.getBoundingClientRect());
        berries.forEach((berry, i) => {
          const r = rects[i];
          const diffX = mouse.px - (r.left + r.width / 2);
          const diffY = mouse.py - (r.top + r.height / 2);
          const distance = Math.sqrt(diffX * diffX + diffY * diffY);
          let targetRx = 0, targetRy = 0, speedMult = 1;
          if (distance < 400 && distance > 0) {
            const force = (400 - distance) / 400;
            targetRx = (diffX / distance) * force * -80;
            targetRy = (diffY / distance) * force * -80;
            speedMult = 1 + force * 5;
          }
          let rx = parseFloat(berry.dataset.rx) || 0;
          let ry = parseFloat(berry.dataset.ry) || 0;
          let angle = parseFloat(berry.dataset.angle) || 0;
          const baseX = parseFloat(berry.dataset.baseX) || 0;
          const baseY = parseFloat(berry.dataset.baseY) || 0;
          rx += (targetRx - rx) * 0.1;
          ry += (targetRy - ry) * 0.1;
          angle += 0.2 * speedMult;
          berry.dataset.rx = rx;
          berry.dataset.ry = ry;
          berry.dataset.angle = angle;
          const dur = [5, 7, 6, 8, 5.5, 6.5, 9, 11, 10][i % 9];
          const phase = (time + i * 0.7) * ((Math.PI * 2) / dur);
          const floatY = Math.sin(phase) * 15;
          const floatAngle = Math.cos(phase) * 6;
          berry.style.transform = `translate(${rx + baseX}px, ${ry + baseY + floatY}px) rotate(${angle + floatAngle}deg)`;
        });
      }

      leaves.forEach((leaf, i) => {
        const dur = 10 + i * 2;
        const phase = (time + i * 1.2) * ((Math.PI * 2) / dur);
        const floatY = Math.sin(phase) * 20;
        const floatX = Math.cos(phase * 0.5) * 15;
        const floatAngle = Math.sin(phase * 0.3) * 15;
        leaf.style.transform = `translate(${floatX}px, ${floatY}px) rotate(${floatAngle}deg)`;
      });
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    /* --- flavor switch: background morph, 720° can spin with blur, fruit implode / explode --- */
    function switchFlavor(fid, hooks) {
      hooks = hooks || {};
      if (S.switching || fid === S.flavor || !LB.FLAVORS[fid] || !window.gsap) return false;
      S.switching = true;
      S.flavor = fid;
      LB.storeFlavor(fid);
      const f = LB.FLAVORS[fid];
      if (hooks.onStart) hooks.onStart(fid);

      gsap.to(body, { '--bg-inner': f.bg.inner, '--bg-mid': f.bg.mid, '--bg-outer': f.bg.outer, duration: 1.5, ease: 'power2.inOut' });

      const peak = () => { root.dataset.flavor = fid; if (hooks.onPeak) hooks.onPeak(fid); };
      if (mv) {
        LB.prepareSkin(mv, fid, false).catch(() => {});
        const base = S.spin;
        const spinObj = { val: base, blur: 0 };
        gsap.to(spinObj, {
          val: base + 360,
          blur: 15,
          duration: 0.6,
          ease: 'power2.in',
          onUpdate: () => { S.spin = spinObj.val; mv.style.filter = `blur(${spinObj.blur}px)`; },
          onComplete: () => {
            peak();
            LB.applySkin(mv, fid, false).catch(() => {});
            gsap.to(spinObj, {
              val: base + 720,
              blur: 0,
              duration: 1.5,
              ease: 'back.out(0.7)',
              onUpdate: () => { S.spin = spinObj.val; mv.style.filter = `blur(${spinObj.blur}px)`; },
              onComplete: () => { mv.style.filter = 'none'; },
            });
          },
        });
      } else {
        gsap.delayedCall(0.6, peak);
      }

      const Z = zones();
      let cx = innerWidth / 2, cy = innerHeight / 2;
      if (mv) { const r = mv.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; }
      const fruitSrc = LB.fruitSrc(f.fruit);
      let completed = 0;
      berries.forEach((berry) => {
        const bW = berry.offsetWidth / 2, bH = berry.offsetHeight / 2;
        const centerX = cx - berry.offsetLeft - bW;
        const centerY = cy - berry.offsetTop - bH;
        const startAngle = parseFloat(berry.dataset.angle) || 0;
        const curX = (parseFloat(berry.dataset.baseX) || 0) + (parseFloat(berry.dataset.rx) || 0);
        const curY = (parseFloat(berry.dataset.baseY) || 0) + (parseFloat(berry.dataset.ry) || 0);
        const next = pick(berry, Z, true);
        const restOpacity = parseFloat(berry.dataset.op) || 1;

        gsap.set(berry, { rotation: startAngle, x: curX, y: curY });
        gsap.timeline()
          .to(berry, {
            x: centerX, y: centerY, rotation: startAngle + 45, scale: 0.1, opacity: 0,
            duration: 0.5, ease: 'power2.in',
            onComplete: () => berry.setAttribute('src', fruitSrc),
          })
          .to(berry, { duration: 0.3 })
          .to(berry, {
            x: next.dx, y: next.dy, rotation: startAngle + 90, scale: 1, opacity: restOpacity,
            duration: 0.9, ease: 'back.out(1.5)',
            onComplete: () => {
              berry.dataset.angle = startAngle + 90;
              berry.dataset.baseX = next.dx;
              berry.dataset.baseY = next.dy;
              berry.dataset.rx = 0;
              berry.dataset.ry = 0;
              completed++;
              if (completed === berries.length) S.switching = false;
            },
          });
      });
      if (!berries.length) gsap.delayedCall(1.7, () => { S.switching = false; });
      return true;
    }

    return { switchFlavor, flavor: () => S.flavor, isSwitching: () => S.switching, settle };
  }
  LB.scene = createScene();

  /* ---------- flavor carousel (two cards visible, arrows step through all four) ---------- */
  LB.initCarousel = function (rootEl, opts) {
    if (!rootEl) return null;
    const track = $('.carousel-track', rootEl);
    const cards = $$('.card', rootEl);
    const dotsWrap = $('.carousel-dots', rootEl);
    const order = cards.map((c) => c.dataset.flavor);
    let start = 0;
    if (dotsWrap) dotsWrap.innerHTML = order.map(() => '<span></span>').join('');
    const dots = dotsWrap ? $$('span', dotsWrap) : [];
    const step = () => (cards[0] ? cards[0].offsetWidth : 0) + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const layout = () => { track.style.transform = `translateX(${-start * step()}px)`; };

    function setActive(fid) {
      const i = Math.max(0, order.indexOf(fid));
      cards.forEach((c, k) => { c.classList.toggle('active', k === i); c.setAttribute('aria-pressed', String(k === i)); });
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      if (i < start) start = i;
      else if (i > start + 1) start = i - 1;
      start = Math.max(0, Math.min(start, Math.max(0, order.length - 2)));
      layout();
    }
    const request = (fid) => { if (opts.onSelect(fid) !== false) setActive(fid); };
    cards.forEach((c) => c.addEventListener('click', () => request(c.dataset.flavor)));
    $$('.nav-arrow', rootEl).forEach((btn) => {
      btn.addEventListener('click', () => {
        const at = order.indexOf(LB.scene.flavor());
        const d = Number(btn.dataset.dir) || 1;
        request(order[(at + d + order.length) % order.length]);
      });
    });
    window.addEventListener('resize', layout);

    cards.forEach((c) => {
      const m = $('model-viewer', c);
      if (!m) return;
      const go = async () => {
        try { await LB.applySkin(m, c.dataset.flavor, true); } catch (e) { /* keep default */ }
        m.classList.add('is-ready');
      };
      if (m.loaded) go(); else m.addEventListener('load', go, { once: true });
    });

    setActive(opts.current);
    return { setActive };
  };
})();
