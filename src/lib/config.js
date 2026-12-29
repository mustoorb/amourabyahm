// Site-wide config knobs. Safe to import from astro.config.mjs, server code and the browser.
//
// Each value can be set here directly, or overridden with the matching PUBLIC_* env var
// (e.g. in Netlify → Site configuration → Environment variables).

const env = import.meta.env ?? {};
const penv = typeof process !== 'undefined' && process.env ? process.env : {};
const read = (key, fallback) => env[key] || penv[key] || fallback;

/** Sanity project id (public). Every wedding on the site comes from here. */
export const SANITY_PROJECT_ID = read('PUBLIC_SANITY_PROJECT_ID', 'jtcvm9zo');

/** Sanity dataset name. */
export const SANITY_DATASET = read('PUBLIC_SANITY_DATASET', 'production');

/** Sanity API version (a date string; pin it so query behaviour never shifts under you). */
export const SANITY_API_VERSION = '2025-01-01';

/** Where every "Let's Talk" button goes: the enquiry form, which also opens WhatsApp. */
export const AMOURA_CHAT_URL = read('PUBLIC_AMOURA_CHAT_URL', '/#enquire');

/**
 * WhatsApp number for the "WhatsApp" buttons and the enquiry brief, international format,
 * digits only. While empty, WhatsApp buttons fall back to the enquiry form.
 */
export const WHATSAPP_NUMBER = read('PUBLIC_WHATSAPP_NUMBER', '94724225253').replace(/\D/g, '');

/** Pre-filled first message for WhatsApp. */
export const WHATSAPP_MESSAGE = 'Hello amoura — we’re getting married and would love to talk.';

/** The photo finder's Google script. Normally set in /admin → Website text → Photo finder; this is the fallback. */
export const FINDER_URL = read('PUBLIC_FINDER_URL', '');

/** Brand strings used across the chrome. */
export const BRAND = {
  name: 'amoura',
  positioning: 'Wedding films & photographs — Colombo · anywhere love takes us',
  clocks: [
    { label: 'Colombo', tz: 'Asia/Colombo' },
  ],
  /** Studio bases — the globe draws arcs from the nearest one to each place. */
  bases: [
    { label: 'Colombo', lat: 6.9271, lng: 79.8612 },
  ],
};
