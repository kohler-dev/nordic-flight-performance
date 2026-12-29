'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'data/aircraft/performance-tests.json'), 'utf8'));
const c150 = data.aircraft.find((aircraft) => aircraft.id === 'cessna-150h-1968');
assert.ok(c150, 'Cessna 150H performance data is missing');

const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
assert.ok(source.includes("aircraft==='cessna-150h-1968'"), 'C150H-specific surface selector branch is missing');
assert.ok(source.includes('value="c150grass"'), 'C150H dry-grass option is missing');
assert.ok(source.includes("Dry grass (+7% of total 50 ft distance)"), 'C150H take-off surface label is missing');
assert.ok(source.includes("Dry grass (+20% of total 50 ft distance)"), 'C150H landing surface label is missing');
assert.ok(source.includes("if(!['paved','c150grass'].includes(surface))"), 'C150H production function must accept only its POH surface choices');
assert.ok(source.includes("const grass=surface==='c150grass';"), 'C150H dry-grass selection must be explicit');

const start = source.indexOf('function c150hResult(');
const end = source.indexOf('\nfunction ', start + 10);
assert.ok(start >= 0 && end > start, 'Could not extract production C150H calculation function');

const sandbox = { performanceData: { aircraft: data.aircraft } };
vm.runInNewContext(source.slice(start, end) + '\nthis.c150hResult = c150hResult;', sandbox, { filename: 'index.html' });
const result = sandbox.c150hResult;

const mass = c150.performanceModel.referenceMassKg;

// Published MSL / ISA / zero-wind baseline: current 1600 lb model reference.
const takeoffPaved = result('takeoff', 0, 15, mass, 0, 'paved', 'none');
assert.ok(Math.abs(takeoffPaved.groundRollM - 224.028) < 1e-9);
assert.ok(Math.abs(takeoffPaved.obstacleDistanceM - 422.148) < 1e-9);

const takeoffGrass = result('takeoff', 0, 15, mass, 0, 'c150grass', 'none');
const takeoffGrassIncrement = 0.07 * takeoffPaved.obstacleDistanceM;
assert.ok(Math.abs(takeoffGrass.groundRollM - (takeoffPaved.groundRollM + takeoffGrassIncrement)) < 1e-9);
assert.ok(Math.abs(takeoffGrass.obstacleDistanceM - (takeoffPaved.obstacleDistanceM + takeoffGrassIncrement)) < 1e-9);
assert.ok(Math.abs(takeoffGrass.groundRollM - 253.57836) < 1e-6);
assert.ok(Math.abs(takeoffGrass.obstacleDistanceM - 451.69836) < 1e-6);
assert.match(takeoffGrass.notes.join(' '), /7%.*both ground roll and total distance/i);

// Landing's POH percentage is 20% of the 50 ft total, added to both figures.
const landingPaved = result('landing', 0, 15, mass, 0, 'paved', 'none');
assert.ok(Math.abs(landingPaved.groundRollM - 135.636) < 1e-9);
assert.ok(Math.abs(landingPaved.obstacleDistanceM - 327.66) < 1e-9);

const landingGrass = result('landing', 0, 15, mass, 0, 'c150grass', 'none');
const landingGrassIncrement = 0.20 * landingPaved.obstacleDistanceM;
assert.ok(Math.abs(landingGrass.groundRollM - (landingPaved.groundRollM + landingGrassIncrement)) < 1e-9);
assert.ok(Math.abs(landingGrass.obstacleDistanceM - (landingPaved.obstacleDistanceM + landingGrassIncrement)) < 1e-9);
assert.ok(Math.abs(landingGrass.groundRollM - 201.168) < 1e-6);
assert.ok(Math.abs(landingGrass.obstacleDistanceM - 393.192) < 1e-6);
assert.match(landingGrass.notes.join(' '), /20%.*both ground roll and total distance/i);

// C150H does not inherit DA40 surface bands or wet/soft runway assumptions.
for (const unsupported of ['grass5', 'grass10', 'grassLong', 'soft', 'dv20grass25', 'dv20grass40']) {
  assert.throws(
    () => result('takeoff', 0, 15, mass, 0, unsupported, 'none'),
    /dry, grassy runway.*Wet\/soft grass and the DA40 grass-length options/
  );
}

// The POH's single dry-grass percentage is operation-specific and stored explicitly in the model.
assert.equal(c150.performanceModel.grass.takeoffAddFractionOf50ftDistance, 0.07);
assert.equal(c150.performanceModel.grass.landingAddFractionOf50ftDistance, 0.20);
assert.match(c150.performanceModel.grass.note, /7%.*20%/);

console.log(`C150H take-off: paved ${takeoffPaved.groundRollM.toFixed(1)} / ${takeoffPaved.obstacleDistanceM.toFixed(1)} m; dry grass ${takeoffGrass.groundRollM.toFixed(1)} / ${takeoffGrass.obstacleDistanceM.toFixed(1)} m.`);
console.log(`C150H landing: paved ${landingPaved.groundRollM.toFixed(1)} / ${landingPaved.obstacleDistanceM.toFixed(1)} m; dry grass ${landingGrass.groundRollM.toFixed(1)} / ${landingGrass.obstacleDistanceM.toFixed(1)} m.`);
console.log('C150H POH surface formula and unsupported-surface regression checks passed.');
