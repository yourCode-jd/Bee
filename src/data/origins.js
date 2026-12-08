/**
 * Section 04 · Eight Landscapes. There is one origin per honey in `products.js`
 * (matched by `id`).
 * `plant` selects the generator in js/ui/botanicals.js that draws the line art
 * on the specimen card. `image` is the slug under /assets/images/landscapes/.
 * The photos are stand-ins for the brand's places. See docs/ASSETS.md for
 * where each one was actually taken.
 */
export const origins = [
  {
    id: 'acacia', place: 'Danube lowlands', short: 'Danube', coords: '45.2°N · 19.8°E',
    bloom: 'May', alt: '80 m', plant: 'robinia',
    common: 'Black locust', latin: 'Robinia pseudoacacia',
    story: 'Floodplain groves where the locust trees flower for just ten days. We lift the supers the morning the blossom drops.',
    image: 'land-acacia', imageAlt: 'A black locust tree in full white bloom on a grassy riverbank',
  },
  {
    id: 'wildflower', place: 'Alpine foothills', short: 'Alps', coords: '46.6°N · 10.2°E',
    bloom: 'June – July', alt: '1,400 m', plant: 'arnica',
    common: 'Mountain arnica', latin: 'Arnica montana',
    story: 'Hay meadows that are never sprayed and are mown only after seed-fall: arnica, clover, thyme and forty other flowers in one jar.',
    image: 'land-wildflower', imageAlt: 'Yellow arnica flowers on a steep alpine meadow with snowy peaks behind',
  },
  {
    id: 'lavender', place: 'Provence plateau', short: 'Provence', coords: '43.8°N · 6.0°E',
    bloom: 'July', alt: '600 m', plant: 'lavender',
    common: 'True lavender', latin: 'Lavandula angustifolia',
    story: 'Rows of fine lavender on dry limestone. The bees work it in the heat of the afternoon, and the honey keeps that herbal coolness.',
    image: 'land-lavender', imageAlt: 'Rows of purple lavender running towards a line of trees',
  },
  {
    id: 'manuka', place: 'East Cape forest', short: 'East Cape', coords: '37.9°S · 178.0°E',
    bloom: 'Nov – Dec', alt: '300 m', plant: 'manuka',
    common: 'Mānuka', latin: 'Leptospermum scoparium',
    story: 'Steep native bush reached by quad bike. Mānuka flowers for six weeks, and a single storm can end the season.',
    image: 'land-manuka', imageAlt: 'A green forested valley with tree ferns under a hazy sky',
  },
  {
    id: 'orange', place: 'Valencia groves', short: 'Valencia', coords: '39.4°N · 0.4°W',
    bloom: 'March – April', alt: '40 m', plant: 'orange',
    common: 'Sweet orange', latin: 'Citrus × sinensis',
    story: 'Old organic groves where the blossom smells so strong you can taste it in the air at dusk. So can the bees.',
    image: 'land-orange', imageAlt: 'A sandy path between two rows of orange trees heavy with fruit',
  },
  {
    id: 'chestnut', place: 'Apennine woods', short: 'Apennines', coords: '44.2°N · 10.6°E',
    bloom: 'June', alt: '800 m', plant: 'chestnut',
    common: 'Sweet chestnut', latin: 'Castanea sativa',
    story: 'Centuries-old chestnut groves above the clouds. The honey is dark and bitter-sweet, and chefs ask for it by name.',
    image: 'land-chestnut', imageAlt: 'Massive old chestnut trunks in a sunlit grove',
  },
  {
    id: 'creamed', place: 'Our home apiary', short: 'Home apiary', coords: '47.1°N · 8.3°E',
    bloom: 'May – August', alt: '450 m', plant: 'clover',
    common: 'White clover', latin: 'Trifolium repens',
    story: 'Where it all started in 1987: stone terraces, cornflowers and clover. We cold-churn this honey for ten days until it turns to velvet.',
    image: 'land-creamed', imageAlt: 'Beehives on dry-stone terraces above blue cornflowers',
  },
  {
    id: 'buckwheat', place: 'Northern plains', short: 'The plains', coords: '50.6°N · 14.1°E',
    bloom: 'July – August', alt: '350 m', plant: 'buckwheat',
    common: 'Buckwheat', latin: 'Fagopyrum esculentum',
    story: 'Endless pink-white fields under big skies. The darkest honey we make: malty, mineral, almost like molasses.',
    image: 'land-buckwheat', imageAlt: 'A wide field of flowering buckwheat beneath a cloudy sky',
  },
];
