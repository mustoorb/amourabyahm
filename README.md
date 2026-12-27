# amoura®

Cinematic wedding films & photographs — the studio site.
Astro (static) · Three.js · Sanity CMS · deployed on Netlify.

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
```

With no Sanity project configured the site runs on bundled demo stories (`src/data.js`), so it always builds.

## Routes

| Route | Page |
|---|---|
| `/` | **Home**: spiral opening → scroll-driven Memory Corridor (featured stories) → kind words, stats & venues, collections, how we work, enquiry form. |
| `/story/<slug>` | **Story** — full-bleed hero, meta, masonry of photos + inline films, lightbox, “Next story →”. One static page per wedding. |
| `/archive` | **Archive**: every story. On desktop it's an infinite canvas (drag/scroll, pinch or +/− to zoom). Phones get a two-up grid. Filter by tag (`?tag=Paris` is shareable). |
| `/about` | **About** — studio, people, process, contact. |
| `/admin` | **Sanity Studio** — live once `SANITY_PROJECT_ID` is set; a setup note until then. |
| `/lab` | Hero-gallery concepts (not indexed): corridor tuning panel, scroll-story, memory wall. |

Navigation uses Astro’s `<ClientRouter />` (View Transitions). Clicking a corridor frame or an archive card morphs that image into the story hero (`view-transition-name: hero-<slug>`).

## Hero gallery: Memory Corridor

Chosen from the §6 options: **Corridor on the home page, with the Scroll-Story language used on the story pages.**

You glide forward through frames in warm dark space. Each featured story contributes its cover plus a couple of moments (a photo and its first film). The frame you arrive at snaps sharp and bright; everything else is softly defocused, dimmer and desaturated. Films start playing (muted) when you stop at them.

- **Input:** wheel/trackpad, drag/swipe (with inertia), arrow keys / PageUp/PageDown / Home/End, Enter to open, click/tap any frame. The right-hand ticks jump between stories.
- **Magnetic snap:** a frame is always framed when you let go. One wheel notch or a short swipe commits to the next frame.
- **Newest story:** first featured story, framed front-and-centre on load, with a rose `NEW` badge and a soft pulsing glow.
- **End of the corridor:** a prompt into the Archive.
- **Performance:** textures load in a window around the camera and are freed behind it, so any catalogue size stays light. Three.js is lazy-loaded (~140 KB gzipped) on the home page only.
- **Fallbacks:** without WebGL the page shows a swipeable strip of cover cards. Screen readers and crawlers always get a plain list of links.
- **Feel knobs:** `KNOBS` at the top of `src/scripts/corridor.js` (spacing, sizes, damping, inertia, drag/wheel speed, blur, fog, mobile counts…). Tune them live at `/lab/corridor`.

### Premium pass (§10) — where each item lives

1. Depth focus — frame shader in `corridor.js` (`uFocus`: dim + desaturate by distance from focus).
2. Shared-element open — `Corridor.astro` `openStory()` + `heroName()` in `src/lib/vt.js`.
3. Staggered entrance — `reveal()` in `corridor.js`, fired as the loader lifts.
4. Film grain + vignette — global overlay (`.grain`, `.vignette`); grain tile generated at runtime.
5. Hover craft + custom cursor — frame lift/zoom/glow in the shader; `src/scripts/cursor.js`.
6. Sharper textures — full-size images on desktop, trilinear mipmaps and max anisotropy.
7. Warm grade — the same shader, applied to every frame.
8. Ambient sound — `src/scripts/sound.js`, synthesised with WebAudio (no audio files). Off by default; the `SOUND` toggle turns it on and the choice is remembered.
9. Editorial story pages — `src/pages/story/[slug].astro` (parallax hero, big type, optional muted hero film loop, reveal on scroll, Next story).
10. Magnetic snap — see above.

Motion respects `prefers-reduced-motion` everywhere: there's no inertia, float or parallax, transitions are instant, and film previews don't autoplay.

## Content

`src/lib/content.js` is the one place pages get stories from. It returns:

```js
{
  slug, brand: 'AMOURA', title, tags[], year, featured, created, desc, heroLoop,
  cover, coverSm, coverLqip, coverAspect,
  media: [
    { type: 'image', full, thumb, lqip, aspect, alt },
    { type: 'video', provider: 'vimeo' | 'youtube', id, poster, aspect },
  ],
}
```

Order is newest wedding first (by **wedding date**). Where each story appears:

| Place | Shows |
|---|---|
| **Spiral** (home, top) | Stories ticked **"Show in spiral"**, newest first (up to `SPIRAL_CAP`, 12) |
| **Memory corridor** (home) | The **8 latest** weddings automatically (`CORRIDOR_COUNT`), plus any ticked **"Pin to corridor"**. The newest is always first and gets the **NEW** badge. |
| **Archive** | Every story |

### Sanity schema (`src/schemaTypes/`)

- **story**: title, slug, **wedding date** (required, sets the order), `featured` (“Show in spiral”), `pinned` (“Pin to corridor”), **location**, tags, description, **cover** (required), **gallery** (drag-orderable `photo` + `videoEmbed`), `heroLoop`.
- **location**: place, country and map coordinates. To get the coordinates, right-click the spot in Google Maps, click the numbers to copy them, and paste. The location puts the wedding on the globe and in the counts. A wedding without a location still appears everywhere else.
- **photo**: image (hotspot) + optional alt text.
- **videoEmbed**: provider (vimeo/youtube), video id (a pasted URL works too), optional poster.

**No media lives in the repo.** Photos are served from the Sanity CDN, and films are Vimeo/YouTube embeds.

## Config knobs

| Where | What |
|---|---|
| `src/lib/config.js` | `SANITY_PROJECT_ID`, `SANITY_DATASET`, `AMOURA_CHAT_URL` (every “Let’s Talk”), brand line, clocks. Each can also come from a `PUBLIC_*` env var (see `.env.example`; on Netlify, set them under Site configuration → Environment variables). |
| `src/lib/content.js` | `SPHERE_CAP` — hero story count. |
| `src/scripts/corridor.js` | `KNOBS` — gallery feel. |
| `astro.config.mjs` | `site` (via `SITE_URL`) — canonical/OG/sitemap domain. |

## Going live — checklist

1. **Sanity**
   - Create a free project at sanity.io/manage.
   - Set `SANITY_PROJECT_ID` (or `PUBLIC_SANITY_PROJECT_ID`).
   - Under **API → CORS origins**, add `http://localhost:4321` and the production URL (your `*.netlify.app` address and/or custom domain), with credentials allowed.
   - Add stories at `/admin`.
2. Delete the demo `makeArchive()` filler from `src/data.js` (it's unused once Sanity is on).
3. Replace the About copy and people in `src/data.js` (`studio`). They're placeholders.
4. “Let’s Talk” goes to the enquiry form (`AMOURA_CHAT_URL`, default `/#enquire`).
5. When you buy a **domain**, set it (default is the `netlify.app` address: `SITE_URL` env var in Netlify → Site configuration → Environment variables, or edit `astro.config.mjs`).
6. **Deploy on Netlify:** Add new site → Import from Git → pick `amourabyahm`, branch `main`. `netlify.toml` already sets the build command (`npm run build`), the publish directory (`dist`) and Node 22, so leave those fields as detected. The output is fully static (no adapter or functions). The Studio uses hash routing, so `/admin` is a static page too.
7. Optional: add a Sanity webhook that calls a Netlify build hook (Site configuration → Build & deploy → Build hooks), so CMS edits auto-publish.
8. Add analytics (e.g. Netlify Analytics), then do a final a11y/perf pass.

### Notes on films

- A film preview in the corridor and the optional hero loop use Vimeo `background=1`. The video owner needs a Vimeo Plus plan or higher for that player to render. YouTube embeds always work.
- Film posters: an uploaded poster in Sanity always works. Otherwise the build uses the provider thumbnail (Vimeo via oEmbed, YouTube via `i.ytimg.com`). If a thumbnail host blocks cross-origin use, the corridor draws a titled placeholder frame for that film.

## Home page, top to bottom

1. **Spiral** (`src/components/Spiral.astro`, `src/scripts/vortex.js`): wedding frames rush in along spiral arms and calm behind the headline, with Let's Talk and See the stories. Scrolling flies you in.
2. **Memory Corridor, scroll-driven** (`src/components/CorridorScroll.astro`): the stage is pinned while you scroll, and each scroll step moves the camera one frame. There's one cover plus one moment (its film if it has one) per featured story.
   - **Touch:** native scroll-snap with `scroll-snap-stop`, so one swipe moves one frame.
   - **Mouse/trackpad:** smooth-scrolled (Lenis) with a gentle, direction-aware snap.
   - "Skip the gallery" jumps past it.
3. **Section menu** (Stories · Kind words · Collections · How we work · Enquire): pinned under the header once you're past the corridor, and it highlights where you are.
4. **Kind words** (`Quotes.astro`) → **Where we've been** (`Globe.astro`) → **Collections** (`Packages.astro`) → **How we work** → **Enquiry form** (`Enquire.astro`).
   - **Where we've been** shows live counts (weddings covered · countries · places), worked out from the stories, so they update on every rebuild. Next to them is a dotted 3D globe (`src/scripts/globe.js`) with a pin for every place.
     - Nearby places merge into one numbered pin. Tap it to zoom in, then tap again for a card linking to the weddings there.
     - Soft arcs run from the studio bases (Paris, Dubai; set in `BRAND.bases` in `config.js`).
     - The land dots are generated at build time from Natural Earth data (`src/lib/land.js` → `/globe-land.json`). There's no map image anywhere.
   - Each "Enquire about …" button pre-selects that collection in the form.
   - WhatsApp floats one tap away.

To finish it:
1. **Sample content:** quotes, stats, venues and the three collections are placeholders in `src/data.js` → `sales`. They are hidden (sections, menu links and the form's Collection field) while `sample: true`. Replace them, then set `sample: false` to show them.
2. **WhatsApp:** the number is in `src/lib/config.js` (or override it with `PUBLIC_WHATSAPP_NUMBER`). Sending the enquiry form also opens WhatsApp with the brief filled in; the couple taps send.
3. **Enquiries:** the form uses **Netlify Forms**. In Netlify → Forms, make sure form detection is enabled, then add an email notification so each enquiry reaches your inbox. Submissions only work on the deployed site, not in local dev.

`/lab/corridor` keeps the full-screen corridor with its tuning panel.

## AHM Studios content

The same admin also holds the content for the separate AHM Studios site: reels & results, projects and site settings (`src/schemaTypes/ahm.js`). That site reads it straight from Sanity when a visitor opens the page, so publishing updates it without a deploy. Its address must be listed in Sanity → API → CORS origins (no credentials needed).

**Reel numbers that update themselves:** `scripts/sync-reels.mjs` runs four times a day on GitHub Actions (`.github/workflows/reel-numbers.yml`). It reads each client's public views, likes and comments through Instagram's Business Discovery API and saves them in Sanity. It needs the repository secrets `IG_USER_ID`, `IG_TOKEN` and `SANITY_WRITE_TOKEN`; until they are set it does nothing. Scheduled runs only happen on the repository's **default branch**, and GitHub pauses them after 60 days without a commit (Actions → Reel numbers → Enable).

## Not in this repo

- The Film-Reel Ribbon concept.
- The parked curved-card sphere from the previous build. It wasn't in the repository when this was built.
