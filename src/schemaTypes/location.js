import { defineField, defineType } from 'sanity';
import { parseCoordinates } from '../lib/coords.js';

export const location = defineType({
  name: 'location',
  title: 'Location',
  type: 'object',
  options: { columns: 2 },
  fields: [
    defineField({ name: 'place', title: 'Place', type: 'string', description: 'Venue or town, e.g. “Colombo” or “Mirissa”.', validation: (r) => r.required() }),
    defineField({ name: 'country', title: 'Country', type: 'string', description: 'e.g. Sri Lanka, India, Singapore.', validation: (r) => r.required() }),
    defineField({
      name: 'coordinates',
      title: 'Map coordinates',
      type: 'string',
      description: 'In Google Maps, right-click the spot and click the numbers at the top to copy them, then paste here — e.g. 6.9271, 79.8612',
      validation: (r) =>
        r.required().custom((v) => (v && !parseCoordinates(v) ? 'Paste them like “6.9271, 79.8612” (latitude, longitude).' : true)),
    }),
  ],
});
