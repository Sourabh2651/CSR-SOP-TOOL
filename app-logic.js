export const NFTC_RATING_LABELS = {
  Low: "Low (0-2.5)",
  Medium: "Medium (2.6-2.9)",
  High: "High (3+)",
};

export const NFTC_FRAUD_LABELS = {
  Low: "Low (0-10%)",
  Medium: "Medium (11-29%)",
  High: "High (30%+)",
};

export function normalizeText(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function roundDisplay(value) {
  if (!Number.isFinite(value)) {
    return "0";
  }
  return (Math.round(value * 100) / 100).toFixed(2).replace(/\.00$/, "");
}

export function getModeFromOd(od) {
  if (!Number.isInteger(od) || od < 1) {
    return null;
  }
  return od <= 3 ? "FTC" : "NFTC";
}

function integerField(name, rawValue, min = 0) {
  const cleaned = String(rawValue ?? "").trim();
  if (cleaned === "") {
    return { ok: false, error: `${name} is required.` };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { ok: false, error: `${name} must be a whole number.` };
  }
  const value = Number(cleaned);
  if (value < min) {
    return { ok: false, error: `${name} must be at least ${min}.` };
  }
  return { ok: true, value };
}

function requiredField(name, value) {
  if (!String(value ?? "").trim()) {
    return `${name} is required.`;
  }
  return null;
}

export function calculateFtcMetrics(input) {
  const aov = input.orderValue / input.od;
  const aovScore =
    aov <= 500 ? 0 : aov >= 2000 ? 35 : ((aov - 500) / 1500) * 35;

  let arv = 0;
  let arvScore = 20;
  if (!(input.refundedOrders === 0 && input.refundValue === 0)) {
    arv = input.refundValue / input.refundedOrders;
    arvScore = Math.max(0, 20 * (1 - arv / 500));
  }

  const genericScore = Math.min(input.genericValue / 500, 1) * 30;
  const chronicScore = input.chronicFlag === "Yes" ? 15 : 0;
  const totalScore = aovScore + arvScore + genericScore + chronicScore;

  let cxScoreBucket = "Low";
  if (totalScore >= 36) {
    cxScoreBucket = "High";
  } else if (totalScore >= 21) {
    cxScoreBucket = "Medium";
  }

  return {
    aov,
    arv,
    aovScore,
    arvScore,
    genericScore,
    chronicScore,
    totalScore,
    cxScoreBucket,
  };
}

export function validateFtcForm(values) {
  const errors = [];
  const parsed = {};

  const od = integerField("Orders Delivered", values.od, 1);
  if (!od.ok) {
    errors.push(od.error);
  } else {
    parsed.od = od.value;
  }

  const orderValue = integerField("Total Order Value", values.orderValue, 0);
  if (!orderValue.ok) {
    errors.push(orderValue.error);
  } else {
    parsed.orderValue = orderValue.value;
  }

  const refundValue = integerField("Total Refund Value", values.refundValue, 0);
  if (!refundValue.ok) {
    errors.push(refundValue.error);
  } else {
    parsed.refundValue = refundValue.value;
  }

  const refundedOrders = integerField("Total Orders Refunded", values.refundedOrders, 0);
  if (!refundedOrders.ok) {
    errors.push(refundedOrders.error);
  } else {
    parsed.refundedOrders = refundedOrders.value;
  }

  const genericValue = integerField("Total Generic Value", values.genericValue, 0);
  if (!genericValue.ok) {
    errors.push(genericValue.error);
  } else {
    parsed.genericValue = genericValue.value;
  }

  const requiredErrors = [
    requiredField("Return Value >1000", values.threshold),
    requiredField("DTO Return Reason", values.reason),
    requiredField("Chronic Flag", values.chronicFlag),
    requiredField("Delivery Breached From PDD", values.breachedPdd),
  ].filter(Boolean);
  errors.push(...requiredErrors);

  if (parsed.od && parsed.refundedOrders > parsed.od) {
    errors.push("Total Orders Refunded cannot be greater than OD.");
  }

  if (parsed.refundedOrders === 0 && parsed.refundValue !== 0) {
    errors.push("If Total Orders Refunded is 0, Total Refund Value must also be 0.");
  }

  const warnings = [];
  if (
    Number.isInteger(parsed.orderValue) &&
    Number.isInteger(parsed.refundValue) &&
    parsed.refundValue > parsed.orderValue
  ) {
    warnings.push("Total Refund Value is higher than Total Order Value. Please double-check.");
  }

  if (errors.length) {
    return { ok: false, errors, warnings };
  }

  const metrics = calculateFtcMetrics({
    od: parsed.od,
    orderValue: parsed.orderValue,
    refundValue: parsed.refundValue,
    refundedOrders: parsed.refundedOrders,
    genericValue: parsed.genericValue,
    chronicFlag: values.chronicFlag,
  });

  return {
    ok: true,
    warnings,
    input: {
      od: parsed.od,
      reason: values.reason,
      threshold: values.threshold,
      chronicFlag: values.chronicFlag,
      breachedPdd: values.breachedPdd,
      orderValue: parsed.orderValue,
      refundValue: parsed.refundValue,
      refundedOrders: parsed.refundedOrders,
      genericValue: parsed.genericValue,
    },
    metrics,
  };
}

export function validateNftcForm(values) {
  const errors = [];
  const od = integerField("Orders Delivered", values.od, 1);
  if (!od.ok) {
    errors.push(od.error);
  } else if (od.value < 4) {
    errors.push("NFTC requires OD to be 4 or more.");
  }

  const requiredErrors = [
    requiredField("Return Value >2000", values.threshold),
    requiredField("DTO Return Reason", values.reason),
    requiredField("Cx Rating", values.rating),
    requiredField("Fraud Score", values.fraud),
    requiredField("Delivery Breached From PDD", values.breachedPdd),
  ].filter(Boolean);
  errors.push(...requiredErrors);

  if (errors.length) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    input: {
      od: od.value,
      reason: values.reason,
      threshold: values.threshold,
      rating: values.rating,
      fraud: values.fraud,
      breachedPdd: values.breachedPdd,
    },
  };
}

export function findFtcRule(rules, input, metrics) {
  return (
    rules.find((rule) => {
      return (
        rule.reasonKey === normalizeText(input.reason) &&
        rule.cxScoreKey === normalizeText(metrics.cxScoreBucket) &&
        rule.breachedPddKey === normalizeText(input.breachedPdd) &&
        rule.valueThresholdKey === normalizeText(input.threshold)
      );
    }) || null
  );
}

export function findNftcRule(rules, input) {
  return (
    rules.find((rule) => {
      return (
        rule.reasonKey === normalizeText(input.reason) &&
        rule.ratingKey === normalizeText(input.rating) &&
        rule.fraudKey === normalizeText(input.fraud) &&
        rule.breachedPddKey === normalizeText(input.breachedPdd) &&
        rule.valueThresholdKey === normalizeText(input.threshold)
      );
    }) || null
  );
}
