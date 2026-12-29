// Sanity Studio config — served at /admin once SANITY_PROJECT_ID is set (src/lib/config.js).
import { createElement as h } from 'react';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { SANITY_DATASET, SANITY_PROJECT_ID } from './src/lib/config.js';
import { LOGO_PATHS } from './src/lib/logo.js';
import AlbumsTool from './src/studio/Albums.jsx';
import { schemaTypes } from './src/schemaTypes/index.js';

/** There is exactly one "Website text" page: it can be edited, never duplicated or deleted. */
const ONE = 'siteContent';

/** The logo's A, on the site's own dark. */
const icon = () =>
  h('svg', { viewBox: '-39 -26 226 230', width: '100%', height: '100%', style: { background: '#0c0a09', display: 'block' } }, h('path', { d: LOGO_PATHS[0], fill: '#ece4da', fillRule: 'evenodd' }));

export default defineConfig({
  name: 'amoura',
  title: 'amoura',
  icon,
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('amoura')
          .items([
            S.documentTypeListItem('story').title('Weddings'),
            S.documentTypeListItem('reel').title('Reels'),
            S.listItem()
              .title('Website text')
              .id(ONE)
              .schemaType(ONE)
              .child(S.document().schemaType(ONE).documentId(ONE).initialValueTemplate(ONE).title('Website text')),
          ]),
    }),
  ],
  tools: (prev) => [...prev, { name: 'albums', title: 'Photo albums', component: AlbumsTool }],
  schema: { types: schemaTypes },
  document: {
    newDocumentOptions: (prev) => prev.filter((t) => t.templateId !== ONE),
    actions: (prev, { schemaType }) =>
      schemaType === ONE ? prev.filter(({ action }) => ['publish', 'discardChanges', 'restore'].includes(action)) : prev,
  },
});
