'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const runways = JSON.parse(fs.readFileSync(path.join(root, 'data/runways.json'), 'utf8'));
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

assert.ok(runways.trueBearings, 'AIP runway true-bearing data is missing');
assert.equal(runways.trueBearings.directionReference, 'true');
assert.ok(runways.trueBearings.sourceDocument.includes('AD 2.12'));
assert.ok(runways.anpChartTrueBearings, 'ANP chart bearing fallback data is missing');
assert.equal(runways.anpChartTrueBearings.directionReference, 'true');
assert.equal(Object.keys(runways.anpChartTrueBearings.runways).length, 18);
assert.equal(Object.values(runways.anpChartTrueBearings.runways).reduce((n, entry) => n + Object.keys(entry.bearings).length, 0), 48);
assert.equal(runways.anpChartTrueBearings.runways.EFAA.bearings['14'], 137.85);
assert.equal(runways.anpChartTrueBearings.runways.EFFO.bearings['04'], 42.8);
assert.equal(runways.anpChartTrueBearings.runways.EFRY.bearings['12R'], 129.25);
assert.equal(runways.anpChartTrueBearings.unavailable.EFOP.runways.join(','), '06,24,14,32');
assert.equal(runways.anpChartTrueBearings.runways.EFOP, undefined, 'EFOP must remain without a bearing');


const expected = {
  EFHK: { '04L': 47.47, '22R': 227.51, '04R': 47.50, '22L': 227.54, '15': 153.04, '33': 333.06 },
  EFKE: { '18': 187.52, '36': 7.51 },
  EFKT: { '16': 166.10, '34': 346.12 },
  EFJY: { '12': 133.93, '30': 313.96 },
  EFKS: { '12': 132.18, '30': 312.21 },
  EFPO: { '12': 125.77, '30': 305.80, '17': 173.89, '35': 353.89 },
  EFKU: { '15': 157.17, '33': 337.19 },
  EFKI: { '07': 79.58, '25': 259.63 },
  EFHA: { '08': 86.08, '26': 266.13 },
  EFET: { '03': 34.68, '21': 214.70 },
  EFIV: { '04': 46.99, '22': 227.03 },
  EFJO: { '10': 110.30, '28': 290.34 },
  EFRO: { '03': 37.17, '21': 217.21 },
  EFOU: { '12': 120.98, '30': 301.02 },
  EFMA: { '03': 23.37, '21': 203.38 },
  EFTP: { '06': 64.44, '24': 244.48 },
  EFTU: { '08': 84.83, '26': 264.87 },
  EFVA: { '16': 163.16, '34': 343.17 },
  EFVR: { '14': 141.64, '32': 321.66 }
};
for (const [icao, directions] of Object.entries(expected)) {
  const entry = runways.trueBearings.runways[icao];
  assert.ok(entry, 'Missing verified AIP true-bearing airport ' + icao);
  assert.ok(entry.sourceUrl.startsWith('https://www.ais.fi/eaip/'), 'Missing AIP source link for ' + icao);
  for (const [rwy, bearing] of Object.entries(directions)) {
    assert.equal(entry.bearings[rwy], bearing, icao + ' runway ' + rwy + ' true bearing');
  }
  for (const record of runways.records.filter(r => r.icao === icao)) {
    const baseRunway = String(record.runwayDesignator).match(/^(\d{2}[LRC]?)/i)?.[1]?.toUpperCase();
    if (baseRunway && entry.bearings[baseRunway] !== undefined) {
      assert.ok(Number.isFinite(entry.bearings[baseRunway]));
    }
  }
}

const start = index.indexOf('function calculateWindComponents(');
const end = index.indexOf('\nfunction windKt(', start + 10);
assert.ok(start >= 0 && end > start, 'Production wind-component function is missing');
const sandbox = {};
vm.runInNewContext(index.slice(start, end) + '\nthis.calculateWindComponents = calculateWindComponents;', sandbox, { filename: 'index.html' });
const calc = sandbox.calculateWindComponents;
const near = (actual, expectedValue, label) =>
  assert.ok(Math.abs(actual - expectedValue) < 0.01, label + ': expected ' + expectedValue + ', got ' + actual);

const efhk22L = calc(230, 4, 227.54);
near(efhk22L.headwindKt, 4.0, 'EFHK 22L headwind');
near(efhk22L.tailwindKt, 0, 'EFHK 22L tailwind');
near(efhk22L.crosswindKt, 0.17, 'EFHK 22L crosswind');
assert.equal(efhk22L.crosswindFrom, 'right');

const efhk04L = calc(230, 4, 47.47);
near(efhk04L.headwindKt, 0, 'EFHK 04L headwind');
near(efhk04L.tailwindKt, 4.0, 'EFHK 04L tailwind');
near(efhk04L.crosswindKt, 0.18, 'EFHK 04L crosswind');
assert.equal(efhk04L.crosswindFrom, 'left');

const aligned = calc(47, 12, 47.0);
near(aligned.headwindKt, 12, 'aligned headwind');
near(aligned.crosswindKt, 0, 'aligned crosswind');
const crosswindFromRight = calc(77, 20, 47);
near(crosswindFromRight.headwindKt, 17.32, '30 degree headwind');
near(crosswindFromRight.crosswindKt, 10, '30 degree crosswind');
assert.equal(crosswindFromRight.crosswindFrom, 'right');
const wrapped = calc(3, 10, 357);
near(wrapped.headwindKt, 9.95, 'north crossing headwind');
near(wrapped.crosswindKt, 1.05, 'north crossing crosswind');
assert.equal(calc(null, 10, 47.47), null, 'Variable direction with non-calm wind must be rejected');
near(calc(null, 0, 47.47).headwindKt, 0, 'calm wind');

assert.ok(index.includes('function selectedRunwayTrueBearing()'), 'AIP true-bearing lookup is missing');
assert.ok(index.includes('updateWindComponents();'), 'Wind components are not refreshed after UI changes');
assert.ok(index.includes('Use calculated headwind'), 'Manual wind override recovery control is missing');
assert.ok(index.includes('metarManualOverrides.headwind'), 'Manual headwind override protection is missing');

const lookupStart = index.indexOf('function selectedRunwayTrueBearing()');
const lookupEnd = index.indexOf('\nfunction calculateWindComponents(', lookupStart + 10);
assert.ok(lookupStart >= 0 && lookupEnd > lookupStart, 'Runway bearing source lookup is missing');
const lookupSandbox = {
  selectedAirport: {icao:'EFAA'},
  runwayData: runways,
  $: () => ({value:'14'})
};
vm.runInNewContext(index.slice(lookupStart, lookupEnd) + '\nthis.selectedRunwayTrueBearing = selectedRunwayTrueBearing;', lookupSandbox, {filename:'index.html'});
const anpLookup = lookupSandbox.selectedRunwayTrueBearing();
assert.equal(anpLookup.source, 'ANP');
assert.equal(anpLookup.bearingDeg, 137.85);
assert.equal(anpLookup.sourceFile, 'EFAA/EFAA_LDG.pdf');

const aipPreferredData = {
  ...runways,
  anpChartTrueBearings: {
    ...runways.anpChartTrueBearings,
    runways: {
      ...runways.anpChartTrueBearings.runways,
      EFHK: {bearings:{'04L':1.23},sourceFile:'should-not-be-selected.pdf'}
    }
  }
};
const aipLookupSandbox = {
  selectedAirport: {icao:'EFHK'},
  runwayData: aipPreferredData,
  $: () => ({value:'04L'})
};
vm.runInNewContext(index.slice(lookupStart, lookupEnd) + '\nthis.selectedRunwayTrueBearing = selectedRunwayTrueBearing;', aipLookupSandbox, {filename:'index.html'});
const aipLookup = aipLookupSandbox.selectedRunwayTrueBearing();
assert.equal(aipLookup.source, 'AIP', 'AIP bearing must always take priority over ANP fallback');
assert.equal(aipLookup.bearingDeg, 47.47);

const efopLookupSandbox = {
  selectedAirport: {icao:'EFOP'},
  runwayData: runways,
  $: () => ({value:'06'})
};
vm.runInNewContext(index.slice(lookupStart, lookupEnd) + '\nthis.selectedRunwayTrueBearing = selectedRunwayTrueBearing;', efopLookupSandbox, {filename:'index.html'});
assert.equal(efopLookupSandbox.selectedRunwayTrueBearing(), null, 'EFOP must not return an inferred bearing');


assert.ok(index.includes('id="manualWindDirection"'), 'Manual wind-direction input is missing');
assert.ok(index.includes('id="manualWindSpeed"'), 'Manual wind-speed input is missing');
assert.ok(index.includes('No METAR available. Enter both wind direction and speed'), 'No-METAR instructions are missing');

const manualStart = index.indexOf('function parseManualWindInput(');
const manualEnd = index.indexOf('\nfunction updateWindComponents(', manualStart + 10);
assert.ok(manualStart >= 0 && manualEnd > manualStart, 'Manual wind parser is missing');
const manualSandbox = {};
vm.runInNewContext(index.slice(manualStart, manualEnd) + '\nthis.parseManualWindInput = parseManualWindInput;', manualSandbox, { filename: 'index.html' });
const parseManual = manualSandbox.parseManualWindInput;
assert.equal(parseManual('', '').active, false, 'Empty manual fields should leave METAR as the selected source');
assert.equal(parseManual('240', '').valid, false, 'A partial manual wind entry must not be used');
assert.equal(parseManual('', '12').valid, false, 'Wind speed without direction must be rejected');
assert.equal(parseManual('361', '12').valid, false, 'Wind direction above 360 must be rejected');
assert.equal(parseManual('240', '-1').valid, false, 'Negative wind speed must be rejected');
const manualNorth = parseManual('360', '12.5');
assert.equal(manualNorth.active, true);
assert.equal(manualNorth.valid, true);
assert.equal(manualNorth.directionDeg, 0, '360 degrees should normalize to 000 degrees');
near(manualNorth.speedKt, 12.5, 'manual decimal wind speed');

console.log('AIP runway true-bearing data: 19 Finnish aerodromes verified.');
console.log('Wind component calculations: headwind, tailwind, right/left crosswind, angle wrap and calm/variable cases passed.');
console.log('METAR/runway UI wiring and manual headwind override checks passed.');
