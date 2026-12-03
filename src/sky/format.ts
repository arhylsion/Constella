const AU_M = 1.495978707e11;
const LY_M = 9.4607304725808e15;
const PC_M = 3.0856775814913673e16;

export const DEPTH_UNITS: { label: string; metres: number }[] = [
  { label: "m", metres: 1 },
  { label: "km", metres: 1e3 },
  { label: "AU", metres: AU_M },
  { label: "ly", metres: LY_M },
  { label: "pc", metres: PC_M },
];

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  if (value >= 1e6 || value < 0.01) return value.toExponential(1);
  if (value >= 100) return value.toFixed(0);
  return value.toFixed(2);
}

export function formatDepth(distanceLy: number, unitIndex: number): string {
  const unit = DEPTH_UNITS[unitIndex] ?? DEPTH_UNITS[3];
  return `${formatNumber((distanceLy * LY_M) / unit.metres)} ${unit.label}`;
}

export function formatLy(distanceLy: number): string {
  if (!Number.isFinite(distanceLy)) return "—";
  if (distanceLy >= 1000) return `${Math.round(distanceLy).toLocaleString("en-US")} ly`;
  return `${distanceLy.toFixed(distanceLy >= 100 ? 0 : 1)} ly`;
}

export function formatAltAz(alt: number, az: number): string {
  const h = `${alt >= 0 ? "+" : "−"}${Math.abs(alt).toFixed(2)}°`;
  const a = `${(((az % 360) + 360) % 360).toFixed(2)}°`;
  return `${h} alt · ${a} az`;
}

const GREEK: Record<string, string> = {
  Alp: "α",
  Bet: "β",
  Gam: "γ",
  Del: "δ",
  Eps: "ε",
  Zet: "ζ",
  Eta: "η",
  The: "θ",
  Iot: "ι",
  Kap: "κ",
  Lam: "λ",
  Mu: "μ",
  Nu: "ν",
  Xi: "ξ",
  Omi: "ο",
  Pi: "π",
  Rho: "ρ",
  Sig: "σ",
  Tau: "τ",
  Ups: "υ",
  Phi: "φ",
  Chi: "χ",
  Psi: "ψ",
  Ome: "ω",
};

const SUPERSCRIPT: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

/**
 * HYG stores Bayer/Flamsteed designations as compact strings such as
 * "19Bet Ori" or "8Pi 5Ori". Render them in the conventional short form.
 */
export function formatDesignation(bf: string | null | undefined): string {
  if (!bf) return "";
  const match = bf.trim().match(/^(\d+)?\s*([A-Za-z]+)?\s*(\d)?\s*([A-Z][A-Za-z]{2})$/);
  if (!match) return bf.trim();
  const [, flamsteed, bayer, index, constellation] = match;
  if (bayer) {
    const letter = GREEK[bayer] ?? bayer;
    return `${letter}${index ? SUPERSCRIPT[index] ?? index : ""} ${constellation}`;
  }
  return flamsteed ? `${flamsteed} ${constellation}` : constellation;
}
