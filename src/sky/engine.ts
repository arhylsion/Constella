"use client";

import { CONTENT } from "@/content/constellations";
import type { Constellation, SkyData, Star } from "@/data/types";
import { useSkyStore } from "@/state/sky";
import { starColor } from "./color";
import { formatDesignation } from "./format";
import {
  DEG,
  RAD,
  eqjToHorMatrix,
  horToEnu,
  limitingMagnitude,
  makeObserver,
  rotate,
  starAltAz,
  sunAltAz,
  type Vec3,
} from "./astronomy";

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const ease = (t: number) => 1 - Math.pow(1 - t, 4);

function normalize(v: Vec3): Vec3 {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
}

function meanVec(vectors: Vec3[]): Vec3 {
  if (!vectors.length) return [0, 0, 1];
  const sum = vectors.reduce(
    (a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]] as Vec3,
    [0, 0, 0] as Vec3,
  );
  return normalize(sum);
}

function meanPosition(vectors: Vec3[]): Vec3 {
  if (!vectors.length) return [0, 0, 0];
  return vectors.reduce(
    (a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]] as Vec3,
    [0, 0, 0] as Vec3,
  ).map((x) => x / vectors.length) as Vec3;
}

function vec(altDeg: number, azDeg: number): Vec3 {
  const h = altDeg * RAD;
  const a = azDeg * RAD;
  return [Math.cos(h) * Math.sin(a), Math.cos(h) * Math.cos(a), Math.sin(h)];
}

interface Basis {
  r: Vec3;
  u: Vec3;
  d: Vec3;
}

function basis(azDeg: number, altDeg: number): Basis {
  const A = azDeg * RAD;
  const h = altDeg * RAD;
  return {
    r: [Math.cos(A), -Math.sin(A), 0],
    u: [-Math.sin(h) * Math.sin(A), -Math.sin(h) * Math.cos(A), Math.cos(h)],
    d: [Math.cos(h) * Math.sin(A), Math.cos(h) * Math.cos(A), Math.sin(h)],
  };
}

interface RenderStar {
  star: Star;
  unit: Vec3;
  color: string;
  label: string;
  featured: boolean;
}

interface RenderConstellation {
  data: Constellation;
  stars: RenderStar[];
}

interface ScreenPoint {
  x: number;
  y: number;
  z: number;
  alpha: number;
  vis: boolean;
  up: number;
  v: Vec3;
  star: RenderStar;
}

interface PickPoint {
  x: number;
  y: number;
  hip: number;
  iau: string;
  alpha: number;
}

interface TracePoint {
  x: number;
  y: number;
  iau: string;
}

export interface SkySnapshot {
  time: number;
  zoom: number;
  distanceLy: number;
  cameraAlt: number;
  cameraAz: number;
  selectedAlt: number;
  selectedAz: number;
  sunAlt: number;
  limMag: number;
  status: string | null;
  selectedName: string | null;
  selectedStarName: string | null;
}

interface Anim {
  t0: number;
  dur: number;
  from: { az: number; alt: number; zoom: number };
  to: { az: number; alt: number; zoom: number };
}

export class SkyEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private raf = 0;
  private lastFrame = 0;
  private lastNotify = 0;
  private listeners = new Set<() => void>();

  private W = 0;
  private H = 0;
  private dpr = 1;
  private ox = 0;

  private data: SkyData | null = null;
  private renderStars: RenderStar[] = [];
  private featured: RenderConstellation[] = [];
  private featuredByIau = new Map<string, RenderConstellation>();
  private featuredByHip = new Map<number, string>();
  private pickPoints: PickPoint[] = [];
  private traces = new Map<string, TracePoint>();

  private anim: Anim | null = null;
  private drag: { x: number; y: number } | null = null;
  private moved = 0;

  time = Date.now();
  cameraAz = 250;
  cameraAlt = 30;
  zoom = 1;

  private snapshot: SkySnapshot = {
    time: Date.now(),
    zoom: 1,
    distanceLy: 0,
    cameraAlt: 30,
    cameraAz: 250,
    selectedAlt: 30,
    selectedAz: 250,
    sunAlt: -18,
    limMag: 6,
    status: null,
    selectedName: null,
    selectedStarName: null,
  };

  attach(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.resize();
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointercancel", this.onPointerUp);
    canvas.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("resize", this.resize);
    window.addEventListener("keydown", this.onKey);
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.loop);
    return () => this.detach();
  }

  private detach() {
    cancelAnimationFrame(this.raf);
    const canvas = this.canvas;
    if (canvas) {
      canvas.removeEventListener("pointerdown", this.onPointerDown);
      canvas.removeEventListener("pointermove", this.onPointerMove);
      canvas.removeEventListener("pointerup", this.onPointerUp);
      canvas.removeEventListener("pointercancel", this.onPointerUp);
      canvas.removeEventListener("wheel", this.onWheel);
    }
    window.removeEventListener("resize", this.resize);
    window.removeEventListener("keydown", this.onKey);
    this.canvas = null;
    this.ctx = null;
  }

  load(data: SkyData) {
    this.data = data;
    const featuredIaus = new Set(
      data.constellations.filter((c) => c.featured).map((c) => c.iau),
    );
    const featuredHips = new Set(
      data.constellations
        .filter((c) => c.featured)
        .flatMap((c) => c.stars),
    );

    this.renderStars = data.stars.map((star) => {
      const ra = star.ra * 15 * RAD;
      const dec = star.dec * RAD;
      const cd = Math.cos(dec);
      const unit: Vec3 = [cd * Math.cos(ra), cd * Math.sin(ra), Math.sin(dec)];
      return {
        star,
        unit,
        color: starColor(star.ci),
        label: star.proper || formatDesignation(star.bf),
        featured: featuredHips.has(star.hip),
      };
    });

    const byHip = new Map(this.renderStars.map((s) => [s.star.hip, s]));
    this.featured = data.constellations
      .filter((c) => c.featured)
      .map((c) => ({
        data: c,
        stars: c.stars
          .map((hip) => byHip.get(hip))
          .filter((s): s is RenderStar => Boolean(s)),
      }));
    this.featuredByIau = new Map(this.featured.map((c) => [c.data.iau, c]));

    // Keep the five curated constellations in the prototype's order.
    const order = ["Ori", "UMa", "Cas", "Sco", "Cru"];
    this.featured.sort(
      (a, b) => order.indexOf(a.data.iau) - order.indexOf(b.data.iau),
    );
    this.featuredByIau = new Map(this.featured.map((c) => [c.data.iau, c]));
    this.featuredByHip = new Map(
      this.featured.flatMap((c) =>
        c.stars.map((s) => [s.star.hip, c.data.iau] as [number, string]),
      ),
    );
    void featuredIaus;
    this.notify(true);
  }

  getData() {
    return this.data;
  }

  getStar(hip: number | null): Star | null {
    if (hip == null) return null;
    return this.data?.starByHip.get(hip) ?? null;
  }

  getConstellation(iau: string | null): Constellation | null {
    if (!iau) return null;
    return this.data?.constellationByIau.get(iau) ?? null;
  }

  statusFor(iau: string | null, time = this.time): string {
    if (!iau || !this.featuredByIau.has(iau)) return "—";
    const store = useSkyStore.getState();
    const observer = makeObserver(store.lat, store.lon);
    const matrix = eqjToHorMatrix(time, observer);
    const sun = sunAltAz(time, observer);
    return this.groundStatus(iau, matrix, this.effectiveLimit(sun.alt)).status;
  }

  isReady() {
    return Boolean(this.data);
  }

  setTime(t: number) {
    this.time = t;
    this.anim = null;
    this.lastNotify = 0;
    this.notify(true);
  }

  getTime() {
    return this.time;
  }

  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  };

  getSnapshot = () => this.snapshot;

  private notify(force = false) {
    const now = performance.now();
    if (!force && now - this.lastNotify < 100) return;
    this.lastNotify = now;
    for (const cb of this.listeners) cb();
  }

  private resize = () => {
    if (!this.canvas) return;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.canvas.width = Math.floor(this.W * this.dpr);
    this.canvas.height = Math.floor(this.H * this.dpr);
    this.ctx = this.canvas.getContext("2d");
    this.ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  private travel() {
    return this.zoom > 4
      ? (Math.log(this.zoom) - Math.log(4)) / (Math.log(14) - Math.log(4))
      : 0;
  }

  private scale() {
    return (Math.min(this.W, this.H) / 2.4) * Math.min(this.zoom, 4);
  }

  private project(
    v: Vec3,
    B: Basis,
    sc: number,
    allowBehind = false,
  ): [number, number, number] | null {
    const n = Math.hypot(v[0], v[1], v[2]);
    if (n < 1e-9) return null;
    const u: Vec3 = [v[0] / n, v[1] / n, v[2] / n];
    const z = dot(u, B.d);
    if (z < -0.85 && !allowBehind) return null;
    const k = 2 / (1 + z);
    if (!Number.isFinite(k)) return null;
    return [
      this.W / 2 - this.ox + sc * k * dot(u, B.r),
      this.H / 2 - sc * k * dot(u, B.u),
      z,
    ];
  }

  private cultureName(c: RenderConstellation): string {
    const culture = useSkyStore.getState().culture;
    if (culture === "iau") return c.data.name;
    return CONTENT[c.data.iau]?.names[culture] ?? c.data.name;
  }

  private effectiveLimit(sunAlt: number): number {
    return Math.min(limitingMagnitude(sunAlt), useSkyStore.getState().magLimit);
  }

  private groundStatus(
    iau: string,
    matrix: number[][],
    lim0: number,
  ): { max: number; anyUp: boolean; status: string } {
    const c = this.featuredByIau.get(iau);
    if (!c) return { max: 0, anyUp: false, status: "below horizon" };
    let max = 0;
    let anyUp = false;
    for (const rs of c.stars) {
      const hor = rotate(matrix, rs.unit);
      const alt = Math.asin(clamp(hor[2], -1, 1)) * DEG;
      if (alt <= 0) continue;
      anyUp = true;
      const sh = Math.sin(alt * RAD);
      const ext = 0.2 * (1 / (sh + 0.025 * Math.exp(-11 * sh)) - 1);
      const al = clamp(lim0 - rs.star.mag - ext, 0, 1);
      if (al > max) max = al;
    }
    const status = max >= 0.05 ? "visible" : anyUp ? "sky too bright" : "below horizon";
    return { max, anyUp, status };
  }

  private go(to: { az: number; alt: number; zoom: number }) {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    this.anim = {
      t0: performance.now(),
      dur: reduced ? 1 : 650,
      from: { az: this.cameraAz, alt: this.cameraAlt, zoom: this.zoom },
      to,
    };
  }

  focus(iau: string, hip?: number | null, free?: boolean) {
    const c = this.featuredByIau.get(iau);
    if (!c) return;
    const observer = makeObserver(
      useSkyStore.getState().lat,
      useSkyStore.getState().lon,
    );
    const matrix = eqjToHorMatrix(this.time, observer);
    const units: Vec3[] = [];
    if (hip != null) {
      const s = c.stars.find((rs) => rs.star.hip === hip);
      if (s) units.push(horToEnu(rotate(matrix, s.unit)));
    }
    if (!units.length) {
      for (const rs of c.stars) units.push(horToEnu(rotate(matrix, rs.unit)));
    }
    if (!units.length) return;
    const mean = meanVec(units);
    let rad = 0;
    for (const u of units) {
      rad = Math.max(rad, Math.acos(clamp(dot(u, mean), -1, 1)));
    }
    const az = ((Math.atan2(mean[0], mean[1]) * DEG) % 360 + 360) % 360;
    const alt = Math.asin(clamp(mean[2], -1, 1)) * DEG;
    const sun = sunAltAz(this.time, observer);
    const isFree =
      free ?? this.groundStatus(iau, matrix, this.effectiveLimit(sun.alt)).max < 0.05;
    const targetAlt = clamp(alt, isFree ? -85 : 8, 85);
    const z =
      hip != null
        ? 4
        : Math.min(4, Math.max(1, 0.336 / Math.tan(rad / 2 + 0.001)));
    this.go({ az, alt: targetAlt, zoom: z });
    if (isFree && this.anim) {
      this.anim.to.zoom = hip != null ? 9 : 8;
    }
  }

  fly(iau: string, hip?: number | null) {
    if (!this.featuredByIau.has(iau)) return;
    const observer = makeObserver(
      useSkyStore.getState().lat,
      useSkyStore.getState().lon,
    );
    const matrix = eqjToHorMatrix(this.time, observer);
    const sun = sunAltAz(this.time, observer);
    const lim0 = this.effectiveLimit(sun.alt);
    const free = this.groundStatus(iau, matrix, lim0).max < 0.05;

    const store = useSkyStore.getState();
    store.select(iau, hip ?? null);
    store.setOpen(true);
    store.setTab(hip != null ? "stars" : "ov");
    this.focus(iau, hip, free);
  }

  private pick(x: number, y: number) {
    let best: PickPoint | null = null;
    let bd = 18;
    for (const p of this.pickPoints) {
      if (p.alpha <= 0.2) continue;
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best) {
      this.fly(best.iau, best.hip);
      return;
    }
    let trace: string | null = null;
    let td = 26;
    for (const [iau, p] of this.traces) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < td) {
        td = d;
        trace = iau;
      }
    }
    if (trace) {
      this.fly(trace);
      return;
    }
    const store = useSkyStore.getState();
    store.select(null, null);
    this.go({ az: this.cameraAz, alt: Math.max(8, this.cameraAlt), zoom: 1 });
  }

  private onPointerDown = (e: PointerEvent) => {
    this.anim = null;
    this.drag = { x: e.clientX, y: e.clientY };
    this.moved = 0;
    this.canvas?.setPointerCapture(e.pointerId);
    this.canvas?.classList.add("drag");
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.drag) return;
    const dx = e.clientX - this.drag.x;
    const dy = e.clientY - this.drag.y;
    this.drag = { x: e.clientX, y: e.clientY };
    this.moved += Math.abs(dx) + Math.abs(dy);
    const k = 57.3 / this.scale();
    this.cameraAz = ((this.cameraAz - dx * k) % 360 + 360) % 360;
    this.cameraAlt = clamp(
      this.cameraAlt + dy * k,
      this.travel() > 0.07 ? -85 : 8,
      85,
    );
  };

  private onPointerUp = (e: PointerEvent) => {
    this.canvas?.classList.remove("drag");
    if (this.drag && this.moved < 5) this.pick(e.clientX, e.clientY);
    this.drag = null;
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.anim = null;
    this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * 0.0015), 0.6, 14);
  };

  private onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") useSkyStore.getState().setOpen(false);
  };

  private loop = (now: number) => {
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const store = useSkyStore.getState();
    if (store.playing) this.time += dt * store.speed * 1000;
    this.render(now, store);
    this.raf = requestAnimationFrame(this.loop);
  };

  private render(now: number, store: ReturnType<typeof useSkyStore.getState>) {
    if (!this.ctx || !this.data) {
      this.notify();
      return;
    }

    if (this.anim) {
      const t = Math.min(1, (now - this.anim.t0) / this.anim.dur);
      const e = ease(t);
      const f = this.anim.from;
      const o = this.anim.to;
      const dAz = ((o.az - f.az + 540) % 360) - 180;
      this.cameraAz = ((f.az + dAz * e) % 360 + 360) % 360;
      this.cameraAlt = f.alt + (o.alt - f.alt) * e;
      this.zoom = f.zoom + (o.zoom - f.zoom) * e;
      if (t >= 1) this.anim = null;
    }

    const travel = this.travel();
    if (!this.anim && travel === 0 && this.cameraAlt < 8) {
      this.cameraAlt = Math.min(8, this.cameraAlt + Math.max(0.3, (8 - this.cameraAlt) * 0.15));
    }

    const targetOx = store.open && this.W > 900 ? 170 : 0;
    this.ox += (targetOx - this.ox) * 0.12;

    const observer = makeObserver(store.lat, store.lon);
    const matrix = eqjToHorMatrix(this.time, observer);
    const sun = sunAltAz(this.time, observer);
    const lim0 = Math.min(limitingMagnitude(sun.alt), store.magLimit);
    const lim = lim0 + travel * 40;
    const ga = Math.max(0, 1 - travel * 15);
    const B = basis(this.cameraAz, this.cameraAlt);
    const sc = this.scale();

    const selected = store.selected;
    const selectedStar = store.selectedStar;

    let mean: Vec3 = [B.d[0] * 500, B.d[1] * 500, B.d[2] * 500];
    if (selected) {
      const c = this.featuredByIau.get(selected);
      if (c) {
        const positions = c.stars.map((rs) => {
          const enu = horToEnu(rotate(matrix, rs.unit));
          return enu.map((x) => x * rs.star.dist) as Vec3;
        });
        if (selectedStar != null) {
          const index = c.stars.findIndex((rs) => rs.star.hip === selectedStar);
          mean = index >= 0 ? positions[index] : meanPosition(positions);
        } else {
          mean = meanPosition(positions);
        }
      }
    }
    const cam: Vec3 = [
      mean[0] * 0.98 * travel,
      mean[1] * 0.98 * travel,
      mean[2] * 0.98 * travel,
    ];

    this.ctx.clearRect(0, 0, this.W, this.H);

    const points: ScreenPoint[] = [];
    const byHip = new Map<number, ScreenPoint>();

    for (const rs of this.renderStars) {
      const hor = rotate(matrix, rs.unit);
      const alt = Math.asin(clamp(hor[2], -1, 1)) * DEG;
      const enu = horToEnu(hor);
      const v: Vec3 = [
        enu[0] * rs.star.dist - cam[0],
        enu[1] * rs.star.dist - cam[1],
        enu[2] * rs.star.dist - cam[2],
      ];
      const d = Math.hypot(v[0], v[1], v[2]);
      const m = rs.star.mag + 5 * Math.log10(Math.max(d, 1e-6) / rs.star.dist);
      const sh = Math.sin(alt * RAD);
      const ext =
        alt > 0
          ? 0.2 * (1 / (sh + 0.025 * Math.exp(-11 * sh)) - 1) * ga
          : 0;
      const alpha = clamp(lim - m - ext, 0, 1) * (alt > 0 ? 1 : 1 - ga);
      if (alpha < 0.02) continue;
      const p = this.project(v, B, sc);
      if (!p) continue;
      const vis =
        alpha > 0.2 &&
        p[0] > -10 &&
        p[0] < this.W + 10 &&
        p[1] > -10 &&
        p[1] < this.H + 10;
      const point: ScreenPoint = {
        x: p[0],
        y: p[1],
        z: p[2],
        alpha,
        vis,
        up: hor[2],
        v,
        star: rs,
      };
      points.push(point);
      if (rs.featured) byHip.set(rs.star.hip, point);
    }

    // constellation lines
    for (const c of this.featured) {
      const on = selected === c.data.iau;
      this.ctx.strokeStyle = on ? "#f2f2f2" : "#9a9a9a";
      this.ctx.lineWidth = on ? 1.6 : 1;
      for (const line of c.data.lines) {
        for (let i = 0; i < line.length - 1; i++) {
          const a = byHip.get(line[i]);
          const b = byHip.get(line[i + 1]);
          if (!a || !b) continue;
          const alpha = Math.max(a.alpha, b.alpha);
          if (alpha < 0.02) continue;
          this.ctx.globalAlpha = alpha * (on ? 1 : 0.8);
          this.ctx.beginPath();
          if (travel > 0.02) {
            // In depth mode, draw the projected endpoints instead of sampling
            // the 3D chord. A chord that passes close to the camera would
            // otherwise sweep a spurious line across the whole viewport.
            if (a.z < 0.02 || b.z < 0.02) continue;
            this.ctx.moveTo(a.x, a.y);
            this.ctx.lineTo(b.x, b.y);
            this.ctx.stroke();
            continue;
          }
          let pen = false;
          for (let k = 0; k <= 12; k++) {
            const t = k / 12;
            if (ga > 0.5 && a.up + (b.up - a.up) * t < 0) {
              pen = false;
              continue;
            }
            const u: Vec3 = [
              a.v[0] + (b.v[0] - a.v[0]) * t,
              a.v[1] + (b.v[1] - a.v[1]) * t,
              a.v[2] + (b.v[2] - a.v[2]) * t,
            ];
            const p = this.project(u, B, sc);
            if (!p) {
              pen = false;
              continue;
            }
            if (pen) this.ctx.lineTo(p[0], p[1]);
            else this.ctx.moveTo(p[0], p[1]);
            pen = true;
          }
          this.ctx.stroke();
        }
      }
    }

    // stars
    this.pickPoints = [];
    for (const p of points) {
      const rs = p.star;
      const isSel = selectedStar === rs.star.hip;
      // Use apparent magnitude for size, not just catalogue magnitude.
      const apparent =
        rs.star.mag +
        5 *
          Math.log10(
            Math.max(
              1e-6,
              Math.hypot(p.v[0], p.v[1], p.v[2]) / rs.star.dist,
            ),
          );
      const radius =
        Math.min(14, Math.max(1.6, (4.6 - apparent) * 1.5)) *
        Math.min(1.6, Math.pow(Math.min(this.zoom, 4), 0.25));
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = rs.color;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, radius, 0, 7);
      this.ctx.fill();
      if (isSel) {
        this.ctx.strokeStyle = "#fff";
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(p.x, p.y, radius + 7, 0, 7);
        this.ctx.stroke();
      }
      if (rs.featured && p.vis) {
        const iau = this.featuredByHip.get(rs.star.hip);
        if (iau) {
          this.pickPoints.push({
            x: p.x,
            y: p.y,
            hip: rs.star.hip,
            iau,
            alpha: p.alpha,
          });
        }
      }
    }

    // labels: constellation names first, then bright/named stars
    const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
    this.ctx.textAlign = "left";
    this.ctx.textBaseline = "alphabetic";
    for (const c of this.featured) {
      const pts = c.data.lines
        .flat()
        .map((hip) => byHip.get(hip))
        .filter((p): p is ScreenPoint => Boolean(p && p.vis));
      if (!pts.length) continue;
      const mx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
      const my = Math.min(...pts.map((p) => p.y)) - 18;
      const name = this.cultureName(c);
      this.ctx.font = "500 13px system-ui,sans-serif";
      const w = this.ctx.measureText(name).width;
      boxes.push({ x1: mx - w / 2, y1: my - 13, x2: mx + w / 2, y2: my + 4 });
      this.ctx.globalAlpha = Math.max(...pts.map((p) => p.alpha)) * (selected === c.data.iau ? 1 : 0.85);
      this.ctx.fillStyle = selected === c.data.iau ? "#f2f2f2" : "#b3b3b3";
      this.ctx.textAlign = "center";
      this.ctx.fillText(name, mx, my);
      this.ctx.textAlign = "left";
    }

    const labelCandidates = points
      .filter((p) => {
        if (!p.vis || p.alpha < 0.3) return false;
        if (selectedStar === p.star.star.hip) return true;
        if (selected && p.star.featured) {
          return Boolean(p.star.star.proper) || p.star.star.mag < 2.6;
        }
        return Boolean(p.star.star.proper) && p.star.star.mag < 2.6;
      })
      .sort((a, b) => a.star.star.mag - b.star.star.mag)
      .slice(0, 80);

    for (const p of labelCandidates) {
      if (!p.star.label) continue;
      const radius = Math.min(14, Math.max(1.6, (4.6 - p.star.star.mag) * 1.5));
      const x = p.x + radius + 9;
      const y = p.y + 4;
      this.ctx.font = "12px system-ui,sans-serif";
      const w = this.ctx.measureText(p.star.label).width;
      const box = { x1: x - 2, y1: y - 12, x2: x + w + 2, y2: y + 3 };
      if (boxes.some((b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2))) {
        continue;
      }
      boxes.push(box);
      this.ctx.globalAlpha = p.alpha;
      this.ctx.fillStyle = selectedStar === p.star.star.hip ? "#fff" : "#b3b3b3";
      this.ctx.fillText(p.star.label, x, y);
    }

    // ground + compass
    if (ga > 0 && this.cameraAlt >= 5) {
      const F = this.project(vec(0, this.cameraAz), B, sc, true);
      const K = this.project(vec(0, this.cameraAz + 180), B, sc, true);
      if (F && K) {
        const xc = this.W / 2 - this.ox;
        const yc = (F[1] + K[1]) / 2;
        const r = Math.abs(F[1] - K[1]) / 2;
        this.ctx.save();
        this.ctx.globalAlpha = ga * 0.3;
        this.ctx.fillStyle = "#363636";
        this.ctx.beginPath();
        this.ctx.rect(-5, -5, this.W + 10, this.H + 10);
        this.ctx.moveTo(xc + r, yc);
        this.ctx.arc(xc, yc, r, 0, 7);
        this.ctx.fill("evenodd");
        this.ctx.globalAlpha = ga * 0.2;
        this.ctx.strokeStyle = "#8a8a8a";
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.arc(xc, yc, r, 0, 7);
        this.ctx.stroke();
        this.ctx.globalAlpha = ga * 0.38;
        this.ctx.fillStyle = "#b3b3b3";
        this.ctx.font = "500 11px system-ui,sans-serif";
        this.ctx.textAlign = "center";
        for (const [label, az] of [
          ["N", 0],
          ["E", 90],
          ["S", 180],
          ["W", 270],
        ] as [string, number][]) {
          const p = this.project(vec(0, az), B, sc, true);
          if (p && p[0] > 0 && p[0] < this.W && p[1] > 0 && p[1] < this.H) {
            this.ctx.fillText(label, p[0], p[1] + 22);
          }
        }
        this.ctx.restore();
      }
    }

    // traces for off-screen or below-horizon figures
    this.traces.clear();
    this.ctx.save();
    for (const c of this.featured) {
      const pts = c.data.lines
        .flat()
        .map((hip) => byHip.get(hip))
        .filter((p): p is ScreenPoint => Boolean(p && p.vis));
      if (pts.length || travel >= 0.08) continue;
      const positions = c.stars.map((rs) => {
        const enu = horToEnu(rotate(matrix, rs.unit));
        return enu.map((x) => x * rs.star.dist) as Vec3;
      });
      const meanPos = meanPosition(positions);
      const v: Vec3 = [
        meanPos[0] - cam[0],
        meanPos[1] - cam[1],
        meanPos[2] - cam[2],
      ];
      const dir = normalize(v);
      const p = this.project(dir, B, sc, true);
      if (!p) continue;
      const M = {
        l: 78,
        r: this.W - (store.open && this.W > 900 ? 440 : 92),
        t: 84,
        b: this.H - 72,
      };
      let x = p[0];
      let y = p[1];
      let ang = 0;
      const inside = dot(dir, B.d) > 0 && x > M.l && x < M.r && y > M.t && y < M.b;
      if (!inside) {
        const dx = dot(dir, B.r);
        const dy = -dot(dir, B.u);
        const m = Math.hypot(dx, dy) || 1;
        const ux = dx / m;
        const uy = dy / m;
        const cx = this.W / 2 - this.ox;
        const cy = this.H / 2;
        const t = Math.min(
          ux > 0 ? (M.r - cx) / ux : ux < 0 ? (M.l - cx) / ux : 1e9,
          uy > 0 ? (M.b - cy) / uy : uy < 0 ? (M.t - cy) / uy : 1e9,
        );
        x = cx + ux * t;
        y = cy + uy * t;
        ang = Math.atan2(uy, ux);
      }
      const status = this.groundStatus(c.data.iau, matrix, lim0).status;
      this.traces.set(c.data.iau, { x, y, iau: c.data.iau });
      this.ctx.globalAlpha = 0.5 * (1 - clamp(travel * 12, 0, 1));
      this.ctx.strokeStyle = "#b3b3b3";
      this.ctx.fillStyle = "#b3b3b3";
      this.ctx.lineWidth = 1;
      this.ctx.setLineDash([2, 3]);
      this.ctx.beginPath();
      this.ctx.arc(x, y, 9, 0, 7);
      this.ctx.stroke();
      this.ctx.setLineDash([]);
      if (!inside) {
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(ang);
        this.ctx.beginPath();
        this.ctx.moveTo(18, 0);
        this.ctx.lineTo(12, -4);
        this.ctx.lineTo(12, 4);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.restore();
      }
      const right = x > this.W / 2;
      const offset = inside ? 16 : 28;
      this.ctx.font = "12px system-ui,sans-serif";
      this.ctx.textAlign = right ? "right" : "left";
      this.ctx.fillText(
        `${this.cultureName(c)} · ${status}`,
        x + (right ? -offset : offset),
        y + 4,
      );
      this.ctx.textAlign = "left";
    }
    this.ctx.restore();

    this.ctx.globalAlpha = 1;

    // snapshot for HUD / panel
    const selStar = this.getStar(selectedStar);
    let selectedAlt = this.cameraAlt;
    let selectedAz = this.cameraAz;
    if (selStar) {
      const aa = starAltAz(this.time, observer, selStar.ra, selStar.dec);
      selectedAlt = aa.alt;
      selectedAz = aa.az;
    }
    const c = selected ? this.featuredByIau.get(selected) : null;
    const status = c
      ? this.groundStatus(selected!, matrix, lim0).status
      : null;
    if (now - this.lastNotify >= 100) {
      this.snapshot = {
        time: this.time,
        zoom: this.zoom,
        distanceLy: Math.hypot(cam[0], cam[1], cam[2]),
        cameraAlt: this.cameraAlt,
        cameraAz: this.cameraAz,
        selectedAlt,
        selectedAz,
        sunAlt: sun.alt,
        limMag: lim0,
        status,
        selectedName: c ? this.cultureName(c) : null,
        selectedStarName: selStar?.proper || selStar?.bf || null,
      };
      this.lastNotify = now;
      for (const cb of this.listeners) cb();
    }
  }

  skipToNight() {
    const observer = makeObserver(
      useSkyStore.getState().lat,
      useSkyStore.getState().lon,
    );
    for (let i = 0; i < 288; i++) {
      this.time += 300_000;
      if (sunAltAz(this.time, observer).alt < -18) break;
    }
    this.notify(true);
  }
}

export const skyEngine = new SkyEngine();
