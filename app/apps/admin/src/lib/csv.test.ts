// Runnable check (no test framework in admin): `npx tsx apps/admin/src/lib/csv.test.ts`.
// Exits non-zero on failure.
import assert from 'node:assert';
import { escapeCell, toCsv } from './csv';

// RFC-4180 escaping
assert.equal(escapeCell('plain'), 'plain');
assert.equal(escapeCell('a,b'), '"a,b"', 'comma → wrapped');
assert.equal(escapeCell('a"b'), '"a""b"', 'quote → doubled + wrapped');
assert.equal(escapeCell('a\nb'), '"a\nb"', 'newline → wrapped');
assert.equal(escapeCell('a\r\nb'), '"a\r\nb"', 'CRLF → wrapped');

// Formula-injection guard: prefix a single quote, then still RFC-escape if needed
assert.equal(escapeCell('=cmd()'), "'=cmd()", '= guarded');
assert.equal(escapeCell('+1'), "'+1", '+ guarded');
assert.equal(escapeCell('-2'), "'-2", '- guarded');
assert.equal(escapeCell('@x'), "'@x", '@ guarded');
assert.equal(escapeCell('=a,b'), '"\'=a,b"', 'guard + comma → guarded then wrapped');
assert.equal(escapeCell('\t=x'), "'\t=x", 'leading TAB guarded (no RFC wrap: tab is not , " CR LF)');
assert.equal(escapeCell('\r=x'), '"\'\r=x"', 'leading CR guarded + RFC-wrapped (CR triggers wrap)');

// toCsv assembles rows with CRLF line endings
assert.equal(
  toCsv(['Navn', 'Email'], [['Ole', 'o@x.dk'], ['A,B', 'c@x.dk']]),
  'Navn,Email\r\nOle,o@x.dk\r\n"A,B",c@x.dk'
);

console.log('csv.test.ts: all assertions passed');
