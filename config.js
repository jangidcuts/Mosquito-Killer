// ----------------------------------------------------------------------------
// Mosquito Killer - settings you may want to change.
// Everything editable as text or names is kept here.
// The age limit and the Terms and Privacy Policy text are in policy.js.
// ----------------------------------------------------------------------------

const GAME_CONFIG = {
  GAME_NAME: "Mosquito Killer",

  // The "Powered by" line on the start screen.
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

// Buzz sync. The enter clip plays while the mosquito flies in to its path, the exit
// clip while it flies out. The buzz is therefore heard for the whole flight.
const MOSQUITO_SYNC = {
  // Length of the enter clip in seconds (checked: 2.800 s).
  ENTER_SECONDS: 2.8,
  // Length of the exit clip in seconds (checked: 1.300 s).
  EXIT_SECONDS: 1.3,
  // Playback speed of the buzz on level 1. 0.5 means half speed, which is slower and deeper.
  BASE_RATE: 0.5,
};

// Level 1 mosquito speed in pixels per second, so that its time on screen equals the
// clips' total length at BASE_RATE. flightWidth is the distance from the off-screen
// start to the off-screen end, in pixels.
//   on-screen time on level 1 = (ENTER + EXIT) / BASE_RATE  (8.2 s)
//   speed = flightWidth / on-screen time
function level1MosquitoSpeed(flightWidth) {
  const seconds = (MOSQUITO_SYNC.ENTER_SECONDS + MOSQUITO_SYNC.EXIT_SECONDS) / MOSQUITO_SYNC.BASE_RATE;
  return flightWidth / seconds;
}

// The single sync formula. Audio playbackRate for a mosquito with `speed`, where
// `level1Speed` is level1MosquitoSpeed(). Faster mosquitoes get a faster buzz in step.
//   playbackRate = BASE_RATE x (speed / level1Speed)
function buzzPlaybackRate(speed, level1Speed) {
  return MOSQUITO_SYNC.BASE_RATE * (speed / level1Speed);
}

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
// Positions are given in two ways:
//  - bedCrop:    the part of the image drawn at the bottom of the screen (the bed),
//                in the image's own pixels (imageSize).
//  - shotOrigin: where the shot starts, and where the aim starts from. The shooting hand.
//                x and y are PERCENT of the whole character image (0 = left/top, 100 = right/bottom).
//  - mouth:      centre of the mouth for lip sync, same percent rule as shotOrigin.
//  - cardCrop:   the passport-size picture on the character card: a 3:4 part of the image
//                (head and shoulders), in the image's own pixels.
//
// Tuned on assets/mosquito-killer-character-sleeping-man-2026-12-13.jpg:
// the hand on the chest is at about x 411, y 1130 px (45.7%, 70.6%).
// The mouth is at about x 208, y 1170 px (23.1%, 73.1%).
const CHARACTERS = [
  {
    id: "sleeping-man",
    name: CHARACTER_NAME,
    image: "assets/mosquito-killer-character-sleeping-man-2026-12-13.jpg",
    imageSize: { w: 900, h: 1600 },
    voice: "assets/mosquito-killed-character-voice-cut-2026-12-13.wav",
    // Loudness of the voice clip, one value every 20 ms (0 = silent, 1 = loudest).
    // The mouth closes when the clip ends (seconds).
    lipsync: {
      frameSeconds: 0.02,
      seconds: 1.18,
      levels: [0.0, 0.06, 0.13, 0.13, 0.14, 0.15, 0.13, 0.16, 0.13, 0.14, 0.08, 0.08, 0.11, 0.32, 0.56, 0.58, 0.55, 0.66, 0.94, 1, 0.99, 0.91, 0.97, 0.72, 0.39, 0.35, 0.49, 0.8, 0.71, 0.73, 0.51, 0.31, 0.28, 0.23, 0.36, 0.72, 0.87, 0.93, 0.97, 0.84, 0.76, 0.7, 0.5, 0.48, 0.53, 0.54, 0.53, 0.57, 0.63, 0.82, 0.84, 0.91, 0.76, 0.89, 0.88, 0.77, 0.57, 0.37, 0.13],
    },
    bedCrop: { x: 0, y: 985, w: 900, h: 385 },
    cardCrop: { x: 0, y: 930, w: 300, h: 400 },
    shotOrigin: { x: 45.7, y: 70.6 },
    mouth: { x: 23.1, y: 73.1 },
  },
];
