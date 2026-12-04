# Milestone B — The Whole Sky

Status: proposed
Branch: `milestone-b`
Baseline: `e1f8d49`
Date: 2026-12-04

## Objective

Milestone A proved the concept with a real catalogue, real horizon astronomy,
five illustrated constellations and a complete documentation panel. Milestone B
turns it into the full atlas: every IAU constellation, real skyculture figures
where licensing permits, star details that improve over time, generated events
and a release-quality test/deploy pipeline.

The rendering and playback path stays local-first. External services may enrich
content, but the sky must still load and render from static data when those
services are unavailable.

## Scope at a glance

| Track | Outcome | Priority |
| --- | --- | --- |
| B1. Whole-sky atlas | All 88 IAU constellations are selectable, searchable and drawn | Must |
| B2. Skyculture layer | Real Chinese Xingguan figures; licensed names for other cultures | Must |
| B3. Living star data | Cached SIMBAD enrichment keyed by HIP, with local fallback | Should |
| B4. Generated events | Real 2026–2030 event calendar, not a hardcoded list | Should |
| B5. Release hardening | Tests, performance budgets, accessibility and production deploy | Must |

Suggested sequencing: **B1 → B2 → B5a (test harness) → B3 → B4 → B5b (release)**.
B1 and B2 are the visual milestone; B3 and B4 can land behind the same branch.

## Non-goals for this milestone

- Rendering all planets and deep-sky objects. The Sun and Moon may be added as
  event context, but a full solar-system layer belongs in a later milestone.
- Translating the application UI. Multilingual star and constellation names
  remain content, not chrome.
- User accounts, saved locations, comments or a database.
- Redistributing data under licenses that are incompatible with this project.
  See the source audit below.
- Vectorising every historical illustration. IAU and Chinese figures use line
  data; other cultures remain names and citations.

## B1 — The whole-sky atlas

### Product behaviour

- The panel opens on a searchable index of all 88 IAU constellations, not only
  the five featured figures.
- A search field filters by English name, Latin name, abbreviation, HIP or
  common alias. Status (`visible`, `below horizon`, `sky too bright`) is shown
  for the current observer and time.
- Selecting any constellation:
  - flies to its real centre and mean catalogue distance;
  - opens the Overview tab with a sourced summary and Commons IAU chart;
  - draws its IAU figure with the existing near-plane and below-horizon logic;
  - keeps the five editorial deep-dives as richer entries.
- The Stars tab works for every constellation using HYG stars.
- The sky draws all 88 figures. Labels use collision culling and zoom priority
  so the default view stays legible; the selected and hovered figures always
  win.
- A "featured" or "editor's pick" group remains at the top of the index for
  Orion, Ursa Major, Cassiopeia, Scorpius and Crux.

### Data and content

The existing `sky.json` already contains 88 IAU records and 8,870 stars. Work is
in the UI and content layers, not a new star catalogue.

- Rename `featured` semantics to `hasNarrative` / `editorial` while preserving
  the five curated entries.
- Add a generated `constellations.json` (or equivalent) for all 88:
  - IAU name, abbreviation, area, RA/Dec centre, best observing months;
  - a short, sourced overview from a build-time Wikipedia snapshot;
  - Commons IAU chart URL plus attribution;
  - aliases and Bayer/Flamsteed highlights.
- Keep hand-written narratives for the five anchor constellations. For the
  remaining 83, do not invent mythology: show a clearly cited Wikipedia extract
  and a `SIMBAD` / `Wikipedia` link.
- Generate best months from right ascension and the selected latitude rather
  than copying a fixed seasonal string.
- Add a data-integrity report: every line HIP must exist, every constellation
  must have a name and abbreviation, and the missing Stellarium HIP 1 reference
  is either resolved from a figure coordinate or explicitly dropped with a
  warning.
- Keep `public/data/sky.json` as the compact core; lazy-load extra content so
  first paint does not grow with 88 narratives.

### Rendering and interaction

- Add a `SkyFigure` abstraction so IAU figures, Chinese asterisms and future
  culture figures share projection, hit-testing, traces and depth travel.
- Render all IAU figures with the existing three-state visibility model.
- Label decluttering:
  - measure label boxes and reject collisions;
  - prioritise selected > hovered > editorial > visible > faint;
  - hide most labels below a zoom threshold, revealing them as the camera
    zooms or the user searches.
- Hover/focus feedback on figures and trace markers; keyboard `Enter` selects.
- Keep the existing mobile panel layout and depth-travel behaviour.

### Acceptance criteria

- Every one of the 88 IAU constellations can be selected from search and from
  the sky/trace, and draws a non-empty figure.
- No missing-HIP warning is silently ignored; the build prints an explicit
  report.
- The "stars charted" counts and brightest star are correct for all 88.
- With all figures enabled, the production build holds 60 fps on a 1440×900
  desktop run and at least 30 fps on the mobile profile used in Milestone A.
- Event, star drill-down and culture switching still work with no runtime
  errors.

## B2 — Skyculture layer

The current culture selector changes names only. Milestone B adds one fully
licensed figure layer and keeps the rest honest.

### Source audit

| Culture | Stellarium pack | License | Milestone B treatment |
| --- | --- | --- | --- |
| IAU (Western) | `modern_iau` | CC BY-SA 4.0 | Full 88 figures and names |
| Chinese | `chinese` | CC BY-SA 4.0 | Real Xingguan figures and Chinese star names |
| Greek | `greek_almagest` | CC BY-ND 4.0 | Names and citations only; no transformed line data |
| Arabic | `arabic_al-sufi` | CC BY-ND 4.0 | Names and citations only |
| Inuit | `inuit` | GPL-2.0 | Names and citations only |
| Javanese / Nusantara | No Stellarium pack | Curated public sources | Names only until a researched figure source exists |

Important: there is no Javanese skyculture pack in Stellarium. Javanese figures
cannot be delivered by importing another existing pack; they need a documented
source and a separate review. The plan should not promise them in B2.

### Implementation

- Add a build step for `chinese/index.json`:
  - extract Xingguan names, line HIP lists and descriptions;
  - map HIPs through the existing HYG index;
  - split star names by HIP into a Chinese name lookup;
  - write `public/data/cultures/chinese.json` and a license/attribution record.
- Introduce a `CultureFigure` type distinct from the 88 IAU areas. Chinese
  Xingguans are asterisms, not constellation areas; they must not be forced
  into `Constellation`.
- When Chinese is selected:
  - draw Xingguan figures at a restrained default opacity;
  - label only the selected/hovered ones until zoomed;
  - show a Chinese skyculture index in the panel;
  - keep the IAU area available as a secondary boundary/reference layer.
- For Greek, Arabic, Inuit and Javanese:
  - retain the curated name table for the featured figures;
  - add citations for each name;
  - label the panel "names and references only" rather than implying figures.
- Add `public/data/licenses.json` with source, URL, license and attribution for
  every shipped dataset. Link it from the panel and README.

### Acceptance criteria

- Selecting Chinese changes both names and figures, not just labels.
- At least the Orion region, the Great Bear region and the 28 mansions/selected
  Xingguans render with correct HIPs.
- Switching back to IAU restores the 88-area figure layer without duplication.
- Greek, Arabic, Inuit and Javanese still show names and citations, with no
  incompatible line data in the repository.
- The panel and README state exactly which cultures have native figures.

## B3 — Living star data

### Goal

Keep HYG as the rendering source of truth and enrich the star detail view from
SIMBAD on demand, keyed by HIP, with durable caching and an offline fallback.

### API design

- Add `GET /api/stars/[hip]` as a Next.js route handler (Node runtime on Vercel).
- Validate the HIP as a positive integer; reject unknown/invalid IDs.
- Query SIMBAD through the Harvard mirror
  (`https://simbad.cfa.harvard.edu/simbad/`) with a short timeout and a
  descriptive User-Agent. Use TAP or the identifier endpoint, whichever proves
  stable in the spike.
- Normalise the response to a small internal shape:
  - SIMBAD main ID, object type, spectral type;
  - V magnitude, parallax, proper motion, radial velocity when present;
  - identifiers (HD, HR, GJ, WDS) and alias list;
  - bibliography count and source URL;
  - `fetchedAt` timestamp.
- Cache policy:
  - `Cache-Control: public, s-maxage=2592000, stale-while-revalidate=604800`;
  - Next.js fetch cache / `unstable_cache` with a 30-day revalidate window;
  - an in-memory LRU for repeat requests on the same function instance;
  - a checked-in `public/data/star-notes.json` fallback snapshot for the
    brightest/figure stars so the panel never becomes blank.
- Client behaviour:
  - render HYG data immediately;
  - show a skeleton for enrichment, then hydrate;
  - cache responses in `localStorage` under a versioned key;
  - on failure, show the existing HYG fields and a "SIMBAD unavailable" note;
  - never block the sky render or selection on the network.
- Add a build/data refresh script that regenerates the fallback snapshot in
  batches with polite delays.

### Acceptance criteria

- Opening Rigel, Betelgeuse and at least one faint figure star shows visible
  enrichment and a working SIMBAD source link.
- Blocking the route or taking SIMBAD offline does not throw, and the panel
  still shows the HYG record.
- A second request for the same HIP is served from the CDN or local cache; no
  unbounded fan-out to SIMBAD.
- No API keys or secrets are required for deployment.

## B4 — Generated events and luminaries

### Event engine

Replace `src/content/events.ts` with a deterministic generator built on
Astronomy Engine. Write `public/data/events.json` for 2026–2030 at build time,
then keep the existing strip and prev/next controls.

Event types:

- equinoxes and solstices (`SearchSunLongitude`);
- new/full/quarter moons (`SearchMoonPhase`);
- lunar and solar eclipses (`SearchLunarEclipse`,
  `SearchGlobalSolarEclipse`/local eclipse search);
- meteor-shower peaks from a curated IMO list;
- opposition/conjunction highlights only if they can be validated against
  Astronomy Engine without a hand-maintained list.

The events file must include a stable ID, UTC instant, type, title, short
description, source/algorithm and optional sky target. The UI groups events by
year/type and keeps the current "jump to event" behaviour.

### Luminaries (recommended stretch inside B4)

- Draw the Sun and Moon as small labelled markers with altitude/azimuth,
  twilight-appropriate brightness and lunar phase.
- Use the existing limiting-magnitude model so daylight still hides stars.
- Use the markers to make solar/lunar eclipse events meaningful.
- Keep planets out of scope until the next milestone.

If the luminaries stretch does not fit, the event strip still ships; eclipses
are date jumps with a clear explanatory note rather than a visual claim.

### Acceptance criteria

- The event strip contains generated events through 2030 and no hardcoded
  `2026` event array.
- Event timestamps match a published reference for a fixture set (at least one
  solstice, one full moon and one eclipse).
- Previous/next/playback and the date jump remain keyboard accessible.
- Events are filtered correctly when the observer changes location.

## B5 — Release hardening

### Testing

- Unit tests for astronomy conversions, formatting and event generation.
- A data-validation script run in CI:
  - every constellation has a figure and metadata;
  - every culture figure HIP resolves;
  - no duplicate IDs;
  - generated event counts and date ranges are sane.
- Playwright end-to-end tests at 1440×900 and 390×844:
  - load and select an IAU constellation;
  - search all 88 by name/abbreviation;
  - switch to Chinese and back;
  - open a star and wait for enrichment;
  - step through events and playback;
  - open/close the panel with keyboard.
- Visual snapshots for five anchor constellations plus three non-featured
  constellations in ground and depth modes.

### Performance and accessibility

- Budgets:
  - first-load JS ≤ 175 kB gzip;
  - core `sky.json` ≤ 750 kB uncompressed;
  - Chinese layer lazy-loaded and ≤ 250 kB;
  - interaction remains responsive while enrichment loads.
- Verify focus order, tab semantics, `aria-live` updates, contrast and reduced
  motion.
- Add `prefers-reduced-motion` handling for camera flights and playback.
- Add a skip link and confirm the canvas has a useful accessible summary.

### Deployment

- Keep Vercel as the target. Main remains a preview/production branch.
- Add a short release checklist: `typecheck`, unit tests, data validation,
  production build, Playwright smoke, preview review, merge, tag `v0.2.0`.
- Run `npm audit` and resolve the current PostCSS advisories, either by a
  compatible Next patch or the Next 16 upgrade on a preview branch. Do not ship
  a release with known high-severity advisories.
- Add `docs/DATA.md` describing rebuild steps and source licenses.
- Update the README roadmap and remove "later addition" promises that are now
  either delivered or explicitly deferred.

## Data contracts sketch

```ts
// The 88 official areas.
interface Constellation {
  iau: string;
  name: string;
  abbr: string;
  areaSqDeg: number;
  centerRa: number;
  centerDec: number;
  lines: number[][];
  starHips: number[];
  editorial: boolean;
}

// Chinese Xingguan and future non-IAU figures.
interface CultureFigure {
  id: string;              // e.g. "chinese:shen"
  culture: "chinese" | ...;
  name: string;
  nativeName?: string;
  lines: number[][];
  starHips: number[];
  descriptionSource?: string;
  license: string;
}

interface StarEnrichment {
  hip: number;
  simbadId: string;
  objectType?: string;
  spectralType?: string;
  magnitude?: number;
  parallaxMas?: number;
  identifiers: Record<string, string>;
  aliases: string[];
  bibliographyCount?: number;
  sourceUrl: string;
  fetchedAt: string;
}
```

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| 88 labels create an unreadable sky | Collision culling, zoom thresholds, search-first navigation |
| Wikipedia extracts become stale or unavailable | Check in a snapshot; keep source URLs and fetch timestamps |
| SIMBAD is slow or rate-limited | 30-day CDN cache, client cache, timeout, local fallback snapshot |
| Culture data license mix-ups | `licenses.json`, explicit per-culture audit, no ND/GPL line data |
| Chinese asterisms do not fit the IAU model | Separate `CultureFigure` model and rendering path |
| Event generator disagreements | Fixture tests against published almanac data; explain method in UI |
| Larger bundle slows first paint | Lazy culture/content chunks, core snapshot budget and CI checks |
| Mobile panel becomes dense | Keep existing breakpoints, search-first list, virtualised long lists if needed |

## Decisions to confirm before implementation

1. Should the 83 non-editorial overviews use checked-in Wikipedia extracts, or
   remain minimal placeholders until hand-curated? Recommendation: checked-in
   extracts with visible CC BY-SA attribution.
2. Is the Chinese Xingguan layer in scope for B2, or should B2 be names-only and
   the real figures move to C? Recommendation: include Chinese, defer all other
   culture figures.
3. Do we add Sun/Moon markers with the event engine, or ship events as date
   jumps first? Recommendation: include Sun/Moon markers if B4 stays within
   schedule; planets remain deferred.
4. Do we want shareable URL state (`?con=Ori&t=...&lat=...`) in this milestone?
   Recommendation: include it in B5 because it is cheap and valuable for a
   public atlas.
5. Should the star-enrichment route be a Vercel function, or should we ship a
   larger static SIMBAD snapshot with no runtime calls? Recommendation: route
   plus static fallback, as described above.

## Definition of done

Milestone B is done when a first-time visitor can search and explore all 88 IAU
constellations, switch to a real Chinese skyculture layer, inspect enriched star
records that degrade gracefully offline, browse generated events through 2030,
and use the atlas with keyboard and screen-reader support on desktop and mobile.
`npm run build`, data validation and the Playwright smoke suite pass in CI, and
the Vercel production deployment is live.
