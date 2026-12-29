// The couples' reels on the home page. The section stays off the site until one is published.
import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import { SANITY_API_VERSION, SANITY_DATASET, SANITY_PROJECT_ID } from './config.js';

const QUERY = /* groq */ `*[_type == "reel" && defined(video.asset)] | order(date desc, _createdAt desc) {
  "id": _id, "video": video.asset->url, cover,
  "couple": coalesce(title, story->title), "theirs": story->cover, "slug": story->slug.current
}`;

let cache;
export const getReels = () => (cache ??= load());

async function load() {
  if (!SANITY_PROJECT_ID) return [];
  const conf = { projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET };
  const builder = createImageUrlBuilder(conf);
  const docs = await createClient({ ...conf, apiVersion: SANITY_API_VERSION, useCdn: false }).fetch(QUERY);
  return docs
    .map((d) => ({ d, cover: d.cover?.asset ? d.cover : d.theirs }))
    .filter(({ d, cover }) => d.couple && cover?.asset)
    .map(({ d, cover }) => ({ id: d.id, couple: d.couple, slug: d.slug, video: d.video, poster: builder.image(cover).width(720).height(1280).fit('crop').auto('format').quality(80).url() }));
}
