# Constella

Constella is an interactive sky atlas for the browser. It keeps the quiet, handful of demo stars with a real catalogue, real horizon astronomy and experience depth-travelling 3D presentation.

## Run it

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

```bash
npm run typecheck
npm run build
npm start
```

## What is in this milestone

- **Real sky geometry.** 8,870 HYG 4.4 stars (to magnitude 6.5, plus every star
  used by a constellation figure) are transformed from J2000 equatorial
  coordinates into the observer's local horizon with
  [Astronomy Engine](https://github.com/cosinekitty/astronomy). Sidereal time,
  altitude/azimuth, twilight limiting magnitude, attribution lines and a
  twilight halo are computed in the browser.
- **The five prototype constellations.** Orion, Ursa Major, Cassiopeia,
  Scorpius and Crux are fully documented and drawn with IAU figures from
  Stellarium's `modern_iau` skyculture. All 88 IAU constellations are present
  in the data for later releases.
- **The depth signature.** Scroll or pinch to zoom. Past the ground-level view
  the camera moves toward the selected figure's true mean distance, stars are
  projected from their catalogue distances and brightness adjusts with
  apparent distance. The depth ruler remains in metres, kilometres, AU, light
  years and parsecs.
- **A real documentation panel.** Overview, Stars, Journal, Academic, Fun
  facts, Observe and Skyculture tabs; multilingual names; mythology and
  history; best months; Commons IAU charts; constellation statuses for the
  selected place and time.
- **Observer controls.** Latitude, longitude, UTC date/time, quick city
  presets, a "set to now" action and a star limit of 5.5, 6.0 or 6.5.
  The default is 6.0 (5,041 rendered stars); 6.5 reveals the full catalogue.
- **Skyculture layer.** IAU, Greek, Chinese, Javanese / Nusantara, Arabic and
  Inuit names for the five featured figures, with the current culture applied
  to the sky labels and the panel.

## Rebuilding the data

The client only reads local static data:

```bash
npm run data:build
```

This downloads the source files into `raw-data/` if they are not already there
and regenerates `public/data/sky.json`:

- HYG Database v4.4, `hyg_v44.csv.gz` — magnitudes, colours, distances,
  proper names, Bayer/Flamsteed designations, spectral types.
- Stellarium `modern_iau/index.json` — IAU constellation names and line figures.

The builder keeps stars to magnitude 6.5, adds every HIP referenced by a figure,
and writes compact tuple rows for the browser. `raw-data/` is git-ignored; the
generated `public/data/sky.json` is what ships.

## Source map

```
src/app/            Next.js shell, global CSS, icon
src/components/     Canvas host, HUD, documentation panel
src/content/        Curated constellation narratives and events
src/data/           Types and client-side data hydration
src/sky/            Astronomy, colour, projection and depth engine
src/state/          Zustand UI state
scripts/            Reproducible HYG + Stellarium data builder
public/data/        Generated sky snapshot
```

## Attribution and licensing

The source code is released under the MIT License; see [LICENSE](LICENSE).

Sky data and derived catalogue material are distributed under
**CC BY-SA 4.0**:

- [HYG Database v4.4](https://github.com/astronexus/HYG-Database), CC BY-SA 4.0.
- [Stellarium skycultures](https://github.com/Stellarium/stellarium/tree/master/skycultures),
  `modern_iau` (CC BY-SA 4.0).
- IAU charts are served from Wikimedia Commons through `Special:FilePath`; each
  chart is credited in the panel.
- Myth, history and observing notes are condensed from standard reference works,
  Wikipedia and the public-domain tradition. Chinese, Javanese, Arabic and Inuit
  names are curated from public sources and Stellarium skyculture references.

Stellarium's `greek_almagest` and `arabic_al-sufi` packs (CC BY-ND 4.0) and
`inuit` pack (GPL-2.0) are cited as references only; their files are not
redistributed in this repository. This milestone uses IAU line figures for all
six cultures and displays cultural names; culture-specific figures for Chinese
and Javanese are a later addition.

## Limits and next steps

- This milestone renders figures for the five prototype constellations; the
  other 83 IAU figures are in the data but not drawn yet.
- The events strip is a curated 2026–27 list, not a generated ephemeris.
- Star detail links to SIMBAD and Wikipedia. Cached runtime SIMBAD enrichment is
  planned, alongside richer star notes.
- Culture-specific line figures for Chinese and Javanese, and additional
  observational tools, are the next content milestones.
