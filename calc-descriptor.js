'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "mx-iva-retencion",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "MX",
    "jurisdiction": "MX-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "SAT (Servicio de Administración Tributaria)",
    "officialUrl": "https://www.sat.gob.mx/",
    "checkedAt": "2026-12-31",
    "timeZone": "America/Mexico_City",
    "sources": [
      "SAT Estímulo Fiscal Región Fronteriza Norte/Sur (IVA 8%) y Tasa General IVA 16% (https://www.sat.gob.mx/)",
      "Ley del IVA Art. 1-A fracc. II inc. a) & Art. 3 RLIVA (2/3 IVA retention by Persona Moral)",
      "Ley del ISR Arts. 106 (10% PFAE/Honorarios) & 113-J (1.25% RESICO)"
    ],
    "exclusions": [
      "Excludes state payroll/cedular taxes, IEPS, and PAC-specific 4-decimal truncation variances"
    ],
    "assumptions": [
      "Persona Física CFDI 4.0 professional services invoice in MXN; rounded HALF_UP to integer centavos per step (IVA then 2/3 IVA retention)"
    ]
  },
  "ruleSets": [
    {
      "id": "mx-sat-2025-2026",
      "from": "2025-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "mx2026"
    }
  ],
  "format": {
    "currency": "MXN",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "amountCents",
      "type": "integer",
      "min": "0",
      "max": "100000000000",
      "default": "1000000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "direction",
      "type": "enum",
      "options": [
        "subtotal",
        "net"
      ],
      "default": "subtotal",
      "privacy": "public",
      "required": true
    },
    {
      "id": "regime",
      "type": "enum",
      "options": [
        "pfae",
        "resico"
      ],
      "default": "pfae",
      "privacy": "public",
      "required": true
    },
    {
      "id": "clientType",
      "type": "enum",
      "options": [
        "moral",
        "fisica"
      ],
      "default": "moral",
      "privacy": "public",
      "required": true
    },
    {
      "id": "ivaRate",
      "type": "enum",
      "options": [
        "16",
        "8"
      ],
      "default": "16",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "pfae-moral-16-10k",
      "kind": "synthetic",
      "values": {
        "amountCents": "1000000",
        "direction": "subtotal",
        "regime": "pfae",
        "clientType": "moral",
        "ivaRate": "16"
      }
    },
    {
      "id": "resico-moral-16-10k",
      "kind": "synthetic",
      "values": {
        "amountCents": "1000000",
        "direction": "subtotal",
        "regime": "resico",
        "clientType": "moral",
        "ivaRate": "16"
      }
    },
    {
      "id": "pfae-moral-16-net-10k",
      "kind": "synthetic",
      "values": {
        "amountCents": "1000000",
        "direction": "net",
        "regime": "pfae",
        "clientType": "moral",
        "ivaRate": "16"
      }
    }
  ],
  "params": {
    "mx2026": {
      "maxSubtotalCents": "100000000000",
      "netSlopeDen": "30000",
      "regimes": {
        "pfae": {
          "isrBps": "1000"
        },
        "resico": {
          "isrBps": "125"
        }
      },
      "ivaRates": {
        "8": {
          "pct": "8"
        },
        "16": {
          "pct": "16"
        }
      },
      "maxNet": {
        "pfae_moral_16": "95333333333",
        "pfae_moral_8": "92666666667",
        "resico_moral_16": "104083333333",
        "resico_moral_8": "101416666667",
        "fisica_16": "116000000000",
        "fisica_8": "108000000000"
      }
    }
  },
  "nodes": [
    {
      "id": "isMoral",
      "op": "logic.eq",
      "args": [
        "$in.clientType",
        {
          "literal": "moral"
        }
      ]
    },
    {
      "id": "isNet",
      "op": "logic.eq",
      "args": [
        "$in.direction",
        {
          "literal": "net"
        }
      ]
    },
    {
      "id": "isResico",
      "op": "logic.eq",
      "args": [
        "$in.regime",
        {
          "literal": "resico"
        }
      ]
    },
    {
      "id": "isIva8",
      "op": "logic.eq",
      "args": [
        "$in.ivaRate",
        {
          "literal": "8"
        }
      ]
    },
    {
      "id": "ivaPct",
      "op": "lookup.exact",
      "args": [
        "$p.ivaRates",
        "$in.ivaRate"
      ],
      "field": "pct"
    },
    {
      "id": "baseIsrBps",
      "op": "lookup.exact",
      "args": [
        "$p.regimes",
        "$in.regime"
      ],
      "field": "isrBps"
    },
    {
      "id": "isrBps",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.baseIsrBps",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "maxNetPfaeMoral",
      "op": "logic.if",
      "args": [
        "$n.isIva8",
        "$p.maxNet.pfae_moral_8",
        "$p.maxNet.pfae_moral_16"
      ]
    },
    {
      "id": "maxNetResicoMoral",
      "op": "logic.if",
      "args": [
        "$n.isIva8",
        "$p.maxNet.resico_moral_8",
        "$p.maxNet.resico_moral_16"
      ]
    },
    {
      "id": "maxNetMoral",
      "op": "logic.if",
      "args": [
        "$n.isResico",
        "$n.maxNetResicoMoral",
        "$n.maxNetPfaeMoral"
      ]
    },
    {
      "id": "maxNetFisica",
      "op": "logic.if",
      "args": [
        "$n.isIva8",
        "$p.maxNet.fisica_8",
        "$p.maxNet.fisica_16"
      ]
    },
    {
      "id": "maxNetCents",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.maxNetMoral",
        "$n.maxNetFisica"
      ]
    },
    {
      "id": "activeHardMax",
      "op": "logic.if",
      "args": [
        "$n.isNet",
        "$n.maxNetCents",
        "$p.maxSubtotalCents"
      ]
    },
    {
      "id": "checkedAmount",
      "op": "round.clamp",
      "args": [
        "$in.amountCents"
      ],
      "errorField": "amountCents",
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$n.activeHardMax"
    },
    {
      "id": "slopeIva",
      "op": "math.mul",
      "args": [
        "$n.ivaPct",
        {
          "int": "300"
        }
      ]
    },
    {
      "id": "slopeIsrRet",
      "op": "math.mul",
      "args": [
        "$n.isrBps",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "slopeIvaRetRaw",
      "op": "math.mul",
      "args": [
        "$n.ivaPct",
        {
          "int": "200"
        }
      ]
    },
    {
      "id": "slopeIvaRet",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.slopeIvaRetRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "slopeBase",
      "op": "math.add",
      "args": [
        "$p.netSlopeDen",
        "$n.slopeIva"
      ]
    },
    {
      "id": "slopeRetTotal",
      "op": "math.add",
      "args": [
        "$n.slopeIsrRet",
        "$n.slopeIvaRet"
      ]
    },
    {
      "id": "netSlopeNum",
      "op": "math.sub",
      "args": [
        "$n.slopeBase",
        "$n.slopeRetTotal"
      ]
    },
    {
      "id": "approxSubRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$p.netSlopeDen",
        "$n.netSlopeNum"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "approxSub",
      "op": "round.clamp",
      "args": [
        "$n.approxSubRaw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "fwdIva",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fwdRetIsrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fwdRetIsr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.fwdRetIsrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "fwdRetIvaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.fwdIva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fwdRetIva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.fwdRetIvaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "fwdGross",
      "op": "math.add",
      "args": [
        "$n.checkedAmount",
        "$n.fwdIva"
      ]
    },
    {
      "id": "fwdRetTotal",
      "op": "math.add",
      "args": [
        "$n.fwdRetIsr",
        "$n.fwdRetIva"
      ]
    },
    {
      "id": "fwdNet",
      "op": "math.sub",
      "args": [
        "$n.fwdGross",
        "$n.fwdRetTotal"
      ]
    },
    {
      "id": "c_m4_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "-4"
        }
      ]
    },
    {
      "id": "c_m4_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_m4_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_m4_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m4_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m4_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m4_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m4_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m4_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m4_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m4_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m4_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m4_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m4_gross",
      "op": "math.add",
      "args": [
        "$n.c_m4_sub",
        "$n.c_m4_iva"
      ]
    },
    {
      "id": "c_m4_rtot",
      "op": "math.add",
      "args": [
        "$n.c_m4_risr",
        "$n.c_m4_riva"
      ]
    },
    {
      "id": "c_m4_net",
      "op": "math.sub",
      "args": [
        "$n.c_m4_gross",
        "$n.c_m4_rtot"
      ]
    },
    {
      "id": "c_m4_diff",
      "op": "math.sub",
      "args": [
        "$n.c_m4_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_m4_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_m4_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m4_d2",
      "op": "math.mul",
      "args": [
        "$n.c_m4_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_m4_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_m4_d2"
      ]
    },
    {
      "id": "c_m4_score",
      "op": "logic.if",
      "args": [
        "$n.c_m4_isNeg",
        "$n.c_m4_negS",
        "$n.c_m4_d2"
      ]
    },
    {
      "id": "c_m3_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "-3"
        }
      ]
    },
    {
      "id": "c_m3_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_m3_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_m3_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m3_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m3_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m3_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m3_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m3_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m3_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m3_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m3_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m3_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m3_gross",
      "op": "math.add",
      "args": [
        "$n.c_m3_sub",
        "$n.c_m3_iva"
      ]
    },
    {
      "id": "c_m3_rtot",
      "op": "math.add",
      "args": [
        "$n.c_m3_risr",
        "$n.c_m3_riva"
      ]
    },
    {
      "id": "c_m3_net",
      "op": "math.sub",
      "args": [
        "$n.c_m3_gross",
        "$n.c_m3_rtot"
      ]
    },
    {
      "id": "c_m3_diff",
      "op": "math.sub",
      "args": [
        "$n.c_m3_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_m3_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_m3_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m3_d2",
      "op": "math.mul",
      "args": [
        "$n.c_m3_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_m3_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_m3_d2"
      ]
    },
    {
      "id": "c_m3_score",
      "op": "logic.if",
      "args": [
        "$n.c_m3_isNeg",
        "$n.c_m3_negS",
        "$n.c_m3_d2"
      ]
    },
    {
      "id": "c_m2_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "-2"
        }
      ]
    },
    {
      "id": "c_m2_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_m2_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_m2_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m2_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m2_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m2_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m2_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m2_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m2_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m2_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m2_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m2_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m2_gross",
      "op": "math.add",
      "args": [
        "$n.c_m2_sub",
        "$n.c_m2_iva"
      ]
    },
    {
      "id": "c_m2_rtot",
      "op": "math.add",
      "args": [
        "$n.c_m2_risr",
        "$n.c_m2_riva"
      ]
    },
    {
      "id": "c_m2_net",
      "op": "math.sub",
      "args": [
        "$n.c_m2_gross",
        "$n.c_m2_rtot"
      ]
    },
    {
      "id": "c_m2_diff",
      "op": "math.sub",
      "args": [
        "$n.c_m2_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_m2_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_m2_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m2_d2",
      "op": "math.mul",
      "args": [
        "$n.c_m2_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_m2_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_m2_d2"
      ]
    },
    {
      "id": "c_m2_score",
      "op": "logic.if",
      "args": [
        "$n.c_m2_isNeg",
        "$n.c_m2_negS",
        "$n.c_m2_d2"
      ]
    },
    {
      "id": "c_m1_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "-1"
        }
      ]
    },
    {
      "id": "c_m1_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_m1_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_m1_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m1_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m1_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m1_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m1_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m1_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m1_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_m1_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_m1_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_m1_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m1_gross",
      "op": "math.add",
      "args": [
        "$n.c_m1_sub",
        "$n.c_m1_iva"
      ]
    },
    {
      "id": "c_m1_rtot",
      "op": "math.add",
      "args": [
        "$n.c_m1_risr",
        "$n.c_m1_riva"
      ]
    },
    {
      "id": "c_m1_net",
      "op": "math.sub",
      "args": [
        "$n.c_m1_gross",
        "$n.c_m1_rtot"
      ]
    },
    {
      "id": "c_m1_diff",
      "op": "math.sub",
      "args": [
        "$n.c_m1_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_m1_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_m1_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_m1_d2",
      "op": "math.mul",
      "args": [
        "$n.c_m1_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_m1_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_m1_d2"
      ]
    },
    {
      "id": "c_m1_score",
      "op": "logic.if",
      "args": [
        "$n.c_m1_isNeg",
        "$n.c_m1_negS",
        "$n.c_m1_d2"
      ]
    },
    {
      "id": "c_z0_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_z0_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_z0_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_z0_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_z0_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_z0_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_z0_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_z0_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_z0_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_z0_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_z0_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_z0_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_z0_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_z0_gross",
      "op": "math.add",
      "args": [
        "$n.c_z0_sub",
        "$n.c_z0_iva"
      ]
    },
    {
      "id": "c_z0_rtot",
      "op": "math.add",
      "args": [
        "$n.c_z0_risr",
        "$n.c_z0_riva"
      ]
    },
    {
      "id": "c_z0_net",
      "op": "math.sub",
      "args": [
        "$n.c_z0_gross",
        "$n.c_z0_rtot"
      ]
    },
    {
      "id": "c_z0_diff",
      "op": "math.sub",
      "args": [
        "$n.c_z0_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_z0_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_z0_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_z0_d2",
      "op": "math.mul",
      "args": [
        "$n.c_z0_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_z0_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_z0_d2"
      ]
    },
    {
      "id": "c_z0_score",
      "op": "logic.if",
      "args": [
        "$n.c_z0_isNeg",
        "$n.c_z0_negS",
        "$n.c_z0_d2"
      ]
    },
    {
      "id": "c_p1_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "c_p1_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_p1_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_p1_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p1_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p1_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p1_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p1_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p1_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p1_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p1_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p1_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p1_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p1_gross",
      "op": "math.add",
      "args": [
        "$n.c_p1_sub",
        "$n.c_p1_iva"
      ]
    },
    {
      "id": "c_p1_rtot",
      "op": "math.add",
      "args": [
        "$n.c_p1_risr",
        "$n.c_p1_riva"
      ]
    },
    {
      "id": "c_p1_net",
      "op": "math.sub",
      "args": [
        "$n.c_p1_gross",
        "$n.c_p1_rtot"
      ]
    },
    {
      "id": "c_p1_diff",
      "op": "math.sub",
      "args": [
        "$n.c_p1_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_p1_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_p1_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p1_d2",
      "op": "math.mul",
      "args": [
        "$n.c_p1_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_p1_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_p1_d2"
      ]
    },
    {
      "id": "c_p1_score",
      "op": "logic.if",
      "args": [
        "$n.c_p1_isNeg",
        "$n.c_p1_negS",
        "$n.c_p1_d2"
      ]
    },
    {
      "id": "c_p2_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_p2_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_p2_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_p2_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p2_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p2_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p2_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p2_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p2_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p2_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p2_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p2_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p2_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p2_gross",
      "op": "math.add",
      "args": [
        "$n.c_p2_sub",
        "$n.c_p2_iva"
      ]
    },
    {
      "id": "c_p2_rtot",
      "op": "math.add",
      "args": [
        "$n.c_p2_risr",
        "$n.c_p2_riva"
      ]
    },
    {
      "id": "c_p2_net",
      "op": "math.sub",
      "args": [
        "$n.c_p2_gross",
        "$n.c_p2_rtot"
      ]
    },
    {
      "id": "c_p2_diff",
      "op": "math.sub",
      "args": [
        "$n.c_p2_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_p2_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_p2_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p2_d2",
      "op": "math.mul",
      "args": [
        "$n.c_p2_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_p2_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_p2_d2"
      ]
    },
    {
      "id": "c_p2_score",
      "op": "logic.if",
      "args": [
        "$n.c_p2_isNeg",
        "$n.c_p2_negS",
        "$n.c_p2_d2"
      ]
    },
    {
      "id": "c_p3_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "3"
        }
      ]
    },
    {
      "id": "c_p3_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_p3_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_p3_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p3_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p3_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p3_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p3_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p3_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p3_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p3_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p3_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p3_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p3_gross",
      "op": "math.add",
      "args": [
        "$n.c_p3_sub",
        "$n.c_p3_iva"
      ]
    },
    {
      "id": "c_p3_rtot",
      "op": "math.add",
      "args": [
        "$n.c_p3_risr",
        "$n.c_p3_riva"
      ]
    },
    {
      "id": "c_p3_net",
      "op": "math.sub",
      "args": [
        "$n.c_p3_gross",
        "$n.c_p3_rtot"
      ]
    },
    {
      "id": "c_p3_diff",
      "op": "math.sub",
      "args": [
        "$n.c_p3_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_p3_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_p3_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p3_d2",
      "op": "math.mul",
      "args": [
        "$n.c_p3_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_p3_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_p3_d2"
      ]
    },
    {
      "id": "c_p3_score",
      "op": "logic.if",
      "args": [
        "$n.c_p3_isNeg",
        "$n.c_p3_negS",
        "$n.c_p3_d2"
      ]
    },
    {
      "id": "c_p4_raw",
      "op": "math.add",
      "args": [
        "$n.approxSub",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "c_p4_sub",
      "op": "round.clamp",
      "args": [
        "$n.c_p4_raw"
      ],
      "clampMin": {
        "int": "0"
      },
      "clampMax": "$p.maxSubtotalCents"
    },
    {
      "id": "c_p4_iva",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p4_sub",
        "$n.ivaPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p4_risrRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p4_sub",
        "$n.isrBps",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p4_risr",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p4_risrRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p4_rivaRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.c_p4_iva",
        {
          "int": "2"
        },
        {
          "int": "3"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "c_p4_riva",
      "op": "logic.if",
      "args": [
        "$n.isMoral",
        "$n.c_p4_rivaRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p4_gross",
      "op": "math.add",
      "args": [
        "$n.c_p4_sub",
        "$n.c_p4_iva"
      ]
    },
    {
      "id": "c_p4_rtot",
      "op": "math.add",
      "args": [
        "$n.c_p4_risr",
        "$n.c_p4_riva"
      ]
    },
    {
      "id": "c_p4_net",
      "op": "math.sub",
      "args": [
        "$n.c_p4_gross",
        "$n.c_p4_rtot"
      ]
    },
    {
      "id": "c_p4_diff",
      "op": "math.sub",
      "args": [
        "$n.c_p4_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "c_p4_isNeg",
      "op": "logic.lt",
      "args": [
        "$n.c_p4_diff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "c_p4_d2",
      "op": "math.mul",
      "args": [
        "$n.c_p4_diff",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "c_p4_negS",
      "op": "math.sub",
      "args": [
        {
          "int": "1"
        },
        "$n.c_p4_d2"
      ]
    },
    {
      "id": "c_p4_score",
      "op": "logic.if",
      "args": [
        "$n.c_p4_isNeg",
        "$n.c_p4_negS",
        "$n.c_p4_d2"
      ]
    },
    {
      "id": "r_0_0_pickB",
      "op": "logic.lt",
      "args": [
        "$n.c_m3_score",
        "$n.c_m4_score"
      ]
    },
    {
      "id": "r_0_0_score",
      "op": "logic.if",
      "args": [
        "$n.r_0_0_pickB",
        "$n.c_m3_score",
        "$n.c_m4_score"
      ]
    },
    {
      "id": "r_0_0_sub",
      "op": "logic.if",
      "args": [
        "$n.r_0_0_pickB",
        "$n.c_m3_sub",
        "$n.c_m4_sub"
      ]
    },
    {
      "id": "r_0_0_iva",
      "op": "logic.if",
      "args": [
        "$n.r_0_0_pickB",
        "$n.c_m3_iva",
        "$n.c_m4_iva"
      ]
    },
    {
      "id": "r_0_0_risr",
      "op": "logic.if",
      "args": [
        "$n.r_0_0_pickB",
        "$n.c_m3_risr",
        "$n.c_m4_risr"
      ]
    },
    {
      "id": "r_0_0_riva",
      "op": "logic.if",
      "args": [
        "$n.r_0_0_pickB",
        "$n.c_m3_riva",
        "$n.c_m4_riva"
      ]
    },
    {
      "id": "r_0_0_net",
      "op": "logic.if",
      "args": [
        "$n.r_0_0_pickB",
        "$n.c_m3_net",
        "$n.c_m4_net"
      ]
    },
    {
      "id": "r_0_1_pickB",
      "op": "logic.lt",
      "args": [
        "$n.c_m1_score",
        "$n.c_m2_score"
      ]
    },
    {
      "id": "r_0_1_score",
      "op": "logic.if",
      "args": [
        "$n.r_0_1_pickB",
        "$n.c_m1_score",
        "$n.c_m2_score"
      ]
    },
    {
      "id": "r_0_1_sub",
      "op": "logic.if",
      "args": [
        "$n.r_0_1_pickB",
        "$n.c_m1_sub",
        "$n.c_m2_sub"
      ]
    },
    {
      "id": "r_0_1_iva",
      "op": "logic.if",
      "args": [
        "$n.r_0_1_pickB",
        "$n.c_m1_iva",
        "$n.c_m2_iva"
      ]
    },
    {
      "id": "r_0_1_risr",
      "op": "logic.if",
      "args": [
        "$n.r_0_1_pickB",
        "$n.c_m1_risr",
        "$n.c_m2_risr"
      ]
    },
    {
      "id": "r_0_1_riva",
      "op": "logic.if",
      "args": [
        "$n.r_0_1_pickB",
        "$n.c_m1_riva",
        "$n.c_m2_riva"
      ]
    },
    {
      "id": "r_0_1_net",
      "op": "logic.if",
      "args": [
        "$n.r_0_1_pickB",
        "$n.c_m1_net",
        "$n.c_m2_net"
      ]
    },
    {
      "id": "r_0_2_pickB",
      "op": "logic.lt",
      "args": [
        "$n.c_p1_score",
        "$n.c_z0_score"
      ]
    },
    {
      "id": "r_0_2_score",
      "op": "logic.if",
      "args": [
        "$n.r_0_2_pickB",
        "$n.c_p1_score",
        "$n.c_z0_score"
      ]
    },
    {
      "id": "r_0_2_sub",
      "op": "logic.if",
      "args": [
        "$n.r_0_2_pickB",
        "$n.c_p1_sub",
        "$n.c_z0_sub"
      ]
    },
    {
      "id": "r_0_2_iva",
      "op": "logic.if",
      "args": [
        "$n.r_0_2_pickB",
        "$n.c_p1_iva",
        "$n.c_z0_iva"
      ]
    },
    {
      "id": "r_0_2_risr",
      "op": "logic.if",
      "args": [
        "$n.r_0_2_pickB",
        "$n.c_p1_risr",
        "$n.c_z0_risr"
      ]
    },
    {
      "id": "r_0_2_riva",
      "op": "logic.if",
      "args": [
        "$n.r_0_2_pickB",
        "$n.c_p1_riva",
        "$n.c_z0_riva"
      ]
    },
    {
      "id": "r_0_2_net",
      "op": "logic.if",
      "args": [
        "$n.r_0_2_pickB",
        "$n.c_p1_net",
        "$n.c_z0_net"
      ]
    },
    {
      "id": "r_0_3_pickB",
      "op": "logic.lt",
      "args": [
        "$n.c_p3_score",
        "$n.c_p2_score"
      ]
    },
    {
      "id": "r_0_3_score",
      "op": "logic.if",
      "args": [
        "$n.r_0_3_pickB",
        "$n.c_p3_score",
        "$n.c_p2_score"
      ]
    },
    {
      "id": "r_0_3_sub",
      "op": "logic.if",
      "args": [
        "$n.r_0_3_pickB",
        "$n.c_p3_sub",
        "$n.c_p2_sub"
      ]
    },
    {
      "id": "r_0_3_iva",
      "op": "logic.if",
      "args": [
        "$n.r_0_3_pickB",
        "$n.c_p3_iva",
        "$n.c_p2_iva"
      ]
    },
    {
      "id": "r_0_3_risr",
      "op": "logic.if",
      "args": [
        "$n.r_0_3_pickB",
        "$n.c_p3_risr",
        "$n.c_p2_risr"
      ]
    },
    {
      "id": "r_0_3_riva",
      "op": "logic.if",
      "args": [
        "$n.r_0_3_pickB",
        "$n.c_p3_riva",
        "$n.c_p2_riva"
      ]
    },
    {
      "id": "r_0_3_net",
      "op": "logic.if",
      "args": [
        "$n.r_0_3_pickB",
        "$n.c_p3_net",
        "$n.c_p2_net"
      ]
    },
    {
      "id": "r_1_0_pickB",
      "op": "logic.lt",
      "args": [
        "$n.r_0_1_score",
        "$n.r_0_0_score"
      ]
    },
    {
      "id": "r_1_0_score",
      "op": "logic.if",
      "args": [
        "$n.r_1_0_pickB",
        "$n.r_0_1_score",
        "$n.r_0_0_score"
      ]
    },
    {
      "id": "r_1_0_sub",
      "op": "logic.if",
      "args": [
        "$n.r_1_0_pickB",
        "$n.r_0_1_sub",
        "$n.r_0_0_sub"
      ]
    },
    {
      "id": "r_1_0_iva",
      "op": "logic.if",
      "args": [
        "$n.r_1_0_pickB",
        "$n.r_0_1_iva",
        "$n.r_0_0_iva"
      ]
    },
    {
      "id": "r_1_0_risr",
      "op": "logic.if",
      "args": [
        "$n.r_1_0_pickB",
        "$n.r_0_1_risr",
        "$n.r_0_0_risr"
      ]
    },
    {
      "id": "r_1_0_riva",
      "op": "logic.if",
      "args": [
        "$n.r_1_0_pickB",
        "$n.r_0_1_riva",
        "$n.r_0_0_riva"
      ]
    },
    {
      "id": "r_1_0_net",
      "op": "logic.if",
      "args": [
        "$n.r_1_0_pickB",
        "$n.r_0_1_net",
        "$n.r_0_0_net"
      ]
    },
    {
      "id": "r_1_1_pickB",
      "op": "logic.lt",
      "args": [
        "$n.r_0_3_score",
        "$n.r_0_2_score"
      ]
    },
    {
      "id": "r_1_1_score",
      "op": "logic.if",
      "args": [
        "$n.r_1_1_pickB",
        "$n.r_0_3_score",
        "$n.r_0_2_score"
      ]
    },
    {
      "id": "r_1_1_sub",
      "op": "logic.if",
      "args": [
        "$n.r_1_1_pickB",
        "$n.r_0_3_sub",
        "$n.r_0_2_sub"
      ]
    },
    {
      "id": "r_1_1_iva",
      "op": "logic.if",
      "args": [
        "$n.r_1_1_pickB",
        "$n.r_0_3_iva",
        "$n.r_0_2_iva"
      ]
    },
    {
      "id": "r_1_1_risr",
      "op": "logic.if",
      "args": [
        "$n.r_1_1_pickB",
        "$n.r_0_3_risr",
        "$n.r_0_2_risr"
      ]
    },
    {
      "id": "r_1_1_riva",
      "op": "logic.if",
      "args": [
        "$n.r_1_1_pickB",
        "$n.r_0_3_riva",
        "$n.r_0_2_riva"
      ]
    },
    {
      "id": "r_1_1_net",
      "op": "logic.if",
      "args": [
        "$n.r_1_1_pickB",
        "$n.r_0_3_net",
        "$n.r_0_2_net"
      ]
    },
    {
      "id": "r_2_0_pickB",
      "op": "logic.lt",
      "args": [
        "$n.r_1_1_score",
        "$n.r_1_0_score"
      ]
    },
    {
      "id": "r_2_0_score",
      "op": "logic.if",
      "args": [
        "$n.r_2_0_pickB",
        "$n.r_1_1_score",
        "$n.r_1_0_score"
      ]
    },
    {
      "id": "r_2_0_sub",
      "op": "logic.if",
      "args": [
        "$n.r_2_0_pickB",
        "$n.r_1_1_sub",
        "$n.r_1_0_sub"
      ]
    },
    {
      "id": "r_2_0_iva",
      "op": "logic.if",
      "args": [
        "$n.r_2_0_pickB",
        "$n.r_1_1_iva",
        "$n.r_1_0_iva"
      ]
    },
    {
      "id": "r_2_0_risr",
      "op": "logic.if",
      "args": [
        "$n.r_2_0_pickB",
        "$n.r_1_1_risr",
        "$n.r_1_0_risr"
      ]
    },
    {
      "id": "r_2_0_riva",
      "op": "logic.if",
      "args": [
        "$n.r_2_0_pickB",
        "$n.r_1_1_riva",
        "$n.r_1_0_riva"
      ]
    },
    {
      "id": "r_2_0_net",
      "op": "logic.if",
      "args": [
        "$n.r_2_0_pickB",
        "$n.r_1_1_net",
        "$n.r_1_0_net"
      ]
    },
    {
      "id": "r_3_0_pickB",
      "op": "logic.lt",
      "args": [
        "$n.c_p4_score",
        "$n.r_2_0_score"
      ]
    },
    {
      "id": "r_3_0_score",
      "op": "logic.if",
      "args": [
        "$n.r_3_0_pickB",
        "$n.c_p4_score",
        "$n.r_2_0_score"
      ]
    },
    {
      "id": "r_3_0_sub",
      "op": "logic.if",
      "args": [
        "$n.r_3_0_pickB",
        "$n.c_p4_sub",
        "$n.r_2_0_sub"
      ]
    },
    {
      "id": "r_3_0_iva",
      "op": "logic.if",
      "args": [
        "$n.r_3_0_pickB",
        "$n.c_p4_iva",
        "$n.r_2_0_iva"
      ]
    },
    {
      "id": "r_3_0_risr",
      "op": "logic.if",
      "args": [
        "$n.r_3_0_pickB",
        "$n.c_p4_risr",
        "$n.r_2_0_risr"
      ]
    },
    {
      "id": "r_3_0_riva",
      "op": "logic.if",
      "args": [
        "$n.r_3_0_pickB",
        "$n.c_p4_riva",
        "$n.r_2_0_riva"
      ]
    },
    {
      "id": "r_3_0_net",
      "op": "logic.if",
      "args": [
        "$n.r_3_0_pickB",
        "$n.c_p4_net",
        "$n.r_2_0_net"
      ]
    },
    {
      "id": "subtotalCents",
      "op": "logic.if",
      "args": [
        "$n.isNet",
        "$n.r_3_0_sub",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "ivaCents",
      "op": "logic.if",
      "args": [
        "$n.isNet",
        "$n.r_3_0_iva",
        "$n.fwdIva"
      ]
    },
    {
      "id": "grossTotalCents",
      "op": "math.add",
      "args": [
        "$n.subtotalCents",
        "$n.ivaCents"
      ]
    },
    {
      "id": "retIsrCents",
      "op": "logic.if",
      "args": [
        "$n.isNet",
        "$n.r_3_0_risr",
        "$n.fwdRetIsr"
      ]
    },
    {
      "id": "retIvaCents",
      "op": "logic.if",
      "args": [
        "$n.isNet",
        "$n.r_3_0_riva",
        "$n.fwdRetIva"
      ]
    },
    {
      "id": "totalRetentionsCents",
      "op": "math.add",
      "args": [
        "$n.retIsrCents",
        "$n.retIvaCents"
      ]
    },
    {
      "id": "netDepositCents",
      "op": "logic.if",
      "args": [
        "$n.isNet",
        "$n.r_3_0_net",
        "$n.fwdNet"
      ]
    },
    {
      "id": "ivaPayableSatCents",
      "op": "math.sub",
      "args": [
        "$n.ivaCents",
        "$n.retIvaCents"
      ]
    },
    {
      "id": "revDiffCents",
      "op": "math.sub",
      "args": [
        "$n.r_3_0_net",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "diffCents",
      "op": "logic.if",
      "args": [
        "$n.isNet",
        "$n.revDiffCents",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "exactMatch",
      "op": "logic.eq",
      "args": [
        "$n.diffCents",
        {
          "int": "0"
        }
      ]
    }
  ],
  "outputs": [
    {
      "id": "subtotalCents",
      "ref": "$n.subtotalCents",
      "type": "money"
    },
    {
      "id": "ivaCents",
      "ref": "$n.ivaCents",
      "type": "money"
    },
    {
      "id": "grossTotalCents",
      "ref": "$n.grossTotalCents",
      "type": "money"
    },
    {
      "id": "retIsrCents",
      "ref": "$n.retIsrCents",
      "type": "money"
    },
    {
      "id": "retIvaCents",
      "ref": "$n.retIvaCents",
      "type": "money"
    },
    {
      "id": "totalRetentionsCents",
      "ref": "$n.totalRetentionsCents",
      "type": "money"
    },
    {
      "id": "netDepositCents",
      "ref": "$n.netDepositCents",
      "type": "money"
    },
    {
      "id": "ivaPayableSatCents",
      "ref": "$n.ivaPayableSatCents",
      "type": "money"
    },
    {
      "id": "diffCents",
      "ref": "$n.diffCents",
      "type": "money"
    },
    {
      "id": "maxNetCents",
      "ref": "$n.maxNetCents",
      "type": "money"
    },
    {
      "id": "isrBps",
      "ref": "$n.isrBps",
      "type": "integer"
    },
    {
      "id": "exactMatch",
      "ref": "$n.exactMatch",
      "type": "boolean"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "netDepositCents",
          "subtotalCents"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "MX-LAW-01-PFAE-MORAL-16-10K",
      "MX-LAW-02-PFAE-MORAL-8-10K",
      "MX-LAW-03-RESICO-MORAL-16-10K",
      "MX-LAW-04-FISICA-16-10K",
      "MX-LAW-05-RESICO-MORAL-8-10K",
      "MX-REV-PFAE-MORAL-16-10K",
      "MX-REV-RESICO-MORAL-16-10K",
      "MX-REV-PFAE-MORAL-16-MAX",
      "MX-REV-PFAE-MORAL-8-MAX",
      "MX-NESTED-ROUNDING-15C"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field",
      "inverse"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
