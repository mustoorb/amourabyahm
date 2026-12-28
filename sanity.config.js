// Sanity Studio config — served at /admin once SANITY_PROJECT_ID is set (src/lib/config.js).
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { SANITY_DATASET, SANITY_PROJECT_ID } from './src/lib/config.js';
import { schemaTypes } from './src/schemaTypes/index.js';

/** There is exactly one "Website text" page: it can be edited, never duplicated or deleted. */
const ONE = 'siteContent';

export default defineConfig({
  name: 'amoura',
  title: 'amoura',
  projectId: SANITY_PROJECT_ID,
  dataset: SANITY_DATASET,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('amoura')
          .items([
            S.documentTypeListItem('story').title('Weddings'),
            S.listItem()
              .title('Website text')
              .id(ONE)
              .schemaType(ONE)
              .child(S.document().schemaType(ONE).documentId(ONE).initialValueTemplate(ONE).title('Website text')),
          ]),
    }),
  ],
  schema: { types: schemaTypes },
  document: {
    newDocumentOptions: (prev) => prev.filter((t) => t.templateId !== ONE),
    actions: (prev, { schemaType }) =>
      schemaType === ONE ? prev.filter(({ action }) => ['publish', 'discardChanges', 'restore'].includes(action)) : prev,
  },
});
