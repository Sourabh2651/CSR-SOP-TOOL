import {
  NFTC_FRAUD_LABELS,
  NFTC_RATING_LABELS,
  findFtcRule,
  findNftcRule,
  getModeFromOd,
  roundDisplay,
  validateFtcForm,
  validateNftcForm,
} from "./app-logic.js";
import data from "./sop-data.js";

const els = {
  form: document.getElementById("decision-form"),
  od: document.getElementById("od"),
  odError: document.getElementById("od-error"),
  modeBadge: document.getElementById("mode-badge"),
  ftcFields: document.getElementById("ftc-fields"),
  nftcFields: document.getElementById("nftc-fields"),
  ftcReason: document.getElementById("ftc-reason"),
  nftcReason: document.getElementById("nftc-reason"),
  ftcThreshold: document.getElementById("ftc-threshold"),
  ftcOrderValue: document.getElementById("ftc-order-value"),
  ftcRefundValue: document.getElementById("ftc-refund-value"),
  ftcRefundedOrders: document.getElementById("ftc-refunded-orders"),
  ftcGenericValue: document.getElementById("ftc-generic-value"),
  ftcChronic: document.getElementById("ftc-chronic"),
  ftcBreached: document.getElementById("ftc-breached"),
  ftcValidation: document.getElementById("ftc-validation"),
  nftcThreshold: document.getElementById("nftc-threshold"),
  nftcRating: document.getElementById("nftc-rating"),
  nftcFraud: document.getElementById("nftc-fraud"),
  nftcBreached: document.getElementById("nftc-breached"),
  nftcValidation: document.getElementById("nftc-validation"),
  nftcSummary: document.getElementById("nftc-summary"),
  ftcMatrix: document.getElementById("ftc-matrix"),
  analysisStatusTitle: document.getElementById("status-title"),
  analysisStatusCopy: document.getElementById("status-copy"),
  actionOutput: document.getElementById("action-output"),
  flowOutput: document.getElementById("flow-output"),
  pillMode: document.getElementById("pill-mode"),
  pillMatch: document.getElementById("pill-match"),
  ruleKey: document.getElementById("rule-key"),
  metricAov: document.getElementById("metric-aov"),
  metricArv: document.getElementById("metric-arv"),
  metricAovScore: document.getElementById("metric-aov-score"),
  metricArvScore: document.getElementById("metric-arv-score"),
  metricGenericScore: document.getElementById("metric-generic-score"),
  metricChronicScore: document.getElementById("metric-chronic-score"),
  metricTotalScore: document.getElementById("metric-total-score"),
  metricCxScore: document.getElementById("metric-cx-score"),
  nftcSelectedRating: document.getElementById("nftc-selected-rating"),
  nftcMappedRating: document.getElementById("nftc-mapped-rating"),
  nftcSelectedFraud: document.getElementById("nftc-selected-fraud"),
  nftcMappedFraud: document.getElementById("nftc-mapped-fraud"),
  nftcBreachedStatus: document.getElementById("nftc-breached-status"),
  supportToggle: document.getElementById("support-toggle"),
  supportPanel: document.getElementById("support-panel"),
  resetAll: document.getElementById("reset-all"),
};

function fillReasonOptions(select) {
  for (const reason of data.dtoReasons) {
    const option = document.createElement("option");
    option.value = reason;
    option.textContent = reason;
    select.append(option);
  }
}

fillReasonOptions(els.ftcReason);
fillReasonOptions(els.nftcReason);

function renderMode(mode) {
  els.ftcFields.classList.toggle("hidden", mode !== "FTC");
  els.nftcFields.classList.toggle("hidden", mode !== "NFTC");
  els.ftcMatrix.classList.toggle("hidden", mode !== "FTC");
  els.nftcSummary.classList.toggle("hidden", mode !== "NFTC");
  els.pillMode.textContent = mode ? `${mode} Mode` : "SOP Mode";

  els.modeBadge.className = "mode-badge";
  if (mode === "FTC") {
    els.modeBadge.textContent = "FTC Active";
    els.modeBadge.classList.add("ftc");
  } else if (mode === "NFTC") {
    els.modeBadge.textContent = "NFTC Active";
    els.modeBadge.classList.add("nftc");
  } else {
    els.modeBadge.textContent = "Select OD";
  }
}

function setStatus(title, copy) {
  els.analysisStatusTitle.textContent = title;
  els.analysisStatusCopy.textContent = copy;
}

function setOutput({ action, flow, mode, matched, ruleKey }) {
  els.actionOutput.textContent = action;
  els.flowOutput.textContent = flow;
  els.pillMode.textContent = mode;
  els.pillMatch.textContent = matched;
  els.ruleKey.textContent = ruleKey;
}

function resetOutput() {
  setOutput({
    action: "Awaiting calculation",
    flow: "The workbook-backed flow will appear here after a valid calculation.",
    mode: "SOP Mode",
    matched: "Rule Match Pending",
    ruleKey: "No rule selected",
  });
}

function resetFtcMetrics() {
  els.metricAov.textContent = "0";
  els.metricArv.textContent = "0";
  els.metricAovScore.textContent = "0";
  els.metricArvScore.textContent = "0";
  els.metricGenericScore.textContent = "0";
  els.metricChronicScore.textContent = "0";
  els.metricTotalScore.textContent = "0";
  els.metricCxScore.textContent = "-";
}

function renderFtcMetrics(metrics) {
  els.metricAov.textContent = roundDisplay(metrics.aov);
  els.metricArv.textContent = roundDisplay(metrics.arv);
  els.metricAovScore.textContent = roundDisplay(metrics.aovScore);
  els.metricArvScore.textContent = roundDisplay(metrics.arvScore);
  els.metricGenericScore.textContent = roundDisplay(metrics.genericScore);
  els.metricChronicScore.textContent = roundDisplay(metrics.chronicScore);
  els.metricTotalScore.textContent = roundDisplay(metrics.totalScore);
  els.metricCxScore.textContent = metrics.cxScoreBucket;
}

function renderNftcSummary(input) {
  els.nftcSelectedRating.textContent = NFTC_RATING_LABELS[input.rating] ?? "-";
  els.nftcMappedRating.textContent = input.rating || "-";
  els.nftcSelectedFraud.textContent = NFTC_FRAUD_LABELS[input.fraud] ?? "-";
  els.nftcMappedFraud.textContent = input.fraud || "-";
  els.nftcBreachedStatus.textContent = input.breachedPdd || "-";
}

function resetNftcSummary() {
  els.nftcSelectedRating.textContent = "-";
  els.nftcMappedRating.textContent = "-";
  els.nftcSelectedFraud.textContent = "-";
  els.nftcMappedFraud.textContent = "-";
  els.nftcBreachedStatus.textContent = "-";
}

function showValidation(target, errors = [], warnings = []) {
  const lines = [...errors, ...warnings.map((item) => `Warning: ${item}`)];
  target.textContent = lines.join(" ");
}

function parseOdValue() {
  const raw = els.od.value.trim();
  if (!raw) {
    return null;
  }
  if (!/^\d+$/.test(raw)) {
    return "invalid";
  }
  return Number(raw);
}

function syncMode() {
  const od = parseOdValue();
  if (od === "invalid") {
    els.odError.textContent = "OD must be a whole number.";
    renderMode(null);
    resetFtcMetrics();
    resetNftcSummary();
    return null;
  }

  if (!od) {
    els.odError.textContent = "";
    renderMode(null);
    resetFtcMetrics();
    resetNftcSummary();
    return null;
  }

  if (od < 1) {
    els.odError.textContent = "OD must be at least 1.";
    renderMode(null);
    return null;
  }

  els.odError.textContent = "";
  const mode = getModeFromOd(od);
  renderMode(mode);
  return { od, mode };
}

function evaluateCurrentState() {
  const odState = syncMode();
  resetOutput();
  els.ftcValidation.textContent = "";
  els.nftcValidation.textContent = "";

  if (!odState) {
    setStatus(
      "Waiting for valid inputs",
      "Enter Orders Delivered first, then complete the branch-specific fields to calculate the SOP result.",
    );
    return;
  }

  if (odState.mode === "FTC") {
    const result = validateFtcForm({
      od: String(odState.od),
      threshold: els.ftcThreshold.value,
      reason: els.ftcReason.value,
      orderValue: els.ftcOrderValue.value,
      refundValue: els.ftcRefundValue.value,
      refundedOrders: els.ftcRefundedOrders.value,
      genericValue: els.ftcGenericValue.value,
      chronicFlag: els.ftcChronic.value,
      breachedPdd: els.ftcBreached.value,
    });

    if (!result.ok) {
      resetFtcMetrics();
      showValidation(els.ftcValidation, result.errors, result.warnings);
      setStatus("FTC inputs need attention", "Complete all FTC fields using whole numbers and valid SOP selections.");
      return;
    }

    showValidation(els.ftcValidation, [], result.warnings);
    renderFtcMetrics(result.metrics);
    const rule = findFtcRule(data.ftcRules, result.input, result.metrics);

    if (!rule) {
      setStatus("No FTC SOP match found", "The calculation completed, but no workbook rule matched this exact FTC combination.");
      setOutput({
        action: "No exact FTC SOP match found",
        flow: "Please review the selected inputs or update the backend rule mapping.",
        mode: "FTC Mode",
        matched: "No Rule Match",
        ruleKey: `${result.input.reason} | ${result.metrics.cxScoreBucket} | PDD ${result.input.breachedPdd} | >1000 ${result.input.threshold}`,
      });
      return;
    }

    setStatus(
      "FTC calculation completed",
      "AOV, ARV, component scores, and the final customer score bucket were calculated successfully.",
    );
    setOutput({
      action: rule.action,
      flow: rule.flow,
      mode: "FTC Mode",
      matched: "Exact FTC Rule Match",
      ruleKey: `${rule.reason} | ${rule.cxScore} | PDD ${rule.breachedPdd} | >1000 ${rule.valueThreshold}`,
    });
    return;
  }

  const result = validateNftcForm({
    od: String(odState.od),
    threshold: els.nftcThreshold.value,
    reason: els.nftcReason.value,
    rating: els.nftcRating.value,
    fraud: els.nftcFraud.value,
    breachedPdd: els.nftcBreached.value,
  });

  if (!result.ok) {
    resetNftcSummary();
    showValidation(els.nftcValidation, result.errors);
    setStatus("NFTC inputs need attention", "Complete all NFTC dropdowns to calculate the SOP result.");
    return;
  }

  showValidation(els.nftcValidation, []);
  renderNftcSummary(result.input);
  const rule = findNftcRule(data.nftcRules, result.input);

  if (!rule) {
    setStatus("No NFTC SOP match found", "The mapping completed, but no workbook rule matched this exact NFTC combination.");
    setOutput({
      action: "No exact NFTC SOP match found",
      flow: "Please review the selected inputs or update the backend rule mapping.",
      mode: "NFTC Mode",
      matched: "No Rule Match",
      ruleKey: `${result.input.reason} | ${result.input.rating} | ${result.input.fraud} | PDD ${result.input.breachedPdd} | >2000 ${result.input.threshold}`,
    });
    return;
  }

  setStatus(
    "NFTC lookup completed",
    "Customer rating and fraud score were mapped successfully and the workbook rule was matched.",
  );
  setOutput({
    action: rule.action,
    flow: rule.flow,
    mode: "NFTC Mode",
    matched: "Exact NFTC Rule Match",
    ruleKey: `${rule.reason} | ${rule.rating} | ${rule.fraud} | PDD ${rule.breachedPdd} | >2000 ${rule.valueThreshold}`,
  });
}

function resetForm() {
  els.form.reset();
  els.ftcValidation.textContent = "";
  els.nftcValidation.textContent = "";
  els.odError.textContent = "";
  resetFtcMetrics();
  resetNftcSummary();
  resetOutput();
  renderMode(null);
  setStatus(
    "Waiting for valid inputs",
    "Enter Orders Delivered first, then complete the branch-specific fields to calculate the SOP result.",
  );
}

els.form.addEventListener("submit", (event) => {
  event.preventDefault();
  evaluateCurrentState();
});

els.form.addEventListener("input", () => {
  evaluateCurrentState();
});

els.form.addEventListener("change", () => {
  evaluateCurrentState();
});

els.supportToggle.addEventListener("click", () => {
  els.supportPanel.classList.toggle("hidden");
});

els.resetAll.addEventListener("click", resetForm);

resetForm();
