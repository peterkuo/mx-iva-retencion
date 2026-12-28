'use strict';

const el = id => document.getElementById(id);
const storageKey = 'mx-iva-retencion.language';
const stateKey = 'mx-iva-retencion.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  amountCents: 1_000_000, // $10,000.00 MXN default sample
  direction: 'subtotal',
  regime: 'pfae',
  clientType: 'moral',
  ivaRate: 16,
  concept: ''
});

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;
let activeTab = 'calc';

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 2400;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
  } else if (undoBtn) {
    undoBtn.hidden = true;
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return normalizeConfig(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return normalizeConfig(DEFAULT_STATE);
    return normalizeConfig(parsed);
  } catch {
    return normalizeConfig(DEFAULT_STATE);
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

function formatMxn(centavos, withCode = false) {
  const abs = Math.abs(Math.round(centavos));
  const pesos = Math.floor(abs / 100);
  const cents = String(abs % 100).padStart(2, '0');
  const formatted = '$' + pesos.toLocaleString('en-US') + '.' + cents;
  const signed = centavos < 0 ? '−' + formatted : formatted;
  return withCode ? signed + ' MXN' : signed;
}

function formatInputMxn(centavos) {
  const abs = Math.max(0, Math.round(centavos));
  if (abs % 100 === 0) return String(abs / 100);
  return (abs / 100).toFixed(2);
}

function formatTodayLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fillTokens(template, vars) {
  let out = String(template || '');
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll('{' + k + '}', String(v));
  }
  return out;
}

async function copyText(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
  } catch {
    showToast(failMsg);
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  el('mCopyBtn').setAttribute('aria-label', t.copySummary);
  el('conceptInput').setAttribute('placeholder', t.conceptPlaceholder);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'mx-iva-retencion', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await copyText(summary, t.shareCopied, t.shareFailed);
  };
}

function setTab(tab) {
  activeTab = tab === 'cfdi' ? 'cfdi' : 'calc';
  const isCalc = activeTab === 'calc';
  el('tabCalc').setAttribute('aria-selected', String(isCalc));
  el('tabCfdi').setAttribute('aria-selected', String(!isCalc));
  el('panelCalc').classList.toggle('is-active', isCalc);
  el('panelCfdi').classList.toggle('is-active', !isCalc);
}

el('tabCalc').onclick = () => setTab('calc');
el('tabCfdi').onclick = () => setTab('cfdi');

let invalidAmount = null;
function render() {
  const t = messages[currentLang()];
  const evaluation = evaluateCfdi(state);
  state = evaluation.config;
  const r = evaluation.result;
  const cmp = evaluation.comparison;

  // R130: Check LAW_META.reviewDue and show low-key yellow banner while keeping tool open.
  el('lawReviewBanner').hidden = !isLawReviewDue(LAW_META);

  // Controls state
  el('dirSubtotal').setAttribute('aria-pressed', String(state.direction === 'subtotal'));
  el('dirNet').setAttribute('aria-pressed', String(state.direction === 'net'));
  el('regPfae').setAttribute('aria-pressed', String(state.regime === 'pfae'));
  el('regResico').setAttribute('aria-pressed', String(state.regime === 'resico'));
  el('clientMoral').setAttribute('aria-pressed', String(state.clientType === 'moral'));
  el('clientFisica').setAttribute('aria-pressed', String(state.clientType === 'fisica'));
  el('iva16').setAttribute('aria-pressed', String(state.ivaRate === 16));
  el('iva8').setAttribute('aria-pressed', String(state.ivaRate === 8));

  el('amountLabel').textContent = state.direction === 'net' ? t.amountLabelNet : t.amountLabelSubtotal;

  const amountEl = el('amountInput');
  if (document.activeElement !== amountEl) {
    amountEl.value = invalidAmount ?? formatInputMxn(state.amountCents);
  }
  const conceptEl = el('conceptInput');
  if (document.activeElement !== conceptEl && conceptEl.value !== state.concept) {
    conceptEl.value = state.concept;
  }

  for (const btn of document.querySelectorAll('.preset-btn')) {
    const presetCents = Number(btn.dataset.preset) * 100;
    btn.setAttribute('aria-pressed', String(state.amountCents === presetCents));
  }

  const blocked = invalidAmount !== null || Boolean(r.error);
  el('amountError').hidden = !blocked;
  el('copySummary').disabled = el('printBtn').disabled = blocked;
  amountEl.setAttribute('aria-invalid', String(blocked));
  if (blocked) {
    const reason = invalidAmount !== null ? t.amountError : fillTokens(t.capError, {max:formatMxn(r.maxNetCents)});
    el('amountError').textContent = el('heroSub').textContent = reason;
    for (const id of ['heroOutput','mHeroVal','mSubVal','mRetVal','valSubtotal','valIva','valGross',
      'valRetIsr','valRetIva','valNet','statusPill','satInsightText','heroLabel','mHeroLabel']) el(id).textContent = '—';
    for (const id of ['roundingNote','compareText']) {
      el(id).textContent = '';
      el(id).hidden = true;
    }
    return;
  }
  el('amountError').textContent = '';
  // Mobile sticky summary
  el('mHeroLabel').textContent = state.direction === 'net' ? t.heroLabelNet : t.mobileNetLabel;
  el('mHeroVal').textContent = formatMxn(state.direction === 'net' ? r.subtotalCents : r.netDepositCents);
  el('mSubVal').textContent = formatMxn(r.subtotalCents);
  el('mRetVal').textContent = r.totalRetentionsCents > 0 ? '−' + formatMxn(r.totalRetentionsCents) : formatMxn(0);

  // Desktop / Sheet Hero
  el('heroLabel').textContent = state.direction === 'net' ? t.heroLabelNet : t.heroLabelSubtotal;
  el('heroOutput').textContent = formatMxn(state.direction === 'net' ? r.subtotalCents : r.netDepositCents, true);

  const pill = el('statusPill');
  if (r.clientType === 'fisica') {
    pill.textContent = t.pillFisica;
    pill.classList.add('is-fisica');
  } else {
    pill.textContent = r.regime === 'resico' ? t.pillResicoMoral : t.pillPfaeMoral;
    pill.classList.remove('is-fisica');
  }

  const pctDiff = r.subtotalCents > 0
    ? ((r.netDepositCents - r.subtotalCents) / r.subtotalCents * 100)
    : 0;
  const effPct = (pctDiff > 0 ? '+' : pctDiff < 0 ? '−' : '') + Math.abs(pctDiff).toFixed(2);
  el('heroSub').textContent = r.clientType === 'moral'
    ? fillTokens(t.heroSubMoral, { retTotal: formatMxn(r.totalRetentionsCents), effPct })
    : fillTokens(t.heroSubFisica, { gross: formatMxn(r.grossTotalCents) });

  const roundingEl = el('roundingNote');
  if (state.direction === 'net' && !r.exactMatch) {
    roundingEl.hidden = false;
    roundingEl.textContent = fillTokens(t.roundingNote, { actualNet: formatMxn(r.netDepositCents) });
  } else {
    roundingEl.hidden = true;
    roundingEl.textContent = '';
  }

  // Optional concept + date row (useful on screen & A4 print)
  const trimmedConcept = state.concept.trim();
  if (trimmedConcept) {
    el('docConceptRow').hidden = false;
    el('docConceptVal').textContent = trimmedConcept;
    el('docDateVal').textContent = formatTodayLocal();
  } else {
    el('docConceptRow').hidden = true;
    el('docConceptVal').textContent = '';
    el('docDateVal').textContent = '';
  }

  // 6-row CFDI breakdown
  el('lblIva').textContent = fillTokens(t.rowIva, { rate: r.ivaRate });
  el('lblRetIsr').textContent = fillTokens(t.rowRetIsr, { rate: r.isrRatePct });
  const retIvaLabelRate = r.ivaRate === 8 ? '5.3333' : '10.6667';
  el('lblRetIva').textContent = fillTokens(t.rowRetIva, { rate: retIvaLabelRate });

  el('valSubtotal').textContent = formatMxn(r.subtotalCents);
  el('valIva').textContent = '+' + formatMxn(r.ivaCents);
  el('valGross').textContent = formatMxn(r.grossTotalCents);
  el('valRetIsr').textContent = r.retIsrCents > 0 ? '−' + formatMxn(r.retIsrCents) : formatMxn(0);
  el('valRetIva').textContent = r.retIvaCents > 0 ? '−' + formatMxn(r.retIvaCents) : formatMxn(0);
  el('valNet').textContent = formatMxn(r.netDepositCents, true);

  el('rowRetIsrWrap').hidden = r.clientType === 'fisica';
  el('rowRetIvaWrap').hidden = r.clientType === 'fisica';

  // SAT Cash-flow & Comparison note
  el('satInsightText').textContent = r.clientType === 'moral'
    ? fillTokens(t.satInsightMoral, {
        retIva: formatMxn(r.retIvaCents),
        ivaPayable: formatMxn(r.ivaPayableSatCents)
      })
    : fillTokens(t.satInsightFisica, {
        ivaPayable: formatMxn(r.ivaPayableSatCents)
      });

  const cmpEl = el('compareText');
  if (r.clientType === 'fisica') {
    cmpEl.hidden = true;
    cmpEl.textContent = '';
  } else {
    cmpEl.hidden = false;
    if (state.direction === 'net') {
      if (cmp.error) {
        cmpEl.textContent = fillTokens(t.otherCap, {max:formatMxn(cmp.maxNetCents)});
        return;
      }
      const diffAbs = Math.abs(evaluation.subtotalDifferenceCents);
      cmpEl.textContent = fillTokens(
        r.regime === 'pfae' ? t.compareNetPfaeToResico : t.compareNetResicoToPfae,
        { altSub: formatMxn(cmp.subtotalCents), diff: formatMxn(diffAbs) }
      );
    } else {
      const diffAbs = Math.abs(evaluation.netDifferenceCents);
      cmpEl.textContent = fillTokens(
        r.regime === 'pfae' ? t.comparePfaeToResico : t.compareResicoToPfae,
        { altNet: formatMxn(cmp.netDepositCents), diff: formatMxn(diffAbs) }
      );
    }
  }
}

function updateState(patch, save = true) {
  if (Object.hasOwn(patch,'amountCents')) invalidAmount = patch.invalidAmount ?? null;
  state = normalizeConfig({ ...state, ...patch });
  if (save) saveState();
  render();
}

el('dirSubtotal').onclick = () => updateState({ direction: 'subtotal' });
el('dirNet').onclick = () => updateState({ direction: 'net' });
el('regPfae').onclick = () => updateState({ regime: 'pfae' });
el('regResico').onclick = () => updateState({ regime: 'resico' });
el('clientMoral').onclick = () => updateState({ clientType: 'moral' });
el('clientFisica').onclick = () => updateState({ clientType: 'fisica' });
el('iva16').onclick = () => updateState({ ivaRate: 16 });
el('iva8').onclick = () => updateState({ ivaRate: 8 });

el('amountInput').oninput = e => {
  const val = e.target.value;
  const match = /^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:[.][0-9]{1,2})?$/.test(val);
  const [whole, fraction = ''] = val.replaceAll(',', '').split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2,'0'));
  if (!match || cents > MAX_CENTAVOS) {
    invalidAmount = val;
    render();
    return;
  }
  updateState({ amountCents: cents });
};

el('amountInput').onblur = () => {
  el('amountInput').value = invalidAmount ?? formatInputMxn(state.amountCents);
};

el('conceptInput').oninput = e => {
  updateState({ concept: e.target.value });
};

el('amountDown').onclick = () => {
  const next = clampCentavos(state.amountCents - 100_000, 0);
  updateState({ amountCents: next });
  el('amountInput').value = invalidAmount ?? formatInputMxn(state.amountCents);
};

el('amountUp').onclick = () => {
  const next = clampCentavos(state.amountCents + 100_000, MAX_CENTAVOS);
  updateState({ amountCents: next });
  el('amountInput').value = invalidAmount ?? formatInputMxn(state.amountCents);
};

for (const id of ['preset5k', 'preset10k', 'preset25k', 'preset50k', 'preset100k']) {
  const btn = el(id);
  btn.onclick = () => {
    const cents = Number(btn.dataset.preset) * 100;
    updateState({ amountCents: cents });
    el('amountInput').value = invalidAmount ?? formatInputMxn(state.amountCents);
  };
}

el('exampleBtn').onclick = () => {
  const t = messages[currentLang()];
  lastUndoSnapshot = { ...state, invalidAmount };
  updateState({ ...DEFAULT_STATE });
  el('amountInput').value = invalidAmount ?? formatInputMxn(state.amountCents);
  showToast(t.exampleLoaded, { canUndo: true, durationMs: 3200 });
};

el('resetBtn').onclick = () => {
  const t = messages[currentLang()];
  lastUndoSnapshot = { ...state, invalidAmount };
  updateState({ ...DEFAULT_STATE, amountCents: 0, concept: '' });
  el('amountInput').value = '0';
  showToast(t.resetDone, { canUndo: true, durationMs: 3200 });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  const snap = lastUndoSnapshot;
  lastUndoSnapshot = null;
  updateState(snap);
  el('amountInput').value = invalidAmount ?? formatInputMxn(state.amountCents);
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

function buildCopySummary() {
  const t = messages[currentLang()];
  const r = evaluateCfdi(state).result;
  const regimeName = r.regime === 'resico' ? t.regimeResico : t.regimePfae;
  const clientName = r.clientType === 'fisica' ? t.clientFisica : t.clientMoral;
  const retIvaLabelRate = r.ivaRate === 8 ? '5.3333' : '10.6667';
  const lines = [
    fillTokens(t.summaryHeader, { regime: regimeName, client: clientName })
  ];
  if (state.concept.trim()) {
    lines.push(fillTokens(t.summaryLineConcept, { concept: state.concept.trim() }));
  }
  lines.push(
    fillTokens(t.summaryLineSubtotal, { subtotal: formatMxn(r.subtotalCents) }),
    fillTokens(t.summaryLineIva, { rate: r.ivaRate, iva: formatMxn(r.ivaCents) }),
    fillTokens(t.summaryLineGross, { gross: formatMxn(r.grossTotalCents) })
  );
  if (r.clientType === 'moral') {
    lines.push(
      fillTokens(t.summaryLineRetIsr, { rate: r.isrRatePct, retIsr: formatMxn(r.retIsrCents) }),
      fillTokens(t.summaryLineRetIva, { rate: retIvaLabelRate, retIva: formatMxn(r.retIvaCents) })
    );
  }
  lines.push(fillTokens(t.summaryLineNet, { net: formatMxn(r.netDepositCents, true) }));
  return lines.join('\n');
}

el('copySummary').onclick = () => {
  const t = messages[currentLang()];
  copyText(buildCopySummary(), t.copied, t.copyFallback);
};

el('mCopyBtn').onclick = () => {
  const t = messages[currentLang()];
  copyText(buildCopySummary(), t.copied, t.copyFallback);
};

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

translate();
