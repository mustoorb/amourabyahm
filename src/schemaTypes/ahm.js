// AHM Studios content, edited in the same admin as amoura. The AHM site reads these straight
// from Sanity when a visitor opens it, so publishing here updates it without a deploy.
// The ids in the lists below must match the ones in the AHM page's script.
import { defineArrayMember, defineField, defineType } from 'sanity';

const INDUSTRIES = [
  { title: 'Cafés & restaurants', value: 'restaurants' },
  { title: 'Real estate', value: 'real-estate' },
  { title: 'Clinics & wellness', value: 'clinics' },
  { title: 'Fashion & retail', value: 'fashion' },
  { title: 'Personal brands', value: 'personal-brands' },
  { title: 'Companies & events', value: 'corporate' },
];
const PLATFORMS = [
  { title: 'Instagram', value: 'instagram' },
  { title: 'TikTok', value: 'tiktok' },
  { title: 'YouTube', value: 'youtube' },
];
const PACKAGES = [
  { title: 'Social Media Retainer', value: 'social' },
  { title: 'Reels and TikTok Retainer', value: 'reels' },
  { title: 'Brand Film', value: 'brandFilm' },
  { title: 'Product Photo and Video', value: 'product' },
  { title: 'Food and Restaurants', value: 'food' },
  { title: 'Interiors and Property', value: 'interiors' },
  { title: 'Events', value: 'events' },
  { title: 'Headshots and Team Photos', value: 'headshots' },
  { title: 'Design and Motion', value: 'design' },
  { title: 'Velocity 15', value: 'v15' },
  { title: 'Velocity 30', value: 'v30' },
  { title: 'Velocity 60', value: 'v60' },
];
const https = (r) => r.uri({ scheme: ['https'] });
const count = (name, title, description) =>
  defineField({ name, title, type: 'number', group: 'numbers', description, validation: (r) => r.min(0).integer() });

export const ahmResult = defineType({
  name: 'ahmResult',
  title: 'Reel / result',
  type: 'document',
  groups: [
    { name: 'video', title: 'The video', default: true },
    { name: 'numbers', title: 'Numbers' },
    { name: 'proof', title: 'Quote & proof' },
  ],
  fields: [
    defineField({ name: 'title', title: 'Title', type: 'string', group: 'video', description: 'e.g. “Weekend brunch launch”', validation: (r) => r.required() }),
    defineField({ name: 'client', title: 'Client', type: 'string', group: 'video', validation: (r) => r.required() }),
    defineField({ name: 'link', title: 'Link to the reel', type: 'url', group: 'video', description: 'The Instagram, TikTok or YouTube link.', validation: https }),
    defineField({ name: 'handle', title: 'Client’s Instagram username', type: 'string', group: 'video', description: 'e.g. brewlab. With this and an Instagram link, views, likes and comments update by themselves once Instagram is connected. The client needs a Business or Creator account.', validation: (r) => r.regex(/^@?[\w.]+$/, { name: 'username' }) }),
    defineField({ name: 'poster', title: 'Cover image', type: 'image', group: 'video', options: { hotspot: true }, description: 'The reel’s cover or a good frame from it (vertical).' }),
    defineField({ name: 'platform', title: 'Platform', type: 'string', group: 'video', options: { list: PLATFORMS, layout: 'radio', direction: 'horizontal' }, initialValue: 'instagram', validation: (r) => r.required() }),
    defineField({ name: 'industry', title: 'Kind of business', type: 'string', group: 'video', options: { list: INDUSTRIES }, validation: (r) => r.required() }),
    defineField({ name: 'package', title: 'Package', type: 'string', group: 'video', options: { list: PACKAGES }, validation: (r) => r.required() }),
    defineField({ name: 'date', title: 'Date posted', type: 'date', group: 'video', options: { dateFormat: 'D MMMM YYYY' }, validation: (r) => r.required() }),
    defineField({ name: 'boosted', title: 'Boosted (paid)', type: 'boolean', group: 'video', initialValue: false, description: 'The site promises that paid boosts are always labelled.' }),
    defineField({ name: 'views', title: 'Views', type: 'number', group: 'numbers', description: 'Copy the numbers from Insights. Leave any you don’t have empty and the site hides them. A reel appears on the site once it has views.', validation: (r) => r.min(0).integer() }),
    defineField({ name: 'watch', title: 'Watch-through %', type: 'number', group: 'numbers', description: 'How much of the video people watch on average: average watch time ÷ video length × 100.', validation: (r) => r.min(0).max(100) }),
    count('likes', 'Likes'),
    count('comments', 'Comments'),
    count('shares', 'Shares'),
    count('saves', 'Saves'),
    count('followersBefore', 'Followers before', 'On the day it was posted.'),
    count('followersAfter', 'Followers after', '30 days later.'),
    count('profileVisits', 'Profile visits'),
    count('websiteClicks', 'Website clicks'),
    count('messages', 'Messages'),
    defineField({ name: 'clientFollowers', title: 'Client’s followers now', type: 'number', group: 'numbers', readOnly: true, description: 'Filled in automatically.' }),
    defineField({ name: 'numbersUpdatedAt', title: 'Last automatic update', type: 'datetime', group: 'numbers', readOnly: true }),
    defineField({ name: 'insights', title: 'Insights screenshot', type: 'image', group: 'proof', description: 'Adds the “Verified” badge. It is shown on the result’s page, so crop out anything private.' }),
    defineField({ name: 'quote', title: 'Client quote', type: 'text', rows: 3, group: 'proof', description: 'Their own words, with their permission.' }),
    defineField({ name: 'quoteBy', title: 'Quote by', type: 'string', group: 'proof', description: 'e.g. “Ayesha, Brew Lab”' }),
  ],
  orderings: [{ title: 'Newest first', name: 'newest', by: [{ field: 'date', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', client: 'client', views: 'views', media: 'poster' },
    prepare: ({ title, client, views, media }) => ({ title, media, subtitle: [client, views != null ? `${views.toLocaleString('en-US')} views` : null].filter(Boolean).join(' · ') }),
  },
});

export const ahmProject = defineType({
  name: 'ahmProject',
  title: 'Project',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Project name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'kind', title: 'Film or photo', type: 'string', options: { list: [{ title: 'Film', value: 'film' }, { title: 'Photo', value: 'photo' }], layout: 'radio', direction: 'horizontal' }, initialValue: 'film', validation: (r) => r.required() }),
    defineField({ name: 'client', title: 'Client', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'category', title: 'Type of work', type: 'string', description: 'e.g. Food, Property, Launch film' }),
    defineField({ name: 'date', title: 'Date', type: 'date', description: 'Newest shows first.', options: { dateFormat: 'MMMM YYYY' }, validation: (r) => r.required() }),
    defineField({ name: 'cover', title: 'Cover', type: 'image', options: { hotspot: true }, validation: (r) => r.required() }),
    defineField({ name: 'link', title: 'Link to the film or gallery', type: 'url', description: 'YouTube and Vimeo links play on the site. Anything else opens in a new tab.', validation: https }),
    defineField({ name: 'outcome', title: 'Result in a few words', type: 'string', description: 'Only if it’s true, e.g. “2x bookings in a month”.' }),
    defineField({ name: 'brief', title: 'The brief', type: 'text', rows: 3, description: 'What the client needed and why.' }),
    defineField({ name: 'idea', title: 'The idea', type: 'text', rows: 3 }),
    defineField({ name: 'result', title: 'The result', type: 'text', rows: 3 }),
    defineField({ name: 'photos', title: 'More photos or stills', type: 'array', of: [defineArrayMember({ type: 'image', options: { hotspot: true } })], options: { layout: 'grid' } }),
  ],
  orderings: [{ title: 'Newest first', name: 'newest', by: [{ field: 'date', direction: 'desc' }] }],
  preview: { select: { title: 'title', subtitle: 'client', media: 'cover' } },
});

export const ahmSettings = defineType({
  name: 'ahmSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({ name: 'launched', title: 'Launched: hide everything unfinished', type: 'boolean', initialValue: false, description: 'Turn this on before launch. Example numbers and empty placeholders disappear for visitors.' }),
    defineField({ name: 'showreel', title: 'Showreel link', type: 'url', description: 'YouTube, Vimeo, or a direct .mp4 link.', validation: https }),
    defineField({ name: 'showreelPoster', title: 'Showreel cover image', type: 'image', options: { hotspot: true } }),
    defineField({
      name: 'clients',
      title: 'Client logos',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'client',
          fields: [
            defineField({ name: 'name', title: 'Name', type: 'string', validation: (r) => r.required() }),
            defineField({ name: 'logo', title: 'Logo', type: 'image', description: 'A PNG or SVG with a transparent background works best. Without one, the name is shown.' }),
          ],
          preview: { select: { title: 'name', media: 'logo' } },
        }),
      ],
    }),
    defineField({ name: 'email', title: 'Public email', type: 'string', validation: (r) => r.email() }),
    defineField({ name: 'guaranteePct', title: '% off if you deliver late', type: 'number', description: 'Shown in the guarantee. While empty, the guarantee is hidden once you launch.', validation: (r) => r.min(1).max(100) }),
    defineField({ name: 'deliveredCount', title: 'Projects delivered', type: 'number', description: 'The real number, shown at the top of the site and on the stamp.', validation: (r) => r.min(1).integer() }),
    defineField({ name: 'businessCount', title: 'Businesses worked with', type: 'number', description: 'e.g. 60 shows “We’ve worked with 60+ businesses”.', validation: (r) => r.min(1).integer() }),
    defineField({ name: 'waitlist', title: 'Booking note', type: 'string', description: 'Only if true, e.g. “Booking shoots from February. Two monthly slots left.”' }),
  ],
  preview: { prepare: () => ({ title: 'AHM Studios settings' }) },
});
