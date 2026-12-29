# Performance test bench — user guide

## What the calculator does
This build is a test bench for checking AFM chart readings, applying only explicit AFM correction notes encoded in the data, comparing corrected values arithmetically with runway declared distances, and recording planned-versus-actual results.

It is not a full automated performance calculator. For each flight, read the correct take-off or landing graph in the current approved AFM using the exact aircraft's mass, pressure altitude, OAT, headwind component, configuration and other chart conditions. Enter the chart's ground-roll and/or 50 ft obstacle result in the AFM chart result fields. The app does not interpolate, extrapolate or derive performance from the weather inputs.

## Built-in test vectors

### DV20 Katana 100 — AFM Doc. 4.01.20-E, Revision 1 (20 Aug 1999)
- Take-off, Figure 5.6 / page 5-9: pressure altitude 4,000 ft, OAT 9°C, mass 650 kg, wind 8 kt; take-off roll 220 m; distance to clear 15 m / 50 ft obstacle 380 m. Conditions: maximum take-off power, T/O flaps, level paved runway, 57 kt IAS.
- Landing, §5.3.12 / page 5-15: maximum take-off mass, 59 kt approach, idle, max RPM, LDG flaps, level paved runway, standard setting/MSL; landing roll approx. 228 m; distance over 15 m / 50 ft obstacle approx. 454 m.
- Dry short-cut grass take-off roll correction: +25%. Soft grass deeper than 10 cm may increase take-off roll by as much as 40%; that is not treated as a fixed numeric correction in the app.

### DA40 D — AFM Doc. 6.01.05-E, Revision 8 (29 Nov 2024)
- Take-off ground-roll chart example, §5.3.7 / page 5-12: pressure altitude 6,000 ft, OAT 10°C, mass 1,010 kg, headwind 15 kt; ground roll 260 m.
- Take-off distance over 50 ft obstacle chart example, §5.3.7 / page 5-13: pressure altitude 4,000 ft, OAT 22°C, mass 1,070 kg, headwind 10 kt; distance 600 m.
- Landing distance over 50 ft obstacle chart example, §5.3.11 / page 5-21: pressure altitude 2,000 ft, OAT 15°C, mass 1,000 kg, headwind 10 kt; distance 500 m.
- Landing LDG-flaps baseline, §5.3.11 / page 5-19: ISA/MSL, 1,150 kg, level asphalt; 287 m ground roll and 744 m over 50 ft obstacle; approach speed 71 KIAS.
- Landing flaps-UP baseline, §5.3.12 / page 5-23: ISA/MSL, 1,150 kg, level asphalt; 304 m ground roll and 916 m over 50 ft obstacle.
- Dry short-cut grass take-off roll: +10% up to 5 cm, +15% from 5 to 10 cm, at least +25% longer than 10 cm.
- Dry short-cut grass landing roll: +5% up to 5 cm, +15% from 5 to 10 cm, at least +25% longer than 10 cm.
- A 2% uphill slope: approximately +10% take-off distance; effect on ground roll can be greater.
- A 2% downhill slope: approximately +10% landing distance; effect on ground roll can be greater.
- Wet ground / wet soft grass can cause significantly longer distances; no numeric correction is implemented.

## How to test
1. Open the deployed app.
2. Select the aircraft and choose one of the AFM example test vectors.
3. Confirm that pressure altitude, OAT, mass, headwind and the AFM base distance(s) match the manual example.
4. With paved surface and level runway selected, press **Calculate corrections & margins**. The output should reproduce the AFM chart distance(s) exactly (no correction applied).
5. Select a dry-grass condition or the exact 2% slope case and calculate again. Confirm only the distance category for which the AFM gives a correction changes.
6. Enter declared TORA, TODA and LDA from the current official AIP / aerodrome source, plus source/effective date. Review the numeric margins; these are not a pass/fail runway decision.
7. Copy the calculation to the flight log. Enter actual measured values after the flight, save, and export JSON to review planned-versus-actual differences.

## Interpretation boundaries
- A ground roll is not the same quantity as distance over a 50 ft obstacle.
- TORA, TODA and LDA are different declared distances. Do not copy physical runway length into them.
- No ASDA comparison is shown because this build does not calculate accelerate-stop distance.
- If a selected surface condition is unsupported, the calculator suppresses adjusted outputs rather than silently treating it as paved.
- The DA40 D and DV20 data are independent. Do not transfer a correction or performance figure between variants.
- DA40 NG and Cessna 150H remain unavailable until their exact approved manuals and applicable supplements are supplied.
- Use the aircraft-specific, currently effective approved AFM and supplements for actual operations. This test bench is not approved operational flight-planning software.
