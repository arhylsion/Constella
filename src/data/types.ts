export type Culture = "iau" | "greek" | "chinese" | "javanese" | "arabic" | "inuit";

export type Tab = "ov" | "stars" | "jr" | "ac" | "fun" | "obs" | "cul";

export type StarTuple = [
  hip: number,
  ra: number,
  dec: number,
  mag: number,
  ci: number,
  dist: number,
  proper: string | null,
  bf: string | null,
  spect: string | null,
  con: string | null,
];

export interface Star {
  hip: number;
  ra: number;
  dec: number;
  mag: number;
  ci: number;
  dist: number;
  proper: string | null;
  bf: string | null;
  spect: string | null;
  con: string | null;
}

export interface Constellation {
  iau: string;
  name: string;
  native: string | null;
  byname: string | null;
  featured: boolean;
  lines: number[][];
  stars: number[];
  center: [number, number, number];
  centerDir: [number, number, number];
}

export interface SkyPayload {
  meta: {
    generatedAt: string;
    hygVersion: string;
    hygLicense: string;
    iauSource: string;
    iauLicense: string;
    magLimit: number;
    starCount: number;
    constellationCount: number;
  };
  stars: StarTuple[];
  constellations: Constellation[];
}

export interface SkyData {
  meta: SkyPayload["meta"];
  stars: Star[];
  starByHip: Map<number, Star>;
  constellations: Constellation[];
  constellationByIau: Map<string, Constellation>;
  featured: Constellation[];
}
