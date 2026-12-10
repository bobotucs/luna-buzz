/* Luna Buzz — shared data: assets, flavors, ingredients, packs, reviews. */
(function () {
  const LB = (window.LB = window.LB || {});

  LB.ASSET = 'https://api.getlayers.ai/storage/v1/object/public/public/assets/soda-14ff8a788d';
  LB.MODELS = {
    can: LB.ASSET + '/deit_soda2.glb',
    cherry: LB.ASSET + '/cherry.glb',
    blueberry: LB.ASSET + '/blueberry.glb',
    leaves: LB.ASSET + '/leaves.glb',
  };
  // The can's original label texture. tools/can-label.js paints the Luna Buzz label over it.
  LB.TEX_BASE = LB.ASSET + '/green%20base%20color.jpg';
  LB.BUBBLE = LB.ASSET + '/bubble.png';

  // Change this to your own address: the Contact page links to it and the message form opens it.
  LB.CONTACT_EMAIL = 'luna.buzz@gmail.com';

  LB.FLAVOR_ORDER = ['classic', 'blue', 'strawberry', 'grape'];

  LB.FLAVORS = {
    classic: {
      id: 'classic',
      name: 'Cherry Candy',
      line1: 'Cherry',
      line2: 'Candy',
      fruit: 'cherry',
      dot: '#34c77b',
      bg: { inner: '#0b8a78', mid: '#044e3b', outer: '#011411' },
      label: { base: '#2aa860', deep: '#0f6b38', light: '#57cf8a' },
      blurb: 'Sweet-tart cherry candy flavor with 200 mg of clean caffeine.',
    },
    blue: {
      id: 'blue',
      name: 'Blueberry Rush',
      line1: 'Blueberry',
      line2: 'Rush',
      fruit: 'blueberry',
      dot: '#3b8be0',
      bg: { inner: '#0b4f8a', mid: '#04294e', outer: '#010c14' },
      label: { base: '#0f5cad', deep: '#073a78', light: '#3b8be0' },
      blurb: 'Wild blueberry with a squeeze of lime and a full-power buzz.',
    },
    strawberry: {
      id: 'strawberry',
      name: 'Strawbelicious',
      line1: 'Straw-',
      line2: 'belicious',
      fruit: 'strawberry',
      dot: '#f05c7c',
      bg: { inner: '#a8183f', mid: '#5c0a24', outer: '#18030a' },
      label: { base: '#d0254a', deep: '#8e0f2d', light: '#f05c7c' },
      blurb: 'Juicy ripe strawberry, bright and smooth, with 200 mg of caffeine.',
    },
    grape: {
      id: 'grape',
      name: 'Grape-tastic',
      line1: 'Grape-',
      line2: 'tastic',
      fruit: 'grape',
      dot: '#9b6be0',
      bg: { inner: '#6b2fa0', mid: '#371456', outer: '#0e0418' },
      label: { base: '#6c38ad', deep: '#3d1b70', light: '#9b6be0' },
      blurb: 'Bold Concord grape that tastes like a treat and hits like a workout.',
    },
  };

  LB.PACKS = [
    { id: '1', label: 'Single', cans: 1, price: 2.00 },
    { id: '6', label: '6-Pack', cans: 6, price: 10.99 },
    { id: '12', label: '12-Pack', cans: 12, price: 19.99 },
  ];

  /*
   * Ingredients. Every flavor shares one energy formula modeled on CELSIUS Original
   * (200 mg caffeine, taurine, green tea, ginger, guaraná, B vitamins, vitamin C), tuned to
   * 0 calories and 0 sugar. Values are per 12 fl oz (355 mL) can.
   */
  const base = (flavorNote) => [
    { name: 'Carbonated water', role: 'Base', note: 'Filtered water with a fine, crisp fizz.' },
    { name: 'Caffeine', role: 'Energy', note: '200 mg per can, about two cups of coffee.' },
    { name: 'Taurine', role: 'Energy', note: 'An amino acid found in most energy drinks, paired with caffeine.' },
    { name: 'Green tea extract', role: 'Botanical', note: 'Brings EGCG and a natural source of caffeine.' },
    { name: 'Guaraná seed extract', role: 'Botanical', note: 'Amazonian seed that releases its caffeine gradually.' },
    { name: 'Ginger extract', role: 'Botanical', note: 'A little warmth that rounds out the fruit.' },
    { name: 'Glucuronolactone', role: 'Energy', note: 'A compound the body makes from glucose; common in energy drinks.' },
    { name: 'Vitamin C + B vitamins', role: 'Vitamins', note: 'Vitamin C, B2, B3, B5 and B6.' },
    { name: 'Citric acid', role: 'Acid', note: 'The bright, tangy edge.' },
    { name: 'Natural flavors', role: 'Flavor', note: flavorNote },
    { name: 'Aspartame', role: 'Sweetener', note: 'About 200 times sweeter than sugar, so just a tiny amount sweetens the whole can. It is not a sugar, and so little is used that it adds almost no calories, which is how the can stays zero sugar. Phenylketonurics: contains phenylalanine.' },
    { name: 'Sucralose + acesulfame K', role: 'Sweetener', note: 'Zero-calorie sweeteners that round out the sweetness, with no sugar at all.' },
  ];
  const nutrition = [
    ['Calories', '0'],
    ['Total fat', '0 g'],
    ['Sodium', '5 mg'],
    ['Total carbs', '0 g'],
    ['Total sugars', '0 g'],
    ['Protein', '0 g'],
    ['Caffeine', '200 mg'],
  ];
  const refs = [
    { name: 'CELSIUS Original (US)', detail: '200 mg caffeine per can. Ingredients include carbonated water, citric acid, taurine, green tea, caffeine, calcium carbonate, vitamin C, glucuronolactone, sucralose, acesulfame K, B vitamins (B5, B3, B6, B2) and ginger; related flavors add guaraná and green tea extract. About 10 calories per 12 fl oz.' },
    { name: 'Our tweak', detail: 'Same energy formula with 0 calories and 0 sugar.' },
  ];
  const recipe = (tagline, flavorNote) => ({
    tagline,
    sweeteners: 'aspartame, sucralose + ace-K',
    items: base(flavorNote),
    nutrition,
    warning: 'Not recommended for children, pregnant or nursing women, or people sensitive to caffeine.',
    refs,
  });
  LB.INGREDIENTS = {
    classic: recipe('Sweet-tart cherry candy with a clean 200 mg kick. Zero sugar, zero calories.', 'Ripe cherry and a candy-shop finish.'),
    blue: recipe('Wild blueberry with a squeeze of lime. Zero sugar, full-power buzz.', 'Wild blueberry with a hint of lime.'),
    strawberry: recipe('Juicy ripe strawberry, bright and smooth. Zero sugar, 200 mg of caffeine.', 'Sun-ripe strawberry.'),
    grape: recipe('Bold Concord grape with a big, juicy finish. Zero sugar, all buzz.', 'Deep Concord grape.'),
  };

  /* Sample reviews for the demo site (fictional customers). */
  LB.REVIEWS = [
    { name: 'Maya R.', place: 'Austin, TX', flavor: 'classic', stars: 5, date: 'Nov 2025', text: 'Cherry Candy is dangerously good. It tastes like a treat and gets me through my 3pm slump.' },
    { name: 'Jordan K.', place: 'Seattle, WA', flavor: 'blue', stars: 5, date: 'Nov 2025', text: 'Blueberry Rush before the gym is my new ritual. Smooth energy, no crash.' },
    { name: 'Priya S.', place: 'Chicago, IL', flavor: 'strawberry', stars: 5, date: 'Nov 2025', text: 'Strawbelicious lives up to the name. I keep a 12-pack at my desk and it is gone by Wednesday.' },
    { name: 'Marcus T.', place: 'Atlanta, GA', flavor: 'grape', stars: 4, date: 'Oct 2025', text: 'Big grape flavor without the syrupy finish. Wish it came in a tall can.' },
    { name: 'Elena V.', place: 'Miami, FL', flavor: 'classic', stars: 5, date: 'Oct 2025', text: 'Zero sugar and it still tastes like candy. The buzz is clean and lasts all afternoon.' },
    { name: 'Sam O.', place: 'Denver, CO', flavor: 'blue', stars: 4, date: 'Oct 2025', text: 'Great over ice after a long run. Not too sweet, which I love.' },
    { name: 'Aisha B.', place: 'Brooklyn, NY', flavor: 'grape', stars: 5, date: 'Oct 2025', text: 'Grape-tastic took me straight back to childhood grape soda, minus the sugar crash.' },
    { name: 'Chris L.', place: 'Portland, OR', flavor: 'strawberry', stars: 5, date: 'Sep 2025', text: 'Finally an energy drink that does not taste like medicine. Bright, fruity and fizzy.' },
    { name: 'Nina P.', place: 'San Diego, CA', flavor: 'blue', stars: 5, date: 'Sep 2025', text: 'Study fuel. One can and I am locked in for hours.' },
    { name: 'Diego M.', place: 'Phoenix, AZ', flavor: 'classic', stars: 4, date: 'Sep 2025', text: 'Love the cherry flavor. 200 mg is a lot, so I split one with my partner.' },
    { name: 'Hannah W.', place: 'Minneapolis, MN', flavor: 'strawberry', stars: 5, date: 'Sep 2025', text: 'Pink can, pink mood. Tastes like summer in January.' },
    { name: 'Tyler J.', place: 'Nashville, TN', flavor: 'grape', stars: 5, date: 'Aug 2025', text: 'Pre-workout without the jitters. Grape-tastic is my go-to.' },
    { name: 'Grace H.', place: 'Boston, MA', flavor: 'classic', stars: 5, date: 'Aug 2025', text: 'The can design pulled me in and the taste kept me. My new desk-drawer staple.' },
    { name: 'Leo F.', place: 'Las Vegas, NV', flavor: 'blue', stars: 4, date: 'Aug 2025', text: 'Very clean blueberry flavor. A little more lime and it would be a five.' },
    { name: 'Zoe C.', place: 'Raleigh, NC', flavor: 'strawberry', stars: 4, date: 'Aug 2025', text: 'Sweet without being cloying, and zero sugar. Hard to believe.' },
    { name: 'Omar A.', place: 'Houston, TX', flavor: 'grape', stars: 5, date: 'Jul 2025', text: 'Deep, juicy grape and real energy. Exactly what I wanted.' },
    { name: 'Bella N.', place: 'Orlando, FL', flavor: 'classic', stars: 5, date: 'Jul 2025', text: 'I replaced my morning coffee with Cherry Candy and have not looked back.' },
    { name: 'Kai W.', place: 'Honolulu, HI', flavor: 'blue', stars: 5, date: 'Jul 2025', text: 'Surf, then Blueberry Rush. Perfect combo.' },
    { name: 'Rosa D.', place: 'Albuquerque, NM', flavor: 'strawberry', stars: 5, date: 'Jun 2025', text: 'My whole office is hooked on Strawbelicious now. Sorry not sorry.' },
    { name: 'Ethan P.', place: 'Columbus, OH', flavor: 'grape', stars: 4, date: 'Jun 2025', text: 'Solid energy, great grape taste. The 6-pack goes fast in my house.' },
  ];
})();
