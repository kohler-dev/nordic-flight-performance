# Airport and runway data

Airport directory and runway data are Finland-only in this build and must carry provenance and currency metadata.

## Runway rules
- Keep physical runway length and width separate from TORA, TODA, ASDA and LDA.
- One record per runway end, because declared distances may differ by direction.
- Store source document, source effective date, checked-at date and verification status.
- Never fill a missing declared distance by copying physical runway length.
- No runway data is considered verified until reconciled with the currently effective national AIP or official aerodrome publication.

## Current official AIP portal
- Finland: https://www.ais.fi/eaip/

Directory presence does not imply that an aerodrome is open, available to the public, or permission to land has been granted.
