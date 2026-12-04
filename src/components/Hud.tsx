"use client";

import { useSyncExternalStore, useEffect, useState } from "react";
import type { Tab } from "@/data/types";
import { EVENTS, nextEventIndex } from "@/content/events";
import { DEPTH_UNITS, formatAltAz, formatDepth, formatNumber } from "@/sky/format";
import { julianDay, siderealTimeHours } from "@/sky/astronomy";
import { skyEngine } from "@/sky/engine";
import { useSkyStore } from "@/state/sky";

function useEngineSnapshot() {
  return useSyncExternalStore(
    skyEngine.subscribe,
    skyEngine.getSnapshot,
    skyEngine.getSnapshot,
  );
}

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

const pad = (n: number) => String(n).padStart(2, "0");

function rulerTicks() {
  return Array.from({ length: 41 }, (_, i) => i);
}

export function DepthHud() {
  const snap = useEngineSnapshot();
  const [unitA, setUnitA] = useState(0);
  const [unitB, setUnitB] = useState(3);
  const count = DEPTH_UNITS.length;
  const ticks = rulerTicks();
  const mark =
    snap.zoom > 1 ? Math.min(100, (Math.log(snap.zoom) / Math.log(14)) * 100) : 0;

  return (
    <>
      <div className="hud" id="depth">
        <div className="row num">
          <span>{formatDepth(snap.distanceLy, unitA)}</span>
          <span>/</span>
          <span>{formatDepth(snap.distanceLy, unitB)}</span>
          <div className="arrows">
            <button
              id="up"
              aria-label="Previous depth unit"
              onClick={() => {
                setUnitA((value) => (value + count - 1) % count);
                setUnitB((value) => (value + count - 1) % count);
              }}
            >
              <svg viewBox="0 0 10 10">
                <path
                  d="M1 7l4-4 4 4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <button
              id="dn"
              aria-label="Next depth unit"
              onClick={() => {
                setUnitA((value) => (value + 1) % count);
                setUnitB((value) => (value + 1) % count);
              }}
            >
              <svg viewBox="0 0 10 10">
                <path
                  d="M1 3l4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
        <div className="sub">from earth</div>
      </div>

      <div id="ruler" className="hud" aria-hidden="true">
        {ticks.map((tick) => (
          <i
            key={tick}
            style={{
              top: `${(tick / (ticks.length - 1)) * 100}%`,
              width: tick % 6 ? 14 : 26,
            }}
          />
        ))}
        <div id="mark" style={{ top: `${mark}%` }} />
      </div>
    </>
  );
}

export function PlaybackHud() {
  const mounted = useMounted();
  const playing = useSkyStore((s) => s.playing);
  const speed = useSkyStore((s) => s.speed);
  const setPlaying = useSkyStore((s) => s.setPlaying);
  const setSpeed = useSkyStore((s) => s.setSpeed);
  const [eventIndex, setEventIndex] = useState(1);

  useEffect(() => {
    if (mounted) setEventIndex(nextEventIndex(Date.now()));
  }, [mounted]);

  const event = EVENTS[eventIndex];
  const speeds = [60, 600, 3600, 86400];

  return (
    <div className="hud" id="pb">
      <div className="ev" id="ev">
        {event.name}
      </div>
      <div className="dt num" id="edt">
        {event.date}
      </div>
      <div className="pb">
        <button
          id="prev"
          aria-label="Previous event"
          onClick={() => {
            const i = Math.max(0, eventIndex - 1);
            setEventIndex(i);
            skyEngine.setTime(Date.parse(`${EVENTS[i].date}T18:00:00Z`));
          }}
        >
          <svg viewBox="0 0 24 24">
            <path d="M6 5h2v14H6zM20 5v14L9 12z" />
          </svg>
        </button>
        <button
          id="play"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => setPlaying(!playing)}
        >
          <svg viewBox="0 0 24 24">
            {playing ? (
              <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
            ) : (
              <path d="M7 4l13 8-13 8z" />
            )}
          </svg>
        </button>
        <button
          id="next"
          aria-label="Next event"
          onClick={() => {
            const i = Math.min(EVENTS.length - 1, eventIndex + 1);
            setEventIndex(i);
            skyEngine.setTime(Date.parse(`${EVENTS[i].date}T18:00:00Z`));
          }}
        >
          <svg viewBox="0 0 24 24">
            <path d="M16 5h2v14h-2zM4 5v14l11-7z" />
          </svg>
        </button>
        <button
          id="spd"
          className="num"
          aria-label="Playback speed"
          onClick={() => {
            const i = speeds.indexOf(speed);
            setSpeed(speeds[(i + 1) % speeds.length]);
          }}
        >
          ×{speed}
        </button>
      </div>
    </div>
  );
}

export function AltAzHud() {
  const snap = useEngineSnapshot();
  return (
    <div className="hud num" id="aa">
      {formatAltAz(snap.selectedAlt, snap.selectedAz)}
    </div>
  );
}

export function SunBar() {
  const snap = useEngineSnapshot();
  const hidden = snap.sunAlt < -12;
  const label =
    snap.sunAlt >= 0
      ? "Daylight, stars hidden"
      : "Twilight, only bright stars";
  return (
    <div className="hud num" id="sunbar" hidden={hidden}>
      <span>
        Sun {snap.sunAlt >= 0 ? "+" : "−"}
        {Math.abs(snap.sunAlt).toFixed(1)}° · {label}
      </span>
      <button id="skip" onClick={() => skyEngine.skipToNight()}>
        Jump to night
      </button>
    </div>
  );
}

export function InfoBar() {
  const snap = useEngineSnapshot();
  const mounted = useMounted();
  const lon = useSkyStore((s) => s.lon);

  if (!mounted) {
    return <div className="hud num" id="info" />;
  }

  const date = new Date(snap.time);
  const jd = julianDay(snap.time);
  const lst = siderealTimeHours(snap.time, lon);
  const hh = Math.floor(lst);
  const mm = Math.floor((lst - hh) * 60);
  const ss = Math.floor(((lst - hh) * 60 - mm) * 60);

  const parts = [
    `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
      date.getUTCDate(),
    )}`,
    `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(
      date.getUTCSeconds(),
    )} UTC`,
    jd.toFixed(5),
    (jd - 2400000.5).toFixed(5),
    `${pad(hh)}h ${pad(mm)}m ${pad(ss)}s`,
  ];

  return (
    <div className="hud num" id="info">
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 ? <span className="s">|</span> : null} {part}
        </span>
      ))}
    </div>
  );
}

export function CreditBadge() {
  return (
    <div className="hud" id="res">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.6 7.1L12 17.6 5.8 21.3l1.6-7.1L2 9.5l7.1-.6z" />
      </svg>
      <span>Sources: HYG · IAU · Stellarium skycultures</span>
    </div>
  );
}

const TAB_LABELS: { id: Tab; label: string }[] = [
  { id: "ov", label: "Overview" },
  { id: "stars", label: "Stars of the constellation" },
  { id: "jr", label: "Journal" },
  { id: "ac", label: "Academic" },
  { id: "fun", label: "Fun facts" },
  { id: "obs", label: "Observe" },
  { id: "cul", label: "Skyculture" },
];

function TabIcon({ tab }: { tab: Tab }) {
  switch (tab) {
    case "ov":
      return (
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      );
    case "stars":
      return (
        <svg viewBox="0 0 24 24">
          <path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.4 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" />
        </svg>
      );
    case "jr":
      return (
        <svg viewBox="0 0 24 24">
          <path d="M6 4h11a2 2 0 0 1 2 2v14H8a2 2 0 0 1-2-2zM6 18a2 2 0 0 1 2-2h11" />
        </svg>
      );
    case "ac":
      return (
        <svg viewBox="0 0 24 24">
          <path d="M9 4L7 20M17 4l-2 16M4 9h17M3 15h17" />
        </svg>
      );
    case "fun":
      return (
        <svg viewBox="0 0 24 24">
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.4 1-1.9A6 6 0 0 0 12 3z" />
        </svg>
      );
    case "obs":
      return (
        <svg viewBox="0 0 24 24">
          <path d="M3 15l14-7 2 4L5 19zM17 8l2-1M10 15l-2 6M12 14l4 7" />
        </svg>
      );
    case "cul":
      return (
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8.5" />
          <path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17" />
        </svg>
      );
  }
}

export function TabRail() {
  const tab = useSkyStore((s) => s.tab);
  const setTab = useSkyStore((s) => s.setTab);
  const setOpen = useSkyStore((s) => s.setOpen);

  return (
    <div className="hud" id="pill" role="tablist" aria-orientation="vertical">
      {TAB_LABELS.map((item) => (
        <button
          key={item.id}
          role="tab"
          aria-label={item.label}
          aria-selected={tab === item.id}
          onClick={() => {
            setTab(item.id);
            setOpen(true);
          }}
        >
          <TabIcon tab={item.id} />
        </button>
      ))}
    </div>
  );
}

export function Burger() {
  const open = useSkyStore((s) => s.open);
  const setOpen = useSkyStore((s) => s.setOpen);
  return (
    <button
      className="hud"
      id="burger"
      aria-label="Toggle details"
      aria-expanded={open}
      onClick={() => setOpen(!open)}
    >
      <svg className="b" viewBox="0 0 24 24">
        <path d="M4 7h16M4 12h16M4 17h16" />
      </svg>
      <svg className="x" viewBox="0 0 24 24">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

export function Hud() {
  return (
    <>
      <DepthHud />
      <PlaybackHud />
      <AltAzHud />
      <SunBar />
      <InfoBar />
      <CreditBadge />
      <Burger />
      <TabRail />
    </>
  );
}

export { useEngineSnapshot };
