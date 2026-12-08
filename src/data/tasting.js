/**
 * Section 05 · Taste & Pairing.
 * `families` are the eight segments around the rim of the wheel, clockwise from
 * the top. A honey's `profile` gives one 0‥5 intensity per family, in the same
 * order. `meters` are Sweetness, Acidity, Body and Finish (0‥5). Pairing
 * `icon`s map to the line icons in js/ui/pairingIcons.js.
 */
export const families = [
  { id: 'floral', name: 'Floral', words: 'linden · rose · jasmine', color: '#e7b7ae' },
  { id: 'fruity', name: 'Fruity', words: 'pear · apricot · fig', color: '#efa25a' },
  { id: 'citrus', name: 'Citrus', words: 'orange zest · lemon peel', color: '#f1cf55' },
  { id: 'herbal', name: 'Herbal', words: 'thyme · mint · hay', color: '#a9b98a' },
  { id: 'woody', name: 'Woody', words: 'cedar · tannin · bark', color: '#b4875b' },
  { id: 'earthy', name: 'Earthy', words: 'mushroom · damp leaf · malt', color: '#8d7259' },
  { id: 'spicy', name: 'Spicy', words: 'clove · pepper · liquorice', color: '#cf7446' },
  { id: 'caramel', name: 'Caramel', words: 'toffee · vanilla · molasses', color: '#d6a13f' },
];

export const meterNames = ['Sweetness', 'Acidity', 'Body', 'Finish'];

export const tasting = {
  acacia: {
    notes: 'Vanilla, fresh cream and a whisper of linden blossom.',
    profile: [5, 2, 1, 1, 0, 0, 0, 3], meters: [5, 1, 2, 2],
    pairs: [
      { icon: 'cheese', kind: 'Cheese', name: 'Fresh goat’s cheese', text: 'Its clean sweetness softens the tang.' },
      { icon: 'cup', kind: 'Drink', name: 'Green tea', text: 'It dissolves clear and never masks the leaf.' },
      { icon: 'bowl', kind: 'Breakfast', name: 'Yoghurt & figs', text: 'A slow spoonful over the top.' },
    ],
    serve: 'Stays liquid for months, so it is the one to stir into cold drinks.',
  },
  wildflower: {
    notes: 'Clover, thyme and warm summer hay.',
    profile: [4, 3, 1, 4, 1, 1, 1, 2], meters: [4, 2, 3, 3],
    pairs: [
      { icon: 'cheese', kind: 'Cheese', name: 'Aged Comté', text: 'Nutty crystals against meadow florals.' },
      { icon: 'bread', kind: 'Bread', name: 'Sourdough & butter', text: 'Salted butter first, then the honey.' },
      { icon: 'fruit', kind: 'Fruit', name: 'Pear & walnut', text: 'Sliced thin on a cheese board.' },
    ],
    serve: 'Every batch tastes a little different, because every summer does.',
  },
  lavender: {
    notes: 'Herbal and cooling, with a soft, faintly camphor finish.',
    profile: [4, 2, 1, 5, 0, 0, 1, 1], meters: [3, 2, 2, 4],
    pairs: [
      { icon: 'bread', kind: 'Bake', name: 'Butter shortbread', text: 'Brush it on warm, straight from the oven.' },
      { icon: 'cup', kind: 'Drink', name: 'Earl Grey', text: 'Bergamot and lavender are old friends.' },
      { icon: 'fruit', kind: 'Fruit', name: 'Raspberries', text: 'Their tartness lifts the herbs.' },
    ],
    serve: 'Use a light hand. A little goes a long way in a lemon dressing.',
  },
  manuka: {
    notes: 'Earthy and thick, with damp-wood depth and a bitter edge.',
    profile: [1, 1, 0, 3, 4, 5, 2, 3], meters: [3, 1, 5, 5],
    pairs: [
      { icon: 'cup', kind: 'Drink', name: 'Hot water & lemon', text: 'Let it cool a little first, below 40 °C.' },
      { icon: 'cheese', kind: 'Cheese', name: 'Sharp cheddar', text: 'Big flavours that stand up to each other.' },
      { icon: 'bowl', kind: 'Breakfast', name: 'Oat porridge', text: 'Stir it in at the very end.' },
    ],
    serve: 'Take it by the spoonful, straight from the jar, with a wooden spoon.',
  },
  orange: {
    notes: 'Bright orange zest and a perfume of blossom.',
    profile: [4, 4, 5, 1, 0, 0, 0, 2], meters: [4, 4, 2, 3],
    pairs: [
      { icon: 'cheese', kind: 'Cheese', name: 'Ricotta', text: 'Whipped, with a drizzle and black pepper.' },
      { icon: 'bread', kind: 'Bake', name: 'Croissant', text: 'Torn open while it is still warm.' },
      { icon: 'glass', kind: 'Drink', name: 'Sparkling wine', text: 'A teaspoon in the glass for a honey spritz.' },
    ],
    serve: 'Wonderful in marinades. It caramelises fast, so roast at a lower heat.',
  },
  chestnut: {
    notes: 'Bitter-sweet and tannic, with a long, almost smoky finish.',
    profile: [0, 1, 0, 2, 5, 4, 3, 3], meters: [2, 3, 4, 5],
    pairs: [
      { icon: 'cheese', kind: 'Cheese', name: 'Gorgonzola', text: 'The classic Italian pairing, and for good reason.' },
      { icon: 'fruit', kind: 'Fruit', name: 'Roast pear', text: 'Baked with thyme, then glazed with the honey.' },
      { icon: 'glass', kind: 'Drink', name: 'Nebbiolo', text: 'Tannin meets tannin.' },
    ],
    serve: 'Chefs use it to finish roast meats and dark-chocolate desserts.',
  },
  creamed: {
    notes: 'Spoonable and velvety: white clover and cold butter.',
    profile: [3, 2, 1, 2, 0, 0, 0, 5], meters: [4, 1, 4, 3],
    pairs: [
      { icon: 'bread', kind: 'Bread', name: 'Hot buttered toast', text: 'It spreads like butter and won’t drip.' },
      { icon: 'bowl', kind: 'Breakfast', name: 'Porridge & banana', text: 'A knob melts into a slow, golden pool.' },
      { icon: 'cup', kind: 'Drink', name: 'Flat white', text: 'Instead of sugar, a small spoonful.' },
    ],
    serve: 'Keep it below 20 °C and it stays whipped for a year.',
  },
  buckwheat: {
    notes: 'Malty and mineral, like molasses and dark bread crust.',
    profile: [0, 1, 0, 1, 3, 5, 4, 5], meters: [3, 2, 5, 5],
    pairs: [
      { icon: 'cheese', kind: 'Cheese', name: 'Blue cheese', text: 'Salt and malt, at full volume.' },
      { icon: 'bread', kind: 'Bread', name: 'Dark rye', text: 'With a smear of cultured butter.' },
      { icon: 'glass', kind: 'Drink', name: 'Oatmeal stout', text: 'Roasty against malty.' },
    ],
    serve: 'Bake it into gingerbread, where its depth replaces molasses.',
  },
};
