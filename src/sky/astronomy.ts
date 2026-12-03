import * as Astronomy from "astronomy-engine";

export const RAD = Math.PI / 180;
export const DEG = 180 / Math.PI;

export type Vec3 = [number, number, number];

export interface AltAz {
  alt: number;
  az: number;
}

export function makeObserver(lat: number, lon: number): Astronomy.Observer {
  return new Astronomy.Observer(lat, lon, 0);
}

export function julianDay(dateMs: number): number {
  return dateMs / 86400000 + 2440587.5;
}

export function siderealTimeHours(dateMs: number, lon: number): number {
  const gst = Astronomy.SiderealTime(new Date(dateMs));
  return (((gst + lon / 15) % 24) + 24) % 24;
}

/**
 * Combined J2000 equatorial -> horizontal rotation.
 * Horizontal components are x = north, y = west, z = zenith.
 */
export function eqjToHorMatrix(dateMs: number, observer: Astronomy.Observer): number[][] {
  return Astronomy.Rotation_EQJ_HOR(new Date(dateMs), observer).rot;
}

/**
 * Multiply a horizontal/equatorial rotation matrix by a vector.
 * Astronomy Engine stores its rotation matrices column-major, so the
 * matrix is applied as vᵀ·M (equivalently, using the columns of `m`).
 */
export function rotate(m: number[][], v: Vec3): Vec3 {
  return [
    m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2],
    m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2],
    m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2],
  ];
}

/** HOR (north, west, up) -> alt/az in degrees. */
export function horToAltAz(v: Vec3): AltAz {
  const alt = Math.asin(Math.max(-1, Math.min(1, v[2]))) * DEG;
  const az = ((Math.atan2(-v[1], v[0]) * DEG) % 360 + 360) % 360;
  return { alt, az };
}

/** HOR (north, west, up) -> the prototype's ENU frame (east, north, up). */
export function horToEnu(v: Vec3): Vec3 {
  return [-v[1], v[0], v[2]];
}

export function unitVector(raHours: number, decDeg: number): Vec3 {
  const ra = raHours * 15 * RAD;
  const dec = decDeg * RAD;
  const cd = Math.cos(dec);
  return [cd * Math.cos(ra), cd * Math.sin(ra), Math.sin(dec)];
}

export function sunAltAz(dateMs: number, observer: Astronomy.Observer): AltAz {
  const vec = Astronomy.GeoVector(Astronomy.Body.Sun, new Date(dateMs), true);
  const hor = rotate(eqjToHorMatrix(dateMs, observer), [vec.x, vec.y, vec.z]);
  return horToAltAz(hor);
}

/** Same twilight model as the prototype. */
export function limitingMagnitude(sunAlt: number): number {
  if (sunAlt >= 0) return -5;
  if (sunAlt <= -18) return 6.5;
  return 6.5 - ((sunAlt + 18) / 18) * 11.5;
}

export function starAltAz(
  dateMs: number,
  observer: Astronomy.Observer,
  raHours: number,
  decDeg: number,
): AltAz {
  const hor = rotate(
    eqjToHorMatrix(dateMs, observer),
    unitVector(raHours, decDeg),
  );
  return horToAltAz(hor);
}
