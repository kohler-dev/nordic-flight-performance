'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const airportPath = path.join(root, 'data/airports.json.zlib.b64');
const runwayPath = path.join(root, 'data/runways.json');
const indexPath = path.join(root, 'index.html');
const referencesPath = path.join(root, 'references.html');

const directory = JSON.parse(zlib.inflateSync(Buffer.from(fs.readFileSync(airportPath, 'utf8').trim(), 'base64')).toString('utf8'));
assert.equal(directory.count, 82, 'Finnish aerodrome directory seed count should be 82');
assert.equal(directory.airports.length, 82, 'Compressed directory should contain 82 entries');
assert.ok(directory.airports.every(a => a.country === 'Finland' && /^EF[A-Z0-9]{2}$/.test(a.icao)),
  'Aerodrome directory must contain Finnish ICAO locations only');
assert.ok(!directory.airports.some(a => a.country === 'Sweden' || /^ES/.test(a.icao)),
  'Swedish aerodromes must not remain in the directory');

const runways = JSON.parse(fs.readFileSync(runwayPath, 'utf8'));
assert.ok(runways.records.length > 0, 'Finnish runway dataset should not be empty');
assert.ok(runways.records.every(r => /^EF[A-Z0-9]{2}$/.test(r.icao)),
  'Runway data must contain Finnish ICAO locations only');
assert.ok(!runways.records.some(r => /^ES/.test(r.icao)),
  'Swedish runway records must not remain');
assert.ok(runways.records.some(r => r.icao === 'EFOP') && runways.records.some(r => r.icao === 'EFVP'),
  'Clearly labelled EFOP and EFVP runway-length proxy records should be retained');

const index = fs.readFileSync(indexPath, 'utf8');
assert.ok(!index.includes('AFM source register'), 'AFM source register should not appear on the calculator page');
assert.ok(!index.includes('manualSources'), 'Calculator page should not render the old AFM register');
assert.ok(index.includes('href="references.html">References &amp; sources</a>'),
  'Calculator page should link to the dedicated references page');
assert.ok(index.includes('SINGLE-ENGINE PISTON AIRCRAFT · FINLAND'), 'Calculator header should be Finland-only');
assert.ok(!index.includes('FINLAND + SWEDEN'), 'Calculator header must not refer to Sweden');

const references = fs.readFileSync(referencesPath, 'utf8');
assert.ok(references.includes('AFM / POH source register'), 'AFM / POH register should be on the references page');
for (const id of ['source-da40d', 'source-da40ng', 'source-dv20', 'source-c150h']) {
  assert.ok(references.includes('id="' + id + '"'), 'Missing aircraft reference section: ' + id);
}
for (const doc of ['6.01.05-E', '6.01.15-E', '4.01.20-E', '1968 Cessna Model 150']) {
  assert.ok(references.includes(doc), 'Missing manual entry in the source register: ' + doc);
}
assert.ok(!references.includes('subset of Swedish aerodromes'), 'References page must not list Swedish runway coverage');

console.log('Finland-only directory: 82 Finnish entries; no Swedish ICAO codes.');
console.log('Finland-only runway data: ' + runways.records.length + ' records; all are Finnish ICAO codes.');
console.log('AFM / POH source register is on references.html and removed from the calculator page.');
