// Talks to the photo finder script in the studio's Google account (google/photo-finder.gs).

/** A way to ask the script at `url` for things, or null while no script is connected. */
export const connect = (url) => (url ? (what, body) => ask(url, what, body) : null);
async function ask(url, what, body = {}) {
  let r;
  // text/plain keeps this a simple request: Google scripts cannot answer a preflight.
  try { r = await (await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ do: what, ...body }) })).json(); }
  catch { throw new Error('No connection to the album. Check your internet and try again.'); }
  if (r.error) throw new Error(r.error);
  return r;
}
export const day = (d) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
