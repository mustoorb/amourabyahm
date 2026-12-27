// Keeps the AHM Studios reel numbers up to date. Reads the public counts of each client's reel
// through Instagram's official Business Discovery API and writes them to Sanity, where the AHM
// site picks them up. Run by .github/workflows/reel-numbers.yml. No dependencies.
//
// Needs (GitHub → Settings → Secrets and variables → Actions):
//   IG_USER_ID          the id of AHM's own Instagram professional account
//   IG_TOKEN            an access token for that account (Facebook Login)
//   SANITY_WRITE_TOKEN  a Sanity API token with Editor rights
// The client's account must be a Business or Creator account.

const { IG_USER_ID, IG_TOKEN, SANITY_WRITE_TOKEN } = process.env;
const GRAPH = process.env.GRAPH_URL || 'https://graph.facebook.com/v25.0';
const SANITY = process.env.SANITY_URL || 'https://jtcvm9zo.api.sanity.io/v2025-01-01/data';
const DATASET = process.env.PUBLIC_SANITY_DATASET || 'production';
const PAGES = 10; // 50 posts each: looks back over a client's last 500 posts

if (!IG_USER_ID || !IG_TOKEN || !SANITY_WRITE_TOKEN) {
  console.log('Not connected yet: add IG_USER_ID, IG_TOKEN and SANITY_WRITE_TOKEN to the repository secrets.');
  process.exit(0);
}

const shortcode = (url) => /instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([\w-]+)/.exec(url || '')?.[1];
const auth = { Authorization: `Bearer ${SANITY_WRITE_TOKEN}` };

async function getJson(url, options, what) {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${what}: ${body.error?.message || body.error?.description || res.status}`);
  return body;
}

/** Finds the wanted reels in one account: Map(shortcode → media), plus its follower count. */
async function readAccount(handle, wanted) {
  const found = new Map();
  let followers;
  let after = '';
  for (let page = 0; page < PAGES && found.size < wanted.size; page++) {
    const media = `media${after ? `.after(${after})` : ''}.limit(50){permalink,view_count,like_count,comments_count}`;
    const query = new URLSearchParams({ fields: `business_discovery.username(${handle}){followers_count,${media}}`, access_token: IG_TOKEN });
    const { business_discovery: account } = await getJson(`${GRAPH}/${IG_USER_ID}?${query}`, {}, `@${handle}`);
    followers = account.followers_count;
    for (const m of account.media?.data || []) {
      const code = shortcode(m.permalink);
      if (wanted.has(code)) found.set(code, m);
    }
    after = account.media?.paging?.cursors?.after;
    if (!after) break;
  }
  return { found, followers };
}

// Drafts are included so that publishing an older draft doesn't bring old numbers back.
const query = '*[_type=="ahmResult" && platform=="instagram" && defined(handle) && defined(link)]{_id,title,handle,link}';
const { result: reels } = await getJson(`${SANITY}/query/${DATASET}?${new URLSearchParams({ query, perspective: 'raw' })}`, { headers: auth }, 'Sanity');

const accounts = new Map();
for (const reel of reels) {
  const handle = reel.handle.trim().replace(/^@/, '').toLowerCase();
  const code = shortcode(reel.link);
  if (!/^[\w.]+$/.test(handle) || !code) {
    console.warn(`Skipped "${reel.title}": check its Instagram username and link.`);
    continue;
  }
  if (!accounts.has(handle)) accounts.set(handle, []);
  accounts.get(handle).push({ ...reel, code });
}

const now = new Date().toISOString();
const mutations = [];
let failed = 0;
for (const [handle, list] of accounts) {
  try {
    const { found, followers } = await readAccount(handle, new Set(list.map((r) => r.code)));
    for (const reel of list) {
      const m = found.get(reel.code);
      if (!m) {
        console.warn(`Not found: "${reel.title}" on @${handle}.`);
        failed++;
        continue;
      }
      // Instagram leaves out what it can't share (e.g. hidden likes); keep what we had.
      const numbers = { views: m.view_count, likes: m.like_count, comments: m.comments_count, clientFollowers: followers };
      const set = Object.fromEntries(Object.entries(numbers).filter(([, v]) => Number.isInteger(v)));
      mutations.push({ patch: { id: reel._id, set: { ...set, numbersUpdatedAt: now } } });
      console.log(`"${reel.title}": ${JSON.stringify(set)}`);
    }
  } catch (err) {
    // One private or renamed account shouldn't stop the others.
    console.warn(err.message);
    failed += list.length;
  }
}

if (mutations.length) {
  await getJson(`${SANITY}/mutate/${DATASET}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ mutations }) }, 'Sanity');
}
console.log(`Updated ${mutations.length}, could not update ${failed}.`);
if (failed && !mutations.length) process.exit(1); // nothing worked: make GitHub send an email
