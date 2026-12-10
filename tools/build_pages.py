"""Generates the five HTML pages of the Luna Buzz site (shared header, 3D scene and controls).

The pages are plain static HTML; edit this file and run it to rebuild them:

    python tools/build_pages.py
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent
A = 'https://api.getlayers.ai/storage/v1/object/public/public/assets/soda-14ff8a788d'
CAN = A + '/deit_soda2.glb'
LEAVES = A + '/leaves.glb'
MODEL_VIEWER = 'https://unpkg.com/@google/model-viewer@4.4.0/dist/model-viewer.min.js'

FLAVORS = [('classic', 'Cherry Candy'), ('blue', 'Blueberry Rush'), ('strawberry', 'Strawbelicious'), ('grape', 'Grape-tastic')]
DOTS = ['#34c77b', '#3b8be0', '#f05c7c', '#9b6be0']
NEXT_PAGE = {'about': ('ingredients.html', 'Ingredients'), 'ingredients': ('shop.html', 'Shop'), 'shop': ('reviews.html', 'Reviews'), 'reviews': ('contact.html', 'Contact')}


def icon(path, width='2.4'):
    return (f'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{width}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{path}"/></svg>')


CHEV_L = icon('M15 5l-7 7 7 7', '2.6')
CHEV_R = icon('M9 5l7 7-7 7', '2.6')
CHEV_D = icon('M5 9l7 7 7-7')
ARROW_R = icon('M5 12h14M13 6l6 6-6 6')
CHECK = icon('M20 6 9 17l-5-5', '2.2')
BAG = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
       '<path d="M3 4h2.2l2.3 10.4a1.2 1.2 0 0 0 1.2.9h8.7a1.2 1.2 0 0 0 1.2-.9L20.5 8H6.1"/><circle cx="9.5" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>')

MOON_SVG = '''<svg viewBox="0 0 32 32" aria-hidden="true">
                <defs><radialGradient id="lbMoon" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#f4f4f5"/><stop offset=".6" stop-color="#c4c4c8"/><stop offset="1" stop-color="#8a8a90"/></radialGradient></defs>
                <circle cx="16" cy="16" r="13" fill="url(#lbMoon)"/>
                <circle cx="11.2" cy="11.6" r="2.7" fill="#a1a1a7"/>
                <circle cx="19.6" cy="18.6" r="3.5" fill="#a1a1a7"/>
                <circle cx="12.6" cy="21.4" r="1.7" fill="#a1a1a7"/>
                <circle cx="20.4" cy="10.4" r="1.3" fill="#a1a1a7"/>
            </svg>'''

# Restores the flavor and the page-enter direction before first paint; on can pages it also
# starts downloading the can picture for that flavor right away.
BOOT = ("try{var h=document.documentElement,f=localStorage.getItem('lb-flavor');"
        "if(['classic','blue','strawberry','grape'].indexOf(f)>-1)h.dataset.flavor=f;"
        "var d=sessionStorage.getItem('lb-enter');if(d){h.classList.add('enter-'+d);sessionStorage.removeItem('lb-enter');}}catch(e){}")
BOOT_CAN = ("var l=document.createElement('link');l.rel='preload';l.as='image';"
            "l.href='assets/img/can-'+(document.documentElement.dataset.flavor||'classic')+'.webp';document.head.appendChild(l);")


# Home always opens on the first flavor (the green can).
BOOT_HOME = "try{localStorage.setItem('lb-flavor','classic');}catch(e){}"


def head(title, desc, can, home=False):
    boot = (BOOT_HOME if home else '') + BOOT + (BOOT_CAN if can else '')
    can_preload = f'\n    <link rel="preload" href="{CAN}" as="fetch" crossorigin="anonymous">' if can else ''
    return f'''<!DOCTYPE html>
<html lang="en" data-flavor="classic">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
    <title>{title}</title>
    <meta name="description" content="{desc}">
    <meta name="theme-color" content="#022b22">
    <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
    <script>{boot}</script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="preconnect" href="https://api.getlayers.ai" crossorigin>{can_preload}
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800;900&family=Inter:wght@400;500;600&family=Manrope:wght@400;500;700&family=Galada&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/site.css">
    <script type="module" src="{MODEL_VIEWER}"></script>
</head>
'''


def header(active):
    def item(key, href, label, extra=''):
        cls = 'nav-item active' if key == active else 'nav-item'
        cur = ' aria-current="page"' if key == active else ''
        return f'<a href="{href}" class="{cls}"{cur}>{label}{extra}</a>'
    contact_cls = 'contact-btn active' if active == 'contact' else 'contact-btn'
    contact_cur = ' aria-current="page"' if active == 'contact' else ''
    nav_contact_cls = 'nav-item nav-contact active' if active == 'contact' else 'nav-item nav-contact'
    return f'''    <header class="header">
        <a class="logo" href="index.html" aria-label="Luna Buzz home" data-keepout>
            {MOON_SVG}
            <span>Luna Buzz</span>
        </a>
        <nav class="nav glass" aria-label="Main" data-keepout>
            {item('home', 'index.html', 'Home')}
            {item('about', 'about.html', 'About')}
            {item('ingredients', 'ingredients.html', 'Ingredients')}
            {item('shop', 'shop.html', 'Shop')}
            {item('reviews', 'reviews.html', 'Reviews')}
            <a href="contact.html" class="{nav_contact_cls}"{contact_cur}>Contact</a>
        </nav>
        <div class="header-actions" data-keepout>
            <button class="cart-btn" type="button" aria-label="Open cart">{BAG}<span class="cart-badge" hidden>0</span></button>
            <a href="contact.html" class="{contact_cls}"{contact_cur}>Contact Us</a>
            <button class="menu-btn" type="button" aria-label="Menu" aria-expanded="false"><span></span></button>
        </div>
    </header>
'''


def leaves():
    spec = [('15%', '10%', 60, None, '45deg 75deg 105%'), ('80%', '40%', 140, .4, '-30deg 60deg 105%'),
            ('75%', '70%', 80, None, '120deg 85deg 105%'), ('20%', '85%', 120, .3, '10deg 45deg 105%')]
    rows = []
    for x, y, s, op, orbit in spec:
        style = f'--x:{x};--y:{y};--s:{s}' + (f';opacity:{op}' if op else '')
        rows.append(f'        <model-viewer class="leaf" style="{style}" data-src="{LEAVES}" environment-image="neutral" '
                    f'exposure="1.0" interaction-prompt="none" camera-orbit="{orbit}"></model-viewer>')
    return '    <div class="leaves-container" aria-hidden="true">\n' + '\n'.join(rows) + '\n    </div>\n'


# Fruit around the can, in can coordinates (x in can half-widths, y in half-heights, before the 25° tilt).
# Mirrored pairs (point symmetry through the can's center) keep the layout balanced.
CAN_SLOTS = [
    ('-1.22,-0.55', 200, '45deg 120deg 105%'),
    ('-1.38,0.05', 260, '200deg 90deg 105%'),
    ('-1.22,0.62', 180, '-45deg 160deg 105%'),
    ('1.22,-0.62', 180, '80deg 75deg 105%'),
    ('1.38,-0.05', 260, '-120deg 45deg 105%'),
    ('1.22,0.55', 200, '10deg 20deg 105%'),
]
ORBITS = [s[2] for s in CAN_SLOTS] + ['-20deg 110deg 105%', '160deg 45deg 105%', '45deg 20deg 105%']


def berry_slot(slot, s, orbit):
    return (f'        <model-viewer class="berry" data-slot="{slot}" style="--s:{s}" environment-image="neutral" '
            f'exposure="1.15" interaction-prompt="none" camera-orbit="{orbit}"></model-viewer>')


def berry_free(x, y, s, orbit, op):
    return (f'        <model-viewer class="berry" style="--x:{x}%;--y:{y}%;--s:{s};--op:{op}" environment-image="neutral" '
            f'exposure="1.05" interaction-prompt="none" camera-orbit="{orbit}"></model-viewer>')


def scene(can=True, free=None, packs=False):
    out = '    <div id="bubbles-container" aria-hidden="true"></div>\n'
    out += leaves()
    out += '    <div class="berries-container-bg" aria-hidden="true">\n'
    if can:
        out += '\n'.join(berry_slot(*s) for s in CAN_SLOTS)
    else:
        out += '\n'.join(berry_free(x, y, s, ORBITS[i % len(ORBITS)], .9 if s >= 150 else .75) for i, (x, y, s) in enumerate(free))
    out += '\n    </div>\n'
    if can:
        PACK_VIEW = '\n            <div class="pack-tilt"><img class="pack-view" src="assets/img/pack6-classic.webp" alt="" decoding="async"></div>' if packs else ''
        out += f'''    <div class="can-stage" aria-hidden="true">
        <div class="hero-center">
            <div class="can-poster"></div>{PACK_VIEW}
            <model-viewer id="product-model" class="main-product-3d" src="{CAN}" alt="Luna Buzz can" disable-zoom
                shadow-intensity="0" environment-image="neutral" exposure="1.5" interaction-prompt="none"
                camera-orbit="0deg 90deg 105%" field-of-view="30deg" loading="eager"></model-viewer>
        </div>
    </div>
'''
    return out


def carousel(prices=False, delay=1):
    cards = []
    for fid, name in FLAVORS:
        info = f'<span>{name}</span>' + ('<span>$2.00</span>' if prices else '')
        cards.append(f'''                            <button class="card" type="button" data-flavor="{fid}" aria-label="{name}">
                                <img class="card-can" src="assets/img/card-{fid}.webp" alt="" width="512" height="512" decoding="async">
                                <div class="card-info">{info}</div>
                            </button>''')
    return f'''                <div class="product-carousel reveal" style="--d:{delay}" data-keepout="70">
                    <div class="carousel-viewport">
                        <div class="carousel-track">
{chr(10).join(cards)}
                        </div>
                    </div>
                </div>
'''


def deck(page):
    if page not in ('home', 'ingredients', 'shop'):
        return ''
    pager = ''
    if page in ('home', 'ingredients', 'shop'):
        pager = f'''        <div class="pager">
            <button class="pager-arrow" type="button" data-dir="-1" aria-label="Previous flavor">{CHEV_L}</button>
            <div class="pager-mid">
                <span class="pager-name" aria-live="polite">Cherry Candy</span>
                <span class="pager-dots"></span>
            </div>
            <button class="pager-arrow" type="button" data-dir="1" aria-label="Next flavor">{CHEV_R}</button>
        </div>
'''
    return f'''    <nav class="deck" aria-label="Flavors and sections" data-keepout>
{pager}    </nav>
'''


def page_next(page):
    if page not in NEXT_PAGE:
        return ''
    href, label = NEXT_PAGE[page]
    return f'    <a class="page-next" href="{href}">Next: {label} {ARROW_R}</a>\n'


AWARD = '''                <div class="award-badge reveal" style="--d:4" data-keepout>
                    <div class="award-icon">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 15L15 18L19 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                            <path d="M7 10L12 15L17 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                    </div>
                    <div class="award-text">
                        <span class="award-title">DESIGN AWARDS</span>
                        <span class="award-subtitle">PREMIUM BEVERAGE 2025</span>
                    </div>
                </div>
'''

SCRIPTS = '''    <div class="toast" role="status" aria-live="polite"></div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
    <script src="assets/js/data.js"></script>
    <script src="assets/js/fruit-models.js"></script>
    <script src="assets/js/site.js"></script>
    <script src="assets/js/pages.js"></script>
</body>
</html>
'''


def write_page(fname, key, title, desc, scene_html, main_html, can, home=False):
    html = (head(title, desc, can, home) + f'<body data-page="{key}">\n' + scene_html + header(key) + main_html
            + deck(key) + page_next(key) + SCRIPTS)
    (OUT / fname).write_text(html, encoding='utf-8', newline='\n')


# ---------------- Home ----------------
home_main = f'''    <main class="hero">
        <div class="hero-content">
            <div class="hero-left">
                <h1 class="main-title reveal" style="--d:0" data-keepout>
                    <span class="outline">Luna</span><br>
                    Buzz
                </h1>
                <p class="description reveal" style="--d:1" data-keepout>The only buzz you’ll ever need.</p>
                <div class="cta-group reveal" style="--d:2" data-keepout>
                    <a class="primary-btn" href="shop.html">
                        Shop Now
                        <span class="plus-icon">+</span>
                    </a>
                </div>
            </div>
            <div class="hero-right">
{carousel(prices=False)}                <h2 class="side-title reveal" id="side-flavor" style="--d:2" data-keepout aria-live="polite"><span class="outline">Cherry</span><br>Candy</h2>
            </div>
        </div>
    </main>
'''

# ---------------- Ingredients ----------------
ing_main = f'''    <main class="hero">
        <div class="hero-content">
            <div class="hero-left">
                <h1 class="main-title title-sm reveal" id="flavor-title" style="--d:0" data-keepout><span class="outline">Diet</span><br>Classic</h1>
                <p class="flavor-tagline reveal" id="flavor-tagline" style="--d:1" data-keepout></p>
                <div class="nutri panel reveal" id="nutri" style="--d:2" data-keepout></div>
                <div class="refs reveal" id="refs" style="--d:3" data-keepout></div>
            </div>
            <div class="hero-right">
{carousel(prices=False)}                <div class="ing-panel panel reveal" style="--d:2" data-keepout>
                    <div class="panel-title"><span>Ingredients</span><span id="ing-count"></span></div>
                    <div id="ing-list"></div>
                </div>
            </div>
        </div>
    </main>
'''

# ---------------- Shop ----------------
shop_main = f'''    <main class="hero">
        <div class="hero-content">
            <div class="hero-left">
                <h1 class="main-title reveal" style="--d:0" data-keepout><span class="outline">Stock</span><br>Up</h1>
                <div class="shop-panel panel reveal" style="--d:1" data-keepout>
                    <p class="shop-live">
                        <span class="live-chip"><i class="live-dot" aria-hidden="true"></i><b id="live-view">7</b> viewing now</span>
                        <span class="live-chip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 10.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg><b id="live-cart">12</b> have it in their cart</span>
                    </p>
                    <div class="shop-head">
                        <div>
                            <div class="shop-name" id="shop-name"></div>
                            <p class="shop-desc" id="shop-desc"></p>
                        </div>
                        <div class="shop-price" id="shop-price" aria-live="polite"></div>
                    </div>
                    <div>
                        <div class="panel-title" style="margin-bottom:.55rem">Pack size</div>
                        <div class="pack-options" id="packs"></div>
                    </div>
                    <div class="buy-row">
                        <div class="qty">
                            <button type="button" id="qty-minus" aria-label="Fewer">−</button>
                            <output id="qty">1</output>
                            <button type="button" id="qty-plus" aria-label="More">+</button>
                        </div>
                        <button class="primary-btn" type="button" id="add-to-cart">
                            Add to cart
                            <span class="plus-icon">+</span>
                        </button>
                    </div>
                    <div class="cart-line" id="cart-line"></div>
                </div>
            </div>
            <div class="hero-right">
{carousel(prices=True)}                <ul class="perks reveal" style="--d:3" data-keepout>
                    <li>Free shipping on orders over $30 {CHECK}</li>
                    <li>Infinitely recyclable aluminum {CHECK}</li>
                    <li>Zero sugar, every flavor {CHECK}</li>
                </ul>
            </div>
        </div>
    </main>
'''

# ---------------- Reviews ----------------
rev_free = [(40, 24, 170), (37, 52, 220), (41, 80, 160), (25, 90, 120), (33, 9, 100), (43, 95, 110)]
bars = [('5★', 84), ('4★', 11), ('3★', 3), ('2★', 1), ('1★', 1)]
bars_html = '\n'.join(f'                    <div class="bar"><span>{k}</span><i style="--w:{v}%"></i><span>{v}%</span></div>' for k, v in bars)
chips_html = '                    <button class="chip on" type="button" data-filter="all" aria-pressed="true">All</button>\n' + '\n'.join(
    f'                    <button class="chip" type="button" data-filter="{fid}" aria-pressed="false" style="--dot:{dot}"><i></i>{name}</button>'
    for (fid, name), dot in zip(FLAVORS, DOTS))
rev_main = f'''    <main class="hero">
        <div class="hero-content">
            <div class="hero-left">
                <h1 class="main-title reveal" style="--d:0" data-keepout><span class="outline">Rave</span><br>Reviews</h1>
                <div class="rating reveal" style="--d:1" data-keepout>
                    <div class="rating-score">4.8</div>
                    <div><div class="stars" aria-label="4.8 out of 5 stars">★★★★★</div><small>from 2,184 reviews</small></div>
                </div>
                <div class="bars reveal" style="--d:2" data-keepout>
{bars_html}
                </div>
            </div>
            <div class="hero-right">
                <div class="review-wall reveal" style="--d:2" id="review-wall" data-keepout tabindex="0" aria-label="Customer reviews">
                    <div class="review-grid" id="review-grid"></div>
                </div>
            </div>
        </div>
    </main>
'''

# ---------------- Contact ----------------
# ---------------- About ----------------
about_free = [(12, 30, 150), (88, 28, 160), (10, 78, 130), (90, 80, 140)]
orbit_cans = '\n'.join(
    f'                    <img class="orbit-can" data-flavor="{fid}" src="assets/img/card-{fid}.webp" alt="{name} can" width="512" height="512" decoding="async">'
    for fid, name in FLAVORS)
about_main = f'''    <main class="hero about">
        <div class="about-stage">
            <div class="orbit" aria-hidden="false">
{orbit_cans}
            </div>
            <div class="about-copy" data-keepout>
                <h1 class="main-title title-sm reveal" style="--d:0"><span class="outline">About</span><br>Us</h1>
                <p class="about-lead reveal" style="--d:1">We’re college students who got tired of paying five dollars for an energy drink
                    loaded with sugar. So we made our own.</p>
                <p class="about-text reveal" style="--d:2">Luna Buzz gives you 200&nbsp;mg of clean caffeine, zero sugar and zero calories
                    in four flavors we actually love, at a price that fits everyone’s budget.</p>
                <ul class="about-facts reveal" style="--d:3">
                    <li><b>$2</b><span>a can</span></li>
                    <li><b>0 g</b><span>sugar</span></li>
                    <li><b>200 mg</b><span>caffeine</span></li>
                </ul>
                <a class="primary-btn reveal" style="--d:4" href="shop.html">Shop the flavors <span class="plus-icon">+</span></a>
            </div>
        </div>
    </main>
'''

con_free = [(41, 27, 190), (45, 78, 160), (88, 14, 130), (64, 93, 120), (31, 93, 110), (70, 11, 100), (86, 94, 110)]
mail_icon = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>'
clock_icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
pin_icon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
con_main = f'''    <main class="hero">
        <div class="hero-content">
            <div class="hero-left">
                <h1 class="main-title reveal" style="--d:0" data-keepout><span class="outline">Say</span><br>Hello</h1>
                <p class="description reveal" style="--d:1" data-keepout>
                    Questions, wholesale, collabs or a flavor idea? <br>
                    Send us a note and a real human will get back to you.
                </p>
                <div class="email-card panel reveal" style="--d:2" data-keepout>
                    <div class="email-icon">{mail_icon}</div>
                    <div>
                        <small>Email us</small>
                        <a href="mailto:luna.buzz@gmail.com" data-email>luna.buzz@gmail.com</a>
                    </div>
                    <button class="ghost-btn" type="button" id="copy-email">Copy</button>
                </div>
                <ul class="contact-facts reveal" style="--d:3" data-keepout>
                    <li>{clock_icon} We reply within 1–2 business days</li>
                    <li>{pin_icon} Brewed under the moon in New York, NY</li>
                </ul>
            </div>
            <div class="hero-right">
                <form class="contact-form panel reveal" style="--d:2" id="contact-form" data-keepout>
                    <h2>Send a message</h2>
                    <p>Fill this in and we’ll open your email app with everything ready to send.</p>
                    <div class="field-row">
                        <div class="field"><label for="f-name">Name</label><input id="f-name" name="name" type="text" autocomplete="name" placeholder="Your name" required></div>
                        <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" placeholder="you@email.com" required></div>
                    </div>
                    <div class="field-row">
                        <div class="field"><label for="f-topic">Topic</label>
                            <select id="f-topic" name="topic">
                                <option>General question</option>
                                <option>Order help</option>
                                <option>Wholesale</option>
                                <option>Press</option>
                                <option>Flavor idea</option>
                            </select>
                        </div>
                        <div class="field"><label for="f-subject">Subject</label><input id="f-subject" name="subject" type="text" placeholder="What’s it about?"></div>
                    </div>
                    <div class="field"><label for="f-message">Message</label><textarea id="f-message" name="message" placeholder="Tell us everything…" required></textarea></div>
                    <div class="form-foot">
                        <span class="form-note">Opens your email app with the message filled in.</span>
                        <button class="primary-btn" type="submit">Send message <span class="plus-icon">→</span></button>
                    </div>
                </form>
            </div>
        </div>
    </main>
'''

if __name__ == '__main__':
    write_page('index.html', 'home', 'Luna Buzz | Zero Sugar Energy',
               'Luna Buzz zero sugar energy drink. The only buzz you will ever need.', scene(), home_main, True, home=True)
    write_page('ingredients.html', 'ingredients', 'Ingredients | Luna Buzz',
               'What goes into every Luna Buzz energy drink: caffeine, botanicals, vitamins and nutrition facts.', scene(), ing_main, True)
    write_page('shop.html', 'shop', 'Shop | Luna Buzz',
               'Shop every Luna Buzz flavor by the can, 6-pack or 12-pack.', scene(packs=True), shop_main, True)
    write_page('about.html', 'about', 'About Us | Luna Buzz',
               'Luna Buzz is made by college students who want affordable, zero sugar energy drinks.', scene(can=False, free=about_free), about_main, False)
    write_page('reviews.html', 'reviews', 'Reviews | Luna Buzz',
               'What people are saying about Luna Buzz zero sugar energy drinks.', scene(can=False, free=rev_free), rev_main, False)
    write_page('contact.html', 'contact', 'Contact | Luna Buzz',
               'Get in touch with Luna Buzz.', scene(can=False, free=con_free), con_main, False)
    print('pages written to', OUT)
