'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const runways = JSON.parse(fs.readFileSync(path.join(root, 'data/runways.json'), 'utf8'));
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

assert.equal(runways.records.length, 224, 'Runway dataset should contain 224 direction/position records');
assert.equal(new Set(runways.records.map(r => r.icao)).size, 84,
  'Runway data should cover 84 Finnish ICAO identifiers, including supplemental records');
assert.ok(runways.records.every(r => /^EF[A-Z0-9]{2}$/.test(r.icao)),
  'Runway records must be Finland-only');
assert.ok(!runways.records.some(r => /^ES/.test(r.icao)),
  'No Swedish aerodrome records may remain');

const record = (icao, designation) => {
  const found = runways.records.find(r => r.icao === icao && r.runwayDesignator === designation);
  assert.ok(found, 'Missing runway record ' + icao + ' ' + designation);
  return found;
};
const full = (icao, designation, expected) => {
  const r = record(icao, designation);
  assert.deepEqual([r.toraM, r.todaM, r.asdaM, r.ldaM], expected,
    icao + ' ' + designation + ' published declared distances');
  assert.equal(r.verificationStatus, 'published-AIP-declared-distances');
  assert.equal(r.estimated, false);
  assert.ok(r.sourceUrl && r.sourceEffective.includes('007/2026'));
};
const reduced = (icao, designation, distance) => {
  const r = record(icao, designation);
  assert.equal(r.distanceType, 'intersection');
  assert.deepEqual([r.toraM, r.todaM, r.asdaM, r.ldaM], [distance, distance, distance, null]);
  assert.equal(r.verificationStatus, 'published-AIP-reduced-declared-distances');
  assert.equal(r.estimated, false);
  assert.ok(r.sourceUrl);
};

// Nine additional AIP aerodromes with full runway-end distances.
full('EFKE', '18', [2503, 2503, 2503, 2503]);
full('EFKE', '36', [2503, 2503, 2503, 2503]);
full('EFKT', '16', [2500, 2500, 2500, 2500]);
full('EFKT', '34', [2500, 2500, 2500, 2500]);
full('EFMA', '03', [1903, 1903, 1903, 1903]);
full('EFMA', '21', [1903, 1903, 1903, 1903]);
full('EFOU', '12', [2501, 2501, 2501, 2501]);
full('EFOU', '30', [2501, 2501, 2501, 2501]);
full('EFMI', '11', [1702, 1702, 1702, 1453]);
full('EFMI', '29', [1702, 1702, 1702, 1602]);
full('EFSA', '12', [2300, 2300, 2300, 2300]);
full('EFSA', '30', [2300, 2300, 2300, 2300]);
full('EFSI', '14', [2000, 2000, 2000, 2000]);
full('EFSI', '32', [2000, 2000, 2000, 2000]);
full('EFVA', '16', [2500, 2500, 2500, 2500]);
full('EFVA', '34', [2500, 2500, 2500, 2500]);
full('EFJY', '12', [2601, 2601, 2601, 2601]);
full('EFJY', '30', [2601, 2601, 2601, 2601]);

// Reduced declared distances are take-off-only positions and have no LDA.
reduced('EFKE', '18 (A)', 1203);
reduced('EFKE', '36 (A)', 1323);
reduced('EFKE', '36 (B)', 1638);
reduced('EFKT', '16 (L)', 1960);
reduced('EFKT', '34 (A)', 1952);
reduced('EFKT', '34 (G)', 1613);
reduced('EFMA', '21 (A)', 1392);
reduced('EFOU', '12 (B)', 2095);
reduced('EFOU', '12 (C)', 1409);
reduced('EFOU', '12 (M)', 2095);
reduced('EFOU', '30 (D)', 1753);
reduced('EFOU', '30 (P)', 1444);
reduced('EFMI', '29 (A)', 1061);
reduced('EFSA', '12 (A)', 1781);
reduced('EFVA', '16 (DEP POINT 16-N)', 2000);
reduced('EFVA', '34 (A)', 1529);
reduced('EFVA', '34 (B)', 2128);
reduced('EFJY', '12 (C)', 1566);
reduced('EFJY', '12 (H)', 1566);
reduced('EFJY', '12 (J)', 2281);
reduced('EFJY', '30 (D)', 2092);
reduced('EFJY', '30 (G)', 2092);

assert.equal(runways.records.filter(r => r.distanceType === 'intersection').length, 22,
  'All 22 AIP reduced take-off positions should be recorded separately');

// AIP AD 2.12 and AD 2.13 updates: physical runway dimensions are not substitutes for declared distances.
for (const end of ['08', '26']) {
  const r = record('EFPU', end);
  assert.deepEqual([r.toraM, r.todaM, r.asdaM, r.ldaM], [null, null, null, 1990]);
  assert.equal(r.runwayLengthM, 1990);
  assert.equal(r.runwaySurface, 'asphalt');
  assert.equal(r.verificationStatus, 'published-AIP-LDA-only');
}
for (const [end, lda] of [['15', 1105], ['33', 1022]]) {
  const r = record('EFPY', end);
  assert.deepEqual([r.toraM, r.todaM, r.asdaM, r.ldaM], [null, null, null, lda]);
  assert.equal(r.runwayLengthM, 1169);
  assert.equal(r.runwaySurface, 'asphalt');
  assert.equal(r.verificationStatus, 'published-AIP-LDA-only');
}
for (const end of ['09', '27']) {
  const r = record('EFVL', end);
  assert.deepEqual([r.toraM, r.todaM, r.asdaM, r.ldaM], [null, null, null, null]);
  assert.equal(r.runwayLengthM, 800);
  assert.equal(r.runwaySurface, 'gravel');
  assert.equal(r.verificationStatus, 'published-AIP-physical-characteristics-declared-distances-NIL');
}

// Check the operational UI keeps reduced take-off positions out of landing runway selection.
assert.ok(index.includes("(!landing||r.distanceType!=='intersection')"),
  'Landing selector must exclude reduced take-off positions');
assert.ok(index.includes("if(selectedAirport)renderRunways(true)"),
  'Operation changes must refresh runway options and preserve a compatible full-runway selection');
assert.ok(index.includes('reduced take-off position'),
  'The selector should label reduced AIP positions as take-off-only');
assert.ok(index.includes('NO DECLARED DISTANCES PUBLISHED'),
  'AIP NIL runways must be labelled rather than appearing to have zero distances');

const directory = JSON.parse(zlib.inflateSync(Buffer.from(
  fs.readFileSync(path.join(root, 'data/airports.json.zlib.b64'), 'utf8').trim(), 'base64'
)).toString('utf8'));
assert.equal(directory.airports.length, 82);
for (const icao of ['EFKE', 'EFKT', 'EFMA', 'EFOU', 'EFMI', 'EFSA', 'EFSI', 'EFVA', 'EFJY', 'EFVL']) {
  assert.ok(directory.airports.some(a => a.icao === icao), 'New AIP aerodrome missing from directory: ' + icao);
}

console.log('Finnish AIP runway coverage: 224 records across 84 ICAO identifiers, with no Swedish ICAO codes.');
console.log('Nine additional aerodromes: 18 full declared runway ends and 22 reduced take-off positions verified.');
console.log('Pudasjärvi and Pyhäsalmi current AIP values corrected; Vaala AD 2.13 NIL retained without inferred declared distances.');
console.log('Reduced take-off positions are excluded from landing selection; all airport directory and runway checks passed.');
