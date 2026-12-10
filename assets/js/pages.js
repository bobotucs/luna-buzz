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
      // "People viewing / in cart" counts: a believable number per flavor that drifts up and down.
      const liveView = $('#live-view'), liveCart = $('#live-cart');
      const LIVE = { classic: [9, 23], blue: [6, 15], strawberry: [7, 18], grape: [5, 12] };
      const live = {};
      Object.keys(LIVE).forEach((k) => { live[k] = { v: LIVE[k][0] + Math.floor(Math.random() * 4), c: LIVE[k][1] + Math.floor(Math.random() * 6) }; });
      const bump = (el, n) => {
        if (el.textContent === String(n)) return;
        el.textContent = n;
        gsap.fromTo(el, { y: -6, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: 'power2.out' });
      };
      const paintLive = () => { const l = live[LB.currentFlavor()] || live.classic; bump(liveView, l.v); bump(liveCart, l.c); };
      const drift = () => {
        Object.keys(live).forEach((k) => {
          const base = LIVE[k];
          live[k].v = Math.max(base[0] - 3, Math.min(base[0] + 6, live[k].v + (Math.random() < 0.5 ? -1 : 1)));
          if (Math.random() < 0.35) live[k].c = Math.max(base[1] - 2, Math.min(base[1] + 9, live[k].c + (Math.random() < 0.6 ? 1 : -1)));
        });
        paintLive();
        setTimeout(drift, 3500 + Math.random() * 4000);
      };
      setTimeout(drift, 3000);

      /* --- free 6-pack offer: shows once per visit, until the shopper has their code --- */
      const offer = () => {
        let shown = false;
        try { shown = sessionStorage.getItem('lb-offer-shown') === '1' || localStorage.getItem('lb-offer-claimed') === '1'; } catch (e) { /* ignore */ }
        if (shown || LB.promo.applied()) return;
        const P = LB.PROMO, fid = LB.currentFlavor();
        const m = document.createElement('div');
        m.className = 'promo-modal';
        m.setAttribute('data-noswipe', '');
        m.innerHTML = `<div class="promo-scrim"></div>
          <div class="promo-card" role="dialog" aria-modal="true" aria-labelledby="offer-title">
            <button class="promo-close" type="button" aria-label="Close">✕</button>
            <img class="promo-pack" src="assets/img/pack6-${fid}.webp" alt="" width="512" height="512">
            <div class="panel-title">Limited time</div>
            <h2 id="offer-title">Get a <em>free 6-pack</em></h2>
            <div class="offer-body">
              <p>Spend $${P.min} or more and we'll add a 6-pack of any flavor, free. Enter your email to get your code, then paste it at checkout.</p>
              <form class="offer-form" novalidate>
                <div class="field"><label for="offer-email">Email</label><input id="offer-email" name="email" type="email" autocomplete="email" placeholder="you@school.edu" required></div>
                <button class="primary-btn" type="submit">Send my code <span class="plus-icon">→</span></button>
              </form>
            </div>
            <button class="promo-skip" type="button">No thanks</button>
          </div>`;
        document.body.appendChild(m);
        const card = $('.promo-card', m), prevFocus = document.activeElement;
        const close = () => {
          m.classList.remove('open');
          document.removeEventListener('keydown', onKey);
          setTimeout(() => m.remove(), 450);
          if (prevFocus && prevFocus.focus) prevFocus.focus();
        };
        const onKey = (e) => {
          if (e.key === 'Escape') close();
          if (e.key === 'Tab') {                         // keep focus inside the pop-up
            const f = $$('button, input', card).filter((el) => el.offsetParent);
            if (!f.length) return;
            if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
            else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
          }
        };
        document.addEventListener('keydown', onKey);
        $('.promo-scrim', m).addEventListener('click', close);
        $('.promo-close', m).addEventListener('click', close);
        $('.promo-skip', m).addEventListener('click', close);
        $('.offer-form', m).addEventListener('submit', (e) => {
          e.preventDefault();
          const inp = $('#offer-email', m);
          if (!inp.checkValidity()) { inp.reportValidity(); return; }
          try { localStorage.setItem('lb-offer-claimed', '1'); } catch (err) { /* ignore */ }
          const safe = inp.value.trim().replace(/[<>&"]/g, '');
          $('.offer-body', m).innerHTML = `<p>You're in, <b>${safe}</b>. Here's your code. Paste it at checkout on any order of $${P.min} or more.</p>
            <div class="promo-code"><code>${P.code}</code><button type="button" class="copy-code">Copy</button></div>`;
          $('.promo-skip', m).remove();
          const go = document.createElement('button');
          go.className = 'primary-btn';
          go.type = 'button';
          go.innerHTML = 'Start shopping <span class="plus-icon">→</span>';
          go.addEventListener('click', close);
          card.appendChild(go);
          $('.copy-code', m).addEventListener('click', (ev) => {
            const b = ev.currentTarget;
            const done = () => { b.textContent = 'Copied'; LB.toast('Code copied'); };
            if (navigator.clipboard) navigator.clipboard.writeText(P.code).then(done, () => { b.textContent = 'Select it'; });
            else b.textContent = 'Select it';
          });
          go.focus();
        });
        try { sessionStorage.setItem('lb-offer-shown', '1'); } catch (e) { /* ignore */ }
        requestAnimationFrame(() => { m.classList.add('open'); setTimeout(() => $('#offer-email', m).focus({ preventScroll: true }), 350); });
      };
      setTimeout(offer, 1400);
      const render = (fid) => { const f = LB.FLAVORS[fid]; name.textContent = f.name; desc.textContent = f.blurb; paintLive(); };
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
      // The four cans circle like moons in a tight ring (big and bright in front, small and dim behind).
      // Whichever can swings to the front sets the page's flavor: background and fruit change with it.
      // Tap a can to bring it to the front.
      const cans = $$('.orbit-can'), orbit = $('.orbit');
      const ids = cans.map((c) => c.dataset.flavor);
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      const TAU = Math.PI * 2, FRONT = Math.PI / 2;
      let G = null;
      const layout = () => {
        const o = orbit.getBoundingClientRect();
        const canH = LB.isStacked() ? Math.min(o.height * 0.62, 140) : Math.min(o.height * 0.56, o.width * 0.5, 360);
        G = { cx: o.width / 2, cy: o.height / 2, rx: o.width / 2 - canH * 0.35, top: o.height / 2 - canH * 0.3, bot: o.height / 2 - canH * 0.42 };
        cans.forEach((c) => { c.style.width = (canH / 0.9).toFixed(0) + 'px'; });
      };
      layout();
      window.addEventListener('resize', layout);
      // Start with the current flavor's can at the front.
      const startIdx = Math.max(0, ids.indexOf(LB.currentFlavor()));
      let angle = FRONT - (startIdx / cans.length) * TAU, last = performance.now();
      let boost = null;                                   // tween that brings a tapped can forward
      const frontIndex = () => {
        let best = 0, bestD = 9;
        cans.forEach((c, i) => {
          const a = angle + (i / cans.length) * TAU;
          const d = Math.abs(Math.atan2(Math.sin(a - FRONT), Math.cos(a - FRONT)));
          if (d < bestD) { bestD = d; best = i; }
        });
        return best;
      };
      cans.forEach((c, i) => c.addEventListener('click', () => {
        const cur = angle + (i / cans.length) * TAU;
        const delta = (((FRONT - cur) % TAU) + TAU) % TAU;   // always forward, the way it already turns
        if (delta < 0.05) return;
        const obj = { a: angle };
        if (boost) boost.kill();
        boost = gsap.to(obj, { a: angle + delta, duration: 0.9 + delta * 0.15, ease: 'power3.inOut',
          onUpdate: () => { angle = obj.a; }, onComplete: () => { boost = null; } });
      }));
      const frame = (now) => {
        const dt = Math.min(250, now - last);          // keep real-time speed even if frames are slow
        last = now;
        if (!boost) angle += dt * (reduced.matches ? 0.00016 : 0.00032);
        const look = scene.look();
        cans.forEach((c, i) => {
          const a = angle + (i / cans.length) * TAU;
          const sn = Math.sin(a), depth = (sn + 1) / 2;        // 0 = back (top), 1 = front (bottom)
          const x = G.cx + Math.cos(a) * G.rx + look.x * 40 * (depth - 0.5);
          const y = G.cy + sn * (sn > 0 ? G.bot : G.top) + look.y * 24 * (depth - 0.5);
          const s = 0.62 + depth * 0.38;
          c.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${s.toFixed(3)}) rotate(${(Math.cos(a) * -10).toFixed(2)}deg)`;
          c.style.zIndex = depth > 0.5 ? 3 : 1;
          c.style.filter = `drop-shadow(0 ${(10 + depth * 20).toFixed(0)}px ${(18 + depth * 18).toFixed(0)}px rgba(0,0,0,.45)) brightness(${(0.6 + depth * 0.4).toFixed(2)})`;
        });
        const fid = ids[frontIndex()];
        if (fid !== scene.flavor() && !scene.isSwitching()) scene.switchFlavor(fid);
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
