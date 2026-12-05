/* Luna Buzz — page-specific behavior (Home, Ingredients, Shop, Reviews, Contact). */
(function () {
  const LB = window.LB;
  const $ = LB.$, $$ = LB.$$;
  const scene = LB.scene;
  const money = (n) => '$' + n.toFixed(2);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const pages = {
    home() {
      // Flavor pager, cards, wheel and swipe are wired up in site.js.
    },

    ingredients() {
      const title = $('#flavor-title'), tagline = $('#flavor-tagline'), nutri = $('#nutri'), refs = $('#refs');
      const list = $('#ing-list'), count = $('#ing-count');
      function render(fid) {
        const f = LB.FLAVORS[fid], d = LB.INGREDIENTS[fid];
        title.innerHTML = `<span class="outline">${f.line1}</span><br>${f.line2}`;
        tagline.textContent = d.tagline;
        nutri.innerHTML =
          '<div class="nutri-head"><h3>Nutrition Facts</h3><span>per 12 fl oz can</span></div>' +
          d.nutrition.map(([k, v]) => `<div class="nutri-row"><b>${k}</b><span>${v}</span></div>`).join('') +
          `<div class="nutri-foot"><span>Sweetened with ${d.sweeteners}.</span><span>${d.warning}</span></div>`;
        refs.innerHTML = '<span class="panel-title">Recipe modeled on</span>' +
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
      const packsEl = $('#packs'), qtyOut = $('#qty'), cartLine = $('#cart-line');
      let pack = LB.PACKS[1];
      let qty = 1;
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
      const renderCart = (c) => {
        cartLine.innerHTML = c.items
          ? `<span>Cart: <b>${c.items}</b> item${c.items > 1 ? 's' : ''} · ${money(c.total)}</span><span><button type="button" data-act="checkout">Checkout</button> · <button type="button" data-act="clear">Clear</button></span>`
          : '<span>Your cart is empty</span><span>Free shipping over $30</span>';
      };
      packsEl.addEventListener('click', (e) => {
        const b = e.target.closest('.pack');
        if (!b) return;
        pack = LB.PACKS.find((p) => p.id === b.dataset.pack) || pack;
        renderPacks();
        renderPrice();
      });
      $('#qty-minus').addEventListener('click', () => { qty = Math.max(1, qty - 1); renderPrice(); });
      $('#qty-plus').addEventListener('click', () => { qty = Math.min(20, qty + 1); renderPrice(); });
      $('#add-to-cart').addEventListener('click', () => {
        const f = LB.FLAVORS[scene.flavor()];
        LB.cart.add(qty, pack.price);
        LB.toast(`Added ${qty} × ${pack.label} of ${f.name}`);
      });
      cartLine.addEventListener('click', (e) => {
        const act = e.target.dataset && e.target.dataset.act;
        if (act === 'checkout') LB.toast('Checkout is a demo for now');
        if (act === 'clear') { LB.cart.clear(); LB.toast('Cart cleared'); }
      });
      document.addEventListener('lb:cart', (e) => renderCart(e.detail));
      renderPacks();
      renderPrice();
      render(scene.flavor());
      renderCart(LB.cart.get());
      const swap = [name, desc];
      LB.pageSwitch = (fid) => scene.switchFlavor(fid, {
        onStart: () => gsap.to(swap, { opacity: 0, y: 8, duration: 0.3, stagger: 0.04 }),
        onPeak: () => { render(fid); gsap.to(swap, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' }); },
      });
    },

    reviews() {
      const wall = $('#review-wall'), chips = $$('.chip'), label = $('#review-filter');
      const cols = $$('.review-col', wall);
      const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
      const card = (r) => {
        const f = LB.FLAVORS[r.flavor];
        return `<article class="review-card panel"><div class="review-top"><span class="stars" aria-label="${r.stars} out of 5 stars">${stars(r.stars)}</span><span>${r.date}</span></div>` +
          `<p>“${esc(r.text)}”</p><div class="review-meta"><span><b>${esc(r.name)}</b> · ${esc(r.place)}</span>` +
          `<span class="flavor-tag" style="--dot:${f.dot}">${f.name}</span></div></article>`;
      };
      let current = 'all';
      function fill(filter) {
        current = filter;
        const list = LB.REVIEWS.filter((r) => filter === 'all' || r.flavor === filter);
        let halves = [list.filter((_, i) => i % 2 === 0), list.filter((_, i) => i % 2 === 1)];
        if (!halves[1].length) halves[1] = halves[0];
        if (LB.isStacked()) halves = [list, []]; // phones: one column
        cols.forEach((col, k) => {
          const html = halves[k].map(card).join('');
          col.innerHTML = html;
          if (!html) return;
          for (let guard = 0; col.scrollHeight < wall.clientHeight * 1.05 && guard < 8; guard++) col.insertAdjacentHTML('beforeend', html);
          col.insertAdjacentHTML('beforeend', col.innerHTML);
          col.style.setProperty('--dur', Math.max(26, col.scrollHeight / 2 / 26).toFixed(1) + 's');
        });
        if (label) label.textContent = filter === 'all' ? 'All flavors' : LB.FLAVORS[filter].name;
      }
      fill('all');
      chips.forEach((chip) => chip.addEventListener('click', () => {
        const fid = chip.dataset.filter;
        if (scene.isSwitching() || fid === current) return;
        chips.forEach((c) => { c.classList.toggle('on', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
        gsap.to(wall, { opacity: 0, duration: 0.25, onComplete: () => { fill(fid); gsap.to(wall, { opacity: 1, duration: 0.45 }); } });
        if (fid !== 'all') scene.switchFlavor(fid);
      }));
      let t = 0;
      window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => fill(current), 250); });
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
