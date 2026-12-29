/**
 * amoura photo finder: runs in the studio's own Google account.
 * Albums stay private in Drive. A guest's faceprint comes in, only the photos they are in go out.
 * Setup steps: google/README.md
 */
const SITE = 'https://amourabyahm.netlify.app';
const SURE = 0.56; // how alike two faces must be. Higher shows fewer wrong photos and misses more.
const SURE_SMALL = 0.53; // the same, in an album with under 150 faces, where a mix-up is rarer
const SURE_MORE = 0.6; // and for photos found with the help of the ones we're already sure of
const PER_HOUR = 300; // scans allowed per album per hour
const MAX_MB = 35; // biggest original this can hand over
const props = () => PropertiesService.getScriptProperties();

/** Run this once. It prints your private setup link in the log. */
function setup() {
  const p = props();
  if (!p.getProperty('key')) p.setProperties({ key: random(), secret: random() + random(), store: DriveApp.createFolder('Amoura photo finder (keep private)').getId() });
  if (!ScriptApp.getProjectTriggers().some((t) => t.getHandlerFunction() === 'cleanUp')) ScriptApp.newTrigger('cleanUp').timeBased().everyDays(1).atHour(1).create();
  Drive.Files.list({ pageSize: 1 }); // fails here, not later, if the Drive service was not added
  console.log(`Your private setup link. Do not share it:\n${SITE}/find/setup#${p.getProperty('key')}`);
}
const random = () => Utilities.getUuid().replace(/-/g, '');

function doGet() { return HtmlService.createHtmlOutput('The amoura photo finder is on.'); }

function doPost(e) {
  let out;
  try {
    const q = JSON.parse(e.postData.contents);
    const run = Object.prototype.hasOwnProperty.call(GUEST, q.do) ? GUEST[q.do] : Object.prototype.hasOwnProperty.call(STUDIO, q.do) ? STUDIO[q.do] : null;
    if (!run) throw new Say('Unknown request.');
    if (!GUEST[q.do] && (!q.key || q.key !== props().getProperty('key'))) throw new Say('This setup link is not valid.');
    out = run(q);
  } catch (err) {
    if (!(err instanceof Say)) console.error(err);
    out = { error: err instanceof Say ? err.message : 'Something went wrong. Please try again.' };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
class Say extends Error {}

/* ---------- What a guest can do ---------- */
const GUEST = {
  album: (q) => { const a = live(q.album); return { name: a.name, until: a.until, story: a.story || '', likes: likesOn() }; },

  match: (q) => {
    const a = live(q.album);
    const mine = (Array.isArray(q.faces) ? q.faces : []).slice(0, 4).map(vector).filter(Boolean);
    if (!mine.length) throw new Say('No face came through. Please try again.');
    const c = CacheService.getScriptCache(), k = `n_${q.album}`, n = Number(c.get(k)) || 0;
    if (n >= PER_HOUR) throw new Say('Lots of guests are looking right now. Please try again in a little while.');
    c.put(k, String(n + 1), 3600);
    const exp = Math.min(Date.now() + 6 * 3600e3, ends(a.until));
    const { photos, likes = {} } = read(a.file), me = person(q.me);
    const all = [], hits = {};
    for (const id in photos) for (const f of photos[id]) { const v = vector(f); if (v) all.push([id, v, Math.max(...mine.map((m) => dot(m, v)))]); }
    const sure = all.filter((f) => f[2] >= (all.length < 150 ? SURE_SMALL : SURE)).sort((x, y) => y[2] - x[2]);
    sure.forEach(([id, , n]) => { hits[id] = Math.max(hits[id] || 0, n); });
    if (sure.length) { // the guest's best matches show how they look that day, which finds more
      const sum = mine[0].slice(); sure.slice(0, 5).forEach((f) => f[1].forEach((x, k) => { sum[k] += x; }));
      const len = Math.sqrt(sum.reduce((n, x) => n + x * x, 0)), like = sum.map((x) => x / len);
      all.forEach(([id, v]) => { if (!hits[id] && dot(like, v) >= SURE_MORE) hits[id] = 0.01; });
    }
    return { photos: Object.keys(hits).sort((x, y) => hits[y] - hits[x]).map((id) => ({ ticket: ticket(q.album, id, exp), likes: (likes[id] || []).length, liked: (likes[id] || []).includes(me) })) };
  },

  preview: (q) => ({ images: pictures((q.tickets || []).slice(0, 8).map(check), 900) }),

  /** One like per phone. Only people who can see a photo can like it. */
  like: (q) => {
    if (!likesOn()) throw new Say('Likes are switched off.');
    const id = check(q.ticket), album = q.ticket.split('.')[0], me = person(q.me);
    if (!me) throw new Say('Your like did not go through. Please try again.');
    return change(album, (d) => {
      d.likes = d.likes || {};
      const had = d.likes[id] || [], rest = had.filter((x) => x !== me);
      d.likes[id] = q.on && rest.length < 1000 ? rest.concat(me) : rest;
      return { likes: d.likes[id].length, liked: d.likes[id].includes(me) };
    });
  },

  original: (q) => {
    const f = DriveApp.getFileById(check(q.ticket));
    if (f.getSize() > MAX_MB * 1048576) throw new Say('This photo is too large to send here. Please ask us for it.');
    const b = f.getBlob();
    return { name: f.getName(), type: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
  },
};

/* ---------- What the studio can do ---------- */
const STUDIO = {
  albums: () => ({
    likesOn: likesOn(),
    albums: ids().map((id) => { const a = meta(id); return { id, name: a.name, until: a.until, photos: a.photos || 0, scanned: a.scanned || 0, likes: a.likes || 0, story: a.story || '', folder: `https://drive.google.com/drive/folders/${a.folder}`, ended: Date.now() > ends(a.until) }; }),
  }),

  create: (q) => {
    let folder = (/[-\w]{20,}/.exec(String(q.folder || '')) || [])[0];
    const name = String(q.name || '').trim().slice(0, 80);
    if (!name) throw new Say('Add the couple’s names.');
    if (q.folder && !folder) throw new Say('That is not a Google Drive folder link.');
    checkDate(q.until);
    if (!folder) folder = DriveApp.createFolder(`${name} (amoura album)`).getId(); // private, like any new folder
    const open = shared(folder), id = random().slice(0, 20);
    const file = DriveApp.getFolderById(props().getProperty('store')).createFile(`${name} ${id}.json`, JSON.stringify({ photos: {} }), 'application/json').getId();
    props().setProperty(`a_${id}`, JSON.stringify({ name, folder, file, until: q.until, story: slug(q.story) }));
    return { id, open };
  },

  /** Likes on or off, for every album. Switching off hides them; the counts are kept. */
  setLikes: (q) => { props().setProperty('likes', q.on ? 'on' : 'off'); return { likes: likesOn() }; },

  edit: (q) => { checkDate(q.until); keep(q.album, { until: q.until, story: slug(q.story) }); return { ok: true }; },

  /** A photo dropped into the admin goes into the album's own Drive folder, untouched. */
  upload: (q) => {
    const a = meta(q.album);
    if (!/^image\//.test(q.type)) throw new Say('Only photos can be added.');
    return { id: DriveApp.getFolderById(a.folder).createFile(Utilities.newBlob(Utilities.base64Decode(q.data), q.type, String(q.name).slice(0, 200))).getId() };
  },

  /** Photos still to be scanned. Includes folders inside the folder. */
  todo: (q) => {
    const a = meta(q.album), done = read(a.file).photos, all = images(a.folder);
    keep(q.album, { photos: all.length, scanned: all.filter((x) => done[x.id]).length });
    return { total: all.length, todo: all.filter((x) => !done[x.id]).map((x) => x.id), names: all.map((x) => x.name) };
  },

  look: (q) => { meta(q.album); return { images: pictures((q.ids || []).slice(0, 8), 2048) }; },

  save: (q) => change(q.album, (d) => { Object.assign(d.photos, q.photos); return { scanned: Object.keys(d.photos).length }; }),

  end: (q) => { drop(q.album); return { ok: true }; },
};

/** Every night: closed albums lose their faceprints for good. The photos in Drive are never touched. */
function cleanUp() { ids().forEach((id) => { if (Date.now() > ends(meta(id).until)) drop(id); }); }
function drop(id) { const a = meta(id); try { Drive.Files.remove(a.file); } catch (e) { DriveApp.getFileById(a.file).setContent('{"photos":{}}').setTrashed(true); } props().deleteProperty(`a_${id}`); }

/** Changes an album's file one person at a time, so nothing is lost when many guests like at once. */
function change(album, run) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new Say('Busy for a moment. Please try again.');
  try {
    const a = meta(album), d = read(a.file), out = run(d), scanned = Object.keys(d.photos).length;
    DriveApp.getFileById(a.file).setContent(JSON.stringify(d));
    keep(album, { scanned, photos: Math.max(a.photos || 0, scanned), likes: Object.values(d.likes || {}).reduce((n, x) => n + x.length, 0) });
    return out;
  } finally { lock.releaseLock(); }
}
const keep = (album, more) => props().setProperty(`a_${album}`, JSON.stringify(Object.assign(meta(album), more)));
const likesOn = () => props().getProperty('likes') !== 'off';
const person = (s) => (/^[a-z0-9]{12}$/.test(s) ? s : '');
const slug = (s) => (/^[a-z0-9-]{1,96}$/.test(s) ? s : '');
const ids = () => props().getKeys().filter((k) => k.startsWith('a_')).map((k) => k.slice(2));
const ends = (d) => new Date(`${d}T23:59:59+05:30`).getTime();
const checkDate = (d) => { if (!/^\d{4}-\d\d-\d\d$/.test(d) || !(ends(d) > Date.now())) throw new Say('Choose a closing date in the future.'); };
const read = (file) => JSON.parse(DriveApp.getFileById(file).getBlob().getDataAsString());
function meta(id) { const a = /^\w{20}$/.test(id) && props().getProperty(`a_${id}`); if (!a) throw new Say('This album is not open.'); return JSON.parse(a); }
function live(id) { const a = meta(id); if (Date.now() > ends(a.until)) throw new Say('This album has closed.'); return a; }

/** A ticket opens one photo for a few hours. It cannot be made or changed without the secret. */
const sign = (s) => Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(s, props().getProperty('secret'))).replace(/=+$/, '');
const ticket = (album, id, exp) => { const s = `${album}.${id}.${exp}`; return `${s}.${sign(s)}`; };
function check(t) {
  const [album, id, exp, sig] = String(t).split('.');
  if (!sig || sig !== sign(`${album}.${id}.${exp}`) || Date.now() > Number(exp)) throw new Say('This page has been open a while. Please scan your face again.');
  live(album);
  return id;
}

/** Faceprints travel as 128 signed bytes in base64. */
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const AT = Object.fromEntries([...ABC].map((c, i) => [c, i]));
function vector(s) {
  if (typeof s !== 'string' || !/^[A-Za-z0-9+/]{171}=$/.test(s)) return null;
  const v = []; let n = 0;
  for (let i = 0; i < 172; i += 4) {
    const x = (AT[s[i]] << 18) | (AT[s[i + 1]] << 12) | (AT[s[i + 2]] << 6) | (AT[s[i + 3]] || 0);
    for (const b of [x >> 16, (x >> 8) & 255, x & 255]) if (v.length < 128) { const y = b > 127 ? b - 256 : b; v.push(y); n += y * y; }
  }
  n = Math.sqrt(n) || 1; return v.map((y) => y / n);
}
const dot = (a, b) => { if (!b) return -1; let s = 0; for (let i = 0; i < 128; i++) s += a[i] * b[i]; return s; };

function images(folder) {
  const out = [], next = [folder], seen = {};
  while (next.length) {
    const f = next.shift(); if (seen[f]) continue; seen[f] = 1; let pageToken;
    do {
      const r = Drive.Files.list({ q: `'${f}' in parents and trashed = false and (mimeType contains 'image/' or mimeType = 'application/vnd.google-apps.folder')`, fields: 'nextPageToken, files(id,name,mimeType)', pageSize: 1000, orderBy: 'name', pageToken, supportsAllDrives: true, includeItemsFromAllDrives: true });
      for (const x of r.files || []) { if (x.mimeType === 'application/vnd.google-apps.folder') next.push(x.id); else out.push({ id: x.id, name: x.name }); }
      pageToken = r.nextPageToken;
    } while (pageToken);
  }
  return out;
}
function shared(folder) {
  try { return (Drive.Files.get(folder, { fields: 'permissions(type)', supportsAllDrives: true }).permissions || []).some((p) => p.type === 'anyone'); }
  catch (e) { throw new Say('I can’t open that folder. It has to be in this Google account, or shared with it.'); }
}
/** Smaller copies, made by Drive, fetched side by side. */
function pictures(list, size) {
  if (!list.length) return [];
  const headers = { Authorization: `Bearer ${ScriptApp.getOAuthToken()}` }, ask = (url) => ({ url, headers, muteHttpExceptions: true });
  const links = UrlFetchApp.fetchAll(list.map((id) => ask(`https://www.googleapis.com/drive/v3/files/${id}?fields=thumbnailLink&supportsAllDrives=true`))).map((r) => { try { return JSON.parse(r.getContentText()).thumbnailLink; } catch (e) { return null; } });
  const have = links.map((l, i) => [l, i]).filter(([l]) => l), out = list.map(() => null);
  if (have.length) UrlFetchApp.fetchAll(have.map(([l]) => ask(l.replace(/=s\d+[^=]*$/, `=s${size}`)))).forEach((r, k) => { if (r.getResponseCode() === 200) out[have[k][1]] = Utilities.base64Encode(r.getBlob().getBytes()); });
  return out;
}
