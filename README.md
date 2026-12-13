# Mosquito Killer

A 100-level tap game for a tablet browser. A mosquito flies across the screen. Tap it and the character on the bed shoots from his shooting hand, in whatever direction you tapped. Miss 3 mosquitoes and it is game over.

Plain HTML, CSS and JavaScript. No install, no sign-in, no server. Nothing is sent anywhere.

## How to open it on a tablet

1. Copy this whole folder to the tablet (or download it as a zip and unzip it).
2. Open `index.html` in the tablet's browser.
3. Tap Start, create a profile (name, age, and the tick box), and play.

It runs inside the browser. It is not an app to install.

## Screens and flow

1. Splash: the logo, "Mosquito Killer", and the "Powered by" line. Tap Start.
2. Profile list: one card per profile with the name and the level reached. Tap a card to open it, or "Create new". If no profile exists yet, the create form opens straight away.
3. Create form: name (required), age (required), and a tick box "I agree to the Terms and Privacy Policy" (required). The Terms and Privacy Policy links open `policy.html`. A profile is saved on this device only.
   - A player under the age limit gets a message that a parent or guardian must create the profile. No profile is created.
   - "Reset progress" on the profile list clears that profile's levels and best scores. It asks for confirmation first.
4. Menu: shows the profile name and level, the character card (passport-size picture with the name below), the next level, the best score, and the sound on/off button.
5. Game: the top bar shows "Level N of 100", "Missed M / 3" and "Left K".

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
- Mosquito sounds: the rising buzz plays when a mosquito enters, and the falling buzz plays when it leaves. Each kill plays the character's voice, and the mouth moves with it: a dark open mouth that opens and closes with the loudness of the voice, and closes when the clip ends.

## Screen and HUD

- The HUD sits at the top of the game screen: "Level N of 100", "Missed M / 3", and "Left K" (mosquitoes still to kill in this level).
- Text sizes scale with the screen, and the buttons are large for tablet use. Checked in landscape (1024 × 768) and portrait (768 × 1024).

## Age limit and policy

- The age limit is one number: `POLICY_AGE_LIMIT` in `policy.js` (currently 13, a placeholder for the owner to confirm).
- The Terms and Privacy Policy text is in one file: `policy.js` (`POLICY_TERMS` and `POLICY_PRIVACY`). `policy.html` only displays it.
- Both documents are marked DRAFT: owner must review; not legal advice. The owner must replace the draft text and fill in the contact details (the "[Owner to add contact details]" placeholders) before the game is shared widely.
- Each profile records the time it agreed and the policy version (`policyVersion` in `policy.js`). Changing the policy text means changing `policy.js` and, if it matters, bumping `POLICY_VERSION`. The change goes live on the next push.
- Age is not stored. It is only checked when the profile is created.

## Where progress is saved

Progress is saved only in this browser on this device (browser local storage), under the key `mosquitoKiller.v1` (set in `config.js`). Nothing is uploaded.

- Each profile keeps its name, the time it was created, the time it agreed to the policy and the policy version, its unlocked level, best score per level, selected character and sound setting.
- "Reset progress" on the profile list clears one profile's levels and best scores.
- Clearing the browser's site data on the tablet deletes all profiles.

## Things you can change

In `config.js`:

- "Powered by" text: `GAME_CONFIG.POWERED_BY` (currently "Powered by Jangid Cuts").
- Character name: `CHARACTER_NAME` (currently a placeholder, "Amitabh Bachchan"). It is used in one place only.
- Line under the character name: `GAME_CONFIG.CHARACTER_SUBLINE` (currently "Subscribe").
- Game name: `GAME_CONFIG.GAME_NAME`.
- Mosquito sounds: `MOSQUITO_BUZZ_SOUNDS` (enter first, exit second).
- Mosquito groups: `MOSQUITO_GROUPS` (which levels can bring pairs or triples, and how often). Set a chance to 0 to switch a band off.

In `policy.js`:

- Age limit: `POLICY_AGE_LIMIT`.
- Terms and Privacy Policy text and headings: `POLICY_TERMS`, `POLICY_PRIVACY`.

### Adding a character

Add one entry to the `CHARACTERS` list in `config.js` with:

- `image`: the character picture (900 × 1600 is the size used now), and `imageSize` with its width and height in pixels.
- `voice`: the voice clip played on each kill.
- `lipsync`: `seconds` (the clip length) and `levels`, how loud the voice is, one number from 0 to 1 every `frameSeconds` (0.02 = 20 ms). The mouth opens and closes with these numbers and closes when the clip ends.
- `bedCrop`: the part of the picture drawn at the bottom of the screen (the bed), in the picture's own pixels.
- `cardCrop`: the passport-size part of the picture on the character card (3:4, head and shoulders), in the picture's own pixels.
- `shotOrigin`: where the shot starts, and where the aim starts from. This is the shooting hand. x and y are **percent** of the whole picture (0 = left or top, 100 = right or bottom).
- `mouth`: the centre of the mouth for lip sync. Same percent rule as `shotOrigin`.

The first entry in the list is the default character.

## Files

- `index.html`: the screens.
- `style.css`: the look (one style for every screen, Midnight Cobalt palette).
- `config.js`: names, character settings, sounds and groups (the file to edit).
- `policy.js`: the age limit and the Terms and Privacy Policy text (the file to edit for policy changes).
- `policy.html`: the Terms and Privacy Policy page, read from `policy.js`.
- `game.js`: the game logic.
- `assets/`: logo, character pictures and sound clips.

## Testing

- `test/run-test.js` (in the parent folder) runs the browser checks: splash, profile flow, create form validation, the under-age block, HUD text, shot origin, lip sync, kills, game over, restart, reload keeping progress, reset, sound, level rules, groups, the policy page, and portrait layout. It saves screenshots to `/tmp/mk-shots`.

## Known limits

- Tested in a desktop Chromium browser with tablet-sized screens. The sound and lip-sync timing still need a check on a real tablet.
- The character name is a placeholder until the final name is confirmed.
- The age limit and the policy text are drafts until the owner confirms them.
