// ----------------------------------------------------------------------------
// Mosquito Killer - settings you may want to change.
// Everything editable as text or names is kept here.
// ----------------------------------------------------------------------------

const GAME_CONFIG = {
  GAME_NAME: "Mosquito Killer",

  // The "Powered by" line on the start screen.
  // Member still has to confirm the exact wording.
  POWERED_BY: "Powered by Jangid Cuts",

  // Short line shown under the character name on the character card.
  CHARACTER_SUBLINE: "Subscribe",

  MAX_LEVEL: 100,
  MAX_MISSED: 3,

  // Key used in the browser's own storage on this device. Nothing is sent anywhere.
  STORAGE_KEY: "mosquitoKiller.v1",
};

// Character name. Placeholder: the member may change it.
const CHARACTER_NAME = "Amitabh Bachchan";

// Mosquito flight sounds. Each mosquito picks one of these at random when it enters.
const MOSQUITO_BUZZ_SOUNDS = [
  "assets/mosquito-buzz-enter-2026-12-13.wav",
  "assets/mosquito-buzz-exit-2026-12-13.wav",
];

// Groups: from some level on, one spawn can bring 2 or 3 mosquitoes in together.
// Each band gives the chance that a spawn is a pair or a triple; the rest are single.
// Levels not listed here are single mosquitoes only. Every mosquito in a group counts
// toward the level total. See README.md (Rules).
const MOSQUITO_GROUPS = [
  { fromLevel: 11, toLevel: 30,  pairChance: 0.25, tripleChance: 0 },
  { fromLevel: 31, toLevel: 70,  pairChance: 0.4,  tripleChance: 0.15 },
  { fromLevel: 71, toLevel: 100, pairChance: 0.25, tripleChance: 0.5 },
];

// Characters. To add a new one: add an entry with its own image, voice file and
// lip-sync curve (see the README). The first entry is the default.
//
// Geometry is in the character image's own pixels (900 x 1600).
//  - bedCrop:  the part of the image that is drawn at the bottom of the screen (the bed).
//  - muzzle:   the fixed spot on the bed the character shoots from.
//  - mouth:    the centre of the mouth, used for lip sync.
const CHARACTERS = [
  {
    id: "sleeping-man",
    name: CHARACTER_NAME,
    image: "assets/mosquito-killer-character-sleeping-man-2026-12-13.jpg",
    imageSize: { w: 900, h: 1600 },
    voice: "assets/mosquito-killed-character-voice-cut-2026-12-13.wav",
    // Loudness of the voice clip, one value every 20 ms (0 = silent, 1 = loudest).
    lipsync: {
      frameSeconds: 0.02,
      levels: [0.0, 0.06, 0.13, 0.13, 0.14, 0.15, 0.13, 0.16, 0.13, 0.14, 0.08, 0.08, 0.11, 0.32, 0.56, 0.58, 0.55, 0.66, 0.94, 1, 0.99, 0.91, 0.97, 0.72, 0.39, 0.35, 0.49, 0.8, 0.71, 0.73, 0.51, 0.31, 0.28, 0.23, 0.36, 0.72, 0.87, 0.93, 0.97, 0.84, 0.76, 0.7, 0.5, 0.48, 0.53, 0.54, 0.53, 0.57, 0.63, 0.82, 0.84, 0.91, 0.76, 0.89, 0.88, 0.77, 0.57, 0.37, 0.13],
    },
    bedCrop: { x: 0, y: 985, w: 900, h: 385 },
    muzzle: { x: 440, y: 1165 },
    mouth: { x: 205, y: 1165 },
  },
];
