// The "Photo albums" tab in /admin. Albums live in the studio's own Google account, not in Sanity,
// because anything uploaded to Sanity can be opened by whoever has its address.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useClient, useColorSchemeValue } from 'sanity';
import { SANITY_API_VERSION } from '../lib/config.js';
import { finderLink } from '../lib/finder-link.js';
import { connect, day } from '../scripts/finder.js';
import { add, scan } from './scan.js';

const KEY = 'finder-key';
const saved = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
const inDays = (n) => { const d = new Date(Date.now() + n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export default function AlbumsTool() {
  const client = useClient({ apiVersion: SANITY_API_VERSION }), dark = useColorSchemeValue() === 'dark';
  const [data, setData] = useState(null);
  useEffect(() => {
    client.fetch('{"url": *[_id == "siteContent"][0].finderUrl, "stories": *[_type == "story" && defined(slug.current)] | order(title asc) {title, "slug": slug.current}}')
      .then((d) => setData({ url: finderLink(d.url), stories: d.stories.filter((s, i, a) => a.findIndex((x) => x.slug === s.slug) === i) }), (e) => setData({ error: e.message }));
  }, [client]);
  if (!data) return <p style={{ padding: 32 }}>Opening…</p>;
  if (data.error) return <p style={{ padding: 32 }}>{data.error}</p>;
  return <Albums {...data} dark={dark} />;
}

export function Albums({ url, stories, dark }) {
  const [key, setKey] = useState(saved), [albums, setAlbums] = useState(null), [likesOn, setLikesOn] = useState(true), [note, setNote] = useState(''), [part, setPart] = useState(null), [busy, setBusy] = useState(false);
  const running = useRef(false);
  const ask = useCallback((what, body) => connect(url)(what, { ...body, key }), [url, key]);
  const refresh = useCallback(async () => { const d = await ask('albums'); setAlbums(d.albums); setLikesOn(d.likesOn); }, [ask]);
  useEffect(() => { if (url && key) refresh().catch((e) => setNote(e.message)); }, [url, key, refresh]);
  useEffect(() => { const stay = (e) => running.current && e.preventDefault(); window.addEventListener('beforeunload', stay); return () => window.removeEventListener('beforeunload', stay); }, []);

  async function job(run) {
    if (running.current) return; running.current = true; setBusy(true); setNote('');
    try { const said = await run(); setNote(said || ''); } catch (e) { setNote(e.message); }
    await refresh().catch(() => {}); setPart(null); running.current = false; setBusy(false);
  }
  const page = (inside) => <div className={`albums${dark ? ' albums--dark' : ''}`}><style>{css}</style><h1>Photo albums</h1>{inside}</div>;

  if (!url) return page(<p>First connect Google: open <b>Website text → Photo finder</b>, paste the link ending in /exec and press Publish. Then come back here.</p>);
  if (!key || !albums) return page(<>
    <p>{key && !note ? 'Opening…' : 'Paste your private setup link from the Google script. You only do this once on each computer.'}</p>
    {(!key || note) && <form onSubmit={(e) => { e.preventDefault(); const k = e.target.link.value.trim().split('#').pop(); try { localStorage.setItem(KEY, k); } catch {} setNote(''); setKey(k); }}><label>Private setup link<input name="link" type="password" autoComplete="off" required /></label><button>Connect</button></form>}
    <p role="status">{note}</p>
  </>);

  return page(<>
    <p>Each wedding gets its own private link. Family members scan their face and see only the photos they’re in.</p>
    <label className="tick switch"><input type="checkbox" role="switch" checked={likesOn} disabled={busy} onChange={(e) => { const on = e.target.checked; setLikesOn(on); job(async () => { await ask('setLikes', { on }); return on ? 'Likes are on for every album.' : 'Likes are hidden on every album. The counts are kept.'; }); }} /> Guests can like photos</label>
    <form onSubmit={(e) => {
      e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
      job(async () => {
        const { id, open } = await ask('create', { name: v.couple, folder: v.folder, until: v.until, story: v.story });
        f.reset(); await refresh();
        const said = v.folder ? await scan(ask, id, setNote, setPart) : 'Album made. Now add its photos below.';
        return open ? `${said} One warning: that Drive folder is open to anyone with its link. Set it to Restricted in Drive.` : said;
      });
    }}>
      <h2>New album</h2>
      <label>Couple<input name="couple" required maxLength={80} placeholder="Arwa & Murtaza" /></label>
      <label>Closes after<input name="until" type="date" required defaultValue={inDays(30)} /></label>
      <label>Their page on the website (optional)<Stories stories={stories} /></label>
      <label>Photos already in Google Drive? Paste the folder link (optional)<input name="folder" placeholder="https://drive.google.com/drive/folders/…" /></label>
      <label className="tick"><input type="checkbox" required /> The couple agreed to guests finding themselves by face scan.</label>
      <button disabled={busy}>Make album</button>
    </form>
    <div className="now" role="status">{note}{part != null && <i><b style={{ width: `${part * 100}%` }} /></i>}</div>
    {albums.map((a) => <Album key={a.id} a={a} {...{ ask, job, busy, stories, likesOn, setNote, setPart }} />)}
    {!albums.length && <p>No albums yet.</p>}
  </>);
}

const Stories = ({ stories, value }) => <select name="story" defaultValue={value || ''}><option value="">All weddings</option>{stories.map((s) => <option key={s.slug} value={s.slug}>{s.title}</option>)}</select>;

function Album({ a, ask, job, busy, stories, likesOn, setNote, setPart }) {
  const [copied, setCopied] = useState(false), [sure, setSure] = useState(false), [over, setOver] = useState(false);
  const link = `${location.origin}/find#${a.id}`, waiting = a.photos - a.scanned;
  const drop = (list) => { const files = [...list].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type)); if (files.length) job(() => add(ask, a.id, files, setNote, setPart)); else setNote('Those aren’t photos I can add. Use JPEG, PNG or WebP.'); };
  return (
    <section>
      <h2>{a.name}</h2>
      <p>{a.scanned} photos ready{waiting > 0 && `, ${waiting} still to scan`}{likesOn && ` · ${a.likes} ${a.likes === 1 ? 'like' : 'likes'}`} · {a.ended ? 'Closed' : 'Open until'} {day(a.until)}</p>
      <label className={`drop${over ? ' drop--over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) drop(e.dataTransfer.files); }}>
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={(e) => { drop(e.target.files); e.target.value = ''; }} />
        <span>Drop photos here, or press to choose them</span>
      </label>
      <div className="row">
        <code>{link}</code>
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setNote('Select the link above to copy it.'); } }}>{copied ? 'Copied' : 'Copy family link'}</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${a.name}: find the photos you’re in here. Open until ${day(a.until)}.\n${link}`)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>
        <a href={a.folder} target="_blank" rel="noreferrer">Open in Drive</a>
        <button type="button" disabled={busy} onClick={() => job(() => scan(ask, a.id, setNote, setPart))}>Scan new photos</button>
      </div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); job(async () => { await ask('edit', { album: a.id, until: v.until, story: v.story }); return `${a.name} is updated.`; }); }}>
        <label>Closes after<input name="until" type="date" required defaultValue={a.until} /></label>
        <label>Points to<Stories stories={stories} value={a.story} /></label>
        <button disabled={busy}>Save</button>
        <button type="button" disabled={busy} className="end" onClick={() => (sure ? job(async () => { await ask('end', { album: a.id }); return `${a.name} is closed. Its face codes and likes are deleted, and the photos are still in Drive.`; }) : setSure(true))}>{sure ? 'Press again to close it for good' : 'Close album'}</button>
      </form>
    </section>
  );
}

const css = `
.albums{--line:#0002;--field:#fff;--ink:#1b1716;--soft:#5d5552;--go:#8a3f3b;height:100%;overflow:auto;padding:32px clamp(16px,4vw,48px) 80px;color:var(--ink);font:15px/1.5 system-ui,sans-serif;background:#faf8f6}
.albums--dark{--line:#fff3;--field:#1d1916;--ink:#ece4da;--soft:#b9aea3;--go:#d9a3a0;background:#0c0a09;color-scheme:dark}
.albums *{box-sizing:border-box}.albums>*{max-width:820px}.albums h1{font-size:28px;margin:0 0 8px}.albums h2{font-size:20px;margin:0}.albums p{margin:0 0 4px;color:var(--soft)}
.albums form,.albums section{display:grid;gap:14px;padding:24px 0;border-top:1px solid var(--line);margin-top:20px}
.albums section form{padding:0;border:0;margin:0}
.albums label{display:grid;gap:6px;font-size:14px;color:var(--soft)}
.albums input:not([type=checkbox],[type=file]),.albums select{font:inherit;font-size:16px;min-height:44px;width:100%;padding:8px 12px;color:var(--ink);background:var(--field);border:1px solid var(--line);border-radius:6px}
.albums .tick{display:flex;align-items:center;gap:10px}.albums .tick input{width:20px;height:20px}.albums .switch{padding:16px 0 0;color:var(--ink)}
.albums button,.albums a{font:inherit;font-weight:500;min-height:44px;padding:9px 16px;border-radius:6px;border:1px solid var(--line);background:none;color:var(--ink);cursor:pointer;text-decoration:none;justify-self:start}
.albums>form button{background:var(--go);border-color:var(--go);color:#fff}.albums--dark>form button{color:#0c0a09}
.albums button:disabled{opacity:.45;cursor:default}.albums :focus-visible{outline:2px solid var(--go);outline-offset:2px}
.albums .row{display:flex;flex-wrap:wrap;gap:10px;align-items:end}.albums .row code{width:100%;font-size:13px;overflow-wrap:anywhere}.albums .row label{flex:1 1 180px}
.albums .drop{display:grid;place-items:center;min-height:120px;border:2px dashed var(--line);border-radius:10px;cursor:pointer;text-align:center;padding:16px}.albums .drop--over,.albums .drop:focus-within{border-color:var(--go)}
.albums .drop input{position:absolute;opacity:0;width:1px;height:1px}.albums .end{color:var(--go)}
.albums .now{position:sticky;top:-32px;z-index:2;background:inherit;padding:12px 0;font-weight:500;min-height:24px}.albums .now i{display:block;height:5px;margin-top:8px;background:var(--line);border-radius:3px;overflow:hidden}.albums .now b{display:block;height:100%;background:var(--go)}
`;
