# SEP Performance Calculator — performance validation guide

## What the calculator does

The AFM / POH source register is maintained on the separate [References & sources page](references.html). The calculator home page contains operational inputs and results only.

The end-user source list is maintained on the app’s separate [References & sources page](references.html). This document focuses on software test vectors and validation boundaries.
This build includes digitised interpolation for the DA40 D Rev 8 take-off 50 ft chart and separate LDG-flaps and Flaps-UP landing charts. The Flaps-UP nomograms on AFM pages 5-25 and 5-26 are sampled at 5°C OAT, 50 kg mass and 5 kt headwind intervals. The wind-transfer reductions are calibrated against the single printed 10 kt worked example on each chart; the ISA/MSL, 1,150 kg table on page 5-23 provides an additional zero-wind cross-check. The worked examples therefore are calibration points, not independent validation of accuracy across the full chart. The observed reference-table differences are under 2 m, but no ±10 m accuracy guarantee is established for other conditions.

The DA40 D take-off ground roll remains a provisional approximation rather than an AFM chart digitisation. Unsupported Flaps-UP conditions are rejected rather than extrapolated. This remains a performance-assessment test bench, not approved operational flight-planning software. For actual operations, read and verify all values against the current approved AFM and applicable supplements.

## Built-in test vectors

### DV20 Katana 100 — AFM Doc. 4.01.20-E, Revision 1 (20 Aug 1999)
- Take-off, Figure 5.6 / page 5-9: pressure altitude 4,000 ft, OAT 9°C, mass 650 kg, wind 8 kt; take-off roll 220 m; distance to clear 15 m / 50 ft obstacle 380 m. Conditions: maximum take-off power, T/O flaps, level paved runway, 57 kt IAS.
- Landing, §5.3.12 / page 5-15: maximum take-off mass, 59 kt approach, idle, max RPM, LDG flaps, level paved runway, standard setting/MSL; landing roll approx. 228 m; distance over 15 m / 50 ft obstacle approx. 454 m.
- Dry short-cut grass take-off roll correction: +25%. Soft grass deeper than 10 cm may increase take-off roll by as much as 40%; that is not treated as a fixed numeric correction in the app.

### DV20 Katana 100 — AFM Doc. 4.01.20-E, Revision 1 (12 Nov 2001)
- Take-off Figure 5.6 / page 5-9: the printed example is PA 4,000 ft, OAT 9°C, mass 650 kg, 8 kt headwind; 220 m ground roll and 380 m to clear a 15 m / 50 ft obstacle. The calculator now interpolates the four linked chart stages (OAT/pressure altitude, mass, headwind and obstacle height) from sparse piecewise-linear traces. The printed example is used to align the pixel-distance output; it is calibration, not independent validation across the chart. The AFM's dashed tailwind traces have not been digitised, so tailwinds are rejected.
- The AFM gives a +25% correction to take-off roll for dry short-cut grass. Soft grass deeper than 10 cm may increase roll by as much as 40%; no fixed adjustment is applied for that case.
- Landing §5.3.12 / page 5-15: idle, max RPM, maximum take-off mass (730 kg), 59 KIAS approach, landing flaps, level paved runway, standard setting at MSL; 228 m landing roll and approximately 454 m over a 15 m / 50 ft obstacle.
- The AFM adds 10% to landing distance for each additional 750 m (2,500 ft) above MSL. The calculator applies that increment linearly to the over-50-ft distance, uses pressure altitude as the available altitude input, and leaves ground roll at its published baseline because the AFM does not separately specify a roll correction.
- No numerical landing mass, wind, OAT, grass or slope corrections are published in this section. The calculator therefore restricts landing to 730 kg, standard-atmosphere OAT, zero wind, paved surface and level runway. The implemented altitude range is conservatively limited to 0–10,000 ft.

### DA40 D — AFM Doc. 6.01.05-E, Revision 8 (29 Nov 2024)
- Take-off ground-roll chart example, §5.3.7 / page 5-12: pressure altitude 6,000 ft, OAT 10°C, mass 1,010 kg, headwind 15 kt; ground roll 260 m.
- Take-off distance over 50 ft obstacle chart example, §5.3.7 / page 5-13: pressure altitude 4,000 ft, OAT 22°C, mass 1,070 kg, headwind 10 kt; distance 600 m.
- Landing distance over 50 ft obstacle chart example, §5.3.11 / page 5-21: pressure altitude 2,000 ft, OAT 15°C, mass 1,000 kg, headwind 10 kt; distance 500 m.
- Landing LDG-flaps baseline, §5.3.11 / page 5-19: ISA/MSL, 1,150 kg, level asphalt; 287 m ground roll and 744 m over 50 ft obstacle; approach speed 71 KIAS.
- Landing flaps-UP chart example, §5.3.12 / pages 5-25 and 5-26: pressure altitude 2,000 ft, OAT 15°C, mass 1,000 kg, headwind 10 kt; 630 m over a 50 ft obstacle and 210 m ground roll.
- Landing flaps-UP baseline, §5.3.12 / page 5-23: ISA/MSL, 1,150 kg, level asphalt; 304 m ground roll and 916 m over 50 ft obstacle. The digitised calculator returns approximately 306 m and 915 m, respectively (within 2 m of the table values).
- Dry short-cut grass take-off roll: +10% up to 5 cm, +15% from 5 to 10 cm, at least +25% longer than 10 cm.
- Dry short-cut grass landing roll: +5% up to 5 cm, +15% from 5 to 10 cm, at least +25% longer than 10 cm.
- For both DA40 D operations, the additional grass ground-roll metres are added to the 50 ft obstacle distance as well. This increases the ground segment only; the airborne segment is unchanged.
- A 2% uphill slope: approximately +10% take-off distance; effect on ground roll can be greater.
- A 2% downhill slope: approximately +10% landing distance; effect on ground roll can be greater.
- Wet ground / wet soft grass can cause significantly longer distances; no numeric correction is implemented.

## How to test
Run the DV20 and DA40 regression suites from the repository root with `node tests/dv20-katana-100.test.cjs` and `node tests/da40d-flaps-up.test.cjs`.
The suite exercises the production function embedded in `index.html` across 900 combinations (six pressure altitudes, six OAT values, five masses and five headwind values). It asserts positive, correctly ordered distances and monotonic response to altitude, temperature, mass and headwind. Out-of-transfer-range combinations must be rejected. GitHub Actions runs the same test automatically on relevant pushes and pull requests.

1. Open the deployed app, select **DA40 D · AFM Rev 8**, choose **LANDING**, and select **Flaps 0° (UP)**.
2. Select a paved surface and level runway. Enter PA 2,000 ft, OAT 15°C, mass 1,000 kg and headwind 10 kt. Calculate: the result should be approximately 630 m over 50 ft and 210 m ground roll (matching the chart example after wind-stage calibration).
3. For the ISA/MSL reference, enter PA 0 ft, OAT 15°C, mass 1,150 kg and wind 0 kt. Expect approximately 915 m over 50 ft and 306 m ground roll, within 2 m of the AFM table values 916 m and 304 m.
4. Change the flap setting to **Full flaps (LDG)** and verify that the calculator uses the separate LDG dataset, not either Flaps-UP array.
5. Try a tailwind, a mass outside 850–1,150 kg, or an input outside the digitised transfer coverage. The calculator should reject the condition rather than substitute another flap dataset or extrapolate.
6. Select a dry-grass condition or the exact 2% slope case and calculate again. Confirm only the distance category for which the AFM gives a correction changes.
7. Enter declared TORA, TODA and LDA from the current official AIP / aerodrome source, plus source/effective date. Review the numeric margins; these are not a pass/fail runway decision.

## Interpretation boundaries
- A ground roll is not the same quantity as distance over a 50 ft obstacle.
- TORA, TODA and LDA are different declared distances. Do not copy physical runway length into them.
- No ASDA comparison is shown because this build does not calculate accelerate-stop distance.
- If a selected surface condition is unsupported, the calculator suppresses adjusted outputs rather than silently treating it as paved.
- The DA40 D and DV20 data are independent. Do not transfer a correction or performance figure between variants.
- DA40 NG is now modelled from the supplied Rev 4 AFM Chapter 5 take-off and landing tables; confirm the aircraft-specific MÄM status before selecting an increased mass limit. The model does not include every performance section or every aircraft-specific configuration. C150H is limited to the 1,600 lb reference-mass model from the 1968 Cessna Model 150 Owner's Manual, which explicitly covers Model 150H.
- Use the aircraft-specific, currently effective approved AFM and supplements for actual operations. This test bench is not approved operational flight-planning software.


## DV20 runway surfaces

The AFM surface notes are implemented for DV20 take-off only: dry short-cut grass adds 25% to ground roll; soft grass deeper than 10 cm may increase ground roll by up to 40%. The calculator applies +40% as an upper-limit scenario (not a fixed or guaranteed correction). Wet-ground effects are not separately quantified. Because the published factors increase take-off roll, the calculator carries the added ground-roll distance into the 50 ft total distance as well. It leaves the airborne segment from lift-off to the 50 ft obstacle unchanged; it does not multiply the entire obstacle distance by the surface factor.


## Cessna 150H runway surfaces

The 1968 Cessna Model 150 Owner's Manual states that it covers Model 150H. Figure 5-2 (take-off) gives a dry-grass correction of 7% of the 50 ft total-distance figure, added to BOTH ground run and total distance over the 50 ft obstacle. Figure 5-3 (landing) gives 20% of the 50 ft total-distance figure, also added to BOTH ground roll and total distance. The calculator applies the applicable percentage to the corrected 50 ft total after altitude, temperature and wind adjustments, then adds the same distance increment to both displayed values. This is a single dry-grass option; the manual does not provide grass-length bands or numerical wet/soft-ground corrections. Do not select the DA40 or DV20 surface options for the C150H.


## DA40 NG AFM Rev 4

Source: Diamond DA40 NG Airplane Flight Manual, Doc. 6.01.15-E, Revision 4, current issue 31-Dec-2024.

- Take-off: §§5.3.7, tables on AFM pages 5-13 to 5-16 (1310, 1280, 1200 and 1100 kg). Inputs are pressure altitude, OAT, mass and headwind/tailwind component. Outputs are ground roll, distance over 15 m / 50 ft, vR and v50.
- Normal landing: §5.3.12, tables on pages 5-30 to 5-33 (LDG flaps).
- Abnormal landing: §5.3.13, tables on pages 5-34 to 5-37 (T/O or UP flaps).
- Interpolation follows §5.2: linear between table weights, pressure-altitude rows and OAT columns. Below 1100 kg, use the 1100 kg data; below 0°C, use the 0°C column. Blank/diagonal high-temperature cells are rejected.
- Standard limits are 1280 kg take-off and 1216 kg landing. The calculator exposes 1310 kg take-off only for MÄM 40-662 and 1280 kg landing only for MÄM 40-574. The existence of a 1310 kg landing performance table does not authorize 1310 kg landing mass.
- Take-off corrections include 50% headwind / 150% tailwind effective wind components; dry grass 10% / 30% / 45% on ground roll; wet grass +20% to the dry-grass distance calculation; soft ground +50% ground roll additionally to grass; uphill +15% ground roll per 1%; and no wheel fairings +20 m ground roll / +30 m over 50 ft.
- Landing corrections include 50% headwind / 150% tailwind effective components; wet paved +15% landing distance; dry grass 5 cm +30% ground roll, longer than 5 cm at least +45%; wet grass or soft runway +15% ground roll; downhill +10% ground roll per 1%.
- For ground-roll-only corrections, the extra roll distance is carried into the 50 ft total. Wet paved runway correction is applied to both landing distances. Wheel fairings correction applies only to take-off.

To validate, run `node tests/da40ng-r4.test.cjs`. It checks published table anchor values, all three landing flap modes, the approved mass limits, interpolation, wind, grass, wet/soft ground, slope, wheel fairings, low-temperature/low-mass handling and blank-cell rejection. These are software regression checks against AFM table transcription, not an independent flight-test validation.
