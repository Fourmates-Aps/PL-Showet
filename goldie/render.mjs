/**
 * Runs goldie against a pinned, locally patched copy of the CLI.
 *
 *   node goldie/render.mjs frame
 *   node goldie/render.mjs frame manifest
 *   node goldie/render.mjs capture          (needs the phone on adb)
 *
 * WHY THIS EXISTS AT ALL. Two of the client's requests cannot be expressed in
 * goldie.config.ts, because goldie keeps both settings as module constants:
 *
 *   1. "make the text a little bigger" — type size is TYPE.headlineSize and
 *      TYPE.subheadSize, fractions of the tile width with no config knob.
 *   2. the device sizes and positions the client already approved — the stock
 *      angled layouts put a 972px phone on a 1080px tile, which with the
 *      rotation added runs off BOTH side edges and cuts through the bezel.
 *      Measuring the approved October tiles puts their devices at roughly 600
 *      to 660px, centred, whole. That is the look this restores.
 *
 * Both are small numeric edits, so rather than fork goldie this installs the
 * published package and rewrites those constants on the way through. Every
 * replacement asserts it matched exactly once, so a version whose source has
 * moved fails loudly here instead of silently rendering the stock geometry.
 *
 * WHY THE VERSION IS PINNED. The config was built against 0.4.0. `goldie@0`
 * now resolves to 0.5.0, and while the two agree on everything patched below,
 * floating the major range means a future release can change the composition
 * of assets that are already on the store. The pin is the whole point; bump it
 * deliberately, then re-render and look at the tiles.
 */

import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GOLDIE_VERSION = "0.4.0";

const HERE = dirname(fileURLToPath(import.meta.url));
const PREFIX = join(HERE, ".goldie");
const CLI = join(PREFIX, "node_modules", "goldie", "dist", "cli.js");
/** The untouched CLI, kept so every run patches from pristine source rather than re-patching itself. */
const PRISTINE = join(PREFIX, "node_modules", "goldie", "dist", "cli.pristine.js");

/**
 * Type scale. 1.12 reads as "a little bigger" rather than a redesign: the
 * headline goes from 89px to 99px on a 1080px tile, the subhead from 41 to 46.
 * Anything much past this and the Fixtures headline — 75 characters, four
 * lines — starts squeezing its phone out of the tile.
 */
const TYPE_SCALE = 1.22;

/**
 * Layout geometry, one entry per layout this strip uses.
 *
 * `fitBelowCopy` is the important part. Stock, every angled layout pins its
 * device at a fixed y and a fixed size, so copy that outgrows the band runs
 * over the phone — and this strip's copy is long. With it set, the device is
 * fitted into whatever room is left under the copy, exactly as `classic` does:
 * always whole, always centred, as large as fits. Each layout then only needs
 * its band to match the tile it carries, and the device follows.
 *
 * `widthRatio` is deliberately generous at 0.95; it is an upper bound and the
 * height of the remaining space is what actually decides the size here.
 */
const LAYOUTS = {
  /* Tile 5, the video player. Band sized for a 3-line headline over 2 lines. */
  tilt: {
    find: `copy: { position: "top", align: "center", heightRatio: 0.24 },\n    devices: single({ widthRatio: 0.9, x: 0.5, y: 0.75, rotate: -8 })`,
    replace: `copy: { position: "top", align: "center", heightRatio: 0.27 },\n    devices: single({ widthRatio: 0.95, x: 0.5, y: 0.5, rotate: -8, fitBelowCopy: true })`,
  },
  /* Tile 2, the membership card. Same band; the card has to stay uncropped,
     so this one is not rotated. */
  hero: {
    find: `copy: { position: "top", align: "center", heightRatio: 0.24 },\n    devices: single({ widthRatio: 0.95, x: 0.5, y: 0.74 })`,
    replace: `copy: { position: "top", align: "center", heightRatio: 0.25 },\n    devices: single({ widthRatio: 0.95, x: 0.5, y: 0.5, fitBelowCopy: true })`,
  },
  /* Tile 4, the weekly draw. Three lines over three, so a taller band. The
     copy stays ranged left, which is what distinguishes this tile; only the
     device centres. */
  offset: {
    find: `copy: { position: "top", align: "left", heightRatio: 0.26 },\n    devices: single({ widthRatio: 0.9, x: 0.62, y: 0.76 })`,
    replace: `copy: { position: "top", align: "left", heightRatio: 0.27 },\n    devices: single({ widthRatio: 0.95, x: 0.5, y: 0.5, fitBelowCopy: true })`,
  },
  /* Tile 1, the opener. Two devices, so `fitBelowCopy` is no use — it would
     centre both on top of each other. These are placed by hand instead: the
     same diagonal step as stock, shrunk and dropped far enough to clear a
     3-over-3 band. The back phone still bleeds off the left edge, which is the
     composition, not an accident. */
  "duo-tilt": {
    find: `copy: { position: "top", align: "center", heightRatio: 0.24 },\n    devices: [\n      { widthRatio: 0.64, x: 0.3, y: 0.6, rotate: -6, capture: "secondary" },\n      { widthRatio: 0.7, x: 0.66, y: 0.74, rotate: -6, capture: "primary" }\n    ]`,
    replace: `copy: { position: "top", align: "center", heightRatio: 0.27 },\n    devices: [\n      { widthRatio: 0.58, x: 0.3, y: 0.627, rotate: -6, capture: "secondary" },\n      { widthRatio: 0.66, x: 0.62, y: 0.708, rotate: -6, capture: "primary" }\n    ]`,
  },
};

const install = () => {
  if (existsSync(CLI) || existsSync(PRISTINE)) return;

  mkdirSync(PREFIX, { recursive: true });

  /* Installed by running npm *inside* the directory rather than with --prefix:
     the repo path contains a space, and on Windows npm has to be spawned
     through a shell, which splits the unquoted --prefix value and resolves the
     tail against the cwd. Its own package.json keeps it from walking up and
     adopting the monorepo's. */
  writeFileSync(join(PREFIX, "package.json"), `${JSON.stringify({ name: "goldie-local", private: true }, null, 2)}\n`);

  console.log(`Installing goldie@${GOLDIE_VERSION} into ${PREFIX} ...`);
  execFileSync("npm", ["install", `goldie@${GOLDIE_VERSION}`, "--no-save", "--no-audit", "--no-fund"], {
    stdio: "inherit",
    cwd: PREFIX,
    shell: process.platform === "win32",
  });
};

const patch = () => {
  if (!existsSync(PRISTINE)) copyFileSync(CLI, PRISTINE);

  let source = readFileSync(PRISTINE, "utf8");

  const replace = (what, find, to) => {
    const hits = source.split(find).length - 1;
    if (hits !== 1) {
      throw new Error(
        `Patch "${what}" matched ${hits} times in goldie@${GOLDIE_VERSION}'s cli.js, expected exactly 1. ` +
          `The bundled source has moved — re-read dist/cli.js and update goldie/render.mjs.`,
      );
    }
    source = source.replace(find, to);
  };

  replace("headline size", "headlineSize: 0.082", `headlineSize: ${+(0.082 * TYPE_SCALE).toFixed(5)}`);
  replace("subhead size", "subheadSize: 0.038", `subheadSize: ${+(0.038 * TYPE_SCALE).toFixed(5)}`);

  for (const [name, { find, replace: to }] of Object.entries(LAYOUTS)) replace(`layout ${name}`, find, to);

  writeFileSync(CLI, source);
};

install();
patch();

const result = spawnSync(process.execPath, [CLI, ...process.argv.slice(2)], {
  stdio: "inherit",
  cwd: join(HERE, ".."),
  env: { ...process.env, GOLDIE_CONFIG: join(HERE, "goldie.config.ts") },
});

process.exit(result.status ?? 1);
