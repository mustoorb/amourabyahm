// Sanity Studio config — served at /admin once SANITY_PROJECT_ID is set (src/lib/config.js).
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { SANITY_DATASET, SANITY_PROJECT_ID } from './src/lib/config.js';
import { schemaTypes } from './src/schemaTypes/index.js';

/** Two brands, one admin: amoura's weddings, then everything for the AHM Studios site. */
const structure = (S) =>
  S.list()
    .title('Content')
    .items([
      S.documentTypeListItem('story').title('amoura · Weddings'),
      S.divider(),
      S.documentTypeListItem('ahmResult').title('AHM Studios · Reels & results'),
      S.documentTypeListItem('ahmProject').title('AHM Studios · Projects'),
      S.listItem()
        .title('AHM Studios · Site settings')
        .id('ahmSettings')
        .child(S.document().schemaType('ahmSettings').documentId('ahmSettings')),
    ]);

export default defineConfig({
  name: 'amoura',
  title: 'amoura + AHM Studios',
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  plugins: [structureTool({ structure })],
  schema: {
    types: schemaTypes,
    // Settings is a single page, so keep it out of the "create new" menu.
    templates: (all) => all.filter((t) => t.schemaType !== 'ahmSettings'),
  },
});
