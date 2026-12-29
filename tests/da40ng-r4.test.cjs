'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/aircraft/performance-tests.json'), 'utf8'));
const ng = data.aircraft.find((aircraft) => aircraft.id === 'da40-ng-r4');
assert.ok(ng, 'DA40 NG Rev 4 model data is missing');

const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(source.includes('<option value="da40-ng-r4">DA40 NG · AFM Rev 4</option>'), 'DA40 NG aircraft option is missing');
for (const id of ['ngTakeoffMassLimit', 'ngLandingMassLimit', 'ngLandingFlaps', 'ngWheelFairings', 'ngWetGrass', 'ngSoftGround', 'ngSlopePct']) {
  assert.ok(source.includes('id="' + id + '"'), 'Missing DA40 NG control: ' + id);
}
assert.ok(source.includes("if(a.id==='da40-ng-r4')"), 'DA40 NG production calculate branch is missing');

const start = source.indexOf('function da40NgResult(');
const end = source.indexOf('\nfunction c150hResult', start);
assert.ok(start >= 0 && end > start, 'Could not extract production DA40 NG calculation function');
const sandbox = { performanceData: { aircraft: data.aircraft } };
vm.runInNewContext(source.slice(start, end) + '\nthis.da40NgResult = da40NgResult;', sandbox, { filename: 'index.html' });
const result = sandbox.da40NgResult;
const base = { maxTakeoffKg: 1280, maxLandingKg: 1216, wheelFairings: 'yes', wetGrass: 'no', softGround: 'no', slopePct: 0, flaps: 'ldg' };
const call = (op, pa, oat, mass, wind = 0, surface = 'paved', options = {}) =>
  result(op, pa, oat, mass, wind, surface, { ...base, ...options });
const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) < 1e-8, label + ': expected ' + expected + ', got ' + actual);

// AFM take-off tables: 1280 kg, MSL, 20°C, dry paved, level.
const takeoff = call('takeoff', 0, 20, 1280);
near(takeoff.groundRollM, 405, 'take-off ground roll');
near(takeoff.obstacleDistanceM, 600, 'take-off distance over 50 ft');
assert.equal(takeoff.rotationSpeedKias, 67);
assert.equal(takeoff.obstacleSpeedKias, 72);
assert.ok(takeoff.source.includes('6.01.15-E') && takeoff.source.includes('5-11 through 5-37'));

// AFM take-off max-mass modification is distinct from standard 1280 kg MTOM.
assert.throws(() => call('takeoff', 0, 20, 1310), /maximum take-off mass.*1280 kg/);
const takeoff1310 = call('takeoff', 0, 20, 1310, 0, 'paved', { maxTakeoffKg: 1310 });
near(takeoff1310.groundRollM, 410, '1310 kg take-off ground roll');
near(takeoff1310.obstacleDistanceM, 610, '1310 kg take-off distance');
assert.equal(takeoff1310.rotationSpeedKias, 67);
assert.equal(takeoff1310.obstacleSpeedKias, 72);

// Normal LDG landing: 1216 kg interpolates between the 1200 and 1280 kg AFM tables.
const ldg = call('landing', 0, 15, 1216);
near(ldg.groundRollM, 298.5, '1216 kg normal landing ground roll');
near(ldg.obstacleDistanceM, 632, '1216 kg normal landing 50 ft distance');
near(ldg.approachSpeedKias, 76.2, '1216 kg vREF');

// Abnormal flap-position tables provide different vREF values from the LDG table.
const landingTO = call('landing', 0, 20, 1200, 0, 'paved', { flaps: 'to' });
near(landingTO.groundRollM, 350, 'T/O flap landing ground roll');
near(landingTO.obstacleDistanceM, 810, 'T/O flap landing total');
assert.equal(landingTO.approachSpeedKias, 78);
const landingUP = call('landing', 0, 20, 1200, 0, 'paved', { flaps: 'up' });
near(landingUP.groundRollM, 350, 'UP flap landing ground roll');
near(landingUP.obstacleDistanceM, 810, 'UP flap landing total');
assert.equal(landingUP.approachSpeedKias, 82);

// Take-off grass increments affect ground roll and carry the same added distance into the 50 ft total.
const grass5 = call('takeoff', 0, 20, 1280, 0, 'grass5');
near(grass5.groundRollM, 445.5, '5 cm take-off grass ground roll');
near(grass5.obstacleDistanceM, 640.5, '5 cm take-off grass 50 ft total');
const grass10 = call('takeoff', 0, 20, 1280, 0, 'grass10');
near(grass10.groundRollM, 526.5, '5–10 cm take-off grass ground roll');
near(grass10.obstacleDistanceM, 721.5, '5–10 cm take-off grass 50 ft total');
const grass25 = call('takeoff', 0, 20, 1280, 0, 'grass25');
near(grass25.groundRollM, 587.25, '25 cm take-off grass ground roll');
near(grass25.obstacleDistanceM, 782.25, '25 cm take-off grass 50 ft total');

const wetGrass = call('takeoff', 0, 20, 1280, 0, 'grass5', { wetGrass: 'yes' });
near(wetGrass.groundRollM, 534.6, 'wet grass ground roll');
near(wetGrass.obstacleDistanceM, 768.6, 'wet grass 50 ft total');
const softGround = call('takeoff', 0, 20, 1280, 0, 'paved', { softGround: 'yes' });
near(softGround.groundRollM, 607.5, 'soft-ground ground roll');
near(softGround.obstacleDistanceM, 802.5, 'soft-ground 50 ft total');
const combinedSoftGrass = call('takeoff', 0, 20, 1280, 0, 'grass5', { softGround: 'yes' });
near(combinedSoftGrass.groundRollM, 668.25, 'combined grass and soft-ground roll');
near(combinedSoftGrass.obstacleDistanceM, 863.25, 'combined grass and soft-ground 50 ft total');

const noFairings = call('takeoff', 0, 20, 1280, 0, 'paved', { wheelFairings: 'no' });
near(noFairings.groundRollM, 425, 'without fairings ground roll');
near(noFairings.obstacleDistanceM, 630, 'without fairings 50 ft total');
const uphill2 = call('takeoff', 0, 20, 1280, 0, 'paved', { slopePct: 2 });
near(uphill2.groundRollM, 526.5, '2% uphill ground roll');
near(uphill2.obstacleDistanceM, 721.5, '2% uphill 50 ft total');

// AFM wind correction uses its 50%/150% component note.
const takeoffHeadwind = call('takeoff', 0, 20, 1280, 12);
near(takeoffHeadwind.groundRollM, 364.5, 'take-off 12 kt headwind');
near(takeoffHeadwind.obstacleDistanceM, 540, 'take-off 12 kt headwind 50 ft');
const takeoffTailwind = call('takeoff', 0, 20, 1280, -2);
near(takeoffTailwind.groundRollM, 445.5, 'take-off 2 kt tailwind');
near(takeoffTailwind.obstacleDistanceM, 660, 'take-off 2 kt tailwind 50 ft');


// Landing runway corrections.
const wetPaved = call('landing', 0, 20, 1200, 0, 'pavedWet');
near(wetPaved.groundRollM, 345, 'wet paved landing ground roll');
near(wetPaved.obstacleDistanceM, 736, 'wet paved landing total');
const landingGrass5 = call('landing', 0, 20, 1200, 0, 'grass5');
near(landingGrass5.groundRollM, 390, 'landing dry grass 5 cm ground roll');
near(landingGrass5.obstacleDistanceM, 730, 'landing dry grass 5 cm total');
const landingGrassLong = call('landing', 0, 20, 1200, 0, 'grassLong');
near(landingGrassLong.groundRollM, 435, 'landing long grass minimum ground roll');
near(landingGrassLong.obstacleDistanceM, 775, 'landing long grass minimum total');
const landingWetGrass = call('landing', 0, 20, 1200, 0, 'wetGrass');
near(landingWetGrass.groundRollM, 345, 'landing wet grass ground roll');
near(landingWetGrass.obstacleDistanceM, 685, 'landing wet grass total');
const landingSoft = call('landing', 0, 20, 1200, 0, 'soft');
near(landingSoft.groundRollM, 345, 'landing soft runway ground roll');
near(landingSoft.obstacleDistanceM, 685, 'landing soft runway total');
const downhill2 = call('landing', 0, 20, 1200, 0, 'paved', { slopePct: 2 });
near(downhill2.groundRollM, 360, '2% downhill landing ground roll');
near(downhill2.obstacleDistanceM, 700, '2% downhill landing total');
const landingHeadwind = call('landing', 0, 20, 1200, 20);
near(landingHeadwind.groundRollM, 270, 'landing 20 kt headwind');
near(landingHeadwind.obstacleDistanceM, 576, 'landing 20 kt headwind total');
const landingTailwind = call('landing', 0, 20, 1200, -3);
near(landingTailwind.groundRollM, 330, 'landing 3 kt tailwind');
near(landingTailwind.obstacleDistanceM, 704, 'landing 3 kt tailwind total');


// AFM table instruction for OAT below 0°C and mass below 1100 kg.
const cold = call('takeoff', 0, -10, 1280);
const zero = call('takeoff', 0, 0, 1280);
near(cold.groundRollM, zero.groundRollM, 'cold OAT uses 0°C column');
assert.ok(cold.notes.some(note => /0°C/.test(note)));
const light = call('takeoff', 0, 20, 940);
const minWeightTable = call('takeoff', 0, 20, 1100);
near(light.groundRollM, minWeightTable.groundRollM, 'below-1100 kg uses 1100 kg table');
assert.ok(light.notes.some(note => /1,100 kg/.test(note)));

// Do not exceed AFM mass limits or extrapolate into blank/diagonal OAT areas.
assert.throws(() => call('takeoff', 0, 20, 939), /minimum flight mass of 940 kg/);
assert.throws(() => call('takeoff', 0, 20, 1281), /maximum take-off mass.*1280 kg/);
assert.throws(() => call('landing', 0, 20, 1217), /maximum landing mass.*1216 kg/);
const landing1280 = call('landing', 0, 20, 1280, 0, 'paved', { maxLandingKg: 1280 });
near(landing1280.groundRollM, 320, '1280 kg MÄM landing ground roll');
near(landing1280.obstacleDistanceM, 650, '1280 kg MÄM landing total');
assert.throws(() => call('landing', 0, 20, 1280, 0, 'paved', { maxLandingKg: 1310 }), /Unsupported DA40 NG mass-limit selection/);
assert.throws(() => call('landing', 0, 20, 1310, 0, 'paved', { maxLandingKg: 1280 }), /maximum landing mass.*1280 kg/);
assert.throws(() => call('takeoff', 10000, 40, 1280), /no published value/);
assert.throws(() => call('takeoff', 9000, 50, 1280), /no published value/);
assert.throws(() => call('takeoff', 10001, 20, 1280), /0–10,000 ft/);
assert.throws(() => call('takeoff', 0, 51, 1280), /50°C or lower/);
assert.throws(() => call('takeoff', 0, 20, 1280, 0, 'grassLong'), /take-off should not be attempted/);
assert.throws(() => call('takeoff', 0, 20, 1280, 0, 'grassOther'), /does not publish a numerical take-off correction/);
assert.throws(() => call('takeoff', 0, 20, 1280, 0, 'paved', { wetGrass: 'yes' }), /Select a grass-length category/);

console.log('DA40 NG AFM Rev 4 table checks: take-off, normal LDG, abnormal T/O and UP landings passed.');
console.log('DA40 NG grass, wet grass, soft ground, slope, fairing, headwind and tailwind corrections passed.');
console.log('DA40 NG mass limits, minimum mass, OAT fallback and blank-cell range rejections passed.');
