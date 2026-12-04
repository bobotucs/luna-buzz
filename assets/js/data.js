/* Luna Buzz — shared data: assets, flavors, ingredients, reviews. */
(function () {
  const LB = (window.LB = window.LB || {});

  LB.ASSET = 'https://api.getlayers.ai/storage/v1/object/public/public/assets/soda-14ff8a788d';
  LB.MODELS = {
    can: LB.ASSET + '/deit_soda2.glb',
    cherry: LB.ASSET + '/cherry.glb',
    blueberry: LB.ASSET + '/blueberry.glb',
    leaves: LB.ASSET + '/leaves.glb',
  };
  // The can's original label texture. We paint the Luna Buzz label over it at runtime.
  LB.TEX_BASE = LB.ASSET + '/green%20base%20color.jpg';
  LB.BUBBLE = LB.ASSET + '/bubble.png';

  // Change this to your own address: the Contact page links to it and the message form opens it.
  LB.CONTACT_EMAIL = 'hello@example.com';

  LB.FLAVOR_ORDER = ['classic', 'blue', 'strawberry', 'grape'];

  LB.FLAVORS = {
    classic: {
      id: 'classic',
      name: 'Diet Classic',
      line1: 'Diet',
      line2: 'Classic',
      fruit: 'cherry',
      dot: '#34c77b',
      bg: { inner: '#0b8a78', mid: '#044e3b', outer: '#011411' },
      label: { base: '#2aa860', deep: '#0f6b38', light: '#57cf8a' },
      blurb: 'Crisp cola-style sip with a ripe cherry finish and a real caffeine buzz.',
    },
    blue: {
      id: 'blue',
      name: 'Zero Lime',
      line1: 'Zero',
      line2: 'Lime',
      fruit: 'blueberry',
      dot: '#3b8be0',
      bg: { inner: '#0b4f8a', mid: '#04294e', outer: '#010c14' },
      label: { base: '#0f5cad', deep: '#073a78', light: '#3b8be0' },
      blurb: 'Zesty key lime with a wild blueberry finish. Light, bright and caffeine free.',
    },
    strawberry: {
      id: 'strawberry',
      name: 'Zero Strawberry',
      line1: 'Zero',
      line2: 'Strawberry',
      fruit: 'strawberry',
      dot: '#f05c7c',
      bg: { inner: '#a8183f', mid: '#5c0a24', outer: '#18030a' },
      label: { base: '#d0254a', deep: '#8e0f2d', light: '#f05c7c' },
      blurb: 'Sun-ripe strawberry lifted with a squeeze of real lemon. Colored by plants.',
    },
    grape: {
      id: 'grape',
      name: 'Zero Grape',
      line1: 'Zero',
      line2: 'Grape',
      fruit: 'grape',
      dot: '#9b6be0',
      bg: { inner: '#6b2fa0', mid: '#371456', outer: '#0e0418' },
      label: { base: '#6c38ad', deep: '#3d1b70', light: '#9b6be0' },
      blurb: 'Deep, juicy Concord grape with a bold tang, and no aspartame.',
    },
  };

  LB.PACKS = [
    { id: '1', label: 'Single', cans: 1, price: 2.99 },
    { id: '6', label: '6-Pack', cans: 6, price: 15.99 },
    { id: '12', label: '12-Pack', cans: 12, price: 28.99 },
    { id: '24', label: '24-Pack', cans: 24, price: 52.99 },
  ];

  /*
   * Ingredients. Each recipe is modeled on real zero-sugar sodas; the "refs" list
   * names the product and what its own label says. Our values are per 12 fl oz (355 mL) can.
   */
  LB.INGREDIENTS = {
    classic: {
      tagline: 'Our original. A crisp cola-style sip with black cherry, a hint of guaraná and a real caffeine buzz.',
      sweeteners: 'Aspartame',
      items: [
        { name: 'Carbonated water', role: 'Base', note: 'Filtered water charged with CO₂ for a lively, lasting fizz.' },
        { name: 'Caramel color', role: 'Color', note: 'The classic amber hue of a cola-style soda.' },
        { name: 'Aspartame', role: 'Sweetener', note: 'Zero-calorie sweetener about 200× sweeter than sugar, so a tiny amount does the job.' },
        { name: 'Phosphoric acid', role: 'Acid', note: 'The sharp, tangy bite behind every great cola.' },
        { name: 'Guaraná extract', role: 'Botanical', note: 'Amazonian guaraná seed extract for an earthy, fruity depth.' },
        { name: 'Natural flavors', role: 'Flavor', note: 'Black cherry and warm spice notes.' },
        { name: 'Potassium benzoate', role: 'Preservative', note: 'Protects the taste so the last can tastes like the first.' },
        { name: 'Citric acid', role: 'Acid', note: 'A little citrus brightness to lift the finish.' },
        { name: 'Caffeine', role: 'Buzz', note: '46 mg per can, about half a cup of coffee.' },
      ],
      nutrition: [
        ['Calories', '0'],
        ['Total fat', '0 g'],
        ['Sodium', '40 mg'],
        ['Total carbs', '0 g'],
        ['Total sugars', '0 g'],
        ['Protein', '0 g'],
        ['Caffeine', '46 mg'],
      ],
      warning: 'Phenylketonurics: contains phenylalanine.',
      refs: [
        { name: 'Diet Coke (US)', detail: 'carbonated water, caramel color, aspartame, phosphoric acid, potassium benzoate, natural flavors, citric acid, caffeine. 40 mg sodium and 46 mg caffeine per 12 fl oz.' },
        { name: 'Guaraná Antarctica (Brazil)', detail: 'guaraná extract, citric acid, sodium benzoate, potassium sorbate, flavoring, caramel color IV.' },
      ],
    },
    blue: {
      tagline: 'Zesty key lime with a wild blueberry finish. Crystal clear, caffeine free and bright to the last drop.',
      sweeteners: 'Aspartame + Acesulfame K',
      items: [
        { name: 'Carbonated water', role: 'Base', note: 'Filtered water charged with CO₂. Crisp, clear and bubbly.' },
        { name: 'Citric acid', role: 'Acid', note: 'The zesty, mouth-watering tang of fresh lime.' },
        { name: 'Potassium citrate', role: 'Buffer', note: 'Softens the acidity for a smoother sip and adds a little potassium.' },
        { name: 'Natural flavors', role: 'Flavor', note: 'Key lime zest with a wild blueberry finish.' },
        { name: 'Potassium benzoate', role: 'Preservative', note: 'Keeps the citrus tasting bright, can after can.' },
        { name: 'Aspartame', role: 'Sweetener', note: 'Zero-calorie sweetener about 200× sweeter than sugar.' },
        { name: 'Acesulfame potassium', role: 'Sweetener', note: 'Ace-K rounds out aspartame for a fuller, sugar-like sweetness.' },
      ],
      nutrition: [
        ['Calories', '0'],
        ['Total fat', '0 g'],
        ['Sodium', '35 mg'],
        ['Potassium', '110 mg'],
        ['Total carbs', '0 g'],
        ['Total sugars', '0 g'],
        ['Caffeine', '0 mg'],
      ],
      warning: 'Phenylketonurics: contains phenylalanine.',
      refs: [
        { name: 'Sprite Zero Sugar (US)', detail: 'carbonated water, citric acid, potassium citrate, natural flavors, potassium benzoate, aspartame, acesulfame potassium. 35 mg sodium and 110 mg potassium per 12 fl oz, caffeine free.' },
      ],
    },
    strawberry: {
      tagline: 'Sun-ripe strawberry lifted with a squeeze of real lemon. The rosy color comes from plants, not dyes.',
      sweeteners: 'Acesulfame K + Aspartame',
      items: [
        { name: 'Carbonated water', role: 'Base', note: 'Filtered water charged with CO₂ for a soft, fine fizz.' },
        { name: 'Lemon juice (3%)', role: 'Juice', note: 'A splash of real lemon keeps it bright, not candy-sweet.' },
        { name: 'Natural strawberry flavor', role: 'Flavor', note: 'Ripe, jammy strawberry character.' },
        { name: 'Black carrot concentrate', role: 'Color', note: 'Plant pigments give the rosy color. No synthetic dyes.' },
        { name: 'Citric acid', role: 'Acid', note: 'A juicy, mouth-watering tartness.' },
        { name: 'Acesulfame K', role: 'Sweetener', note: 'Heat-stable, zero-calorie sweetener about 200× sweeter than sugar.' },
        { name: 'Aspartame', role: 'Sweetener', note: 'Pairs with Ace-K for a clean, round sweetness.' },
        { name: 'Potassium sorbate', role: 'Preservative', note: 'A gentle preservative that keeps it fresh.' },
      ],
      nutrition: [
        ['Calories', '5'],
        ['Total fat', '0 g'],
        ['Sodium', '15 mg'],
        ['Total carbs', '<1 g'],
        ['Total sugars', '<1 g'],
        ['Protein', '0 g'],
        ['Caffeine', '0 mg'],
      ],
      warning: 'Phenylketonurics: contains phenylalanine.',
      refs: [
        { name: 'Fanta Zero Strawberry & Kiwi (UK)', detail: 'carbonated water, lemon juice (3%), natural flavourings, carrot & safflower concentrate, sweeteners (sodium cyclamate, acesulfame K, aspartame), citric acid, strawberry flavouring, potassium sorbate. 2 kcal and 0.1 g sugars per 100 mL.' },
        { name: 'Why no cyclamate?', detail: 'It is not approved for use in US foods, so our recipe leaves it out.' },
      ],
    },
    grape: {
      tagline: 'Deep, juicy Concord grape with a bold, wine-like tang. Sweetened with sucralose, so there is no aspartame.',
      sweeteners: 'Sucralose + Acesulfame K',
      items: [
        { name: 'Carbonated water', role: 'Base', note: 'Filtered water charged with CO₂ for big, bold bubbles.' },
        { name: 'Tartaric acid', role: 'Acid', note: 'Grapes’ own signature acid for a wine-like tang.' },
        { name: 'Citric acid', role: 'Acid', note: 'Lifts the fruit and balances the sweetness.' },
        { name: 'Natural & artificial flavors', role: 'Flavor', note: 'Deep, jammy Concord grape.' },
        { name: 'Sodium benzoate', role: 'Preservative', note: 'Keeps that big grape flavor stable.' },
        { name: 'Sucralose', role: 'Sweetener', note: 'Zero-calorie sweetener about 600× sweeter than sugar.' },
        { name: 'Acesulfame potassium', role: 'Sweetener', note: 'Teams up with sucralose for a rounder, faster sweetness.' },
        { name: 'Gum acacia', role: 'Stabilizer', note: 'Keeps the grape flavor oils evenly blended.' },
        { name: 'Purple carrot anthocyanins', role: 'Color', note: 'Plant pigments give the deep purple.' },
      ],
      nutrition: [
        ['Calories', '0'],
        ['Total fat', '0 g'],
        ['Sodium', '65 mg'],
        ['Total carbs', '0 g'],
        ['Total sugars', '0 g'],
        ['Protein', '0 g'],
        ['Caffeine', '0 mg'],
      ],
      warning: 'Aspartame free.',
      refs: [
        { name: 'Crush Grape (US, regular)', detail: 'carbonated water, high fructose corn syrup, tartaric acid, citric acid, sodium benzoate, natural & artificial flavors, acacia gum, Red 40, Blue 1. 65 mg sodium per 12 fl oz.' },
        { name: 'Fanta Grape (Japan)', detail: 'colored with anthocyanin; sweetened with stevia and acesulfame K alongside sugar.' },
      ],
    },
  };

  /* Sample reviews for the demo site (fictional customers). */
  LB.REVIEWS = [
    { name: 'Maya R.', place: 'Austin, TX', flavor: 'classic', stars: 5, date: 'Nov 2025', text: 'The cherry note is subtle and the caffeine kick is just right for my 3pm slump. Tastes like a treat, not a compromise.' },
    { name: 'Jordan K.', place: 'Seattle, WA', flavor: 'blue', stars: 5, date: 'Nov 2025', text: 'Crisp, clean, and not a hint of that diet aftertaste. Blueberry and lime is weirdly perfect.' },
    { name: 'Priya S.', place: 'Chicago, IL', flavor: 'strawberry', stars: 5, date: 'Oct 2025', text: 'Like biting into a cold strawberry. I keep a 12-pack in the office fridge and it is gone by Wednesday.' },
    { name: 'Marcus T.', place: 'Atlanta, GA', flavor: 'grape', stars: 4, date: 'Oct 2025', text: 'Big grape flavor without the syrupy finish. Wish it came in a tall can.' },
    { name: 'Elena V.', place: 'Miami, FL', flavor: 'classic', stars: 5, date: 'Oct 2025', text: 'Finally a diet soda that does not taste thin. The fizz lasts until the very last sip.' },
    { name: 'Sam O.', place: 'Denver, CO', flavor: 'blue', stars: 4, date: 'Sep 2025', text: 'Great on its own, even better over ice with a squeeze of real lime.' },
    { name: 'Aisha B.', place: 'Brooklyn, NY', flavor: 'grape', stars: 5, date: 'Sep 2025', text: 'Took me straight back to childhood grape soda, minus the sugar crash. Obsessed with the purple can.' },
    { name: 'Chris L.', place: 'Portland, OR', flavor: 'strawberry', stars: 5, date: 'Sep 2025', text: 'The lemon keeps the strawberry from being too sweet. Bright and so refreshing.' },
    { name: 'Nina P.', place: 'San Diego, CA', flavor: 'blue', stars: 5, date: 'Aug 2025', text: 'No caffeine, so it is my evening drink. Light, bubbly, done.' },
    { name: 'Diego M.', place: 'Phoenix, AZ', flavor: 'classic', stars: 4, date: 'Aug 2025', text: 'Smooth cola-style flavor with a little cherry. I would love a caffeine-free version too.' },
    { name: 'Hannah W.', place: 'Minneapolis, MN', flavor: 'strawberry', stars: 5, date: 'Aug 2025', text: 'Pink can, pink mood. Tastes like summer in January.' },
    { name: 'Tyler J.', place: 'Nashville, TN', flavor: 'grape', stars: 5, date: 'Jul 2025', text: 'Mixes perfectly with sparkling water for a lighter grape spritz. Zero sugar and it actually tastes good.' },
    { name: 'Grace H.', place: 'Boston, MA', flavor: 'classic', stars: 5, date: 'Jul 2025', text: 'The design pulled me in, the taste kept me. My new desk-drawer staple.' },
    { name: 'Leo F.', place: 'Las Vegas, NV', flavor: 'blue', stars: 4, date: 'Jul 2025', text: 'Very clean citrus. A touch more lime and it would be a five.' },
    { name: 'Zoe C.', place: 'Raleigh, NC', flavor: 'strawberry', stars: 4, date: 'Jun 2025', text: 'Sweet without being cloying. The color comes from carrots? Love that.' },
    { name: 'Omar A.', place: 'Houston, TX', flavor: 'grape', stars: 5, date: 'Jun 2025', text: 'Deep, juicy grape and no aspartame. Exactly what I wanted.' },
  ];
})();
