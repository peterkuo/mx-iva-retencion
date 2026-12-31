'use strict';

// Thin calculator-kit adapter for Mexico Freelancer CFDI 4.0 IVA & Retenciones.
// Single source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
// Legal basis: LIVA Art. 1-A fracc. II inc. a) & Art. 3 RLIVA (2/3 IVA retention),
// LISR Art. 106 (PFAE 10% ISR retention), LISR Art. 113-J (RESICO 1.25% ISR retention),
// and Decreto de Estímulos Fiscales Región Fronteriza Norte/Sur (8% IVA).

const _CK = typeof module !== 'undefined' && module.exports
  ? require('./calc-kit.js')
  : globalThis.CalculatorKit;
const _DESC = typeof module !== 'undefined' && module.exports
  ? require('./calc-descriptor.js')
  : globalThis.CalculatorDescriptor;

if (!_CK || !_DESC) {
  throw new Error('mx-iva-retencion: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
}

const _engine = _CK.createCalculatorEngine(_DESC);
const _params = _DESC.params.mx2026;

const LAW_META = Object.freeze({
  region: _DESC.LAW_META.region,
  taxYear: _DESC.LAW_META.taxYear,
  effectiveFrom: _DESC.LAW_META.effectiveFrom,
  reviewDue: _DESC.LAW_META.reviewDue,
  authority: _DESC.LAW_META.authority,
  officialUrl: _DESC.LAW_META.officialUrl
});

const MAX_CENTAVOS = Number(_params.maxSubtotalCents); // 1,000,000,000.00 MXN
const REGIMES = Object.freeze({
  pfae: Object.freeze({ id: 'pfae', isrBps: Number(_params.regimes.pfae.isrBps) }),
  resico: Object.freeze({ id: 'resico', isrBps: Number(_params.regimes.resico.isrBps) })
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

function lookupMaxNetCents(regime, clientType, ivaRate) {
  const key = clientType === 'fisica'
    ? `fisica_${ivaRate}`
    : `${regime}_moral_${ivaRate}`;
  return Number(_params.maxNet[key]);
}

function formatEngineOutputs(o, { regime, clientType, ivaRate }) {
  const isMoral = clientType === 'moral';
  return {
    regime,
    clientType,
    ivaRate,
    isrRatePct: Number(o.isrBps) / 100,
    retIvaRatePct: isMoral ? +(ivaRate * (2 / 3)).toFixed(4) : 0,
    subtotalCents: Number(o.subtotalCents),
    ivaCents: Number(o.ivaCents),
    grossTotalCents: Number(o.grossTotalCents),
    retIsrCents: Number(o.retIsrCents),
    retIvaCents: Number(o.retIvaCents),
    totalRetentionsCents: Number(o.totalRetentionsCents),
    netDepositCents: Number(o.netDepositCents),
    ivaPayableSatCents: Number(o.ivaPayableSatCents)
  };
}

function computeForward(subtotalCentsInput, options = {}) {
  const subtotalCents = clampCentavos(subtotalCentsInput, 0);
  const regime = options.regime === 'resico' ? 'resico' : 'pfae';
  const clientType = options.clientType === 'fisica' ? 'fisica' : 'moral';
  const ivaRate = Number(options.ivaRate) === 8 ? 8 : 16;

  const evalRes = _engine.evaluate({
    amountCents: String(subtotalCents),
    direction: 'subtotal',
    regime,
    clientType,
    ivaRate: String(ivaRate)
  });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    throw new Error(`mx-iva-retencion engine error: ${evalRes.reason || evalRes.status}`);
  }
  return formatEngineOutputs(evalRes.snapshot.outputs, { regime, clientType, ivaRate });
}

function computeReverseFromNet(targetNetCentsInput, options = {}) {
  const targetNetCents = clampCentavos(targetNetCentsInput, 0);
  const regime = options.regime === 'resico' ? 'resico' : 'pfae';
  const clientType = options.clientType === 'fisica' ? 'fisica' : 'moral';
  const ivaRate = Number(options.ivaRate) === 8 ? 8 : 16;

  const evalRes = _engine.evaluate({
    amountCents: String(targetNetCents),
    direction: 'net',
    regime,
    clientType,
    ivaRate: String(ivaRate)
  });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    if (evalRes.status === 'outOfRange') {
      const maxNetCents = lookupMaxNetCents(regime, clientType, ivaRate);
      return { error: 'cap', targetNetCents, maxNetCents, exactMatch: false };
    }
    throw new Error(`mx-iva-retencion engine error: ${evalRes.reason || evalRes.status}`);
  }

  const o = evalRes.snapshot.outputs;
  return {
    ...formatEngineOutputs(o, { regime, clientType, ivaRate }),
    targetNetCents,
    exactMatch: Boolean(o.exactMatch),
    diffCents: Number(o.diffCents)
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

  if (active.error) return { config, result: active, comparison: null };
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
