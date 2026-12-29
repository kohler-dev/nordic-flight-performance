# Airport and runway data

Airport directory and runway data are Finland-only in this build and must carry provenance and currency metadata.

## Runway rules
- Keep physical runway length and width separate from TORA, TODA, ASDA and LDA. AD 2.12 physical dimensions are metadata only; never use them to populate an AD 2.13 NIL field.
- One record per runway end, because declared distances may differ by direction.
- Store source document, source effective date, checked-at date and verification status.
- Never fill a missing declared distance by copying physical runway length.
- Finnish AIP AD 2.13 is primary. Lentopaikat.fi may supplement only where explicitly marked as a secondary fallback. Preserve the AIP NIL indication separately from fallback provenance.
- Reduced declared distances / runway calculation points are take-off-only. Store them as separate runway-position records and do not offer them for landing. The current transcription contains 89 AIP reduced/intersection positions across 20 aerodromes, sourced from Finnish AIP AD 2.13.
- The current expanded source set is aligned to AIP AIRAC AMDT 007/2026, effective 24 Dec 2026. Re-check the current AIP, AIP SUP and NOTAM before operational use.
- No runway data is considered verified until reconciled with the currently effective national AIP or official aerodrome publication.

## Current official AIP portal
- Finland: https://www.ais.fi/eaip/

Directory presence does not imply that an aerodrome is open, available to the public, or permission to land has been granted.
