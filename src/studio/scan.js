// Gets photos into an album: uploads new ones to its Drive folder and reads the faces in them.
import { faces, load, opened, pack } from '../scripts/faces.js';

export const MAX_MB = 35; // same limit as google/photo-finder.gs
const look = async (picture) => (await faces(picture, { deep: true, min: 30 })).map((f) => pack(f.v));
const twice = async (run) => { try { return await run(); } catch { return run(); } };
const base64 = (file) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(new Error('unreadable')); r.readAsDataURL(file); });
const left = (t0, done, total) => `About ${Math.max(1, Math.round(((Date.now() - t0) / done) * (total - done) / 60000))} min left. Keep this page open.`;

/** Runs `job` over `list`, two at a time. */
async function each(list, job) {
  const queue = [...list];
  const worker = async () => { while (queue.length) await job(queue.shift()); };
  await Promise.all([worker(), worker()]);
}

/** Reads the faces in photos already in the Drive folder that haven't been read yet. */
export async function scan(ask, album, say, bar) {
  say('Getting the face scanner ready…'); await load(bar);
  say('Looking through the folder…');
  const { total, todo } = await ask('todo', { album }), t0 = Date.now(), groups = [];
  if (!todo.length) return total ? 'Every photo is scanned.' : 'There are no photos in that folder yet.';
  for (let i = 0; i < todo.length; i += 8) groups.push(todo.slice(i, i + 8));
  let done = 0, missed = 0;
  await each(groups, async (ids) => {
    const { images } = await twice(() => ask('look', { album, ids })), photos = {};
    for (const [i, id] of ids.entries()) {
      try { if (!images[i]) throw 0; photos[id] = await look(await opened(images[i])); } catch { missed++; }
      done++; bar(done / todo.length); say(`Scanned ${done} of ${todo.length}. ${left(t0, done, todo.length)}`);
    }
    await twice(() => ask('save', { album, photos }));
  });
  return missed ? `Scanned ${done - missed} photos. ${missed} couldn’t be read, so scan again to retry them.` : `Done. ${done} photos scanned.`;
}

/** Uploads photos from this computer. Ones already in the album (same name) are left alone. */
export async function add(ask, album, files, say, bar) {
  say('Getting the face scanner ready…'); await load(bar);
  const have = new Set((await ask('todo', { album })).names), t0 = Date.now();
  const big = files.filter((f) => f.size > MAX_MB * 1048576), list = files.filter((f) => !big.includes(f) && !have.has(f.name)), same = files.length - big.length - list.length;
  let done = 0; const bad = []; let ready = {};
  const flush = async () => { const photos = ready; ready = {}; if (Object.keys(photos).length) await twice(() => ask('save', { album, photos })); };
  await each(list, async (f) => {
    try {
      const picture = await createImageBitmap(f), k = Math.min(1, 2048 / Math.max(picture.width, picture.height));
      const small = k < 1 ? await createImageBitmap(picture, { resizeWidth: Math.round(picture.width * k), resizeHeight: Math.round(picture.height * k), resizeQuality: 'high' }) : picture;
      const found = await look(small); picture.close();
      const { id } = await twice(async () => ask('upload', { album, name: f.name, type: f.type, data: await base64(f) }));
      ready[id] = found; if (Object.keys(ready).length >= 8) await flush();
    } catch { bad.push(f.name); }
    done++; bar(done / list.length); say(`Added ${done} of ${list.length}. ${left(t0, done, list.length)}`);
  });
  await flush();
  return [`${done - bad.length} photos added.`, same && `${same} were already there.`, big.length && `${big.length} are over ${MAX_MB} MB and were left out.`, bad.length && `Couldn’t add ${bad.slice(0, 3).join(', ')}${bad.length > 3 ? ` and ${bad.length - 3} more` : ''}. Try those again.`].filter(Boolean).join(' ');
}
