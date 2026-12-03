import type { SkyData, SkyPayload, Star } from "./types";

export function hydrateSky(payload: SkyPayload): SkyData {
  const stars: Star[] = payload.stars.map((row) => ({
    hip: row[0],
    ra: row[1],
    dec: row[2],
    mag: row[3],
    ci: row[4],
    dist: row[5],
    proper: row[6],
    bf: row[7],
    spect: row[8],
    con: row[9],
  }));

  const starByHip = new Map(stars.map((s) => [s.hip, s]));
  const constellationByIau = new Map(
    payload.constellations.map((c) => [c.iau, c]),
  );
  const featured = payload.constellations.filter((c) => c.featured);

  return {
    meta: payload.meta,
    stars,
    starByHip,
    constellations: payload.constellations,
    constellationByIau,
    featured,
  };
}

export async function loadSkyData(): Promise<SkyData> {
  // Let the browser revalidate its cached snapshot against the deployed file.
  const res = await fetch("/data/sky.json", { cache: "default" });
  if (!res.ok) throw new Error(`Could not load sky data (${res.status})`);
  return hydrateSky((await res.json()) as SkyPayload);
}
