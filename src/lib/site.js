// The site's wording, contact details, quotes and packages.
// Source: the "Website text" page in Sanity (/admin). Anything left empty there keeps the
// default below, so the site is always complete. Quotes, packages and people have no
// default: those sections only appear once real ones are added.
import { createClient } from '@sanity/client';
import { createImageUrlBuilder } from '@sanity/image-url';
import { BRAND, FINDER_URL, SANITY_API_VERSION, SANITY_DATASET, SANITY_PROJECT_ID, WHATSAPP_MESSAGE, WHATSAPP_NUMBER } from './config.js';
import { finderLink } from './finder-link.js';
import { siteDefaults } from './site-defaults.js';

const QUERY = /* groq */ `*[_type == "siteContent" && _id == "siteContent"][0]`;

let cache;

export async function getSite() {
  cache ??= load();
  return cache;
}

async function load() {
  if (!SANITY_PROJECT_ID) return mergeSite(null);
  const conf = { projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET };
  let doc;
  try {
    doc = await createClient({ ...conf, apiVersion: SANITY_API_VERSION, useCdn: false }).fetch(QUERY);
  } catch (err) {
    // Stop the build rather than publish default wording over the studio's own.
    throw new Error(`[amoura] Could not load the website text from Sanity: ${err.message}`);
  }
  const builder = createImageUrlBuilder(conf);
  return mergeSite(doc, (img) => builder.image(img).width(700).height(700).fit('crop').auto('format').quality(82).url());
}

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const list = (v) => (Array.isArray(v) ? v : []);

/** Studio's values over the defaults. Exported for tests. */
export function mergeSite(doc, photoUrl = () => null) {
  const d = doc || {};
  const out = {};
  for (const [k, v] of Object.entries(siteDefaults)) if (typeof v === 'string') out[k] = text(d[k]) || v;
  out.positioning = text(d.positioning) || BRAND.positioning;

  const intro = list(d.aboutIntro).map(text).filter(Boolean);
  out.aboutIntro = intro.length ? intro : siteDefaults.aboutIntro;
  const steps = list(d.steps).map((s) => ({ title: text(s?.title), text: text(s?.text) })).filter((s) => s.title);
  out.steps = steps.length ? steps : siteDefaults.steps;

  const extra = list(d.extraPlaces).filter((p) => text(p?.place) && text(p?.country));
  out.extraPlaces = extra.length ? extra : siteDefaults.extraPlaces;

  out.people = list(d.people)
    .map((p) => ({ name: text(p?.name), role: text(p?.role), city: text(p?.city), photo: p?.photo?.asset ? photoUrl(p.photo) : null }))
    .filter((p) => p.name);
  out.quotes = list(d.quotes).map((q) => ({ text: text(q?.text).replace(/^["“]+|["”]+$/g, ''), who: text(q?.who), where: text(q?.where) })).filter((q) => q.text && q.who);
  const ids = new Set();
  out.packages = list(d.packages)
    .map((p) => ({
      name: text(p?.name),
      tagline: text(p?.tagline),
      price: text(p?.price),
      facts: text(p?.facts),
      includes: list(p?.includes).map(text).filter(Boolean),
      featured: !!p?.featured,
    }))
    .filter((p) => p.name)
    .map((p) => {
      const base = p.name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'package';
      let id = base;
      for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
      ids.add(id);
      return { ...p, id };
    });

  const digits = text(d.whatsapp).replace(/\D/g, '');
  const number = digits.length >= 9 ? digits.replace(/^0(?=7\d{8}$)/, '94') : WHATSAPP_NUMBER;
  const message = text(d.whatsappMessage) || WHATSAPP_MESSAGE;
  out.whatsappNumber = number;
  out.whatsappUrl = number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
  // only a published Google web app link counts, so a typo can't send faces elsewhere
  out.finderUrl = finderLink(d.finderUrl) || FINDER_URL;
  out.email = text(d.email);
  const handle = text(d.instagram).replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').split(/[/?#]/)[0];
  out.instagram = handle ? { handle, url: `https://www.instagram.com/${encodeURIComponent(handle)}/` } : null;
  return out;
}
