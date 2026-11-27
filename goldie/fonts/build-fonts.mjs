/**
 * Copies the app's own typefaces next to the goldie config, so the store tiles
 * are set in exactly the faces the app renders with.
 *
 * The app pairs Anton (display) with Inter (body) — see
 * `app/apps/expo-app/theme/font/family.ts`, where `landingFont.display` is
 * Anton and `landingFont.body` is Inter. Both arrive through
 * `@expo-google-fonts/*`, so the .ttf files already sit in node_modules; this
 * copies them here rather than pointing the config at node_modules, which a
 * `pnpm install --force` or a clean checkout can empty. Store assets should not
 * stop rendering because a dependency tree was rebuilt.
 *
 * WHY ANTON IS REWRITTEN TO WEIGHT 700. goldie styles the whole copy band from
 * one `theme.fontFamily`, and picks the face inside it by weight: the headline
 * asks for 700, the subhead for 400 (TYPE.headlineWeight / TYPE.subheadWeight
 * in goldie's renderer). Two different faces in one tile is therefore only
 * possible by registering them as two weights of one family. Anton ships a
 * single cut that declares usWeightClass 400 — the same weight Inter Regular
 * declares — so registering both as-is is a collision and whichever face the
 * canvas happens to pick wins both lines.
 *
 * Stamping 700 into Anton's OS/2 table resolves it: Anton becomes the family's
 * bold, Inter Regular its regular, and the headline/subhead split lands exactly
 * where the app puts it. The glyphs are untouched — this changes two bytes of
 * metadata, not a single outline. Anton is OFL, which permits modification.
 *
 *   node goldie/fonts/build-fonts.mjs
 *
 * Re-run it after bumping either font package. The outputs are committed, so a
 * normal render never needs it.
 */

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const MODULES = join(HERE, "..", "..", "app", "node_modules", "@expo-google-fonts");

const ANTON_SRC = join(MODULES, "anton", "400Regular", "Anton_400Regular.ttf");
const INTER_SRC = join(MODULES, "inter", "400Regular", "Inter_400Regular.ttf");

/** Offset of OS/2's usWeightClass: the table directory gives the table, the field is 4 bytes in. */
const US_WEIGHT_CLASS_OFFSET = 4;

/** Locates a table in a TrueType file's directory. Returns its absolute offset. */
const tableOffset = (buffer, tag) => {
  const numTables = buffer.readUInt16BE(4);

  for (let i = 0; i < numTables; i++) {
    const record = 12 + i * 16;
    if (buffer.toString("ascii", record, record + 4) === tag) return buffer.readUInt32BE(record + 8);
  }

  throw new Error(`No ${tag} table in the font file`);
};

const readWeight = (buffer) => buffer.readUInt16BE(tableOffset(buffer, "OS/2") + US_WEIGHT_CLASS_OFFSET);

/**
 * Rewrites usWeightClass in place.
 *
 * The table checksums and `head.checkSumAdjustment` are deliberately left
 * stale. Nothing in this pipeline validates them — skia, FreeType and every
 * browser engine ignore them, and they exist for font-file integrity checks no
 * part of this toolchain performs. Recomputing them would mean reimplementing
 * the whole sfnt checksum scheme to change a field that is already correct
 * everywhere it is read.
 */
const withWeight = (buffer, weight) => {
  const out = Buffer.from(buffer);
  out.writeUInt16BE(weight, tableOffset(out, "OS/2") + US_WEIGHT_CLASS_OFFSET);
  return out;
};

mkdirSync(HERE, { recursive: true });

const anton = readFileSync(ANTON_SRC);
const inter = readFileSync(INTER_SRC);

const antonBold = withWeight(anton, 700);

writeFileSync(join(HERE, "PLShowet-700-Anton.ttf"), antonBold);
writeFileSync(join(HERE, "PLShowet-400-Inter.ttf"), inter);

console.log(`Anton  ${ANTON_SRC}`);
console.log(`       declared weight ${readWeight(anton)} -> ${readWeight(antonBold)}, written as PLShowet-700-Anton.ttf`);
console.log(`Inter  ${INTER_SRC}`);
console.log(`       declared weight ${readWeight(inter)} unchanged, written as PLShowet-400-Inter.ttf`);
