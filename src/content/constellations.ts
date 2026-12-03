import type { Culture } from "@/data/types";

export interface ConstellationContent {
  iau: string;
  slug: string;
  abbr: string;
  area: string;
  image: string;
  myth: string;
  months: string;
  dso: string[];
  journal: [string, string][];
  fun: string[];
  fyi: string[];
  names: Record<Culture, string>;
}

export const CULTURES: { id: Culture; label: string }[] = [
  { id: "iau", label: "IAU (Western)" },
  { id: "greek", label: "Greek" },
  { id: "chinese", label: "Chinese" },
  { id: "javanese", label: "Javanese / Nusantara" },
  { id: "arabic", label: "Arabic" },
  { id: "inuit", label: "Inuit" },
];

export const CONTENT: Record<string, ConstellationContent> = {
  Ori: {
    iau: "Ori",
    slug: "orion",
    abbr: "Ori",
    area: "594 sq deg · 26th of 88",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Orion_IAU.svg?width=800",
    myth:
      "In Greek myth Orion is a giant hunter, placed in the sky after his death. His belt of three stars is read as a plough (Waluku) in Javanese tradition and as Shen in Chinese astronomy.",
    months: "December – February",
    dso: ["M42 Orion Nebula", "M43", "Horsehead Nebula (B33)", "Barnard’s Loop"],
    journal: [
      ["c. 8th century BC", "Orion is named in Homer’s epics."],
      [
        "2nd century AD",
        "Ptolemy catalogues Orion in the Almagest, among the 48 original constellations.",
      ],
      ["1610", "Nicolas-Claude Fabri de Peiresc records the Orion Nebula."],
    ],
    fun: [
      "Betelgeuse is so large that, placed where the Sun is, it would reach past the orbit of Mars.",
      "Rigel shines more than 40,000 times brighter than the Sun.",
      "The middle “star” of the sword is really the Orion Nebula, visible to the naked eye.",
    ],
    fyi: [
      "Straddles the celestial equator, so it is seen from almost everywhere on Earth.",
      "Both Betelgeuse and Rigel are supergiants.",
    ],
    names: {
      iau: "Orion",
      greek: "Ὠρίων (Orion)",
      chinese: "Shen 參 (belt)",
      javanese: "Waluku (the plough)",
      arabic: "Al-Jabbār",
      inuit: "Orion",
    },
  },
  UMa: {
    iau: "UMa",
    slug: "ursa-major",
    abbr: "UMa",
    area: "1,280 sq deg · 3rd of 88",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Ursa_Major_IAU.svg?width=800",
    myth:
      "The Great Bear is Callisto in Greek myth. Its seven brightest stars form the Big Dipper, known in China as Běidǒu, the Northern Dipper.",
    months: "March – June (low from the tropics)",
    dso: ["M81 & M82", "M101", "M97 Owl Nebula"],
    journal: [
      [
        "Ancient",
        "Ptolemy lists the Great Bear among the 48 original constellations.",
      ],
      ["1650", "Giovanni Riccioli notes that Mizar is a double star."],
      ["1774", "Johann Bode discovers M81 and M82."],
    ],
    fun: [
      "Mizar and Alcor were once used as an eyesight test.",
      "The Big Dipper is an asterism, not a constellation.",
      "Dubhe and Merak point toward Polaris.",
    ],
    fyi: [
      "From the tropics it hangs low in the north and is not up all year.",
      "Most Dipper stars share a common motion through space.",
    ],
    names: {
      iau: "Ursa Major",
      greek: "Μεγάλη Ἄρκτος (Great Bear)",
      chinese: "Běidǒu 北斗",
      javanese: "Ursa Major",
      arabic: "Ad-Dubb al-Akbar",
      inuit: "Tukturjuk (caribou)",
    },
  },
  Cas: {
    iau: "Cas",
    slug: "cassiopeia",
    abbr: "Cas",
    area: "598 sq deg · 25th of 88",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Cassiopeia_IAU.svg?width=800",
    myth:
      "Queen Cassiopeia of Ethiopia, boastful mother of Andromeda, circles the pole in a W shape.",
    months: "October – December (low from the tropics)",
    dso: ["NGC 457", "M52", "M103"],
    journal: [
      ["1572", "Tycho Brahe observes a supernova in Cassiopeia."],
      ["1948", "Cassiopeia A is identified as a bright radio source."],
    ],
    fun: [
      "Its W shape flips to an M as it circles the pole.",
      "Tycho’s supernova briefly rivalled Venus in brightness.",
      "Gamma Cas spins so fast it throws off a disc of gas.",
    ],
    fyi: [
      "Easy to find opposite the Big Dipper across Polaris.",
      "From the tropics it stays low in the north.",
    ],
    names: {
      iau: "Cassiopeia",
      greek: "Κασσιόπεια",
      chinese: "Wángliáng 王良",
      javanese: "Cassiopeia",
      arabic: "Dhāt al-Kursī",
      inuit: "Cassiopeia",
    },
  },
  Sco: {
    iau: "Sco",
    slug: "scorpius",
    abbr: "Sco",
    area: "497 sq deg · 33rd of 88",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Scorpius_IAU.svg?width=800",
    myth:
      "The scorpion that stung Orion. Red Antares marks its heart; the two stars of the sting are Shaula and Lesath.",
    months: "June – August",
    dso: ["M4", "M6 Butterfly Cluster", "M7 Ptolemy Cluster"],
    journal: [
      [
        "Ancient",
        "Ptolemy lists Scorpius; its claws once formed the neighbouring Libra.",
      ],
      [
        "1962",
        "Scorpius X-1 becomes the first known X-ray source beyond the solar system.",
      ],
    ],
    fun: [
      "Antares means “rival of Mars” for its red colour.",
      "In Java the figure is called Banyakangrem.",
      "Antares is a red supergiant hundreds of times wider than the Sun.",
    ],
    fyi: [
      "Best seen in the evening, June to August.",
      "Passes high overhead from the tropics.",
    ],
    names: {
      iau: "Scorpius",
      greek: "Σκορπίος",
      chinese: "Xīn 心宿 (Azure Dragon heart)",
      javanese: "Banyakangrem",
      arabic: "Al-ʿAqrab",
      inuit: "Scorpius",
    },
  },
  Cru: {
    iau: "Cru",
    slug: "crux",
    abbr: "Cru",
    area: "68 sq deg · 88th of 88",
    image:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Crux_IAU.svg?width=800",
    myth:
      "The smallest of the 88 constellations. Its long axis points toward the south celestial pole; in Java it is Gubug Penceng, a guide for travellers.",
    months: "April – June",
    dso: ["Jewel Box (NGC 4755)", "Coalsack Nebula"],
    journal: [
      ["Ptolemy’s era", "Its stars are listed as part of Centaurus."],
      ["Early 1500s", "European navigators record the Southern Cross."],
      ["1679", "Augustin Royer sets Crux apart as its own constellation."],
    ],
    fun: [
      "It is the smallest of the 88 constellations.",
      "It appears on the flags of Australia, New Zealand, Papua New Guinea and Samoa.",
      "Its long axis points toward the south celestial pole.",
    ],
    fyi: [
      "Not visible from most of the northern hemisphere.",
      "The Javanese name Gubug Penceng means “the hut”.",
    ],
    names: {
      iau: "Crux",
      greek: "Crux (modern)",
      chinese: "Crux",
      javanese: "Gubug Penceng (the hut)",
      arabic: "Crux",
      inuit: "—",
    },
  },
};

export const FEATURED_ORDER = ["Ori", "UMa", "Cas", "Sco", "Cru"];

export const STAR_NOTES: Record<string, string> = {
  Rigel:
    "Blue supergiant (β Ori) and the brightest star in Orion, among the most luminous stars visible to the eye.",
  Betelgeuse:
    "Red supergiant (α Ori) marking Orion’s shoulder, known for its irregular dimming.",
  Bellatrix: "The Amazon Star, a blue-white giant marking Orion’s other shoulder.",
  Mintaka:
    "The westernmost star of Orion’s belt, a multiple system that sits almost exactly on the celestial equator.",
  Alnilam:
    "The middle star of Orion’s belt, a distant blue supergiant.",
  Alnitak:
    "The easternmost belt star, a triple system embedded in the Orion molecular cloud.",
  Saiph: "Blue supergiant marking Orion’s knee.",
  Antares:
    "Red supergiant whose name means “rival of Mars”; it marks the scorpion’s heart.",
  Shaula: "The stinger of the scorpion, a bright blue-white subgiant.",
  Lesath: "The second star of the scorpion’s sting, close to Shaula in the sky.",
  Acrux:
    "Brightest star of Crux and a multiple star system; its name is a contraction of Alpha Crucis.",
  Mimosa: "Blue-white giant, the second-brightest star of the Southern Cross.",
  Gacrux: "Red giant at the top of the Southern Cross.",
  Mizar: "Famous naked-eye double with Alcor.",
  Dubhe: "A pointer star: with Merak it points to Polaris.",
  Merak: "The other pointer star of the Big Dipper.",
  Alkaid: "The end star of the Big Dipper’s handle, also called Benetnash.",
  Schedar: "Orange giant at the heart of Cassiopeia’s W.",
  Caph: "The bright end star of Cassiopeia’s W.",
};

export const IAU_JOURNAL: [string, string] = [
  "1922",
  "The IAU adopts the 88 modern constellations.",
];
