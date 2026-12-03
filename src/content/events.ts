export interface SkyEvent {
  name: string;
  date: string;
}

/** Hard-coded 2026–27 events for the prototype playback bar. */
export const EVENTS: SkyEvent[] = [
  { name: "Perseids peak", date: "2026-08-12" },
  { name: "Orionids peak", date: "2026-10-21" },
  { name: "Leonids peak", date: "2026-11-17" },
  { name: "Geminids peak", date: "2026-12-14" },
  { name: "December solstice", date: "2026-12-21" },
  { name: "Ursids peak", date: "2026-12-22" },
  { name: "Quadrantids peak", date: "2027-01-03" },
];

export function nextEventIndex(now: number): number {
  const i = EVENTS.findIndex((e) => Date.parse(`${e.date}T18:00:00Z`) > now);
  return i < 0 ? EVENTS.length - 1 : i;
}
