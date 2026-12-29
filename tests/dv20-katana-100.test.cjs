'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const testData = JSON.parse(fs.readFileSync(path.join(root, 'data/aircraft/performance-tests.json'), 'utf8'));
const dv20 = testData.aircraft.find((aircraft) => aircraft.id === 'dv20-katana-100');
assert.ok(dv20, 'DV20 Katana 100 AFM data is missing');

const indexSource = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(indexSource.includes('<option value="dv20-katana-100">'), 'DV20 selector option is missing');
assert.ok(indexSource.includes("if(a.id==='dv20-katana-100')"), 'DV20 production calculate branch is missing');

const functionStart = indexSource.indexOf('function dv20Result(');
const functionEnd = indexSource.indexOf('\nfunction c150hResult', functionStart);
assert.ok(functionStart >= 0 && functionEnd > functionStart, 'Could not extract production DV20 calculation function');

const sandbox = { performanceData: { aircraft: testData.aircraft } };
vm.runInNewContext(indexSource.slice(functionStart, functionEnd) + '\nthis.dv20Result = dv20Result;', sandbox, { filename: 'index.html' });

const result = sandbox.dv20Result;

// Published take-off worked example only.
const takeoff = result('takeoff', 4000, 9, 650, 8, 'paved', 'none');
assert.equal(takeoff.groundRollM, 220);
assert.equal(takeoff.obstacleDistanceM, 380);
assert.equal(takeoff.approachSpeedKias, 57);
assert.match(takeoff.source, /page 5-9/);

const shortGrass = result('takeoff', 4000, 9, 650, 8, 'grass5', 'none');
assert.equal(shortGrass.groundRollM, 275);
assert.equal(shortGrass.obstacleDistanceM, 380);

assert.throws(
  () => result('takeoff', 4000, 9, 650, 7, 'paved', 'none'),
  /not yet digitised/,
  'Unpublished take-off conditions must not be estimated',
);
assert.throws(
  () => result('takeoff', 5000, 10, 650, 8, 'paved', 'none'),
  /not yet digitised/,
  'Non-example take-off conditions must be rejected',
);
assert.throws(
  () => result('takeoff', 4000, 9, 650, 8, 'grassLong', 'none'),
  /might increase.*40%|does not provide a fixed correction/i,
  'Deep grass must not receive an invented fixed correction',
);

// Landing reference and the AFM altitude increment.
const landingMsl = result('landing', 0, 15, 730, 0, 'paved', 'none');
assert.equal(landingMsl.groundRollM, 228);
assert.equal(landingMsl.obstacleDistanceM, 454);
assert.equal(landingMsl.approachSpeedKias, 59);
assert.match(landingMsl.source, /page 5-15/);

const landing2500 = result('landing', 2500, 10, 730, 0, 'paved', 'none');
assert.equal(landing2500.groundRollM, 228);
assert.ok(Math.abs(landing2500.obstacleDistanceM - 499.4) < 1e-9);

const landing5000 = result('landing', 5000, 5, 730, 0, 'paved', 'none');
assert.ok(Math.abs(landing5000.obstacleDistanceM - 544.8) < 1e-9);
assert.equal(landing5000.groundRollM, 228);

const landing7500 = result('landing', 7500, 0.15, 730, 0, 'paved', 'none');
assert.ok(Math.abs(landing7500.obstacleDistanceM - 590.2) < 1e-9);
const landing10000 = result('landing', 10000, -4.8, 730, 0, 'paved', 'none');
assert.ok(Math.abs(landing10000.obstacleDistanceM - 635.6) < 1e-9);

assert.throws(() => result('landing', 0, 15, 729, 0, 'paved', 'none'), /maximum mass only/);
assert.throws(() => result('landing', 0, 15, 730, 5, 'paved', 'none'), /no numerical headwind or tailwind/);
assert.throws(() => result('landing', 0, 15, 730, 0, 'grass5', 'none'), /does not provide a numerical grass correction/);
assert.throws(() => result('landing', 0, 15, 730, 0, 'paved', 'down2'), /slope correction/);
assert.throws(() => result('landing', 2500, 15, 730, 0, 'paved', 'none'), /standard-atmosphere OAT/);
assert.throws(() => result('landing', 11000, -7, 730, 0, 'paved', 'none'), /0–10,000 ft/);

console.log('DV20 take-off worked example: 220 m ground roll / 380 m over 50 ft; grass correction and unsupported conditions passed.');
console.log('DV20 landing references: 454 m over 50 ft / 228 m ground roll at MSL; 499.4 m at 2,500 ft; 544.8 m at 5,000 ft.');
console.log('DV20 mass, wind, surface, slope, temperature and altitude rejection checks passed.');
