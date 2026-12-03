"use client";

import { create } from "zustand";
import type { Culture, Tab } from "@/data/types";

interface SkyStore {
  open: boolean;
  ready: boolean;
  error: string | null;
  tab: Tab;
  culture: Culture;
  selected: string | null;
  selectedStar: number | null;
  lat: number;
  lon: number;
  playing: boolean;
  speed: number;
  magLimit: number;
  setReady: (ready: boolean) => void;
  setError: (error: string | null) => void;
  setOpen: (open: boolean) => void;
  setTab: (tab: Tab) => void;
  setCulture: (culture: Culture) => void;
  select: (selected: string | null, selectedStar?: number | null) => void;
  setLocation: (lat: number, lon: number) => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  setMagLimit: (magLimit: number) => void;
}

export const useSkyStore = create<SkyStore>((set) => ({
  open: false,
  ready: false,
  error: null,
  tab: "ov",
  culture: "iau",
  selected: null,
  selectedStar: null,
  lat: -6.2,
  lon: 106.8,
  playing: false,
  speed: 600,
  magLimit: 6,
  setReady: (ready) => set({ ready }),
  setError: (error) => set({ error }),
  setOpen: (open) => set({ open }),
  setTab: (tab) => set({ tab }),
  setCulture: (culture) => set({ culture }),
  select: (selected, selectedStar = null) => set({ selected, selectedStar }),
  setLocation: (lat, lon) => set({ lat, lon }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setMagLimit: (magLimit) => set({ magLimit }),
}));
