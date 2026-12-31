'use strict';

// Mexico Freelancer CFDI 4.0 IVA & Retenciones calculation engine (Persona Física -> Persona Moral).
// Pure integer-centavo arithmetic (1 MXN = 100 centavos) for zero-drift conservation.
// Legal basis: LIVA Art. 1-A fracc. II inc. a) & Art. 3 RLIVA (2/3 IVA retention),
// LISR Art. 106 (PFAE 10% ISR retention), LISR Art. 113-J (RESICO 1.25% ISR retention),
// and Decreto de Estímulos Fiscales Región Fronteriza Norte/Sur (8% IVA).

const LAW_META = Object.freeze({
  region: 'MX',
  taxYear: '2025-2026',
  effectiveFrom: '2025-01-01',
  reviewDue: '2027-01-01',
  authority: 'SAT (Servicio de Administración Tributaria)',
  officialUrl: 'https://www.sat.gob.mx/'
});

const MAX_CENTAVOS = 100_000_000_000; // 1,000,000,000.00 MXN
const REGIMES = Object.freeze({
  pfae: Object.freeze({ id: 'pfae', isrBps: 1000 }),   // 10.00%
  resico: Object.freeze({ id: 'resico', isrBps: 125 }) // 1.25%
});
const IVA_RATES = Object.freeze([16, 8]);

function parseIsoDateUtc(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isLawReviewDue(meta = LAW_META, now = new Date()) {
  const dueMs = parseIsoDateUtc(meta?.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const current = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(current.getTime())) return false;
  const todayUtc = Date.UTC(current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate());
  return todayUtc >= dueMs;
}

function toCentavos(mxnInput, fallbackCentavos = 1_000_000) {
  const cleaned = typeof mxnInput === 'string'
    ? mxnInput.replace(/[$,\s]/g, '').trim()
    : mxnInput;
  if (cleaned === '' || cleaned === null || cleaned === undefined) return fallbackCentavos;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return fallbackCentavos;
  return clampCentavos(Math.round(n * 100));
}

function clampCentavos(centavos, fallback = 0) {
  const n = Number(centavos);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_CENTAVOS, Math.max(0, Math.round(n)));
}

function normalizeConfig(input = {}) {
  const amountCents = input.amountCents !== undefined
    ? clampCentavos(input.amountCents, 1_000_000)
    : toCentavos(input.amount, 1_000_000);
  const direction = input.direction === 'net' ? 'net' : 'subtotal';
  const regime = input.regime === 'resico' ? 'resico' : 'pfae';
  const clientType = input.clientType === 'fisica' ? 'fisica' : 'moral';
  const ivaRate = Number(input.ivaRate) === 8 ? 8 : 16;
  const concept = typeof input.concept === 'string' ? input.concept.slice(0, 120) : '';
  return { amountCents, direction, regime, clientType, ivaRate, concept };
}

function computeForward(subtotalCentsInput, options = {}) {
  const subtotalCents = clampCentavos(subtotalCentsInput, 0);
  const regime = options.regime === 'resico' ? 'resico' : 'pfae';
  const clientType = options.clientType === 'fisica' ? 'fisica' : 'moral';
  const ivaRate = Number(options.ivaRate) === 8 ? 8 : 16;
  const isMoral = clientType === 'moral';

  const ivaCents = Math.round((subtotalCents * ivaRate) / 100);
  const grossTotalCents = subtotalCents + ivaCents;

  const isrBps = isMoral ? REGIMES[regime].isrBps : 0;
  const retIsrCents = isMoral ? Math.round((subtotalCents * isrBps) / 10_000) : 0;
  const retIvaCents = isMoral ? Math.round((ivaCents * 2) / 3) : 0;
  const totalRetentionsCents = retIsrCents + retIvaCents;
  const netDepositCents = grossTotalCents - totalRetentionsCents;
  const ivaPayableSatCents = ivaCents - retIvaCents;

  return {
    regime,
    clientType,
    ivaRate,
    isrRatePct: isrBps / 100,
    retIvaRatePct: isMoral ? +(ivaRate * (2 / 3)).toFixed(4) : 0,
    subtotalCents,
    ivaCents,
    grossTotalCents,
    retIsrCents,
    retIvaCents,
    totalRetentionsCents,
    netDepositCents,
    ivaPayableSatCents
  };
}

function computeReverseFromNet(targetNetCentsInput, options = {}) {
  const targetNetCents = clampCentavos(targetNetCentsInput, 0);
  const regime = options.regime === 'resico' ? 'resico' : 'pfae';
  const clientType = options.clientType === 'fisica' ? 'fisica' : 'moral';
  const ivaRate = Number(options.ivaRate) === 8 ? 8 : 16;
  const isMoral = clientType === 'moral';

  const maxNetCents = computeForward(MAX_CENTAVOS, options).netDepositCents;
  if (targetNetCents > maxNetCents) return {error:'cap', targetNetCents, maxNetCents, exactMatch:false};
  if (targetNetCents === 0) {
    return {
      ...computeForward(0, { regime, clientType, ivaRate }),
      targetNetCents: 0,
      exactMatch: true,
      diffCents: 0
    };
  }

  const ivaRatio = ivaRate / 100;
  const isrRatio = isMoral ? REGIMES[regime].isrBps / 10_000 : 0;
  const retIvaRatio = isMoral ? ivaRatio * (2 / 3) : 0;
  const netMultiplier = 1 + ivaRatio - isrRatio - retIvaRatio;

  const approxSub = clampCentavos(Math.round(targetNetCents / netMultiplier), MAX_CENTAVOS);
  let best = null;
  let bestAbsDiff = Infinity;

  const lo = Math.max(0, approxSub - 5);
  const hi = Math.min(MAX_CENTAVOS, approxSub + 5);
  for (let sub = lo; sub <= hi; sub++) {
    const candidate = computeForward(sub, { regime, clientType, ivaRate });
    const diff = candidate.netDepositCents - targetNetCents;
    const absDiff = Math.abs(diff);
    if (
      absDiff < bestAbsDiff ||
      (absDiff === bestAbsDiff && best && diff >= 0 && best.netDepositCents < targetNetCents)
    ) {
      bestAbsDiff = absDiff;
      best = candidate;
    }
  }

  return {
    ...best,
    targetNetCents,
    exactMatch: bestAbsDiff === 0,
    diffCents: best.netDepositCents - targetNetCents
  };
}

function evaluateCfdi(input = {}) {
  const config = normalizeConfig(input);
  const active = config.direction === 'net'
    ? computeReverseFromNet(config.amountCents, config)
    : {
        ...computeForward(config.amountCents, config),
        targetNetCents: null,
        exactMatch: true,
        diffCents: 0
      };

  if (active.error) return {config, result:active, comparison:null};
  const altRegime = config.regime === 'pfae' ? 'resico' : 'pfae';
  const comparison = config.direction === 'net'
    ? computeReverseFromNet(config.amountCents, { ...config, regime: altRegime })
    : computeForward(active.subtotalCents, { ...config, regime: altRegime });

  return {
    config,
    result: active,
    comparison,
    netDifferenceCents: comparison.error ? null : active.netDepositCents - comparison.netDepositCents,
    subtotalDifferenceCents: comparison.error ? null : active.subtotalCents - comparison.subtotalCents
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    MAX_CENTAVOS,
    REGIMES,
    IVA_RATES,
    parseIsoDateUtc,
    isLawReviewDue,
    toCentavos,
    clampCentavos,
    normalizeConfig,
    computeForward,
    computeReverseFromNet,
    evaluateCfdi
  };
}
