/**
 * Google Play store assets for the PL Showet app.
 *
 * Play only: goldie's iPhone and iPad devices need an iOS simulator, which
 * needs a macOS host, and this repo is driven from Windows. The App Store set
 * has to be produced on a Mac.
 *
 * Captured on a physical Redmi Note 14 Pro rather than an emulator, for one
 * reason: every screen worth marketing is behind the member login, and goldie
 * installs with `adb install -r`, which keeps app data. A device that is
 * already signed in therefore stays signed in across every capture, so no flow
 * here contains a credential and none ever needs to. An emulator would start
 * signed out and would have forced the password into these files.
 *
 * goldie only auto-selects serials beginning with "emulator-", so the capture
 * run pins the phone explicitly:
 *
 *   GOLDIE_ANDROID_SERIAL=<serial> GOLDIE_CONFIG=goldie/goldie.config.ts goldie capture
 *
 * The scenes are all signed-in screens on purpose. The signed-out player in the
 * current preview build has its video pinned to the top of the stage and does
 * not autoplay, so it is deliberately not marketed here.
 *
 * SCENE IDS ARE LOAD-BEARING. `out/raw/<device>/<id>.png` is how a capture is
 * found again, so renaming an id orphans its screenshot and forces a new
 * capture run with the phone attached. The five tiles below therefore keep the
 * ids the October capture wrote, and the copy was matched to those screens
 * rather than the other way round.
 */

const APP_ROOT = "C:/ObsidianX Projects/PL-Showet";

const config = {
  appRoot: APP_ROOT,

  /* iOS fields are unused while `devices` holds no Apple device; they are kept
     so the same config can grow an App Store set on a Mac without a rewrite. */
  appPath: "./ios/build/PLShowet.app",
  bundleId: "com.kaltoft.plshowet",

  android: {
    appPath: "../.goldie-tmp/plshowet-preview.apk",
    applicationId: "com.kaltoft.plshowet",
  },

  devices: ["pixel-10-pro"],
  locales: ["da-DK"],
  appearance: "dark",

  frame: { variant: { "iphone-6.9": "17-pro-blue" } },

  theme: {
    /* The app's own ground, not a backdrop chosen to sit behind it. Every stop
       is a colour the app itself paints: #1A1020 and #130019 are its raised
       panels, #0D0013 is the shell ground the tabs and the player land on, and
       #0A0010 is the foot of the player's own fade. Top to bottom it is the
       same lift-to-black the app has, so a tile reads as more of the product.

       It must stay ONE linear-gradient: goldie matches the whole string against
       /^linear-gradient\((.*)\)$/ and hands anything else to canvas as a plain
       fillStyle, so a layered or radial value silently paints every tile solid
       black. Extra stops are how this gets depth instead. */
    background: "linear-gradient(170deg, #1A1020 0%, #130019 38%, #0D0013 72%, #0A0010 100%)",
    /* The landing hero's exact pair — see Hero.native.tsx, where the display
       line is #FAF9FB and its body copy is rgba(250,249,251,0.72). Gold is
       deliberately absent from the copy band: the screenshots are already full
       of it, so letting the type stay quiet keeps the accent where the product
       puts it rather than competing with it at thumbnail size. */
    headlineColor: "#FAF9FB",
    subheadColor: "rgba(250,249,251,0.72)",
    /* The app's own typefaces, registered from ./fonts below. Anton sets the
       display line and Inter the body, which is the pairing
       `theme/font/family.ts` calls `landingFont.display` and `landingFont.body`. */
    fontFamily: '"PL Showet", sans-serif',
    /* One family, two weights, because goldie styles the whole copy band from a
       single `fontFamily` and separates headline from subhead only by weight
       (700 and 400). Registering the two faces as the two weights of one family
       is what lets one tile hold both. ./fonts/build-fonts.mjs writes these and
       explains why Anton has to be restamped as a 700. */
    fontFiles: [
      {
        family: "PL Showet",
        files: {
          400: "./fonts/PLShowet-400-Inter.ttf",
          700: "./fonts/PLShowet-700-Anton.ttf",
        },
      },
    ],
    /* This value reaches `classic` only, which in this strip means the Fixtures
       tile — and that tile is what sets it. Its headline is 75 characters and
       wraps to four lines, with a three-line subhead under it, so it needs 0.39
       of the tile before the phone may start. The other four tiles carry their
       band in goldie/render.mjs, which gives each layout one sized for the copy
       it holds. */
    copyHeightRatio: 0.37,
    deviceWidthRatio: 0.82,
    /* Every scene names its own layout below, so the template never applies —
       it is pinned to uniform only so nothing competes with those choices.
       Layout is chosen per scene because the angled layouts deliberately run
       the phone off the tile edge, which crops the bottom of the screen: a
       scene whose message lives at the foot cannot take one, and neither can a
       scene whose copy is long. */
    template: "uniform",
    layout: "classic",
  },

  store: {
    name: "PL Showet",
    subtitle: { "da-DK": "Det danske PL-klubhus" },
    developer: "PL Showet",
    category: "Sport",
    rating: 4.8,
    ratingCount: "1.2K anmeldelser",
    ageRating: "4+",
    price: "Gratis",
    description: {
      "da-DK":
        "PL Showet er det danske klubhus for Premier League. Hør ugentlige analyser, " +
        "transferrygter og klubsnak fra PL Showet, Clubhouse, Transfer Showet, Specials og On Tour " +
        "— på lyd og video, samlet ét sted.\n\n" +
        "Som medlem af PL Klubben får du dit eget medlemskort, eksklusive rabatkoder, " +
        "rejser til medlemspris og er automatisk med i den ugentlige lodtrækning om " +
        "ugens præmie. Spil Power Fixtures mod dine venner og resten af fanskaren om " +
        "håneretten og præmier.",
    },
  },

  /* Scene order is the store strip, left to right, and the copy is the client's
     own, used verbatim. Five tiles, one per message: what the club is, the
     card, Fixtures, the weekly draw, and lyd/video. */
  scenes: [
    /* Tile 1. Two tilted screens stepping diagonally — the show grid in front,
       Fixtures behind it. The headline claims breadth, so the tile has to show
       breadth: one screenshot of one screen would undercut it. */
    {
      kind: "screenshot",
      id: "podcasts",
      flow: "store-03-podcasts",
      layout: "duo-tilt",
      secondScene: "fixtures",
      headline: { "da-DK": "Danmarks største Premier League-klubhus" },
      subhead: {
        "da-DK":
          "Du får podcasts + videoudsendelser, vores gættespil Fixtures, ugentlige lodtrækninger, rejser & meget andet!",
      },
    },
    /* Tile 2. Whole, centred and unrotated: the card is the strongest single
       image in the app, and anything that crops or angles it costs the tile its
       subject. `hero` rather than `classic` so it gets its own copy band — the
       card needs far less room above it than Fixtures does, and sharing
       `copyHeightRatio` with that tile would have shrunk this phone to fit a
       headline it does not have. */
    {
      kind: "screenshot",
      id: "medlemskort",
      flow: "store-01-medlemskort",
      layout: "hero",
      headline: { "da-DK": "Dit digitale medlemskort - lige ved hånden!" },
      subhead: { "da-DK": "Du får adgang til en række rabatter og fordele med kortet." },
    },
    /* Tile 3. The longest copy in the strip by a distance, so `classic` is not
       a style choice here: it is the only layout whose device yields to the
       copy instead of being run over by it. */
    {
      kind: "screenshot",
      id: "fixtures",
      flow: "store-05-fixtures",
      layout: "classic",
      headline: { "da-DK": "Spil Fixtures: Gæt på PL-kampene & slå dine venner + andre PL-fans hver uge!" },
      subhead: {
        "da-DK":
          "Hver runde kan du gætte med og dyste mod andre PL-fans - med lækre præmier på højkant undervejs!",
      },
    },
    /* Tile 4. Flat but off-centre, copy ranged left, phone pushed bottom right.
       A straight device between the angled ones keeps the strip from reading as
       one effect applied five times, and the prize card sits mid-screen where
       nothing crops it. */
    {
      kind: "screenshot",
      id: "lodtraekning",
      flow: "store-04-lodtraekning",
      layout: "offset",
      headline: { "da-DK": "Lodtrækninger om lækre præmier - hver uge!" },
      subhead: {
        "da-DK":
          "Som medlem er du helt automatisk med, når vi hver uge trækker heldige vindere af fede PL-præmier.",
      },
    },
    /* Tile 5. The video player, and specifically this screenshot: the lyd/video
       toggle is visible at the foot of it, so one tile proves the whole claim —
       the same episode, either way, switched in place.

       A two-screen layout would have said it more literally, with the disc
       player beside the video. It is not available: goldie's second device can
       only borrow from another scene in this config, and a strip of five has no
       room for the audio player as a sixth. The toggle does the work instead.
       `store-02-afspiller` stays in the flows, and its capture on disk, for
       whenever the strip grows. */
    {
      kind: "screenshot",
      id: "videoafspiller",
      flow: "store-06-videoafspiller",
      layout: "tilt",
      headline: { "da-DK": "Få en podcasts & content - på lyd & video!" },
      subhead: { "da-DK": "Du kan både se & lytte til dine favoritudsendelser." },
    },

    {
      kind: "preview",
      id: "preview",
      segments: [
        { id: "klubhus", flow: "store-preview-01-klubhus" },
        { id: "podcasts", flow: "store-preview-02-podcasts" },
        { id: "afspil", flow: "store-preview-03-afspil" },
        { id: "fixtures", flow: "store-preview-04-fixtures", holdSeconds: 1 },
      ],
    },
  ],
};

export default config;
