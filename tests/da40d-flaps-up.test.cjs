'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const sandbox = { window: {} };
const curvesPath = path.join(root, 'data/aircraft/da40d-afm-curves.js');
const indexPath = path.join(root, 'index.html');

vm.runInNewContext(fs.readFileSync(curvesPath, 'utf8'), sandbox, { filename: curvesPath });
const curves = sandbox.window.DA40_CURVES;
assert.ok(curves?.landingUp50ft, 'Flaps-UP 50 ft dataset is missing');
assert.ok(curves?.landingUpGroundRoll, 'Flaps-UP ground-roll dataset is missing');

const indexSource = fs.readFileSync(indexPath, 'utf8');
const functionStart = indexSource.indexOf('function da40ChartResult(');
const functionEnd = indexSource.indexOf('\n function renderRunwayVisualization', functionStart);
assert.ok(functionStart >= 0 && functionEnd > functionStart, 'Could not extract production DA40 chart function');
vm.runInNewContext(indexSource.slice(functionStart, functionEnd) + '\nthis.da40ChartResult = da40ChartResult;', sandbox, { filename: indexPath });

const checks = [
  {
    label: 'Flaps-UP 50 ft worked example',
    conditions: [2000, 15, 1000, 10, 'up'],
    field: 'obstacleDistanceM',
    expected: 630,
  },
  {
    label: 'Flaps-UP ground-roll worked example',
    conditions: [2000, 15, 1000, 10, 'up'],
    field: 'groundRollM',
    expected: 210,
  },
  {
    label: 'Flaps-UP 50 ft ISA/MSL reference',
    conditions: [0, 15, 1150, 0, 'up'],
    field: 'obstacleDistanceM',
    expected: 916,
  },
  {
    label: 'Flaps-UP ground-roll ISA/MSL reference',
    conditions: [0, 15, 1150, 0, 'up'],
    field: 'groundRollM',
    expected: 304,
  },
];

for (const check of checks) {
  const result = sandbox.da40ChartResult('landing', ...check.conditions);
  const actual = result[check.field];
  const error = Math.abs(actual - check.expected);
  assert.ok(error <= 10, `${check.label}: expected ${check.expected} m ±10 m; got ${actual.toFixed(1)} m`);
  assert.ok(result.source.includes('Rev 8'), `${check.label}: source is not Revision 8`);
  console.log(`${check.label}: ${actual.toFixed(1)} m (AFM ${check.expected} m; error ${error.toFixed(1)} m)`);
}

assert.throws(
  () => sandbox.da40ChartResult('landing', 0, -35, 1150, 0, 'up'),
  /transfer range/,
  'Unsupported intermediate mass-transfer values must be rejected',
);
assert.throws(
  () => sandbox.da40ChartResult('landing', 0, 15, 849, 0, 'up'),
  /mass range/,
  'Mass outside the AFM range must be rejected',
);
assert.throws(
  () => sandbox.da40ChartResult('landing', 0, 15, 1000, -1, 'up'),
  /headwind only/,
  'Tailwind must be rejected for Flaps-UP landing',
);
assert.throws(
  () => sandbox.da40ChartResult('landing', 0, 15, 1000, 21, 'up'),
  /Wind component outside chart range/,
  'Wind above the AFM range must be rejected',
);

for (const key of ['landingUp50ft', 'landingUpGroundRoll']) {
  const dataset = curves[key];
  assert.equal(dataset.step1.length, dataset.altBands.length);
  assert.ok(dataset.step1.every((line) => line.xs.length === 18 && line.xs[0] === -35 && line.xs.at(-1) === 50));
  assert.ok(dataset.step2.every((line) => line.xs.length === 7 && line.xs[0] === 1150 && line.xs.at(-1) === 850));
  assert.ok(dataset.step3.every((line) => line.xs.length === 5 && line.xs[0] === 0 && line.xs.at(-1) === 20));
}

console.log('All production Flaps-UP chart, example and range tests passed.');
