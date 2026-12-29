import { defineArrayMember, defineField, defineType } from 'sanity';
import { finderLink } from '../lib/finder-link.js';
import { siteDefaults as D } from '../lib/site-defaults.js';

const str = (name, title, group, extra = {}) =>
  defineField({ name, title, type: 'string', group, placeholder: D[name] || undefined, initialValue: D[name] || undefined, ...extra });
const para = (name, title, group, extra = {}) => str(name, title, group, { type: 'text', rows: 3, ...extra });

export const siteContent = defineType({
  name: 'siteContent',
  title: 'Website text',
  type: 'document',
  groups: [
    { name: 'home', title: 'Home page', default: true },
    { name: 'quotes', title: 'Quotes' },
    { name: 'packages', title: 'Packages' },
    { name: 'about', title: 'About page' },
    { name: 'contact', title: 'Contact' },
    { name: 'finder', title: 'Photo finder' },
  ],
  fields: [
    str('headline', 'Big headline', 'home', { description: 'The first line people see. If you empty a box, the site goes back to its original wording.' }),
    para('subline', 'Line under the headline', 'home', { rows: 2 }),
    str('reelsName', 'Reels: brand name', 'home', { description: 'The small line above the reels. It says “Reels” until you have a name for it. The section appears once the first reel is published.' }),
    str('reelsTitle', 'Reels: title', 'home'),
    para('reelsIntro', 'Reels: short line (optional)', 'home', { rows: 2 }),
    str('placesTitle', 'Title above the globe', 'home'),
    str('weddingsCount', 'Weddings covered', 'home', { description: 'The total shown next to the globe, e.g. 65+. It includes weddings that have no page on the site, so update it as you go.' }),
    defineField({
      name: 'extraPlaces',
      title: 'Other places you’ve worked',
      type: 'array',
      group: 'home',
      description: 'Shown on the globe next to the places from your weddings. Only add places with no wedding page. If you empty this, the site goes back to Singapore.',
      of: [defineArrayMember({ type: 'location' })],
      initialValue: D.extraPlaces.map((p) => ({ _type: 'location', ...p })),
    }),
    str('stepsTitle', 'Title above “How we work”', 'home', { description: 'Says “Four” by default, so change it if you add or remove a step.' }),
    defineField({
      name: 'steps',
      title: 'How we work',
      type: 'array',
      group: 'home',
      description: 'Shown on the home page and the About page. Drag to reorder.',
      initialValue: D.steps.map((s) => ({ _type: 'step', ...s })),
      of: [
        defineArrayMember({
          type: 'object',
          name: 'step',
          title: 'Step',
          fields: [
            defineField({ name: 'title', title: 'Name', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'text', title: 'What happens', type: 'text', rows: 2 }),
          ],
          preview: { select: { title: 'title', subtitle: 'text' } },
        }),
      ],
    }),
    str('footerPlace', 'Footer: where you are', 'home'),

    defineField({
      name: 'quotes',
      title: 'What couples said',
      type: 'array',
      group: 'quotes',
      description: 'Real words from real couples, with their permission. The section and its menu link appear once the first one is published.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'quote',
          title: 'Quote',
          fields: [
            defineField({ name: 'text', title: 'Their words', type: 'text', rows: 4, description: 'No need for quotation marks.', validation: (r) => r.required() }),
            defineField({ name: 'who', title: 'Who said it', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'where', title: 'Where (optional)', type: 'string' }),
          ],
          preview: { select: { title: 'who', subtitle: 'text' } },
        }),
      ],
    }),

    defineField({
      name: 'packages',
      title: 'Packages',
      type: 'array',
      group: 'packages',
      description: 'The section, its menu link and the choice in the enquiry form appear once the first one is published. Drag to reorder.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'package',
          title: 'Package',
          fields: [
            defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'tagline', title: 'One line about it', type: 'string' }),
            defineField({ name: 'price', title: 'Starting price', type: 'string', description: 'With the currency, e.g. LKR 250,000. The site puts “from” before it. Leave empty to show no price.' }),
            defineField({ name: 'facts', title: 'Quick facts', type: 'string', description: 'Hours and team, e.g. “8 hours · 1 filmmaker + 1 photographer”.' }),
            defineField({ name: 'includes', title: 'What’s included', type: 'array', of: [{ type: 'string' }] }),
            defineField({ name: 'featured', title: 'Mark as “Most chosen”', type: 'boolean', initialValue: false }),
          ],
          preview: { select: { title: 'name', subtitle: 'price' } },
        }),
      ],
    }),
    str('packagesTitle', 'Title above the packages', 'packages'),
    str('bookingLine', 'Booking line (optional)', 'packages', { description: 'e.g. “Now booking 2027”.' }),
    para('packagesNote', 'Note under the packages (optional)', 'packages', { rows: 2, description: 'e.g. what travel costs.' }),

    para('aboutStatement', 'Big statement', 'about', { rows: 2 }),
    defineField({
      name: 'aboutIntro',
      title: 'About the studio',
      type: 'array',
      group: 'about',
      description: 'One box for each paragraph.',
      of: [{ type: 'text', rows: 4 }],
      initialValue: D.aboutIntro,
    }),
    defineField({
      name: 'people',
      title: 'The people',
      type: 'array',
      group: 'about',
      description: 'The section appears once the first person is published.',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'person',
          title: 'Person',
          fields: [
            defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'role', title: 'What they do', type: 'string', description: 'e.g. Film · Edit' }),
            defineField({ name: 'city', title: 'City', type: 'string' }),
            defineField({ name: 'photo', title: 'Photo (optional)', type: 'image', options: { hotspot: true }, description: 'Without one, their first letter is shown.' }),
          ],
          preview: { select: { title: 'name', subtitle: 'role', media: 'photo' } },
        }),
      ],
    }),
    para('aboutContact', 'Line above the contact button', 'about', { rows: 2 }),

    defineField({
      name: 'whatsapp',
      title: 'WhatsApp number',
      type: 'string',
      group: 'contact',
      placeholder: '+94 72 422 5253',
      initialValue: '+94 72 422 5253',
      description: 'With the country code. Every WhatsApp button and the enquiry form use it.',
      validation: (r) => r.custom((v) => (v && v.replace(/\D/g, '').length < 9 ? 'That looks too short. Use the full number, e.g. +94 72 422 5253.' : true)),
    }),
    defineField({ name: 'whatsappMessage', title: 'First message on WhatsApp', type: 'text', rows: 2, group: 'contact', description: 'Already typed for people who tap a WhatsApp button.', placeholder: 'Hello amoura — we’re getting married and would love to talk.' }),
    defineField({ name: 'email', title: 'Public email (optional)', type: 'string', group: 'contact', description: 'Shown in the footer and on the About page. Leave empty to keep it off the site. It doesn’t change where enquiry emails go; that’s set in Netlify.', validation: (r) => r.email() }),
    defineField({ name: 'instagram', title: 'Instagram (optional)', type: 'string', group: 'contact', description: 'Your handle or the link to your profile. Leave empty to keep it off the site.' }),
    str('enquireTitle', 'Title above the enquiry form', 'contact'),
    str('replyTime', 'How fast you reply', 'contact', { description: 'Finishes the sentence “We reply …”, e.g. “within a day”.' }),
    defineField({
      name: 'finderUrl',
      title: 'Google web app link',
      type: 'string',
      group: 'finder',
      placeholder: 'https://script.google.com/macros/s/…/exec',
      description: 'From Google Apps Script → Deploy. It ends in /exec. Publish, then press Trigger deploy in Netlify, and the photo finder turns on. Never paste your private setup link here.',
      validation: (r) => r.custom((v) => (!v || finderLink(v) ? true : 'This should start with https://script.google.com/macros/ and end with /exec.')),
    }),
  ],
  preview: { prepare: () => ({ title: 'Website text' }) },
});
