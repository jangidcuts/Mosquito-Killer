# Mosquito Killer

A 100-level tap game for a tablet browser. A mosquito flies across the screen. Tap it and the character on the bed shoots from his shooting hand, in whatever direction you tapped. Miss 3 mosquitoes and it is game over.

Plain HTML, CSS and JavaScript. No install, no sign-in, no server. Nothing is sent anywhere.

## How to open it on a tablet

1. Copy this whole folder to the tablet (or download it as a zip and unzip it).
2. Open `index.html` in the tablet's browser.
3. Tap Start, read the one-time notice and tap "I understand", create a profile (name, age 18 or above, and the tick box), and play.

It runs inside the browser. It is not an app to install.

## Screens and flow

1. Splash: the logo, "Mosquito Killer", and the "Powered by" line. Tap Start.
2. One-time notice: shown the first time the game is started on a device (before the profile screens and before the first game). It says the game is for 18 and above, may contain abusive words in the character's voice, uses sound (headphones recommended), and should be played at a comfortable volume. The player must tap "I understand" to continue. The same text is on `policy.html`. The notice is not shown again on that device once accepted.
3. Profile list: one card per profile with the name and the level reached. Tap a card to open it, or "Create new". If no profile exists yet, the create form opens straight away (after the notice).
4. Create form: name (required), age 18 or above (required), and a tick box "I agree to the Terms and Privacy Policy" (required). The Terms and Privacy Policy links open `policy.html`. A profile is saved on this device only.
   - A player under 18 gets a short message: only players aged 18 or above can create a profile on this device. No profile is created.
   - "Reset progress" on the profile list clears that profile's levels and best scores. It asks for confirmation first.
4. Menu: shows the profile name and level, the character card (passport-size picture with the name below), the next level, the best score, and the sound on/off button.
5. Game: the top bar shows "Level N of 100", "Missed M / 3" and "Left K".

## Rules

- Each level has `10 + 2 × (level − 1)` mosquitoes. Level 1 has 10, level 100 has 208.
- Mosquitoes get faster and arrive more often as the level goes up:
  - Speed: level 1 is set so one mosquito stays on screen for exactly 8.2 seconds (the enter clip 2.8 s plus the exit clip 1.3 s, both played at half speed). Each level up adds 1/60 of the level 1 speed: `speed = level 1 speed × (1 + (level − 1) / 60)`. Higher levels are faster, and the buzz speeds up with them. The speed scales with the screen width.
  - Gap between new spawns: `max(420, 1100 − 7 × (level − 1))` milliseconds.
  - At level 1: gap 1100 ms. At level 50: gap 757 ms. At level 100: gap 420 ms (the minimum), and the speed is about 2.65 times the level 1 speed.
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
- Mosquito sounds: the buzz lasts for the whole flight. The enter clip (2.8 s) plays while the mosquito enters and flies to its path. The exit clip (1.3 s) plays while it flies out, from the path until it leaves the screen. A mosquito that is killed stops its buzz at once. One of the two enter/exit clips is used for each flight phase.
  - Sync: the clip is played at `0.5 × (mosquito speed ÷ level 1 speed)` (the 0.5 base rate is `MOSQUITO_SYNC.BASE_RATE` in `config.js`). So the buzz is slowed down at level 1 and speeds up in step with faster levels. Playback does not keep the original pitch, so a slower clip sounds lower.
  - Each kill plays the character's voice, and the mouth moves with it: a dark open mouth that opens and closes with the loudness of the voice, and closes when the clip ends. A new mosquito does not cut the voice.

## Screen and HUD

- The HUD sits at the top of the game screen: "Level N of 100", "Missed M / 3", and "Left K" (mosquitoes still to kill in this level).
- Text sizes scale with the screen, and the buttons are large for tablet use. Checked in landscape (1024 × 768) and portrait (768 × 1024).

## Age limit and policy

- The age limit is one number: `POLICY_AGE_LIMIT` in `policy.js` (currently 18).
- The one-time notice text is in `POLICY_NOTICE` in `policy.js` (Hinglish and English, marked as a draft for the owner to review). Its version is `POLICY_NOTICE.version`; changing it shows the notice again on every device.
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
- `fonts/`: the fonts, loaded from this folder (no outside requests). Bricolage Grotesque (headings and buttons) and Manrope (body text), both under the SIL Open Font License, with the license files next to them. Lohit Devanagari is a fallback only for the Hindi letters.

## Testing

- `test/run-test.js` (in the parent folder) runs the browser checks. It copies the current game, adds a test-only hook to the copy, and drives it with real mouse taps. It covers: the one-time notice (shown once, must be accepted), the 18+ check (17 and under blocked, 18 allowed), the kill voice, the buzz timing (each buzz starts with its mosquito and stops when it leaves, from a log), the level 1 rules (10 mosquitoes, 3 misses = game over, restart replays the same level, reload keeps progress), speed and sync numbers, the fonts, layout at 1024 × 768 landscape and 768 × 1024 portrait, and the policy page. It saves screenshots to `/tmp/mk-shots`.
- Run it with: `NO_PROXY=127.0.0.1,localhost no_proxy=127.0.0.1,localhost node test/run-test.js` (needs Chromium at `/usr/bin/chromium`).

## Known limits

- Tested in a desktop Chromium browser with tablet-sized screens. The buzz timing is checked from the game's log, not by ear. The real sound and lip-sync still need a check on a real tablet.
- The character name is a placeholder until the final name is confirmed.
- The age limit, the notice text and the policy text are drafts until the owner confirms them.
- The random choice between the enter and exit clips is not applied yet: each phase has one clip, and the sync needs them in order.
