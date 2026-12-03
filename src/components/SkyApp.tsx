"use client";

import { Hud } from "./Hud";
import { Panel } from "./Panel";
import { SkyCanvas } from "./SkyCanvas";
import { useSkyStore } from "@/state/sky";

export function SkyApp() {
  const open = useSkyStore((s) => s.open);
  return (
    <div id="app" className={open ? "open" : undefined}>
      <SkyCanvas />
      <Hud />
      <Panel />
    </div>
  );
}
