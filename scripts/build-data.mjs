import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const ROOT = process.cwd();
const RAW = path.join(ROOT, "raw-data");
const OUT = path.join(ROOT, "public", "data");
const HYG_FILE = path.join(RAW, "hyg_v44.csv.gz");
const IAU_FILE = path.join(RAW, "modern_iau.json");

const HYG_URL =
  "https://codeberg.org/astronexus/hyg/media/branch/main/data/hyg/CURRENT/hyg_v44.csv.gz";
const IAU_URL =
  "https://raw.githubusercontent.com/Stellarium/stellarium/master/skycultures/modern_iau/index.json";

const MAG_LIMIT = 6.5;
const FEATURED = new Set(["Ori", "UMa", "Cas", "Sco", "Cru"]);

fs.mkdirSync(RAW, { recursive: true });
fs.mkdirSync(OUT, { recursive: true });

async function ensure(url, file, minBytes = 1) {
  if (fs.existsSync(file)) {
    const size = fs.statSync(file).size;
    if (size >= minBytes) return;
  }
  console.log(`downloading ${url}`);
  const res = await fetch(url, {
    headers: { "user-agent": "Constella data builder" },
    redirect: "follow",
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(file, buf);
  console.log(`saved ${file} (${buf.length} bytes)`);
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (c !== "\r") {
      field += c;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function num(value, fallback = null) {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function clean(value) {
  if (value == null) return null;
  const s = String(value).trim();
  return s.length ? s : null;
}

function unitVector(raHours, decDeg) {
  const ra = (raHours * 15 * Math.PI) / 180;
  const dec = (decDeg * Math.PI) / 180;
  const cd = Math.cos(dec);
  return [cd * Math.cos(ra), cd * Math.sin(ra), Math.sin(dec)];
}

function meanVector(vectors) {
  if (!vectors.length) return [0, 0, 1];
  const sum = vectors.reduce(
    (a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]],
    [0, 0, 0],
  );
  const len = Math.hypot(sum[0], sum[1], sum[2]) || 1;
  return [sum[0] / len, sum[1] / len, sum[2] / len];
}

async function main() {
  await ensure(HYG_URL, HYG_FILE, 10_000_000);
  await ensure(IAU_URL, IAU_FILE, 50_000);

  console.log("reading IAU figures");
  const iau = JSON.parse(fs.readFileSync(IAU_FILE, "utf8"));
  const iauByAbbr = new Map();
  for (const c of iau.constellations) {
    const m = /^CON modern_iau ([A-Za-z]+)$/.exec(c.id);
    if (!m) continue;
    iauByAbbr.set(m[1], c);
  }

  const lineHips = new Set();
  for (const c of iau.constellations) {
    for (const line of c.lines || []) {
      for (const hip of line) {
        if (Number.isFinite(hip) && hip > 0) lineHips.add(hip);
      }
    }
  }

  console.log(`reading HYG (${lineHips.size} HIPs referenced by figures)`);
  const csv = zlib.gunzipSync(fs.readFileSync(HYG_FILE)).toString("utf8");
  const rows = parseCsv(csv);
  const header = rows.shift();
  const col = Object.fromEntries(header.map((name, i) => [name.trim(), i]));
  console.log(`HYG rows: ${rows.length}`);

  const byHip = new Map();
  for (const r of rows) {
    const hip = num(r[col.hip]);
    if (!hip || hip <= 0) continue;
    const ra = num(r[col.ra]);
    const dec = num(r[col.dec]);
    const mag = num(r[col.mag]);
    if (ra == null || dec == null || mag == null) continue;
    if (ra < 0 || ra >= 24 || dec < -90 || dec > 90) continue;

    const distPc = num(r[col.dist], 1000);
    const distLy =
      distPc == null || distPc <= 0 || distPc > 100_000
        ? 1000
        : distPc * 3.261563777;

    const star = {
      hip,
      ra,
      dec,
      mag,
      ci: num(r[col.ci], 0.65),
      dist: Math.round(distLy * 100) / 100,
      proper: clean(r[col.proper]),
      bf: clean(r[col.bf]),
      bayer: clean(r[col.bayer]),
      flam: clean(r[col.flam]),
      spect: clean(r[col.spect]),
      con: clean(r[col.con]),
    };

    const prev = byHip.get(hip);
    if (!prev || star.mag < prev.mag) byHip.set(hip, star);
  }

  const stars = [...byHip.values()]
    .filter((s) => s.mag <= MAG_LIMIT || lineHips.has(s.hip))
    .sort((a, b) => a.hip - b.hip);

  const starByHip = new Map(stars.map((s) => [s.hip, s]));
  const missing = [...lineHips].filter((hip) => !starByHip.has(hip));
  if (missing.length) {
    console.warn(`warning: ${missing.length} figure HIPs missing from HYG`);
  }

  const constellations = [];
  for (const [abbr, c] of iauByAbbr) {
    const lines = (c.lines || [])
      .map((line) => line.filter((hip) => starByHip.has(hip)))
      .filter((line) => line.length >= 2);
    const starSet = new Set(lines.flat());
    const positions = [...starSet].map((hip) => {
      const s = starByHip.get(hip);
      const u = unitVector(s.ra, s.dec);
      return u.map((x) => x * s.dist);
    });
    const dirs = [...starSet].map((hip) => {
      const s = starByHip.get(hip);
      return unitVector(s.ra, s.dec);
    });
    const center = meanVector(positions);
    const centerDir = meanVector(dirs);
    constellations.push({
      iau: abbr,
      name: c.common_name?.native || c.common_name?.english || abbr,
      native: c.common_name?.native || null,
      byname: c.common_name?.byname || null,
      featured: FEATURED.has(abbr),
      lines,
      stars: [...starSet].sort((a, b) => a - b),
      center,
      centerDir,
    });
  }

  constellations.sort((a, b) => a.iau.localeCompare(b.iau));

  const starTuples = stars.map((s) => [
    s.hip,
    s.ra,
    s.dec,
    s.mag,
    s.ci,
    s.dist,
    s.proper,
    s.bf,
    s.spect,
    s.con,
  ]);

  const payload = {
    meta: {
      generatedAt: new Date().toISOString(),
      hygVersion: "4.4",
      hygLicense: "CC BY-SA 4.0",
      iauSource: "Stellarium modern_iau",
      iauLicense: "CC BY-SA 4.0",
      magLimit: MAG_LIMIT,
      starCount: stars.length,
      constellationCount: constellations.length,
    },
    stars: starTuples,
    constellations,
  };

  const outFile = path.join(OUT, "sky.json");
  fs.writeFileSync(outFile, JSON.stringify(payload));
  console.log(
    `wrote ${outFile}: ${stars.length} stars, ${constellations.length} constellations, ${(
      fs.statSync(outFile).size / 1024
    ).toFixed(0)} KiB`,
  );
  console.log(
    `featured: ${constellations
      .filter((c) => c.featured)
      .map((c) => `${c.name} (${c.stars.length})`)
      .join(", ")}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
