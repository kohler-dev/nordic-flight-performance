'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
assert.ok(source.includes('da40dRunwayAdjustments(op,c.groundRollM,c.obstacleDistanceM,surface,slope)'), 'DA40 D production branch must use the tested runway-adjustment function');
const start = source.indexOf('function da40dRunwayAdjustments(');
const end = source.indexOf('\nfunction da40ChartResult(', start);
assert.ok(start >= 0 && end > start, 'Could not extract the production DA40 D runway-adjustment function');

const sandbox = {};
vm.runInNewContext(source.slice(start, end) + '\nthis.da40dRunwayAdjustments = da40dRunwayAdjustments;', sandbox);
const adjust = sandbox.da40dRunwayAdjustments;
const base = { groundRollM: 300, obstacleDistanceM: 800 };
const cases = [
  { operation: 'takeoff', surface: 'grass5', factor: 1.10 },
  { operation: 'takeoff', surface: 'grass10', factor: 1.15 },
  { operation: 'takeoff', surface: 'grassLong', factor: 1.25 },
  { operation: 'landing', surface: 'grass5', factor: 1.05 },
  { operation: 'landing', surface: 'grass10', factor: 1.15 },
  { operation: 'landing', surface: 'grassLong', factor: 1.25 },
];

for (const testCase of cases) {
  const result = adjust(testCase.operation, base.groundRollM, base.obstacleDistanceM, testCase.surface, 'none');
  const expectedGroundRoll = base.groundRollM * testCase.factor;
  const addedGroundRoll = expectedGroundRoll - base.groundRollM;
  assert.ok(Math.abs(result.groundRollM - expectedGroundRoll) < 1e-9,
    testCase.operation + ' ' + testCase.surface + ': incorrect adjusted ground roll');
  assert.ok(Math.abs(result.obstacleDistanceM - (base.obstacleDistanceM + addedGroundRoll)) < 1e-9,
    testCase.operation + ' ' + testCase.surface + ': obstacle distance must include the same added ground-roll metres');
  assert.ok(Math.abs((result.obstacleDistanceM - result.groundRollM) -
    (base.obstacleDistanceM - base.groundRollM)) < 1e-9,
    testCase.operation + ' ' + testCase.surface + ': airborne distance must remain unchanged');
}

const paved = adjust('takeoff', base.groundRollM, base.obstacleDistanceM, 'paved', 'none');
assert.equal(paved.groundRollM, base.groundRollM, 'Paved ground roll must remain unchanged');
assert.equal(paved.obstacleDistanceM, base.obstacleDistanceM, 'Paved obstacle distance must remain unchanged');

const slopeAndGrass = adjust('takeoff', base.groundRollM, base.obstacleDistanceM, 'grass5', 'up2');
assert.equal(slopeAndGrass.groundRollM, 330, 'Existing DA40 D grass ground-roll correction must remain');
assert.ok(Math.abs(slopeAndGrass.obstacleDistanceM - 910) < 1e-8, 'Existing 2% slope factor and grass ground-roll increment must both be retained');

const landingSlopeAndGrass = adjust('landing', base.groundRollM, base.obstacleDistanceM, 'grass10', 'down2');
assert.equal(landingSlopeAndGrass.groundRollM, 345, 'Landing grass ground-roll correction must remain');
assert.ok(Math.abs(landingSlopeAndGrass.obstacleDistanceM - 925) < 1e-8, 'Landing slope factor and grass ground-roll increment must both be retained');

assert.throws(
  () => adjust('takeoff', base.groundRollM, base.obstacleDistanceM, 'soft', 'none'),
  /Wet\/soft grass is not numerically modelled/,
  'Unsupported wet/soft runway conditions must remain rejected',
);

console.log('DA40 D take-off and landing grass corrections: ground roll and 50 ft distance both updated by the same added roll metres.');
console.log('DA40 D airborne segment preserved; paved, slope-combination and unsupported-surface checks passed.');
