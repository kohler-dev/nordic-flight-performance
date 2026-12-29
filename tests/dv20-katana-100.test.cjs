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

// Published worked example: this is the one calibration point, not an independent validation point.
const example = result('takeoff', 4000, 9, 650, 8, 'paved', 'none');
assert.ok(Math.abs(example.groundRollM - 220) <= 0.1,
  `DV20 example ground roll: expected 220 m, got ${example.groundRollM.toFixed(2)} m`);
assert.ok(Math.abs(example.obstacleDistanceM - 380) <= 0.1,
  `DV20 example 50 ft distance: expected 380 m, got ${example.obstacleDistanceM.toFixed(2)} m`);
assert.equal(example.approachSpeedKias, 57);
assert.match(example.source, /Figure 5\.6.*page 5-9/);
assert.match(example.method, /four-stage/i);

// The digitised transfer stages must respond in the physically expected direction.
const higherAltitude = result('takeoff', 6000, 9, 650, 8, 'paved', 'none');
const hotter = result('takeoff', 4000, 15, 650, 8, 'paved', 'none');
const lighter = result('takeoff', 4000, 9, 600, 8, 'paved', 'none');
const heavier = result('takeoff', 4000, 9, 700, 8, 'paved', 'none');
const moreHeadwind = result('takeoff', 4000, 9, 650, 15, 'paved', 'none');
const noHeadwind = result('takeoff', 4000, 9, 650, 0, 'paved', 'none');

assert.ok(higherAltitude.groundRollM > example.groundRollM && higherAltitude.obstacleDistanceM > example.obstacleDistanceM,
  'Higher pressure altitude should increase take-off distances');
assert.ok(hotter.groundRollM > example.groundRollM && hotter.obstacleDistanceM > example.obstacleDistanceM,
  'Higher OAT should increase take-off distances');
assert.ok(lighter.groundRollM < example.groundRollM && lighter.obstacleDistanceM < example.obstacleDistanceM,
  'Lower mass should reduce take-off distances');
assert.ok(heavier.groundRollM > example.groundRollM && heavier.obstacleDistanceM > example.obstacleDistanceM,
  'Higher mass should increase take-off distances');
assert.ok(moreHeadwind.groundRollM < example.groundRollM && moreHeadwind.obstacleDistanceM < example.obstacleDistanceM,
  'Greater headwind should reduce take-off distances');
assert.ok(noHeadwind.groundRollM > example.groundRollM && noHeadwind.obstacleDistanceM > example.obstacleDistanceM,
  'Removing headwind should increase take-off distances');

// DV20 surface factors increase ground roll; the same additional distance carries into the 50 ft total.
const grass25 = result('takeoff', 4000, 9, 650, 8, 'dv20grass25', 'none');
assert.ok(Math.abs(grass25.groundRollM - example.groundRollM * 1.25) < 0.1);
assert.ok(Math.abs(grass25.obstacleDistanceM - (example.obstacleDistanceM + grass25.groundRollM - example.groundRollM)) < 0.1);
assert.ok(grass25.obstacleDistanceM > example.obstacleDistanceM);
assert.ok(Math.abs(grass25.obstacleDistanceM - 435) < 0.1);
assert.match(grass25.notes.join(' '), /\+25%.*ground roll only/i);

const grass40 = result('takeoff', 4000, 9, 650, 8, 'dv20grass40', 'none');
assert.ok(Math.abs(grass40.groundRollM - example.groundRollM * 1.40) < 0.1);
assert.ok(Math.abs(grass40.obstacleDistanceM - (example.obstacleDistanceM + grass40.groundRollM - example.groundRollM)) < 0.1);
assert.ok(grass40.obstacleDistanceM > grass25.obstacleDistanceM);
assert.ok(Math.abs(grass40.obstacleDistanceM - 468) < 0.1);
assert.match(grass40.notes.join(' '), /up to 40%.*upper-limit scenario/i);
assert.match(grass40.notes.join(' '), /not a fixed or guaranteed/i);
assert.throws(() => result('takeoff', 4000, 9, 650, 8, 'grass5', 'none'), /Unsupported DV20 take-off surface/);
assert.throws(() => result('takeoff', 4000, 9, 650, 8, 'soft', 'none'), /Unsupported DV20 take-off surface/);

// The DV20 surface list is aircraft-specific; other aircraft retain their original options.
assert.ok(indexSource.includes('value="dv20grass25"'));
assert.ok(indexSource.includes('value="dv20grass40"'));
assert.ok(indexSource.includes('value="grass5"'));
assert.ok(indexSource.includes('value="grass10"'));
assert.ok(indexSource.includes('value="grassLong"'));
assert.ok(indexSource.includes("aircraft==='dv20-katana-100'"));
assert.ok(indexSource.includes("const select=$('surface'),aircraft=$('aircraft').value,current=select.value,landing=$('operation').value==='landing';"));
assert.ok(indexSource.includes("if(landing)select.innerHTML='<option value=\"paved\">Paved / dry (DV20 landing reference)</option>'"), 'DV20 landing surface menu must remain limited to paved reference');
assert.ok(indexSource.includes("$('operation').addEventListener('change',()=>{syncFlapControls();syncSurfaceControls();})"));

// No extrapolation or unsupported dashed-tailwind curves.
assert.throws(() => result('takeoff', 4000, 9, 650, -5, 'paved', 'none'), /headwind only/);
assert.throws(() => result('takeoff', 4000, 9, 650, 21, 'paved', 'none'), /0 to 20 kt/);
assert.throws(() => result('takeoff', -1, 9, 650, 8, 'paved', 'none'), /0–10,000 ft/);
assert.throws(() => result('takeoff', 10001, 9, 650, 8, 'paved', 'none'), /0–10,000 ft/);
assert.throws(() => result('takeoff', 4000, -21, 650, 8, 'paved', 'none'), /−20°C to \+40°C/);
assert.throws(() => result('takeoff', 4000, 41, 650, 8, 'paved', 'none'), /−20°C to \+40°C/);
assert.throws(() => result('takeoff', 4000, 9, 599, 8, 'paved', 'none'), /600–730 kg/);
assert.throws(() => result('takeoff', 4000, 9, 731, 8, 'paved', 'none'), /600–730 kg/);
assert.throws(() => result('takeoff', 4000, 9, 650, 8, 'paved', 'up2'), /level runway/);
assert.throws(() => result('takeoff', 10000, 40, 600, 20, 'paved', 'none'), /transfer coverage/,
  'Inputs outside the traced intermediate transfer curves must be rejected');

// A condition grid exercises all four panels and confirms safe output ordering.
const axes = {
  pa: [0, 2000, 4000, 6000, 8000, 10000],
  oat: [-20, -10, 0, 10, 20, 30, 40],
  mass: [600, 625, 650, 700, 730],
  wind: [0, 5, 10, 15, 20],
};
let accepted = 0;
let rejected = 0;
for (const pa of axes.pa) {
  for (const oat of axes.oat) {
    for (const mass of axes.mass) {
      for (const wind of axes.wind) {
        try {
          const value = result('takeoff', pa, oat, mass, wind, 'paved', 'none');
          accepted += 1;
          assert.ok(Number.isFinite(value.groundRollM) && value.groundRollM > 0);
          assert.ok(Number.isFinite(value.obstacleDistanceM) && value.obstacleDistanceM > value.groundRollM);
        } catch (error) {
          rejected += 1;
          assert.match(error.message, /outside|range|coverage|transfer/i,
            `Unexpected error for PA=${pa}, OAT=${oat}, mass=${mass}, wind=${wind}: ${error.message}`);
        }
      }
    }
  }
}
assert.equal(accepted + rejected, 1050);
assert.ok(accepted > 0 && rejected > 0, 'Grid should exercise both accepted and safely rejected conditions');

// Landing behaviour remains the separate AFM reference plus altitude correction.
const landingMsl = result('landing', 0, 15, 730, 0, 'paved', 'none');
assert.equal(landingMsl.groundRollM, 228);
assert.equal(landingMsl.obstacleDistanceM, 454);
assert.equal(landingMsl.approachSpeedKias, 59);
const landing2500 = result('landing', 2500, 10, 730, 0, 'paved', 'none');
assert.equal(landing2500.groundRollM, 228);
assert.ok(Math.abs(landing2500.obstacleDistanceM - 499.4) < 1e-9);
assert.throws(() => result('landing', 0, 15, 729, 0, 'paved', 'none'), /maximum mass only/);
assert.throws(() => result('landing', 0, 15, 730, 5, 'paved', 'none'), /no numerical headwind or tailwind/);

console.log(`DV20 Figure 5.6 example: ${example.groundRollM.toFixed(1)} m ground roll / ${example.obstacleDistanceM.toFixed(1)} m over 50 ft.`);
console.log(`DV20 four-stage grid: ${accepted} accepted, ${rejected} safely rejected of 1,050 condition combinations.`);
console.log('DV20 monotonicity, grass correction, landing references and unsupported-condition checks passed.');
