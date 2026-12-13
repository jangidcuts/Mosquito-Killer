// ============================================================================
// DRAFT, owner must review; not legal advice.
//
// This file holds the age limit and the Terms and Privacy Policy text.
// It is used by the create-profile form (index.html) and by policy.html.
// To change the text or the age limit: edit this file and push to main.
// The change goes live on the next push (about a minute).
// When the text changes, also change POLICY_VERSION so it is clear which text
// each profile agreed to.
// ============================================================================

// Minimum age to create a profile on this device. Change this one number.
const POLICY_AGE_LIMIT = 18;

// Version of the text below. Saved with each profile when it is created.
const POLICY_VERSION = "draft-2";

// One-time notice shown before the first game and on the create-profile page.
// DRAFT: owner must review the wording before launch.
// The player must tap the button to continue. Stored once per device as
// noticeVersion. Change the version when the text changes, so it is shown again.
const POLICY_NOTICE = {
  version: "draft-1",
  title: "Before you play",
  button: "I understand",
  points: [
    {
      hinglish: "Yeh game 18 saal aur usse upar ke logon ke liye hai.",
      english: "This game is for people aged 18 and above.",
    },
    {
      hinglish: "Game mein character ki awaaz mein gaali (गाली) jaise shabd ho sakte hain.",
      english: "The game may contain abusive words (गाली) in the character's voice.",
    },
    {
      hinglish: "Sound effects ke liye headphones lagayein.",
      english: "Use headphones for the sound effects.",
    },
    {
      hinglish: "Awaaz itni rakhein ki aaram se sun sakein.",
      english: "Play at a comfortable volume.",
    },
  ],
};

const POLICY_TERMS = {
  title: "Terms of use",
  sections: [
    {
      heading: "1. The game",
      text: [
        "Mosquito Killer is a free tap game that runs in a web browser. Nothing needs to be installed, and there is no sign-in or account.",
      ],
    },
    {
      heading: "2. Who can create a profile",
      text: [
        "A profile can be created only by a player aged " + POLICY_AGE_LIMIT + " or older. A player under " + POLICY_AGE_LIMIT + " cannot create a profile on this device.",
      ],
    },
    {
      heading: "3. Playing",
      text: [
        "Play for fun. Please do not copy, resell or change the game and pass it off as your own.",
      ],
    },
    {
      heading: "4. Changes",
      text: [
        "The game or these terms may change. The latest text is always on this page.",
      ],
    },
    {
      heading: "5. Contact",
      text: [
        "[Owner to add contact details]",
      ],
    },
  ],
};

const POLICY_PRIVACY = {
  title: "Privacy Policy",
  sections: [
    {
      heading: "1. What is saved",
      text: [
        "Only on this device: the profile name, the level reached, the best score for each level, the chosen character, the sound setting, and the date and time the player agreed to these terms.",
      ],
    },
    {
      heading: "2. Age",
      text: [
        "The age typed in when a profile is created is checked against the age limit. The age itself is not saved.",
      ],
    },
    {
      heading: "3. Nothing is sent",
      text: [
        "The game does not send any data to a server. It has no sign-in, no account, no ads and no third-party services.",
      ],
    },
    {
      heading: "4. Your choices",
      text: [
        "You can reset a profile's progress from the profile list. Clearing this browser's site data removes all profiles on this device.",
      ],
    },
    {
      heading: "5. Contact",
      text: [
        "[Owner to add contact details]",
      ],
    },
  ],
};
