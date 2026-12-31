# LAW-SPEC: Mexico SAT 2026 IVA (16% / 8% Border) & PF-to-PM Retenciones (`mx-iva-retencion`)

## 1. Metadata & Effective Window
- **App Slug**: `mx-iva-retencion`
- **Jurisdiction**: Mexico (MX — Servicio de Administración Tributaria / SAT)
- **Statute / Scheme**: Ley del IVA (16% General / 8% Región Fronteriza Norte, 2/3 IVA Withholding = 10.6667% / 5.3333%) & Ley del ISR (10% Honorarios/Arrendamiento or 1.25% RESICO Withholding by Personas Morales)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: MXN ($); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Servicio de Administración Tributaria (SAT) | Estímulo Fiscal Región Fronteriza Norte (IVA 8%) y Tasa General IVA 16% | https://www.sat.gob.mx/ |
| S2 | Cámara de Diputados (Leyes Federales) | Ley del IVA Art. 1-A (Retención 2/3 IVA) & Ley del ISR Arts. 106, 113-J (Retención ISR 10% / 1.25% RESICO) | https://www.diputados.gob.mx/LeyesBiblio/index.htm |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `subtotalMxn` | number | `>= 0` | `10000` | Pre-tax invoice subtotal in MXN. |
| `zone` | enum | `general_16` \| `frontera_8` | `general_16` | `general_16` = 16% IVA; `frontera_8` = 8% Border Region decree. |
| `clientType` | enum | `persona_moral` \| `persona_fisica` | `persona_moral` | Withholdings apply when Persona Física invoices Persona Moral. |
| `regime` | enum | `honorarios` \| `resico` | `honorarios` | `honorarios` = 10% ISR retention; `resico` = 1.25% ISR retention (Art. 113-J). |

### 3.2 Core Statutory Constants (2026, S1, S2)
1. **IVA Trasladado**: `16%` (General) or `8%` (Frontera Norte).
2. **Retención IVA (PF -> PM)**: `2/3` of transferred IVA (`10.6667%` of subtotal at 16%; `5.3333%` at 8%).
3. **Retención ISR (PF -> PM)**: `10%` of subtotal (Honorarios/Arrendamiento) or `1.25%` (RESICO).

### 3.3 Exact Calculation Algorithm
```text
ivaRate = (zone == 'frontera_8') ? 0.08 : 0.16
ivaMxn = round2(subtotalMxn * ivaRate)
retIvaMxn = (clientType == 'persona_moral') ? round2(ivaMxn * (2 / 3)) : 0
retIsrRate = (clientType == 'persona_moral') ? ((regime == 'resico') ? 0.0125 : 0.10) : 0
retIsrMxn = round2(subtotalMxn * retIsrRate)
netTotalMxn = round2(subtotalMxn + ivaMxn - retIvaMxn - retIsrMxn)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (MXN 10,000, General 16%, Honorarios PF->PM -> IVA 1,600, Ret ISR 1,000, Ret IVA 1,066.67 -> Net 9,533.33)**: `subtotalMxn=10000, zone=general_16, clientType=persona_moral, regime=honorarios, netTotalMxn=9533.33` (S1, S2).
2. **Case 2 (MXN 10,000, Frontera 8%, Honorarios PF->PM -> IVA 800, Ret ISR 1,000, Ret IVA 533.33 -> Net 9,266.67)**: `subtotalMxn=10000, zone=frontera_8, clientType=persona_moral, regime=honorarios, netTotalMxn=9266.67` (S1, S2).
3. **Case 3 (MXN 10,000, General 16%, RESICO PF->PM -> IVA 1,600, Ret ISR 125, Ret IVA 1,066.67 -> Net 10,408.33)**: `subtotalMxn=10000, zone=general_16, clientType=persona_moral, regime=resico, netTotalMxn=10408.33` (S2).
4. **Case 4 (MXN 10,000, General 16%, Persona Física client -> No retention -> Total 11,600.00)**: `subtotalMxn=10000, zone=general_16, clientType=persona_fisica, netTotalMxn=11600` (S1).
5. **Case 5 (MXN 10,000, Frontera 8%, RESICO PF->PM -> IVA 800, Ret ISR 125, Ret IVA 533.33 -> Net 10,141.67)**: `subtotalMxn=10000, zone=frontera_8, clientType=persona_moral, regime=resico, netTotalMxn=10141.67` (S1, S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified Mexico SAT 2026 IVA (16%/8% border) and PF-to-PM withholdings (2/3 IVA + 10% honorarios / 1.25% RESICO ISR) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (calc.js REGIMES 10%/1.25%, 2/3 IVA retention, 16%/8% IVA); upgraded to R0-VERIFIED. | S1, S2 |
