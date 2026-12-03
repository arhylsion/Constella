"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  CONTENT,
  CULTURES,
  IAU_JOURNAL,
  STAR_NOTES,
  type ConstellationContent,
} from "@/content/constellations";
import type { Star } from "@/data/types";
import { formatDesignation } from "@/sky/format";
import { skyEngine } from "@/sky/engine";
import { useSkyStore } from "@/state/sky";
import { useEngineSnapshot } from "./Hud";

const FEATURED = ["Ori", "UMa", "Cas", "Sco", "Cru"];

function starName(star: Star): string {
  return star.proper || formatDesignation(star.bf) || `HIP ${star.hip}`;
}

function starNote(star: Star, constellation: string): string {
  const known = star.proper ? STAR_NOTES[star.proper] : undefined;
  if (known) return known;
  const type = star.spect ? `spectral type ${star.spect}` : "an unnamed star";
  return `${starName(star)} is a magnitude ${star.mag.toFixed(2)} star of ${
    constellation
  }, catalogued as ${type} at about ${Math.round(star.dist).toLocaleString(
    "en-US",
  )} light-years. This entry comes from the HYG catalogue; richer notes are being added as the archive is curated.`;
}

function Figure({
  content,
  name,
  category,
  onFail,
}: {
  content: ConstellationContent;
  name: string;
  category: string;
  onFail: () => void;
}) {
  return (
    <>
      <div className="img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={content.image}
          alt={`IAU chart of ${name}`}
          loading="lazy"
          onError={onFail}
        />
      </div>
      <div className="cap">
        IAU chart ·{" "}
        <a
          href={`https://commons.wikimedia.org/wiki/Category:${category}`}
          target="_blank"
          rel="noreferrer"
        >
          Wikimedia Commons
        </a>
      </div>
    </>
  );
}

function StarLink({
  hip,
  iau,
  children,
}: {
  hip: number;
  iau: string;
  children: ReactNode;
}) {
  return (
    <button
      className="starlink"
      onClick={(event) => {
        event.stopPropagation();
        skyEngine.fly(iau, hip);
      }}
      title="Fly to this star"
    >
      {children}
    </button>
  );
}

function PanelBody() {
  const ready = useSkyStore((s) => s.ready);
  const selected = useSkyStore((s) => s.selected);
  const selectedStar = useSkyStore((s) => s.selectedStar);
  const tab = useSkyStore((s) => s.tab);
  const culture = useSkyStore((s) => s.culture);
  const setCulture = useSkyStore((s) => s.setCulture);
  const setTab = useSkyStore((s) => s.setTab);
  const setOpen = useSkyStore((s) => s.setOpen);
  const lat = useSkyStore((s) => s.lat);
  const lon = useSkyStore((s) => s.lon);
  const setLocation = useSkyStore((s) => s.setLocation);
  const setPlaying = useSkyStore((s) => s.setPlaying);
  const magLimit = useSkyStore((s) => s.magLimit);
  const setMagLimit = useSkyStore((s) => s.setMagLimit);
  const snap = useEngineSnapshot();
  const [imageFailed, setImageFailed] = useState(false);
  const [nowTick, setNowTick] = useState(0);

  useEffect(() => {
    setImageFailed(false);
  }, [selected]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick((v) => v + 1), 15000);
    return () => window.clearInterval(id);
  }, []);

  const data = ready ? skyEngine.getData() : null;
  const constellation = selected ? data?.constellationByIau.get(selected) : null;
  const content = selected ? CONTENT[selected] : null;
  const name = constellation
    ? culture === "iau"
      ? constellation.name
      : content?.names[culture] ?? constellation.name
    : "";

  const statusFor = (iau: string) => {
    void snap.time;
    void nowTick;
    return skyEngine.statusFor(iau, snap.time);
  };

  const jump = (
    <>
      <h3>Constellations</h3>
      {FEATURED.map((iau) => {
        const c = data?.constellationByIau.get(iau);
        const x = CONTENT[iau];
        if (!c || !x) return null;
        const label = culture === "iau" ? c.name : x.names[culture];
        return (
          <button
            key={iau}
            className="opt"
            aria-pressed={selected === iau}
            onClick={() => skyEngine.fly(iau)}
          >
            <span>{label}</span>
            <span>{statusFor(iau)}</span>
          </button>
        );
      })}
    </>
  );

  const need = (message: string) => (
    <>
      <div className="img">CONSTELLA</div>
      <h2>Select a constellation</h2>
      <p className="k">{message}</p>
      {jump}
    </>
  );

  if (!ready || !data) {
    return (
      <>
        <div className="img">CONSTELLA</div>
        <h2>Loading the sky</h2>
        <p className="k">Star catalogue and constellation figures are on their way.</p>
      </>
    );
  }

  if (tab === "obs") {
    const time = snap.time;
    const date = new Date(time);
    const minute = date.toISOString().slice(0, 16);
    return (
      <>
        <h2>Observe</h2>
        <p className="k">Location and time for the sky above.</p>
        <p className="current num">
          {date.toISOString().slice(0, 10)} · {date.toISOString().slice(11, 19)} UTC
        </p>
        <label>
          Latitude °
          <input
            type="number"
            step=".01"
            min={-90}
            max={90}
            value={lat}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isFinite(value)) setLocation(value, lon);
            }}
          />
        </label>
        <label>
          Longitude °
          <input
            type="number"
            step=".01"
            min={-180}
            max={180}
            value={lon}
            onChange={(event) => {
              const value = Number(event.target.value);
              if (Number.isFinite(value)) setLocation(lat, value);
            }}
          />
        </label>
        <label>
          Date (UTC)
          <input
            type="datetime-local"
            key={minute}
            defaultValue={minute}
            onChange={(event) => {
              const value = event.target.value;
              if (value) skyEngine.setTime(Date.parse(`${value}:00Z`));
            }}
          />
        </label>
        <button
          className="btn"
          id="now"
          onClick={() => {
            skyEngine.setTime(Date.now());
            setPlaying(false);
          }}
        >
          Set to now
        </button>

        <h3>Stars</h3>
        <p className="k">Limit how faint a star can be before it is drawn.</p>
        <div className="presets" role="group" aria-label="Limiting magnitude">
          {[5.5, 6, 6.5].map((value) => (
            <button
              key={value}
              className="preset"
              aria-pressed={magLimit === value}
              onClick={() => setMagLimit(value)}
            >
              {value.toFixed(1)}
            </button>
          ))}
        </div>
        <p className="k">
          {data.stars
            .filter((star) => star.mag <= magLimit)
            .length.toLocaleString("en-US")}{" "}
          stars drawn at magnitude {magLimit.toFixed(1)}.
        </p>

        <h3>Quick locations</h3>
        <div className="presets">
          {[
            ["Jakarta", -6.2, 106.8],
            ["London", 51.5074, -0.1278],
            ["New York", 40.7128, -74.006],
            ["Sydney", -33.8688, 151.2093],
            ["Nairobi", -1.2921, 36.8219],
          ].map(([label, la, lo]) => (
            <button
              key={label}
              className="preset"
              onClick={() => setLocation(la as number, lo as number)}
            >
              {label}
            </button>
          ))}
        </div>

        <h3>Notes</h3>
        <p>
          Times are UTC. The ground and the constellation statuses use the
          observer coordinates above; the star depth view is independent of the
          horizon.
        </p>
        <p className="k">
          Sky position computed with Astronomy Engine from J2000 catalogue
          coordinates. Default observer: Jakarta.
        </p>
      </>
    );
  }

  if (tab === "cul") {
    return (
      <>
        <h2>Skyculture</h2>
        <p className="k">Same stars, different traditions.</p>
        {CULTURES.map((item) => (
          <button
            key={item.id}
            className="opt"
            aria-pressed={culture === item.id}
            onClick={() => setCulture(item.id)}
          >
            <span>{item.label}</span>
          </button>
        ))}

        {constellation && content ? (
          <>
            <h3>Names of {constellation.name}</h3>
            <table>
              <tbody>
                {CULTURES.map((item) => (
                  <tr key={item.id}>
                    <th>{item.label}</th>
                    <td>{content.names[item.id]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <p className="k" style={{ marginTop: 12 }}>
            Select a constellation to compare its names across cultures.
          </p>
        )}

        <h3>About this layer</h3>
        <p>
          Constellation names in this release are curated from public sources.
          The IAU figures and English names follow Stellarium’s{" "}
          <a
            href="https://github.com/Stellarium/stellarium/tree/master/skycultures"
            target="_blank"
            rel="noreferrer"
          >
            skycultures
          </a>{" "}
          project. Chinese, Javanese, Arabic and Inuit traditions are shown as
          names only; their own line figures are planned.
        </p>
        <p className="k">
          Source data: Stellarium modern_iau (CC BY-SA 4.0) and HYG 4.4 (CC
          BY-SA 4.0).
        </p>
      </>
    );
  }

  if (!constellation || !content) {
    const message =
      tab === "stars"
        ? "Select a constellation to see its stars."
        : tab === "jr"
          ? "Select a constellation to read its journal."
          : tab === "ac"
            ? "Select a constellation to see its catalogue data."
            : tab === "fun"
              ? "Select a constellation to see fun facts."
              : "Click a constellation, a dotted trace marker, or pick one below. Objects that are not visible from the ground need a long scroll-in to reveal.";
    return need(message);
  }

  const stars = constellation.stars
    .map((hip) => data.starByHip.get(hip))
    .filter((star): star is Star => Boolean(star))
    .sort((a, b) => a.mag - b.mag);
  const star =
    selectedStar != null ? data.starByHip.get(selectedStar) ?? null : null;
  const abbr = content.abbr;

  if (tab === "stars") {
    if (star) {
      return (
        <>
          <div className="img">{starName(star)[0]?.toUpperCase() ?? "STAR"}</div>
          <h2>{starName(star)}</h2>
          <div className="k">
            {formatDesignation(star.bf) || `HIP ${star.hip}`} · star in {name}
          </div>
          <h3>Overview</h3>
          <p>{starNote(star, name)}</p>
          <h3>Properties</h3>
          <table className="num">
            <tbody>
              <tr>
                <th>Magnitude</th>
                <td>{star.mag.toFixed(2)}</td>
              </tr>
              <tr>
                <th>Spectral type</th>
                <td>{star.spect || "—"}</td>
              </tr>
              <tr>
                <th>Distance</th>
                <td>{Math.round(star.dist).toLocaleString("en-US")} ly</td>
              </tr>
              <tr>
                <th>RA / Dec</th>
                <td>
                  {star.ra.toFixed(3)}h / {star.dec >= 0 ? "+" : ""}
                  {star.dec.toFixed(2)}°
                </td>
              </tr>
              <tr>
                <th>HIP</th>
                <td>{star.hip}</td>
              </tr>
              <tr>
                <th>Constellation</th>
                <td>{star.con || abbr}</td>
              </tr>
            </tbody>
          </table>
          <p className="links">
            <a
              href={`https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=HIP%20${star.hip}`}
              target="_blank"
              rel="noreferrer"
            >
              SIMBAD record
            </a>
            {star.proper ? (
              <>
                {" · "}
                <a
                  href={`https://en.wikipedia.org/wiki/${encodeURIComponent(
                    star.proper.replace(/ /g, "_"),
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Wikipedia
                </a>
              </>
            ) : null}
          </p>
          <button
            className="btn"
            id="back"
            onClick={() => {
              useSkyStore.getState().select(constellation.iau, null);
              skyEngine.focus(constellation.iau);
            }}
          >
            Back to {name}
          </button>
        </>
      );
    }

    return (
      <>
        <h2>Stars</h2>
        <p className="k">Children of {name}. Select one to inspect it.</p>
        <table className="num stars">
          <thead>
            <tr>
              <th>Star</th>
              <th>Mag</th>
              <th>Type</th>
              <th>Dist.</th>
            </tr>
          </thead>
          <tbody>
            {stars.map((item) => (
              <tr
                key={item.hip}
                data-i
                tabIndex={0}
                onClick={() => skyEngine.fly(constellation.iau, item.hip)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    skyEngine.fly(constellation.iau, item.hip);
                  }
                }}
              >
                <td>
                  <StarLink hip={item.hip} iau={constellation.iau}>
                    {starName(item)}
                  </StarLink>
                </td>
                <td>{item.mag.toFixed(2)}</td>
                <td>{item.spect || "—"}</td>
                <td>{Math.round(item.dist).toLocaleString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="k" style={{ marginTop: 10 }}>
          Distances in light-years, from HYG 4.4. Stars plotted by default are
          limited to magnitude 6.0; adjust the limit in Observe.
        </p>
      </>
    );
  }

  if (tab === "ov") {
    const brightest = stars[0];
    return (
      <>
        {imageFailed ? (
          <div className="img">CONSTELLA</div>
        ) : (
          <Figure
            key={selected}
            content={content}
            name={constellation.name}
            category={constellation.name.replace(/ /g, "_")}
            onFail={() => setImageFailed(true)}
          />
        )}
        <h2>{name}</h2>
        <div className="k">
          {constellation.name} · {abbr}
        </div>
        <h3>Overview</h3>
        <p>{content.myth}</p>
        <h3>At a glance</h3>
        <table className="num">
          <tbody>
            <tr>
              <th>Best months</th>
              <td>{content.months}</td>
            </tr>
            <tr>
              <th>Right now</th>
              <td>{statusFor(constellation.iau)}</td>
            </tr>
            <tr>
              <th>Stars charted</th>
              <td>{stars.length}</td>
            </tr>
            <tr>
              <th>Brightest star</th>
              <td>{brightest ? starName(brightest) : "—"}</td>
            </tr>
          </tbody>
        </table>
        <h3>References</h3>
        <p className="links">
          <a
            href={`https://en.wikipedia.org/wiki/${encodeURIComponent(
              constellation.name.replace(/ /g, "_"),
            )}`}
            target="_blank"
            rel="noreferrer"
          >
            Wikipedia
          </a>{" "}
          · <button className="textlink" onClick={() => setTab("ac")}>Catalogue data</button>{" "}
          · <button className="textlink" onClick={() => setTab("cul")}>Skyculture</button>
        </p>
        {jump}
      </>
    );
  }

  if (tab === "jr") {
    return (
      <>
        <h2>Journal</h2>
        <p className="k">Footnotes on {name}</p>
        <table>
          <tbody>
            {content.journal.concat([IAU_JOURNAL]).map(([year, entry]) => (
              <tr key={`${year}-${entry}`}>
                <td style={{ color: "var(--ink2)", width: 92, verticalAlign: "top" }}>
                  {year}
                </td>
                <td>{entry}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="k" style={{ marginTop: 12 }}>
          Entries are condensed from standard reference works and Wikipedia;
          the chronology is being extended with primary-source citations.
        </p>
      </>
    );
  }

  if (tab === "ac") {
    return (
      <>
        <h2>Academic</h2>
        <p className="k">Numeration and catalogue data for {name}</p>
        <h3>Numeration</h3>
        <table className="num">
          <tbody>
            <tr>
              <th>Abbreviation</th>
              <td>{abbr}</td>
            </tr>
            <tr>
              <th>Area</th>
              <td>{content.area}</td>
            </tr>
            <tr>
              <th>Stars charted</th>
              <td>{stars.length}</td>
            </tr>
            <tr>
              <th>IAU</th>
              <td>88 modern constellations (1922)</td>
            </tr>
          </tbody>
        </table>

        <h3>Designations</h3>
        <table className="num">
          <tbody>
            {stars.map((item) => (
              <tr key={item.hip}>
                <td>
                  <StarLink hip={item.hip} iau={constellation.iau}>
                    {starName(item)}
                  </StarLink>
                </td>
                <td>{formatDesignation(item.bf) || `HIP ${item.hip}`}</td>
                <td>
                  {item.ra.toFixed(2)}h {item.dec >= 0 ? "+" : ""}
                  {item.dec.toFixed(1)}°
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3>Catalogued objects</h3>
        <ul>
          {content.dso.map((dso) => (
            <li key={dso}>{dso}</li>
          ))}
        </ul>

        <h3>Data and citations</h3>
        <ul className="refs">
          <li>
            <a
              href="https://github.com/astronexus/HYG-Database"
              target="_blank"
              rel="noreferrer"
            >
              HYG stellar catalogue, version 4.4
            </a>{" "}
            (CC BY-SA 4.0). Positions, magnitudes, spectral types and
            distances.
          </li>
          <li>
            <a
              href="https://github.com/Stellarium/stellarium/tree/master/skycultures/modern_iau"
              target="_blank"
              rel="noreferrer"
            >
              Stellarium modern_iau skyculture
            </a>{" "}
            (CC BY-SA 4.0). IAU constellation figures and boundaries.
          </li>
          <li>
            <a
              href={`https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=${encodeURIComponent(
                constellation.name,
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              SIMBAD
            </a>{" "}
            for object identification and bibliography.
          </li>
          <li>
            <a
              href="https://www.iau.org/public/themes/constellations/"
              target="_blank"
              rel="noreferrer"
            >
              International Astronomical Union
            </a>{" "}
            constellation inventory and abbreviations.
          </li>
        </ul>
      </>
    );
  }

  if (tab === "fun") {
    return (
      <>
        <h2>Fun facts</h2>
        <p className="k">{name}</p>
        <ul>
          {content.fun.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <h3>FYI</h3>
        <ul>
          {content.fyi.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      </>
    );
  }

  return need("Select a constellation to continue.");
}

export function Panel() {
  const open = useSkyStore((s) => s.open);
  const setOpen = useSkyStore((s) => s.setOpen);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  return (
    <aside className="hud" id="panel" aria-live="polite" aria-hidden={!open}>
      <PanelBody />
    </aside>
  );
}
