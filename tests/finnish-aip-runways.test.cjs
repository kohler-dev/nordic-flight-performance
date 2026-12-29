'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const runways = JSON.parse(fs.readFileSync(path.join(root, 'data/runways.json'), 'utf8'));
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

assert.equal(runways.records.length, 291, 'Runway dataset should contain 291 direction/position records');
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


// Additional current-AIP reduced declared-distance entries from 11 more aerodromes.
const reducedAip = (icao, designation, tora, toda = tora, asda = tora) => {
  const r = record(icao, designation);
  assert.equal(r.distanceType, 'intersection');
  assert.deepEqual([r.toraM, r.todaM, r.asdaM, r.ldaM], [tora, toda, asda, null],
    icao + ' ' + designation + ' AIP reduced declared distances');
  assert.equal(r.sourceDocument, 'AIP Finland AD 2.13 REDUCED DECLARED DISTANCES');
  assert.equal(r.verificationStatus, 'published-AIP-reduced-declared-distances');
  assert.equal(r.estimated, false);
  assert.ok(r.sourceUrl && /ais\\.fi\\/eaip\\//.test(r.sourceUrl));
  assert.ok(r.sourceEffective.includes('007/2026'));
};
const additionalIntersections = [
  // Helsinki-Vantaa (EFHK): AIP values are TORA / TODA / ASDA; LDA is not published.
  ['EFHK', '04L (WS)', 1942], ['EFHK', '04L (WY)', 2948], ['EFHK', '22R (WH)', 2945],
  ['EFHK', '04R (PS)', 3283, 3343, 3283], ['EFHK', '04R (ZG)', 1639, 1699, 1639],
  ['EFHK', '04R (ZL)', 2570, 2630, 2570], ['EFHK', '04R (ZR)', 3200, 3260, 3200],
  ['EFHK', '04R (ZS)', 3283, 3343, 3283], ['EFHK', '22L (PD, ZD)', 2466, 2556, 2466],
  ['EFHK', '22L (PG)', 1886, 1976, 1886], ['EFHK', '22L (Y)', 2570, 2660, 2570],
  ['EFHK', '22L (ZB)', 3411, 3501, 3411], ['EFHK', '22L (ZG)', 1886, 1976, 1886],
  ['EFHK', '15 (DEP POINT V)', 1950], ['EFHK', '15 (YF)', 1280], ['EFHK', '15 (Z)', 2156],
  ['EFHK', '33 (CL)', 2524], ['EFHK', '33 (YF)', 1660], ['EFHK', '33 (YH)', 1981],
  ['EFHK', '33 (YL)', 2524],
  // Joensuu, Kuusamo and Kajaani.
  ['EFJO', '10 (A)', 1401], ['EFJO', '10 (B)', 1967], ['EFJO', '28 (A)', 1121],
  ['EFKS', '12 (A)', 2362], ['EFKI', '07 (A)', 2071],
  // Ivalo.
  ['EFIV', '04 (E)', 1389], ['EFIV', '22 (B)', 1784], ['EFIV', '22 (C)', 1972],
  ['EFIV', '22 (E)', 1166],
  // Pori.
  ['EFPO', '12 (B)', 1952], ['EFPO', '12 (C)', 1435], ['EFPO', '12 (V)', 1868],
  ['EFPO', '12 (W)', 2251], ['EFPO', '12 (Y)', 1435], ['EFPO', '30 (D)', 1476],
  ['EFPO', '30 (E)', 2006],
  // Kuopio.
  ['EFKU', '15 (B)', 1990], ['EFKU', '15 (C)', 1500], ['EFKU', '15 (J)', 1990],
  ['EFKU', '15 (S)', 2361], ['EFKU', '33 (C)', 1345], ['EFKU', '33 (D)', 2077],
  ['EFKU', '33 (E)', 2498],
  // Rovaniemi.
  ['EFRO', '03 (B)', 2131], ['EFRO', '03 (C)', 1282], ['EFRO', '03 (H)', 1802],
  ['EFRO', '03 (J)', 1231], ['EFRO', '03 (L)', 2482], ['EFRO', '03 (N)', 1802],
  ['EFRO', '21 (C)', 1742], ['EFRO', '21 (D)', 2523], ['EFRO', '21 (G)', 2511],
  ['EFRO', '21 (H)', 1222], ['EFRO', '21 (J)', 1800], ['EFRO', '21 (N)', 1222],
  // Utti, Halli and Kokkola-Pietarsaari.
  ['EFUT', '07 (A)', 1091], ['EFUT', '07 (B)', 1396], ['EFUT', '07 (C)', 1514],
  ['EFUT', '25 (A)', 918],
  ['EFHA', '08 (A)', 2433], ['EFHA', '08 (G)', 2433], ['EFHA', '08 (H)', 2574],
  ['EFHA', '26 (C)', 1703], ['EFHA', '26 (F)', 2266],
  ['EFKK', '01 (A)', 1261], ['EFKK', '19 (A)', 1261], ['EFKK', '19 (RWY 11/29)', 1524]
];
for (const [icao, designation, tora, toda, asda] of additionalIntersections) {
  reducedAip(icao, designation, tora, toda, asda);
}
assert.equal(additionalIntersections.length, 67, 'All 67 newly audited AIP positions must be asserted');
assert.equal(new Set(additionalIntersections.map(([icao]) => icao)).size, 11,
  'The additional intersection data should cover 11 more aerodromes');

assert.equal(runways.records.filter(r => r.distanceType === 'intersection').length, 89,
  'All 89 AIP reduced take-off positions should be recorded separately');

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

console.log('Finnish AIP runway coverage: 291 records across 84 ICAO identifiers, with no Swedish ICAO codes.');
console.log('Eleven more aerodromes: 67 additional reduced take-off positions verified; 89 intersections are now recorded overall.');
console.log('Pudasjärvi and Pyhäsalmi current AIP values corrected; Vaala AD 2.13 NIL retained without inferred declared distances.');
console.log('Reduced take-off positions are excluded from landing selection; all airport directory and runway checks passed.');
