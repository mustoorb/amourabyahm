import { defineField, defineType } from 'sanity';

const MAX_MB = 30;

export const reel = defineType({
  name: 'reel',
  title: 'Reel',
  type: 'document',
  fields: [
    defineField({
      name: 'video',
      title: 'Video',
      type: 'file',
      options: { accept: 'video/mp4' },
      description: `The upright MP4 you’d post on Instagram, under ${MAX_MB} MB so it starts quickly on phones.`,
      validation: (r) => [
        r.required(),
        r.custom(async (v, ctx) => {
          if (!v?.asset?._ref) return true;
          const size = await ctx.getClient({ apiVersion: '2024-01-01' }).fetch('*[_id == $id][0].size', { id: v.asset._ref });
          return size > MAX_MB * 1048576 ? `This is ${Math.round(size / 1048576)} MB. Export it smaller so it starts quickly on phones.` : true;
        }).warning(),
      ],
    }),
    defineField({ name: 'story', title: 'Their wedding', type: 'reference', to: [{ type: 'story' }], description: 'If they have a page on the site, pick it. The reel then uses their names and cover, and links to their page.' }),
    defineField({
      name: 'title',
      title: 'Couple',
      type: 'string',
      description: 'Only needed if they have no page on the site.',
      validation: (r) => r.custom((v, { document }) => (v || document?.story ? true : 'Pick their wedding above, or type their names.')),
    }),
    defineField({
      name: 'cover',
      title: 'Cover',
      type: 'image',
      options: { hotspot: true },
      description: 'The picture shown before it plays. Optional if you picked their wedding.',
      validation: (r) => r.custom((v, { document }) => (v?.asset || document?.story ? true : 'Add a cover, or pick their wedding above.')),
    }),
    defineField({ name: 'date', title: 'Date', type: 'date', description: 'The newest reel goes first.', options: { dateFormat: 'D MMMM YYYY' }, initialValue: () => new Date().toISOString().slice(0, 10), validation: (r) => r.required() }),
  ],
  orderings: [{ title: 'Newest first', name: 'newest', by: [{ field: 'date', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', couple: 'story.title', date: 'date', cover: 'cover', theirs: 'story.cover' },
    prepare: ({ title, couple, date, cover, theirs }) => ({ title: title || couple || 'Reel', subtitle: date, media: cover?.asset ? cover : theirs }),
  },
});
