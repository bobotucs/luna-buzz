/* Luna Buzz — page-specific behavior (Home, Ingredients, Shop, Reviews, Contact). */
(function () {
  const LB = window.LB;
  const $ = LB.$, $$ = LB.$$;
  const scene = LB.scene;
  const money = LB.money;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const twoLines = (f) => `<span class="outline">${f.line1}</span><br>${f.line2}`;

  const pages = {
    home() {
      // The big headline bottom-right always names the flavor on screen.
      const side = $('#side-flavor');
      const paint = (fid) => { side.innerHTML = twoLines(LB.FLAVORS[fid]); };
      paint(scene.flavor());
      LB.pageSwitch = (fid) => scene.switchFlavor(fid, {
        onStart: () => gsap.to(side, { opacity: 0, y: 12, duration: 0.3, ease: 'power2.in' }),
        onPeak: () => { paint(fid); gsap.to(side, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }); },
      });
    },

    ingredients() {
      const title = $('#flavor-title'), tagline = $('#flavor-tagline'), nutri = $('#nutri'), refs = $('#refs');
      const list = $('#ing-list'), count = $('#ing-count');
      function render(fid) {
        const f = LB.FLAVORS[fid], d = LB.INGREDIENTS[fid];
        title.innerHTML = twoLines(f);
        tagline.textContent = d.tagline;
        nutri.innerHTML =
          '<div class="nutri-head"><h3>Nutrition Facts</h3><span>per 12 fl oz can</span></div>' +
          d.nutrition.map(([k, v]) => `<div class="nutri-row"><b>${k}</b><span>${v}</span></div>`).join('') +
          `<div class="nutri-foot"><span>Sweetened with ${d.sweeteners}.</span><span>${d.warning}</span></div>`;
        refs.innerHTML = '<span class="panel-title">Formula modeled on</span>' +
          d.refs.map((r) => `<span><strong>${r.name}:</strong> ${r.detail}</span>`).join('');
        list.innerHTML = d.items.map((it, i) =>
          `<div class="ing-item"><span class="ing-num">${String(i + 1).padStart(2, '0')}</span>` +
          `<span class="ing-name">${it.name}</span><span class="ing-role">${it.role}</span>` +
          `<span class="ing-note">${it.note}</span></div>`).join('');
        count.textContent = `${d.items.length} ingredients`;
      }
      render(scene.flavor());
      const swap = [title, tagline, nutri, refs, list];
      LB.pageSwitch = (fid) => scene.switchFlavor(fid, {
        onStart: () => gsap.to(swap, { opacity: 0, y: 10, duration: 0.32, stagger: 0.04, ease: 'power2.in' }),
        onPeak: () => {
          render(fid);
          gsap.to(swap, { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, ease: 'power3.out' });
          gsap.from($$('.ing-item', list), { opacity: 0, x: 18, duration: 0.5, stagger: 0.045, ease: 'power3.out', delay: 0.1 });
        },
      });
    },

    shop() {
      const name = $('#shop-name'), desc = $('#shop-desc'), price = $('#shop-price');
      const packsEl = $('#packs'), qtyOut = $('#qty'), cartLine = $('#cart-line'), packView = $('.pack-view'), packTilt = $('.pack-tilt');
      let pack = LB.PACKS[0];
      let qty = 1;
      // 6-pack and 12-pack show the carrier / box picture in place of the single can.
      let packSpinning = false;
      gsap.set(packView, { transformPerspective: 1000, transformOrigin: '50% 60%' });
      const setSrc = (fid) => { if (pack.id !== '1') packView.src = `assets/img/pack${pack.id}-${fid}.webp`; };
      // Pops "in your face": rushes forward past full size, then settles.
      const popIn = () => {
        gsap.killTweensOf(packView);
        gsap.timeline()
          .fromTo(packView, { opacity: 0, scale: 0.45, rotationY: -40, rotationX: 12, y: 60 },
            { opacity: 1, scale: 1.14, rotationY: 8, rotationX: -4, y: -10, duration: 0.55, ease: 'power3.out' })
          .to(packView, { scale: 1, rotationY: 0, rotationX: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.55)' });
      };
      const popOut = () => {
        gsap.killTweensOf(packView);
        gsap.to(packView, { opacity: 0, scale: 0.7, rotationY: 25, y: 30, duration: 0.35, ease: 'power2.in' });
      };
      const showPack = (fid, animate) => {
        const was = document.body.dataset.pack || '1';
        document.body.dataset.pack = pack.id;
        setSrc(fid);
        if (!animate) { gsap.set(packView, { opacity: pack.id === '1' ? 0 : 1 }); return; }
        if (pack.id === '1') { if (was !== '1') popOut(); }
        else popIn();
      };
      // Idle life: gentle sway and bob, plus tilt toward the cursor (or the phone's tilt).
      const idle = (now) => {
        if (pack.id !== '1') {
          const t = now / 1000, look = scene.look();
          const bob = Math.sin(t * 1.6) * 10, sway = Math.sin(t * 0.9) * 6;
          packTilt.style.transform = `translate(-50%, -50%) perspective(1100px) translateY(${bob.toFixed(1)}px) ` +
            `rotateX(${(-look.y * 18).toFixed(2)}deg) rotateY(${(look.x * 30 + sway).toFixed(2)}deg)`;
        }
        requestAnimationFrame(idle);
      };
      requestAnimationFrame(idle);
      LB.PACKS.forEach((p) => { if (p.id !== '1') LB.FLAVOR_ORDER.forEach((f) => { new Image().src = `assets/img/pack${p.id}-${f}.webp`; }); });
      const renderPacks = () => {
        packsEl.innerHTML = LB.PACKS.map((p) =>
          `<button type="button" class="pack${p.id === pack.id ? ' on' : ''}" data-pack="${p.id}" aria-pressed="${p.id === pack.id}">${p.label}<small>${money(p.price)}</small></button>`).join('');
      };
      const renderPrice = () => {
        const cans = pack.cans * qty;
        price.innerHTML = `${money(pack.price * qty)}<small>${cans} can${cans > 1 ? 's' : ''} · ${money(pack.price / pack.cans)}/can</small>`;
        qtyOut.textContent = qty;
      };
      const render = (fid) => { const f = LB.FLAVORS[fid]; name.textContent = f.name; desc.textContent = f.blurb; };
      const renderCart = (t) => {
        cartLine.innerHTML = t.count
          ? `<span>Cart: <b>${t.count}</b> item${t.count > 1 ? 's' : ''} · ${money(t.total)}</span><button type="button" data-act="open-cart">View cart &amp; checkout</button>`
          : '<span>Your cart is empty</span><span>Free shipping over $30</span>';
      };
      packsEl.addEventListener('click', (e) => {
        const b = e.target.closest('.pack');
        if (!b) return;
        pack = LB.PACKS.find((p) => p.id === b.dataset.pack) || pack;
        renderPacks();
        renderPrice();
        showPack(scene.flavor(), true);
      });
      $('#qty-minus').addEventListener('click', () => { qty = Math.max(1, qty - 1); renderPrice(); });
      $('#qty-plus').addEventListener('click', () => { qty = Math.min(20, qty + 1); renderPrice(); });
      $('#add-to-cart').addEventListener('click', () => {
        const f = LB.FLAVORS[scene.flavor()];
        LB.cart.add(f.id, pack.id, qty);
        LB.openCart();   // the drawer sliding in is the confirmation
      });
      cartLine.addEventListener('click', (e) => { if (e.target.closest('[data-act="open-cart"]')) LB.openCart(); });
      document.addEventListener('lb:cart', (e) => renderCart(e.detail));
      renderPacks();
      renderPrice();
      render(scene.flavor());
      showPack(scene.flavor(), false);
      renderCart(LB.cart.totals(LB.cart.lines()));
      const swap = [name, desc];
      LB.pageSwitch = (fid) => scene.switchFlavor(fid, {
        onStart: () => {
          gsap.to(swap, { opacity: 0, y: 8, duration: 0.3, stagger: 0.04 });
          if (pack.id !== '1') {
            // Same move as the can: spin up with motion blur, swap at the peak, spin out and settle.
            packSpinning = true;
            gsap.killTweensOf(packView);
            gsap.set(packView, { opacity: 1, scale: 1, rotationX: 0, y: 0 });
            const o = { r: 0, b: 0 };
            gsap.to(o, { r: 360, b: 12, duration: 0.6, ease: 'power2.in',
              onUpdate: () => gsap.set(packView, { rotationY: o.r, filter: `blur(${o.b}px) drop-shadow(0 30px 40px rgba(0,0,0,.45))` }),
              onComplete: () => {
                gsap.to(o, { r: 720, b: 0, duration: 1.5, ease: 'back.out(0.7)',
                  onUpdate: () => gsap.set(packView, { rotationY: o.r, filter: `blur(${o.b}px) drop-shadow(0 30px 40px rgba(0,0,0,.45))` }),
                  onComplete: () => { gsap.set(packView, { rotationY: 0, clearProps: 'filter' }); packSpinning = false; } });
              } });
          }
        },
        onPeak: () => {
          render(fid);
          setSrc(fid);
          gsap.to(swap, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' });
        },
      });
    },

    reviews() {
      const wall = $('#review-wall'), grid = $('#review-grid');
      const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
      const card = (r, i) => {
        const f = LB.FLAVORS[r.flavor];
        return `<article class="review-card panel" style="--i:${i % 8}"><div class="review-top"><span class="stars" aria-label="${r.stars} out of 5 stars">${stars(r.stars)}</span><span>${r.date}</span></div>` +
          `<p>“${esc(r.text)}”</p><div class="review-meta"><span><b>${esc(r.name)}</b> · ${esc(r.place)}</span>` +
          `<span class="flavor-tag" style="--dot:${f.dot}">${f.name}</span></div></article>`;
      };
      // Two copies of every review so the wall can scroll forever in both directions.
      const once = LB.REVIEWS.map(card).join('');
      grid.innerHTML = once + once;
      const half = () => grid.scrollHeight / 2;
      let paused = false, slow = false, resumeAt = 0, last = performance.now();
      const pauseFor = (ms) => { resumeAt = Math.max(resumeAt, performance.now() + ms); };
      wall.addEventListener('mouseenter', () => { slow = true; });   // easier to read, still moving
      wall.addEventListener('mouseleave', () => { slow = false; });
      wall.addEventListener('wheel', () => pauseFor(2500), { passive: true });
      wall.addEventListener('touchstart', () => pauseFor(4000), { passive: true });
      wall.addEventListener('focusin', () => { paused = true; });
      wall.addEventListener('focusout', () => { paused = false; });
      wall.addEventListener('scroll', () => {
        const h = half();
        if (wall.scrollTop >= h) wall.scrollTop -= h;
        else if (wall.scrollTop <= 0) wall.scrollTop += h;
      }, { passive: true });
      wall.scrollTop = 1;
      let carry = 0;
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      const tick = (now) => {
        const dt = Math.min(64, now - last);
        last = now;
        if (!paused && now > resumeAt) {
          // about 30 px a second (12 on hover); a slow 8 px drift when the device asks for reduced motion
          carry += dt * (reduced.matches ? 0.008 : slow ? 0.012 : 0.03);
          if (carry >= 1) { const px = Math.floor(carry); carry -= px; wall.scrollTop += px; }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },

    about() {
      // The four cans circle the story like moons. The path is a rounded square sized from the text,
      // so cans pass above, below and beside it without ever covering it. Front = bigger and brighter.
      const cans = $$('.orbit-can'), orbit = $('.orbit'), copy = $('.about-copy');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      const sgnPow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
      let G = null;
      const layout = () => {
        const o = orbit.getBoundingClientRect();
        if (LB.isStacked()) {                         // phones: the ring sits above the text
          const canH = Math.min(o.height * 0.62, 140);
          G = { cx: o.width / 2, cy: o.height / 2, canH, rx: o.width / 2 - canH * 0.35, top: o.height / 2 - canH * 0.3, bot: o.height / 2 - canH * 0.42, p: 1 };
        } else {
          const r = copy.getBoundingClientRect();
          const above = r.top - 92, below = innerHeight - r.bottom - 10;
          const canH = Math.max(90, Math.min(240, innerHeight * 0.26, (above - 12) / 0.62, below - 12));
          const canW = canH * 0.56;
          G = {
            cx: r.left + r.width / 2 - o.left, cy: r.top + r.height / 2 - o.top, canH,
            rx: Math.min(innerWidth / 2 - canW / 2 - 16, r.width / 2 + canW * 0.75 + 70),
            top: r.height / 2 + canH * 0.31 + 18, bot: r.height / 2 + canH * 0.5 + 18, p: 0.4,
          };
        }
        cans.forEach((c) => { c.style.width = (G.canH / 0.9).toFixed(0) + 'px'; });
      };
      layout();
      window.addEventListener('resize', layout);
      (document.fonts ? document.fonts.ready : Promise.resolve()).then(layout);
      let angle = Math.PI / 4, last = performance.now();
      const frame = (now) => {
        const dt = Math.min(64, now - last);
        last = now;
        angle += dt * (reduced.matches ? 0.00006 : 0.00032);
        const look = scene.look();
        cans.forEach((c, i) => {
          const a = angle + (i / cans.length) * Math.PI * 2;
          const sn = Math.sin(a), depth = (sn + 1) / 2;        // 0 = back (top), 1 = front (bottom)
          const x = G.cx + sgnPow(Math.cos(a), G.p) * G.rx + look.x * 40 * (depth - 0.5);
          const y = G.cy + sgnPow(sn, G.p) * (sn > 0 ? G.bot : G.top) + look.y * 24 * (depth - 0.5);
          const s = 0.62 + depth * 0.38;
          c.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${s.toFixed(3)}) rotate(${(Math.cos(a) * -10).toFixed(2)}deg)`;
          c.style.zIndex = depth > 0.5 ? 3 : 1;
          c.style.filter = `drop-shadow(0 ${(10 + depth * 20).toFixed(0)}px ${(18 + depth * 18).toFixed(0)}px rgba(0,0,0,.45)) brightness(${(0.6 + depth * 0.4).toFixed(2)})`;
        });
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    },

    contact() {
      const email = LB.CONTACT_EMAIL;
      $$('[data-email]').forEach((a) => { a.textContent = email; a.href = 'mailto:' + email; });
      $('#copy-email').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(email);
        } catch (e) {
          const t = document.createElement('textarea');
          t.value = email;
          document.body.appendChild(t);
          t.select();
          try { document.execCommand('copy'); } catch (err) { /* ignore */ }
          t.remove();
        }
        LB.toast('Email address copied');
      });
      $('#contact-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const subject = `[Luna Buzz] ${fd.get('topic')}: ${fd.get('subject') || 'New message'}`;
        const text = `${fd.get('message')}\n\n— ${fd.get('name')} (${fd.get('email')})`;
        LB.toast('Opening your email app…');
        setTimeout(() => {
          window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
        }, 350);
      });
    },
  };

  const page = document.body.dataset.page;
  if (pages[page]) pages[page]();
})();
