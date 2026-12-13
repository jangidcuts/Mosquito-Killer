# Mosquito Killer

A 100-level tap game for a tablet browser. A mosquito flies across the screen. Tap it and the character on the bed shoots from a fixed spot, in whatever direction you tapped. Miss 3 mosquitoes and it is game over.

Plain HTML, CSS and JavaScript. No install, no sign-in, no server. Nothing is sent anywhere.

## How to open it on a tablet

1. Copy this whole folder to the tablet (or download it as a zip and unzip it).
2. Open `index.html` in the tablet's browser.
3. Tap Start, create a profile, and play.

It runs inside the browser. It is not an app to install.

## Rules

- Each level has `10 + 2 × (level − 1)` mosquitoes. Level 1 has 10, level 100 has 208.
- Mosquitoes get faster and arrive more often as the level goes up:
  - Speed: `90 + 1.5 × (level − 1)` pixels per second, on a 1000 px wide screen. It scales with the screen width.
  - Gap between new spawns: `max(420, 1100 − 7 × (level − 1))` milliseconds.
  - At level 1: gap 1100 ms, speed 90 px/s. At level 50: gap 757 ms, speed 163.5 px/s. At level 100: gap 420 ms (the minimum), speed 238.5 px/s.
- Groups: from level 11 on, a spawn can bring 2 or 3 mosquitoes in together. They enter at the same moment, at slightly different heights and spacing, so they do not overlap. A spawn never puts more mosquitoes on screen than the level still needs.
  - Levels 1–10: single mosquitoes only.
  - Levels 11–30: 25% of spawns are pairs.
  - Levels 31–70: 40% of spawns are pairs and 15% are triples.
  - Levels 71–100: 25% of spawns are pairs and 50% are triples.
  - The chances are in the `MOSQUITO_GROUPS` list in `config.js`. Each mosquito in a group counts once toward the level total.
- A mosquito that flies off the screen without being tapped counts as a miss. Each mosquito in a group counts separately.
- 3 misses = game over. Restart replays the same level from the start.
- Clearing a level unlocks the next one.
- Score for a level: 10 points per kill, minus 25 per miss (never below 0). The best score for each level is kept.
- Mosquito sounds: the rising buzz plays when a mosquito enters, and the falling buzz plays when it leaves. Each kill plays the character's voice, and the mouth moves with it.

## Screen and HUD

- Start screen: the logo, then the game name, then the "Powered by" line.
- Menu: pick a character, see the next level and best score, turn sound on or off.
- In the game, the top bar shows the level, "Missed x/3" and "Left" (mosquitoes still to kill).

## Where progress is saved

Progress is saved only in this browser on this device (browser local storage), under the key `mosquitoKiller.v1` (set in `config.js`). Nothing is uploaded.

- Each profile keeps its unlocked level, best score per level, selected character and sound setting.
- "Reset progress" on the profile list clears one profile's levels and best scores.
- Clearing the browser's site data on the tablet deletes all profiles.

## Things you can change

All of these are in `config.js`:

- "Powered by" text: `GAME_CONFIG.POWERED_BY` (currently "Powered by Jangid Cuts").
- Character name: `CHARACTER_NAME` (currently a placeholder, "Amitabh Bachchan"). It is used in one place only.
- Line under the character name: `GAME_CONFIG.CHARACTER_SUBLINE` (currently "Subscribe").
- Game name: `GAME_CONFIG.GAME_NAME`.
- Mosquito sounds: `MOSQUITO_BUZZ_SOUNDS` (enter first, exit second).
- Mosquito groups: `MOSQUITO_GROUPS` (which levels can bring pairs or triples, and how often). Set a chance to 0 to switch a band off.

### Adding a character

Add one entry to the `CHARACTERS` list in `config.js` with:

- `image`: the character picture (900 × 1600 is the size used now).
- `voice`: the voice clip played on each kill.
- `lipsync.levels`: how loud the voice is, one number from 0 to 1 every 20 ms. The mouth opens and closes with these numbers.
- `bedCrop`: the part of the picture drawn at the bottom of the screen (the bed).
- `muzzle`: the fixed spot the character shoots from.
- `mouth`: the centre of the mouth.

The first entry in the list is the default character.

## Files

- `index.html`: the screens.
- `style.css`: the look.
- `config.js`: names, character settings and sounds (the file to edit).
- `game.js`: the game logic.
- `assets/`: logo, character pictures and sound clips.

## Known limits

- Tested in a desktop Chromium browser with a tablet-sized screen. The sound and lip-sync timing still need a check on a real tablet.
- The character name is a placeholder until the final name is confirmed.
