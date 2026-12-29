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
const functionEnd = indexSource.indexOf('\nfunction renderRunwayVisualization', functionStart);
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

/*
 * Dense-grid integration check. This exercises the production function embedded in
 * index.html, not a duplicate implementation in this test file.
 */
const axes = {
  pa: [0, 2000, 4000, 6000, 8000, 10000],
  oat: [-35, -20, -5, 15, 30, 50],
  mass: [850, 900, 1000, 1100, 1150],
  wind: [0, 5, 10, 15, 20],
};
const grid = new Map();
let gridValid = 0;
let gridRejected = 0;
let gridInvalid = 0;
const gridKey = (pa, oat, mass, wind) => [pa, oat, mass, wind].join('|');

for (const pa of axes.pa) {
  for (const oat of axes.oat) {
    for (const mass of axes.mass) {
      for (const wind of axes.wind) {
        const key = gridKey(pa, oat, mass, wind);
        try {
          const result = sandbox.da40ChartResult('landing', pa, oat, mass, wind, 'up');
          grid.set(key, result);
          gridValid += 1;
          assert.ok(Number.isFinite(result.groundRollM) && result.groundRollM > 0,
            `Invalid ground roll at PA=${pa}, OAT=${oat}, mass=${mass}, wind=${wind}`);
          assert.ok(Number.isFinite(result.obstacleDistanceM) && result.obstacleDistanceM > result.groundRollM,
            `Invalid 50 ft distance at PA=${pa}, OAT=${oat}, mass=${mass}, wind=${wind}`);
        } catch (error) {
          grid.set(key, null);
          gridRejected += 1;
          assert.match(error.message, /outside|range|only/i,
            `Unexpected error at PA=${pa}, OAT=${oat}, mass=${mass}, wind=${wind}: ${error.message}`);
        }
      }
    }
  }
}
assert.equal(gridValid + gridRejected, 900, 'Dense grid should cover all 900 planned condition combinations');
assert.ok(gridValid > 0 && gridRejected > 0, 'Dense grid should exercise both accepted and safely rejected conditions');

const axesOrder = [
  ['pa', axes.pa, 1],
  ['oat', axes.oat, 1],
  ['mass', axes.mass, 1],
  ['wind', axes.wind, -1],
];
for (const [pa, oat, mass, wind] of (() => {
  const combos = [];
  for (const p of axes.pa) for (const o of axes.oat) for (const m of axes.mass) for (const w of axes.wind) combos.push([p, o, m, w]);
  return combos;
})()) {
  const current = grid.get(gridKey(pa, oat, mass, wind));
  if (!current) continue;
  for (const [axis, values, direction] of axesOrder) {
    const index = values.indexOf(({ pa, oat, mass, wind })[axis]);
    if (index < 0 || index === values.length - 1) continue;
    const nextValues = { pa, oat, mass, wind };
    nextValues[axis] = values[index + 1];
    const next = grid.get(gridKey(nextValues.pa, nextValues.oat, nextValues.mass, nextValues.wind));
    if (!next) continue;
    for (const field of ['groundRollM', 'obstacleDistanceM']) {
      const delta = next[field] - current[field];
      assert.ok(direction > 0 ? delta >= -1e-6 : delta <= 1e-6,
        `Non-monotonic ${field} versus ${axis} at PA=${pa}, OAT=${oat}, mass=${mass}, wind=${wind}`);
    }
  }
}

// The LDG-flap chart remains a separate dataset and retains its own AFM reference.
assert.notStrictEqual(curves.landing50ft, curves.landingUp50ft,
  'LDG and Flaps-UP obstacle datasets must remain separate');
assert.notStrictEqual(curves.landingGroundRoll, curves.landingUpGroundRoll,
  'LDG and Flaps-UP ground-roll datasets must remain separate');
const ldgReference = sandbox.da40ChartResult('landing', 0, 15, 1150, 0, 'ldg');
assert.ok(Math.abs(ldgReference.groundRollM - 287) <= 5,
  `LDG ground-roll reference changed unexpectedly: ${ldgReference.groundRollM.toFixed(1)} m`);
assert.ok(Math.abs(ldgReference.obstacleDistanceM - 744) <= 10,
  `LDG 50 ft reference changed unexpectedly: ${ldgReference.obstacleDistanceM.toFixed(1)} m`);

console.log(`Dense-grid check: ${gridValid} accepted, ${gridRejected} rejected, ${gridInvalid} invalid of 900 condition combinations.`);
console.log('Monotonicity and LDG/Flaps-UP separation checks passed.');
console.log('All production Flaps-UP chart, example, range and grid checks passed.');
