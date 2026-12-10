/*
 * Luna Buzz — shared behavior.
 * Page flow ("deck"): Home flavors (4) -> Ingredients -> Shop -> Reviews -> Contact.
 * Desktop: scroll wheel / arrow keys step through it. Phones: swipe left / right.
 * Both: the "Next" button under the can does the same.
 */
(function () {
  const LB = (window.LB = window.LB || {});
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  LB.$ = $;
  LB.$$ = $$;
  const root = document.documentElement;
  const body = document.body;
  const page = body.dataset.page;
  const ORDER = LB.FLAVOR_ORDER;
  const stacked = matchMedia('(max-width: 900px), (max-height: 560px)');
  const coarse = matchMedia('(pointer: coarse)');
  const lite = stacked.matches || coarse.matches || (navigator.deviceMemory || 8) <= 4;
  const IMG = 'assets/img/';

  /* ---------- crisp 3D: full-resolution rendering, supersampled on low-density screens ---------- */
  const dpr = window.devicePixelRatio || 1;
  root.style.setProperty('--ss', lite || dpr >= 1.75 ? '1' : dpr >= 1.25 ? '1.25' : '1.5');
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

  /* ---------- cart: line items stored locally, slide-in drawer, demo checkout ---------- */
  const CART_KEY = 'lb-cart-v2';
  const money = (n) => '$' + n.toFixed(2);
  LB.money = money;
  const packOf = (id) => LB.PACKS.find((p) => p.id === id) || LB.PACKS[0];

  /* ---------- promo: free 6-pack with a $20+ order ---------- */
  LB.PROMO = { min: 20 };
  const PROMO_KEY = 'lb-promo', PROMO_FID = 'lb-promo-fid', CODES_KEY = 'lb-promo-codes';
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };
  LB.promo = {
    // codes handed out by the offer pop-up in this browser; each one works for one order
    codes: () => { try { const v = JSON.parse(store.get(CODES_KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; } },
    newCode: () => {
      const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';           // no 0/O or 1/I mix-ups
      const r = new Uint32Array(6);
      (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(r) : r.forEach((_, i) => { r[i] = Math.floor(Math.random() * 1e9); });
      const code = 'BUZZ-' + Array.from(r, (n) => ABC[n % ABC.length]).join('');
      store.set(CODES_KEY, JSON.stringify(LB.promo.codes().concat(code).slice(-10)));
      return code;
    },
    current: () => store.get(PROMO_KEY),
    applied: () => { const c = store.get(PROMO_KEY); return !!c && LB.promo.codes().includes(c); },
    apply: (code) => {
      const c = String(code || '').trim().toUpperCase();
      const ok = LB.promo.codes().includes(c);
      if (ok) store.set(PROMO_KEY, c);
      return ok;
    },
    remove: () => { store.set(PROMO_KEY, null); store.set(PROMO_FID, null); },
    use: () => {                                               // after an order: the code is spent
      const c = store.get(PROMO_KEY);
      store.set(CODES_KEY, JSON.stringify(LB.promo.codes().filter((x) => x !== c)));
      LB.promo.remove();
    },
    // the free pack's flavor: picked by the shopper, else the first flavor in the cart
    fid: (lines) => { const f = store.get(PROMO_FID); return LB.FLAVORS[f] ? f : (lines[0] ? lines[0].fid : 'classic'); },
    setFid: (f) => store.set(PROMO_FID, f),
  };
  const freePackRows = (lines, t, summary) => {
    if (!LB.promo.applied()) return '';
    if (t.sub < LB.PROMO.min) {
      return `<p class="promo-msg">Code ${LB.promo.current()} saved. Add ${money(LB.PROMO.min - t.sub)} more to get your free 6-pack. ` +
        `<button class="x" type="button" data-act="promo-off">Remove</button></p>`;
    }
    if (!summary) return '';                        // in the cart the free pack is its own line item
    return `<div class="sum-row free"><span>Free 6-Pack · ${LB.FLAVORS[LB.promo.fid(lines)].name}</span><span>${money(0)}</span></div>`;
  };
  // Cart picture: the single can, or the carrier / box for 6- and 12-packs.
  const lineImg = (fid, pack) => pack === '1' ? `${IMG}card-${fid}.webp` : `${IMG}pack${pack}-${fid}.webp`;
  // The promo's free 6-pack, shown as a $0.00 cart item with a flavor picker.
  const freeLine = (lines, t) => {
    if (!LB.promo.applied() || t.sub < LB.PROMO.min) return '';
    const fid = LB.promo.fid(lines);
    const opts = Object.keys(LB.FLAVORS).map((f) => `<option value="${f}"${f === fid ? ' selected' : ''}>${LB.FLAVORS[f].name}</option>`).join('');
    return `<div class="cart-line-item free-item"><img src="${lineImg(fid, '6')}" alt="">` +
      `<div><h3>${LB.FLAVORS[fid].name}</h3><small>6-Pack · Free with code ${LB.promo.current()}</small>` +
      `<div class="line-controls"><select data-act="promo-fid" aria-label="Free 6-pack flavor">${opts}</select>` +
      `<button class="remove" type="button" data-act="promo-off">Remove</button></div></div>` +
      `<span class="line-price"><s>${money(packOf('6').price)}</s>${money(0)}</span></div>`;
  };
  const promoInput = () => LB.promo.applied() ? '' :
    `<div class="promo-row"><input id="promo-in" placeholder="Promo code" autocomplete="off" aria-label="Promo code"><button type="button" data-act="promo">Apply</button></div><p class="promo-msg" id="promo-msg" aria-live="polite"></p>`;
  LB.cart = {
    lines() {
      try { const v = JSON.parse(localStorage.getItem(CART_KEY)); return Array.isArray(v) ? v.filter((l) => LB.FLAVORS[l.fid] && l.qty > 0) : []; } catch (e) { return []; }
    },
    save(lines) {
      try { localStorage.setItem(CART_KEY, JSON.stringify(lines)); } catch (e) { /* ignore */ }
      LB.cart.render(true);
    },
    add(fid, packId, qty) {
      const lines = LB.cart.lines();
      const hit = lines.find((l) => l.fid === fid && l.pack === packId);
      if (hit) hit.qty = Math.min(99, hit.qty + qty); else lines.push({ fid, pack: packId, qty });
      LB.cart.save(lines);
    },
    setQty(i, qty) {
      const lines = LB.cart.lines();
      if (!lines[i]) return;
      if (qty <= 0) lines.splice(i, 1); else lines[i].qty = Math.min(99, qty);
      LB.cart.save(lines);
    },
    clear() { LB.cart.save([]); },
    totals(lines) {
      const sub = Math.round(lines.reduce((s, l) => s + packOf(l.pack).price * l.qty, 0) * 100) / 100;
      const ship = sub === 0 || sub >= 30 ? 0 : 4.99;
      return { count: lines.reduce((s, l) => s + l.qty, 0), sub, ship, total: Math.round((sub + ship) * 100) / 100 };
    },
    render(bump) {
      const lines = LB.cart.lines();
      const t = LB.cart.totals(lines);
      $$('.cart-badge').forEach((b) => {
        b.hidden = !t.count;
        b.textContent = t.count;
        if (bump && t.count) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
      });
      document.dispatchEvent(new CustomEvent('lb:cart', { detail: t }));
      if (drawer) paintDrawer();
    },
  };

  let drawer = null, view = 'cart';
  function buildDrawer() {
    drawer = document.createElement('aside');
    drawer.className = 'cart-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = '<div class="cart-scrim"></div><div class="cart-panel" role="dialog" aria-modal="true" aria-label="Your cart">' +
      '<div class="cart-head"><h2>Your cart</h2><button class="cart-close" type="button" aria-label="Close cart">✕</button></div>' +
      '<div class="cart-body"></div><div class="cart-foot"></div></div>';
    document.body.appendChild(drawer);
    $('.cart-scrim', drawer).addEventListener('click', LB.closeCart);
    $('.cart-close', drawer).addEventListener('click', LB.closeCart);
    drawer.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const i = Number(b.dataset.i), lines = LB.cart.lines();
      const act = b.dataset.act;
      if (act === 'inc') LB.cart.setQty(i, lines[i].qty + 1);
      if (act === 'dec') LB.cart.setQty(i, lines[i].qty - 1);
      if (act === 'remove') LB.cart.setQty(i, 0);
      if (act === 'checkout') { view = 'checkout'; paintDrawer(); }
      if (act === 'back') { view = 'cart'; paintDrawer(); }
      if (act === 'shop') { LB.closeCart(); if (page !== 'shop') LB.go('shop.html', 'down'); }
      if (act === 'done') { view = 'cart'; LB.closeCart(); }
      if (act === 'promo') {
        const inp = $('#promo-in', drawer), val = inp ? inp.value : '';
        if (LB.promo.apply(val)) {
          paintDrawer();
          LB.toast('Promo code applied');
          const free = $('.free-item', drawer);           // show the new free item
          if (free) free.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        else {
          const m = $('#promo-msg', drawer);
          if (m) { m.className = 'promo-msg bad'; m.textContent = val.trim() ? 'That code is not valid.' : 'Enter a promo code first.'; }
        }
      }
      if (act === 'promo-off') { LB.promo.remove(); paintDrawer(); }
    });
    drawer.addEventListener('change', (e) => {
      if (e.target.matches('[data-act="promo-fid"]')) { LB.promo.setFid(e.target.value); paintDrawer(); }
    });
    drawer.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.id === 'promo-in') { e.preventDefault(); const b = $('[data-act="promo"]', drawer); if (b) b.click(); }
    });
    drawer.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const lines = LB.cart.lines();
      const t = LB.cart.totals(lines);
      const free = LB.promo.applied() && t.sub >= LB.PROMO.min ? LB.FLAVORS[LB.promo.fid(lines)].name : '';
      const order = 'LB-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      const name = (new FormData(form).get('name') || '').toString().split(' ')[0];
      view = 'done';
      drawer._done = { order, name, total: t.total, free, email: new FormData(form).get('email') };
      if (free) LB.promo.use();
      LB.cart.clear();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('open')) LB.closeCart(); });
  }
  function paintDrawer() {
    const body = $('.cart-body', drawer), foot = $('.cart-foot', drawer), head = $('.cart-head h2', drawer);
    const lines = LB.cart.lines(), t = LB.cart.totals(lines);
    if (view === 'done' && drawer._done) {
      const d = drawer._done;
      head.textContent = 'Order placed';
      body.innerHTML = `<div class="order-done"><div class="tick">✓</div><h3>Thanks${d.name ? ', ' + d.name.replace(/[<>&"]/g, '') : ''}!</h3>` +
        `<p>Order <b>${d.order}</b> for ${money(d.total)} is confirmed${d.free ? `, plus a free ${d.free} 6-pack` : ''}. This is a demo store, so nothing was charged and nothing will ship.</p></div>`;
      foot.innerHTML = '<button class="primary-btn" type="button" data-act="done">Keep browsing <span class="plus-icon">→</span></button>';
      return;
    }
    if (!lines.length) view = 'cart';
    if (view === 'checkout') {
      head.textContent = 'Checkout';
      body.innerHTML = `<form class="checkout-form" id="checkout-form" novalidate>
          <button class="back-link" type="button" data-act="back">← Back to cart</button>
          <h3>Contact</h3>
          <div class="field"><label for="co-name">Full name</label><input id="co-name" name="name" autocomplete="name" required></div>
          <div class="field"><label for="co-email">Email</label><input id="co-email" name="email" type="email" autocomplete="email" required></div>
          <h3>Shipping address</h3>
          <div class="field"><label for="co-addr">Street address</label><input id="co-addr" name="address" autocomplete="street-address" required></div>
          <div class="field-row">
            <div class="field"><label for="co-city">City</label><input id="co-city" name="city" autocomplete="address-level2" required></div>
            <div class="field"><label for="co-zip">ZIP</label><input id="co-zip" name="zip" autocomplete="postal-code" inputmode="numeric" pattern="[0-9]{5}" required></div>
          </div>
          <h3>Payment</h3>
          <p class="demo-pay">Demo store: no card is needed and nothing is charged.</p>
        </form>`;
      foot.innerHTML = promoInput() + `<div class="sum-row"><span>Subtotal</span><span>${money(t.sub)}</span></div>` +
        freePackRows(lines, t, true) +
        `<div class="sum-row"><span>Shipping</span><span>${t.ship ? money(t.ship) : 'Free'}</span></div>` +
        `<div class="sum-row total"><span>Total</span><span>${money(t.total)}</span></div>` +
        `<button class="primary-btn" type="submit" form="checkout-form">Place order <span class="plus-icon">→</span></button>`;
      return;
    }
    head.textContent = 'Your cart';
    if (!lines.length) {
      body.innerHTML = '<div class="cart-empty"><p>Your cart is empty.</p><button class="ghost-btn" type="button" data-act="shop">Shop flavors</button></div>';
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = lines.map((l, i) => {
      const f = LB.FLAVORS[l.fid], p = packOf(l.pack);
      return `<div class="cart-line-item"><img src="${lineImg(l.fid, l.pack)}" alt="">` +
        `<div><h3>${f.name}</h3><small>${p.label} · ${money(p.price)}</small>` +
        `<div class="line-controls"><button type="button" data-act="dec" data-i="${i}" aria-label="One less">−</button><span>${l.qty}</span>` +
        `<button type="button" data-act="inc" data-i="${i}" aria-label="One more">+</button><button class="remove" type="button" data-act="remove" data-i="${i}">Remove</button></div></div>` +
        `<span class="line-price">${money(p.price * l.qty)}</span></div>`;
    }).join('') + freeLine(lines, t);
    foot.innerHTML = promoInput() + `<div class="sum-row"><span>Subtotal</span><span>${money(t.sub)}</span></div>` +
      freePackRows(lines, t) +
      `<div class="sum-row"><span>Shipping</span><span>${t.ship ? money(t.ship) : 'Free'}</span></div>` +
      `<div class="sum-row total"><span>Total</span><span>${money(t.total)}</span></div>` +
      (t.ship ? `<p class="ship-note">Add ${money(30 - t.sub)} more for free shipping.</p>` : '') +
      '<button class="primary-btn" type="button" data-act="checkout">Checkout <span class="plus-icon">→</span></button>';
  }
  LB.openCart = function () {
    if (!drawer) buildDrawer();
    if (view === 'done') view = 'cart';
    paintDrawer();
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    setTimeout(() => { const c = $('.cart-close', drawer); if (c) c.focus(); }, 50);
  };
  LB.closeCart = function () {
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  };
  LB.cartOpen = () => !!(drawer && drawer.classList.contains('open')) || !!document.querySelector('.promo-modal.open');
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.cart-btn')) LB.openCart(); });
  LB.cart.render(false);

  /* ---------- page navigation with directional transitions ---------- */
  const DECK = ['home', 'about', 'ingredients', 'shop', 'reviews', 'contact'];
  const DECK_URL = { home: 'index.html', about: 'about.html', ingredients: 'ingredients.html', shop: 'shop.html', reviews: 'reviews.html', contact: 'contact.html' };
  const DECK_NAME = { home: 'Home', about: 'About', ingredients: 'Ingredients', shop: 'Shop', reviews: 'Reviews', contact: 'Contact' };
  let leaving = false;
  LB.go = function (href, dir) {
    if (leaving) return true;
    leaving = true;
    const d = dir || 'fade';
    try { sessionStorage.setItem('lb-enter', d); } catch (e) { /* ignore */ }
    body.classList.add('is-leaving', 'go-' + d);
    setTimeout(() => { window.location.href = href; }, 320);
    return true;
  };
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    leaving = false;
    body.classList.remove('is-leaving', 'go-down', 'go-up', 'go-left', 'go-right', 'go-fade');
  });

  const header = $('.header');
  const menuBtn = $('.menu-btn');
  LB.isStacked = () => stacked.matches;
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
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
    if (a.getAttribute('aria-current') === 'page') { if (header) header.classList.remove('open'); return; }
    const to = DECK.indexOf(Object.keys(DECK_URL).find((k) => DECK_URL[k] === href));
    const from = DECK.indexOf(page);
    LB.go(href, to > from ? 'down' : to < from ? 'up' : 'fade');
  });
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
  setInterval(createBubble, lite ? 900 : 400);

  /* ---------- can label: pre-rendered textures in assets/img (made by tools/asset-studio.html) ---------- */
  function prepareSkin(mv, fid) {
    const k = lite ? '-1k' : '';
    mv._lbTex = mv._lbTex || {};
    if (!mv._lbTex[fid]) mv._lbTex[fid] = mv.createTexture(`${IMG}label-${fid}${k}.webp`);
    if (!mv._lbMR) mv._lbMR = mv.createTexture(`${IMG}label-mr${k}.png`);
    return Promise.all([mv._lbTex[fid], mv._lbMR]);
  }
  LB.prepareSkin = prepareSkin;
  LB.applySkin = async function (mv, fid) {
    mv._lbWant = fid;
    const [tex, mr] = await prepareSkin(mv, fid);
    if (mv._lbWant !== fid || !mv.model) return;
    const pbr = mv.model.materials[0].pbrMetallicRoughness;
    if (pbr.baseColorTexture) pbr.baseColorTexture.setTexture(tex);
    if (pbr.metallicRoughnessTexture) pbr.metallicRoughnessTexture.setTexture(mr);
  };

  /* ---------- the 3D scene: can (picture first, then live 3D), fruit around it, leaves ---------- */
  function createScene() {
    const mv = $('#product-model');
    const poster = $('.can-poster');
    const heroCenter = $('.hero-center');
    const bg = $('.berries-container-bg');
    const leavesBox = $('.leaves-container');
    const berries = $$('.berry');
    const leaves = $$('.leaf');
    const S = { flavor: LB.currentFlavor(), switching: false, spin: 0, ready3d: false };
    const mouse = { x: 0, y: 0, px: -9999, py: -9999 };
    const cur = { x: 0, y: 0 };
    const unit = () => {
      if (!stacked.matches) return Math.min(innerWidth / 1440, innerHeight / 920);
      return page === 'home' ? Math.min(innerWidth / 757, (innerHeight - 340) / 922) : Math.min(innerWidth / 760, innerHeight / 1300);
    };

    berries.forEach((b) => {
      b.dataset.rx = 0;
      b.dataset.ry = 0;
      b.dataset.angle = Math.random() * 360;
      b.dataset.baseX = 0;
      b.dataset.baseY = 0;
      b.dataset.op = parseFloat(b.style.getPropertyValue('--op')) || 1;
    });

    // Fruit and leaves load after the can so the can gets the bandwidth first.
    let fruitStarted = false;
    function startFruit() {
      if (fruitStarted) return;
      fruitStarted = true;
      const src = LB.fruitSrc(LB.FLAVORS[S.flavor].fruit);
      berries.forEach((b, i) => {
        b.addEventListener('load', () => b.classList.add('is-live'), { once: true });
        setTimeout(() => b.setAttribute('src', src), i * 70);
      });
      setTimeout(() => leaves.forEach((l) => { if (l.dataset.src) l.setAttribute('src', l.dataset.src); }), 1200);
    }
    function prewarm() {
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
      idle(() => { LB.fruitSrc('strawberry'); idle(() => LB.fruitSrc('grape')); });
      ORDER.forEach((f) => { const im = new Image(); im.src = `${IMG}can-${f}.webp`; });
      if (mv && !lite) {
        ORDER.filter((f) => f !== S.flavor).reduce((p, f) => p.then(() => prepareSkin(mv, f)).catch(() => {}), Promise.resolve());
      }
    }
    if (mv) {
      const onLoad = async () => {
        try {
          await LB.applySkin(mv, S.flavor);
          await new Promise((r) => setTimeout(r, 150));
          S.ready3d = true;
          heroCenter.classList.add('is-3d');
        } catch (e) {
          console.warn('Luna Buzz: keeping the can picture, 3D label did not load', e);
        }
        startFruit();
        setTimeout(prewarm, 1200);
      };
      if (mv.loaded) onLoad(); else mv.addEventListener('load', onLoad, { once: true });
      setTimeout(startFruit, 2500);
    } else {
      startFruit();
      setTimeout(prewarm, 1500);
    }

    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX / window.innerWidth - 0.5;
      mouse.y = e.clientY / window.innerHeight - 0.5;
      mouse.px = e.clientX;
      mouse.py = e.clientY;
    }, { passive: true });
    document.addEventListener('mouseleave', () => { mouse.px = -9999; mouse.py = -9999; });

    // Phones: tilting the phone moves the can, packs and fruit like the mouse does on desktop.
    // iPhone asks permission once, on the first tap.
    let tiltBase = null;
    const onTilt = (e) => {
      if (e.beta == null || e.gamma == null) return;
      const angle = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      let x = e.gamma, y = e.beta;
      if (angle === 90) { x = e.beta; y = -e.gamma; }
      else if (angle === -90 || angle === 270) { x = -e.beta; y = e.gamma; }
      if (!tiltBase) tiltBase = { y };
      tiltBase.y += (y - tiltBase.y) * 0.004;            // slowly re-centre on how the phone is held
      const clamp = (v) => Math.max(-0.5, Math.min(0.5, v));
      mouse.x = clamp(x / 50);
      mouse.y = clamp((y - tiltBase.y) / 50);
    };
    if (coarse.matches && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', onTilt);   // fires right away where no permission is needed
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        // iPhone: the permission prompt has to come from a tap; keep offering it until it is answered yes.
        const ask = () => {
          DeviceOrientationEvent.requestPermission()
            .then((state) => { if (state === 'granted') { document.removeEventListener('touchend', ask); document.removeEventListener('click', ask); } })
            .catch(() => {});
        };
        document.addEventListener('touchend', ask);
        document.addEventListener('click', ask);
      }
    }

    /* --- fruit hugs the can: slots are in can coordinates (x in half-widths, y in half-heights) --- */
    function canGeom() {
      const box = poster || mv;
      if (!box || !box.offsetWidth) return null;
      const m = new DOMMatrixReadOnly(getComputedStyle(box).transform);
      const k = Math.hypot(m.a, m.b);
      const ang = Math.atan2(m.b, m.a);
      const size = box.offsetWidth * k;
      return { cx: box.offsetLeft, cy: box.offsetTop, hw: size * 0.25, hh: size * 0.46, cos: Math.cos(ang), sin: Math.sin(ang) };
    }
    function placeSlots() {
      const g = canGeom();
      if (!g) return;
      berries.forEach((b) => {
        if (!b.dataset.slot) return;
        const [lx, ly] = b.dataset.slot.split(',').map(Number);
        const x = lx * g.hw, y = ly * g.hh;
        b.style.left = (g.cx + x * g.cos - y * g.sin).toFixed(1) + 'px';
        b.style.top = (g.cy + x * g.sin + y * g.cos).toFixed(1) + 'px';
      });
    }

    /* --- keep fruit clear of text, cards and panels --- */
    function zones() {
      return $$('[data-keepout]')
        .filter((el) => el.getClientRects().length && getComputedStyle(el).display !== 'contents')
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
      const H = bg ? bg.clientHeight : innerHeight;
      const out = Math.max(0, -bx.l) + Math.max(0, bx.r - innerWidth) + Math.max(0, 56 - bx.t) + Math.max(0, bx.b - H);
      return c + out * (bx.b - bx.t);
    }
    function pick(b, Z, random) {
      const U = unit();
      const tries = [];
      if (random) {
        for (let i = 0; i < 36; i++) tries.push([(Math.random() - 0.5) * 120 * U, (Math.random() - 0.5) * 120 * U]);
      } else {
        tries.push([0, 0]);
        for (let r = 20; r <= 300; r += 20) {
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
      placeSlots();
      const Z = zones();
      berries.forEach((b) => {
        const o = pick(b, Z, false);
        b.dataset.baseX = o.dx;
        b.dataset.baseY = o.dy;
      });
    }
    placeSlots();
    let resizeTimer = 0;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(settle, 200); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(settle, 60));

    /* --- per-frame motion: can tilt, parallax, pointer repulsion, floating --- */
    let lastOrbit = '';
    function animate() {
      const time = Date.now() * 0.001;
      cur.x += (mouse.x - cur.x) * 0.05;
      cur.y += (mouse.y - cur.y) * 0.05;

      if (mv && S.ready3d) {
        const orbit = `${(cur.x * 40 + S.spin).toFixed(2)}deg ${(90 + cur.y * 20).toFixed(2)}deg 105%`;
        if (orbit !== lastOrbit) { mv.setAttribute('camera-orbit', orbit); lastOrbit = orbit; }
      }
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
        leaf.style.transform = `translate(${Math.cos(phase * 0.5) * 15}px, ${Math.sin(phase) * 20}px) rotate(${Math.sin(phase * 0.3) * 15}deg)`;
      });
      requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);

    /* --- flavor switch: background morph, 720° can spin with blur, fruit bursts from behind the can --- */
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
      if (mv && S.ready3d) {
        prepareSkin(mv, fid).catch(() => {});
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
            LB.applySkin(mv, fid).catch(() => {});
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
      } else if (poster) {
        // 3D not ready yet: blur-swap the picture instead.
        gsap.to(poster, {
          filter: 'blur(14px)', opacity: 0.4, duration: 0.5, ease: 'power2.in',
          onComplete: () => {
            peak();
            gsap.to(poster, { filter: 'blur(0px)', opacity: 1, duration: 0.8, ease: 'power2.out', clearProps: 'filter,opacity' });
          },
        });
      } else {
        gsap.delayedCall(0.6, peak);
      }

      const Z = zones();
      const g = canGeom();
      const cx = g ? g.cx : (bg ? bg.clientWidth : innerWidth) / 2;
      const cy = g ? g.cy : (bg ? bg.clientHeight : innerHeight) / 2;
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
            onComplete: () => { if (fruitStarted) berry.setAttribute('src', fruitSrc); },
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

    return { switchFlavor, flavor: () => S.flavor, isSwitching: () => S.switching, settle, ready3d: () => S.ready3d, look: () => cur };
  }
  LB.scene = createScene();

  /* ---------- flavor controls: pager (under the can), cards, next-step button ---------- */
  const flavorListeners = [];
  LB.onFlavorUI = (fn) => { flavorListeners.push(fn); fn(LB.scene.flavor()); };
  LB.requestFlavor = function (fid) {
    const run = LB.pageSwitch || ((f) => LB.scene.switchFlavor(f));
    const ok = run(fid);
    if (ok) flavorListeners.forEach((fn) => fn(fid));
    return ok;
  };
  LB.stepFlavor = function (d) {
    const i = ORDER.indexOf(LB.scene.flavor());
    return LB.requestFlavor(ORDER[(i + d + ORDER.length) % ORDER.length]);
  };

  const pager = $('.pager');
  if (pager) {
    const name = $('.pager-name', pager);
    const dotsWrap = $('.pager-dots', pager);
    dotsWrap.innerHTML = ORDER.map((f) => `<button type="button" data-flavor="${f}" aria-label="${LB.FLAVORS[f].name}"></button>`).join('');
    const dots = $$('button', dotsWrap);
    $$('.pager-arrow', pager).forEach((b) => b.addEventListener('click', () => LB.stepFlavor(Number(b.dataset.dir) || 1)));
    dots.forEach((d) => d.addEventListener('click', () => LB.requestFlavor(d.dataset.flavor)));
    LB.onFlavorUI((fid) => {
      name.textContent = LB.FLAVORS[fid].name;
      dots.forEach((d) => {
        const on = d.dataset.flavor === fid;
        d.classList.toggle('on', on);
        d.setAttribute('aria-current', on ? 'true' : 'false');
      });
    });
  }

  const carousel = $('.product-carousel');
  if (carousel) {
    const track = $('.carousel-track', carousel);
    const cards = $$('.card', carousel);
    const order = cards.map((c) => c.dataset.flavor);
    let start = 0;
    const step = () => (cards[0] ? cards[0].offsetWidth : 0) + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const layout = () => { track.style.transform = `translateX(${-start * step()}px)`; };
    cards.forEach((c) => c.addEventListener('click', () => LB.requestFlavor(c.dataset.flavor)));
    window.addEventListener('resize', layout);
    LB.onFlavorUI((fid) => {
      const i = Math.max(0, order.indexOf(fid));
      cards.forEach((c, k) => { c.classList.toggle('active', k === i); c.setAttribute('aria-pressed', String(k === i)); });
      if (i < start) start = i;
      else if (i > start + 1) start = i - 1;
      start = Math.max(0, Math.min(start, Math.max(0, order.length - 2)));
      layout();
    });
  }

  /* ---------- the deck: next step = next flavor on Home, then the next page ---------- */
  function nextName() {
    if (page === 'home') {
      const i = ORDER.indexOf(LB.scene.flavor());
      return i < ORDER.length - 1 ? LB.FLAVORS[ORDER[i + 1]].name : DECK_NAME.ingredients;
    }
    const k = DECK.indexOf(page);
    return k >= 0 && k < DECK.length - 1 ? DECK_NAME[DECK[k + 1]] : null;
  }
  LB.step = function (dir, mode) {
    const moveDir = (d) => (mode === 'swipe' ? (d > 0 ? 'left' : 'right') : d > 0 ? 'down' : 'up');
    if (page === 'home') {
      const i = ORDER.indexOf(LB.scene.flavor());
      if (dir > 0) return i < ORDER.length - 1 ? LB.requestFlavor(ORDER[i + 1]) : LB.go(DECK_URL[DECK[1]], moveDir(1));
      return i > 0 ? LB.requestFlavor(ORDER[i - 1]) : false;
    }
    const k = DECK.indexOf(page);
    if (dir > 0 && k < DECK.length - 1) return LB.go(DECK_URL[DECK[k + 1]], moveDir(1));
    if (dir < 0 && k > 0) return LB.go(DECK_URL[DECK[k - 1]], moveDir(-1));
    return false;
  };

  // Desktop: one wheel gesture = one step. Trackpad inertia is ignored until the gesture pauses.
  const canScroll = (el, dy) => (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0);
  let armed = true, lastWheel = 0, wheelAcc = 0, busyUntil = 0;
  window.addEventListener('wheel', (e) => {
    if (stacked.matches || e.ctrlKey || LB.cartOpen()) return;
    const inner = e.target.closest && e.target.closest('.ing-panel, .review-wall, textarea, select');
    if (inner && canScroll(inner, e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    if (now - lastWheel > 220) { armed = true; wheelAcc = 0; }
    lastWheel = now;
    if (!armed || now < busyUntil || LB.scene.isSwitching()) return;
    wheelAcc += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    if (Math.abs(wheelAcc) < 40) return;
    const dir = wheelAcc > 0 ? 1 : -1;
    wheelAcc = 0;
    if (LB.step(dir, 'wheel')) { armed = false; busyUntil = now + 650; }
  }, { passive: false });

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || LB.cartOpen()) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable], .review-wall')) return;
    if (e.key === ' ' && e.target.closest && e.target.closest('button, a')) return;
    let d = 0;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') d = 1;
    if (e.key === 'ArrowUp' || e.key === 'PageUp') d = -1;
    if (d) {
      if (stacked.matches) return; // small screens scroll normally
      e.preventDefault();
      if (!LB.scene.isSwitching()) LB.step(d, 'wheel');
      return;
    }
    if (pager && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      LB.stepFlavor(e.key === 'ArrowRight' ? 1 : -1);
    }
  });

  // Phones: swipe left / right.
  let touch = null;
  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1 || (e.target.closest && e.target.closest('input, textarea, select, .pager, .header, .cart-drawer, [data-noswipe]'))) { touch = null; return; }
    const t = e.touches[0];
    touch = { x: t.clientX, y: t.clientY, time: performance.now() };
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!touch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.x, dy = t.clientY - touch.y, dt = performance.now() - touch.time;
    touch = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.3 || dt > 900 || LB.scene.isSwitching()) return;
    LB.step(dx < 0 ? 1 : -1, 'swipe');
  }, { passive: true });
})();
