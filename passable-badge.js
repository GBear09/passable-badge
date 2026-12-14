/**
 * Passable Badge
 * Version: 1.1.1
 * GitHub: https://github.com/GBear09/passable-badge
 *
 * Material 3 Expressive custom badge for Home Assistant dashboards.
 * Features tonal/filled/tinted/outlined/elevated/glass variants, no-code
 * state & threshold rules, circular gauge rings, progress bars, multi-entity
 * aggregation, live Jinja2 template subscriptions, and browser_mod actions.
 */

const CARD_VERSION = "1.1.1";

console.info(
  `%c PASSABLE-BADGE %c v${CARD_VERSION} IS LOADED `,
  "color: white; background: #0284c7; font-weight: bold; padding: 2px 6px; border-radius: 4px 0 0 4px;",
  "color: #0284c7; background: #e0f2fe; font-weight: bold; padding: 2px 6px; border-radius: 0 4px 4px 0;"
);

const LitElement = Object.getPrototypeOf(
  customElements.get("ha-panel-lovelace") ||
    customElements.get("hui-entities-card") ||
    customElements.get("hui-masonry-view") ||
    customElements.get("hc-main") ||
    customElements.get("home-assistant")
);
const html = LitElement.prototype.html;
const css = LitElement.prototype.css;

// --- PURE HELPERS ---

const COLOR_MAP = {
  primary: "var(--m3-primary)",
  secondary: "var(--md-sys-color-secondary, var(--m3-primary))",
  tertiary: "var(--md-sys-color-tertiary, #7c3aed)",
  good: "var(--m3-good)",
  green: "var(--m3-good)",
  success: "var(--m3-good)",
  warn: "var(--m3-warn)",
  amber: "var(--m3-warn)",
  orange: "var(--m3-warn)",
  warning: "var(--m3-warn)",
  danger: "var(--m3-danger)",
  red: "var(--m3-danger)",
  error: "var(--m3-danger)",
  info: "var(--m3-info)",
  blue: "var(--m3-info)",
  cyan: "var(--m3-info)",
  purple: "#9333ea",
  pink: "#db2777",
  teal: "#0d9488",
  indigo: "#4f46e5",
  lime: "#65a30d",
  grey: "var(--m3-on-surface-variant)",
  gray: "var(--m3-on-surface-variant)",
  neutral: "var(--m3-on-surface-variant)",
};

const DEFAULT_ACTIVE_STATES = [
  "on",
  "open",
  "unlocked",
  "home",
  "playing",
  "detected",
  "problem",
  "jammed",
  "active",
  "true",
];

function hasTemplate(val) {
  return typeof val === "string" && (val.includes("{{") || val.includes("{%"));
}

function resolveStateColor(stateObj) {
  if (!stateObj) return "var(--m3-on-surface-variant)";
  const entityId = stateObj.entity_id || "";
  const domain = entityId.split(".")[0];
  const state = String(stateObj.state ?? "").toLowerCase();
  const attrs = stateObj.attributes || {};
  const dc = String(attrs.device_class || "").toLowerCase();

  if (state === "unavailable" || state === "unknown") {
    return "var(--m3-on-surface-variant)";
  }

  if (domain === "light") {
    if (state === "on") {
      if (Array.isArray(attrs.rgb_color) && attrs.rgb_color.length === 3) {
        return `rgb(${attrs.rgb_color[0]}, ${attrs.rgb_color[1]}, ${attrs.rgb_color[2]})`;
      }
      return "var(--amber-color, #f59e0b)";
    }
    return "var(--m3-on-surface-variant)";
  }

  if (domain === "lock") {
    if (state === "locked") return "var(--m3-good)";
    if (state === "unlocked" || state === "unlocking" || state === "locking") return "var(--m3-warn)";
    if (state === "jammed") return "var(--m3-danger)";
    return "var(--m3-on-surface-variant)";
  }

  if (domain === "binary_sensor") {
    const dangerClasses = ["problem", "smoke", "gas", "safety", "carbon_monoxide", "tamper", "heat", "moisture"];
    const warnClasses = ["door", "window", "opening", "garage_door", "lock", "battery", "vibration"];
    const presenceClasses = ["occupancy", "motion", "presence", "sound", "connectivity"];
    if (dangerClasses.includes(dc)) {
      return state === "on" ? "var(--m3-danger)" : "var(--m3-good)";
    }
    if (warnClasses.includes(dc)) {
      return state === "on" ? "var(--m3-warn)" : "var(--m3-on-surface-variant)";
    }
    if (presenceClasses.includes(dc)) {
      return state === "on" ? "var(--m3-primary)" : "var(--m3-on-surface-variant)";
    }
    return state === "on" ? "var(--m3-primary)" : "var(--m3-on-surface-variant)";
  }

  if (domain === "climate") {
    const hvacAction = String(attrs.hvac_action || state).toLowerCase();
    if (hvacAction === "heating" || hvacAction === "heat") return "var(--m3-warn)";
    if (hvacAction === "cooling" || hvacAction === "cool") return "var(--m3-info)";
    if (hvacAction === "drying" || hvacAction === "dry") return "#0d9488";
    if (hvacAction === "fan" || hvacAction === "fan_only") return "var(--m3-primary)";
    return "var(--m3-on-surface-variant)";
  }

  if (domain === "media_player") {
    if (state === "playing") return "var(--m3-primary)";
    if (state === "paused") return "var(--m3-warn)";
    return "var(--m3-on-surface-variant)";
  }

  if (domain === "person" || domain === "device_tracker") {
    return state === "home" ? "var(--m3-good)" : "var(--m3-on-surface-variant)";
  }

  if (["on", "home", "open", "active", "true"].includes(state)) {
    return "var(--m3-primary)";
  }

  return "var(--m3-on-surface-variant)";
}

function resolveColor(colorInput, stateObj = null) {
  if (!colorInput) return "var(--m3-primary)";
  const trimmed = String(colorInput).trim();
  if (!trimmed) return "var(--m3-primary)";
  const lower = trimmed.toLowerCase();
  if (lower === "state") {
    return resolveStateColor(stateObj);
  }
  if (COLOR_MAP[lower]) {
    return COLOR_MAP[lower];
  }
  return trimmed;
}

function parseHexLuminance(hex) {
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (clean.length !== 6) return null;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return null;
  const toLinear = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastTextColor(colorStr) {
  if (!colorStr || typeof colorStr !== "string") return "#ffffff";
  const trimmed = colorStr.trim();
  if (trimmed.startsWith("#")) {
    const lum = parseHexLuminance(trimmed);
    if (lum !== null && lum > 0.65) {
      return "#111827";
    }
  }
  const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const hex = `#${[r, g, b].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
    const lum = parseHexLuminance(hex);
    if (lum !== null && lum > 0.65) {
      return "#111827";
    }
  }
  return "#ffffff";
}

function normalizeMatchList(value) {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim().toLowerCase());
  }
  if (typeof value === "string" && value.includes(",")) {
    return value.split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);
  }
  if (value === undefined || value === null) return [];
  return [String(value).trim().toLowerCase()];
}

function doesRuleMatch(rule, hass, primaryEntityId, multiResult = null) {
  if (!rule || typeof rule !== "object") return false;
  const op = String(rule.operator || "==").trim().toLowerCase();
  if (op === "default") return true;

  const targetEntity = rule.entity || primaryEntityId;
  const stateObj = targetEntity && hass?.states ? hass.states[targetEntity] : null;
  const useMulti = !targetEntity && !rule.attribute && multiResult !== null;
  const rawVal = useMulti
    ? multiResult.numericValue
    : rule.attribute
    ? stateObj?.attributes?.[rule.attribute]
    : stateObj?.state;

  const isUnavailable = useMulti
    ? !Number.isFinite(multiResult.numericValue)
    : !stateObj ||
      rawVal === undefined ||
      rawVal === null ||
      String(stateObj.state).toLowerCase() === "unavailable" ||
      String(stateObj.state).toLowerCase() === "unknown";

  if (op === "unavailable") {
    return isUnavailable;
  }

  if (rawVal === undefined || rawVal === null) return false;
  const strVal = String(rawVal).trim();
  const strLower = strVal.toLowerCase();
  const numVal = Number(rawVal);

  switch (op) {
    case "==":
    case "eq": {
      const list = normalizeMatchList(rule.value);
      return list.includes(strLower);
    }
    case "!=":
    case "ne": {
      const list = normalizeMatchList(rule.value);
      return !list.includes(strLower);
    }
    case ">":
    case "gt": {
      const target = Number(rule.value);
      return Number.isFinite(numVal) && Number.isFinite(target) && numVal > target;
    }
    case ">=":
    case "gte": {
      const target = Number(rule.value);
      return Number.isFinite(numVal) && Number.isFinite(target) && numVal >= target;
    }
    case "<":
    case "lt": {
      const target = Number(rule.value);
      return Number.isFinite(numVal) && Number.isFinite(target) && numVal < target;
    }
    case "<=":
    case "lte": {
      const target = Number(rule.value);
      return Number.isFinite(numVal) && Number.isFinite(target) && numVal <= target;
    }
    case "between": {
      let minVal = rule.min;
      let maxVal = rule.max;
      if ((minVal === undefined || maxVal === undefined) && Array.isArray(rule.value) && rule.value.length >= 2) {
        minVal = rule.value[0];
        maxVal = rule.value[1];
      }
      const lo = Number(minVal);
      const hi = Number(maxVal);
      return Number.isFinite(numVal) && Number.isFinite(lo) && Number.isFinite(hi) && numVal >= lo && numVal <= hi;
    }
    case "contains": {
      if (rule.value === undefined || rule.value === null) return false;
      return strLower.includes(String(rule.value).trim().toLowerCase());
    }
    case "regex": {
      if (!rule.value) return false;
      try {
        const re = new RegExp(String(rule.value), "i");
        return re.test(strVal);
      } catch (_err) {
        return false;
      }
    }
    default:
      return false;
  }
}

function extractRuleOverrides(rule) {
  const out = {};
  if (rule.label !== undefined) out.label = rule.label;
  else if (rule.name !== undefined) out.label = rule.name;
  if (rule.value_text !== undefined) out.value_text = rule.value_text;
  else if (rule.content !== undefined) out.value_text = rule.content;
  if (rule.secondary_text !== undefined) out.secondary_text = rule.secondary_text;
  if (rule.icon !== undefined) out.icon = rule.icon;
  if (rule.color !== undefined) out.color = rule.color;
  if (rule.text_color !== undefined) out.text_color = rule.text_color;
  if (rule.background_color !== undefined) out.background_color = rule.background_color;
  if (rule.variant !== undefined) out.variant = rule.variant;
  if (rule.animation !== undefined) out.animation = rule.animation;
  if (rule.icon_style !== undefined) out.icon_style = rule.icon_style;
  if (rule.hide !== undefined) out.hide = Boolean(rule.hide);
  return out;
}

function evaluateRules(rules, hass, primaryEntityId, mergeRules = false, multiResult = null) {
  if (!Array.isArray(rules) || rules.length === 0) return null;
  if (!mergeRules) {
    for (const rule of rules) {
      if (doesRuleMatch(rule, hass, primaryEntityId, multiResult)) {
        return extractRuleOverrides(rule);
      }
    }
    return null;
  }
  let merged = null;
  for (const rule of rules) {
    if (doesRuleMatch(rule, hass, primaryEntityId, multiResult)) {
      merged = { ...(merged || {}), ...extractRuleOverrides(rule) };
    }
  }
  return merged;
}

function evaluateThresholds(config, hass, stateObj = null, multiResult = null) {
  const thresholds = Array.isArray(config?.thresholds) ? config.thresholds : [];
  if (thresholds.length === 0) return null;

  const targetEntity = config.threshold_entity || config.entity;
  const targetStateObj =
    targetEntity && hass?.states ? hass.states[targetEntity] : stateObj;
  const attr = config.threshold_attribute || config.attribute;

  let rawVal = null;
  if (targetStateObj) {
    rawVal = attr ? targetStateObj.attributes?.[attr] : targetStateObj.state;
  } else if (multiResult && Number.isFinite(multiResult.numericValue)) {
    rawVal = multiResult.numericValue;
  }

  const numVal = Number(rawVal);
  if (!Number.isFinite(numVal)) return null;

  const valid = thresholds
    .filter((t) => t && Number.isFinite(Number(t.value ?? t.from)))
    .sort((a, b) => Number(a.value ?? a.from) - Number(b.value ?? b.from));

  let matched = null;
  for (const t of valid) {
    const stop = Number(t.value ?? t.from);
    if (numVal >= stop) {
      matched = t;
    }
  }
  if (!matched) return null;

  const out = {};
  if (matched.color !== undefined && matched.color !== "") out.color = matched.color;
  if (matched.background_color !== undefined && matched.background_color !== "") {
    out.background_color = matched.background_color;
  }
  if (matched.text_color !== undefined && matched.text_color !== "") {
    out.text_color = matched.text_color;
  }
  if (matched.icon !== undefined && matched.icon !== "") out.icon = matched.icon;
  if (matched.variant !== undefined && matched.variant !== "") out.variant = matched.variant;
  if (matched.animation !== undefined && matched.animation !== "") out.animation = matched.animation;

  const applyTo = String(config.threshold_apply_to || "auto").toLowerCase();
  if (out.color) {
    if (applyTo === "text" && out.text_color === undefined) {
      out.text_color = out.color;
    } else if (applyTo === "background" && out.background_color === undefined) {
      out.background_color = out.color;
    } else if (applyTo === "all") {
      if (out.text_color === undefined) out.text_color = out.color;
      if (config.variant === "filled" && out.background_color === undefined) {
        out.background_color = out.color;
      }
    }
  }

  return out;
}

function evaluateMultiEntities(config, hass) {
  const entities = Array.isArray(config?.entities) ? config.entities.filter(Boolean) : [];
  if (entities.length === 0) return null;

  const activeSet = new Set(
    (Array.isArray(config.active_states) && config.active_states.length > 0
      ? config.active_states
      : DEFAULT_ACTIVE_STATES
    ).map((s) => String(s).trim().toLowerCase())
  );

  const states = hass?.states || {};
  let activeCount = 0;
  let inactiveCount = 0;
  const activeNames = [];
  const numericValues = [];

  for (const entityId of entities) {
    const st = states[entityId];
    if (!st) continue;
    const raw = String(st.state ?? "").toLowerCase();
    if (activeSet.has(raw)) {
      activeCount++;
      activeNames.push(st.attributes?.friendly_name || entityId);
    } else if (raw !== "unavailable" && raw !== "unknown") {
      inactiveCount++;
    }
    const num = Number(st.state);
    if (Number.isFinite(num)) {
      numericValues.push(num);
    }
  }

  const aggregate = String(config.aggregate || "count_active").toLowerCase();
  const totalCount = entities.length;
  let numericValue = activeCount;
  let displayValue = String(activeCount);

  if (aggregate === "count_inactive") {
    numericValue = inactiveCount;
    displayValue = String(inactiveCount);
  } else if (aggregate === "sum") {
    numericValue = numericValues.reduce((acc, v) => acc + v, 0);
    displayValue = formatNumeric(numericValue, config.precision);
  } else if (aggregate === "avg") {
    numericValue = numericValues.length > 0 ? numericValues.reduce((a, b) => a + b, 0) / numericValues.length : 0;
    displayValue = formatNumeric(numericValue, config.precision ?? 1);
  } else if (aggregate === "min") {
    numericValue = numericValues.length > 0 ? Math.min(...numericValues) : 0;
    displayValue = formatNumeric(numericValue, config.precision);
  } else if (aggregate === "max") {
    numericValue = numericValues.length > 0 ? Math.max(...numericValues) : 0;
    displayValue = formatNumeric(numericValue, config.precision);
  } else {
    numericValue = activeCount;
    displayValue = String(activeCount);
  }

  const shouldHideZero =
    Boolean(config.hide_when_zero) &&
    (aggregate === "count_active" || aggregate === "count_inactive") &&
    numericValue === 0;

  return {
    numericValue,
    displayValue,
    activeCount,
    totalCount,
    activeNames,
    shouldHideZero,
  };
}

function formatNumeric(num, precision) {
  if (!Number.isFinite(num)) return "";
  if (precision !== undefined && precision !== null && precision !== "") {
    const p = Math.max(0, Math.min(6, Number(precision)));
    if (Number.isFinite(p)) {
      return num.toFixed(p);
    }
  }
  return Number.isInteger(num) ? String(num) : String(Math.round(num * 100) / 100);
}

function computeIndicator(config, hass, resolvedColor, multiResult = null) {
  const mode = String(config?.indicator || "none").toLowerCase();
  if (mode === "none") return null;

  const targetEntity = config.indicator_entity || config.entity;
  const stateObj = targetEntity && hass?.states ? hass.states[targetEntity] : null;
  let rawVal = null;

  if (stateObj) {
    if (config.indicator_attribute) {
      rawVal = stateObj.attributes?.[config.indicator_attribute];
      if (
        config.indicator_attribute === "brightness" &&
        rawVal !== undefined &&
        rawVal !== null &&
        !(Number(config.max) > 100)
      ) {
        rawVal = (Number(rawVal) / 255) * 100;
      }
    } else {
      rawVal = stateObj.state;
    }
  } else if (multiResult && Number.isFinite(multiResult.numericValue)) {
    rawVal = multiResult.numericValue;
  }

  const num = Number(rawVal);
  const min = Number.isFinite(Number(config.min)) ? Number(config.min) : 0;
  const max = Number.isFinite(Number(config.max)) ? Number(config.max) : 100;
  const span = max - min;

  let pct = 0;
  if (Number.isFinite(num) && span > 0) {
    pct = Math.max(0, Math.min(100, ((num - min) / span) * 100));
  }

  let color = resolvedColor;
  if (Array.isArray(config.segments) && config.segments.length > 0 && Number.isFinite(num)) {
    const sorted = [...config.segments]
      .filter((s) => s && s.from !== undefined && s.from !== null && s.from !== "")
      .sort((a, b) => Number(a.from) - Number(b.from));
    let matchedSeg = null;
    for (const seg of sorted) {
      if (num >= Number(seg.from)) {
        matchedSeg = seg;
      }
    }
    if (matchedSeg && matchedSeg.color) {
      color = resolveColor(matchedSeg.color, stateObj);
    }
  }

  return {
    mode,
    value: Number.isFinite(num) ? num : null,
    pct,
    color,
  };
}

function formatRelativeTime(isoTimestamp, nowMs = Date.now()) {
  if (!isoTimestamp) return "";
  const ts = new Date(isoTimestamp).getTime();
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  const diffMo = Math.floor(diffDay / 30);
  return `${diffMo}mo ago`;
}

function formatSingleStateValue(stateObj, config, hass) {
  if (!stateObj) return "Unavailable";
  if (config.attribute) {
    const attrVal = stateObj.attributes?.[config.attribute];
    if (attrVal === undefined || attrVal === null) return "—";
    const num = Number(attrVal);
    if (Number.isFinite(num) && config.precision !== undefined && config.precision !== "") {
      const formatted = formatNumeric(num, config.precision);
      return config.unit ? `${formatted} ${config.unit}`.trim() : formatted;
    }
    const base = String(attrVal);
    return config.unit ? `${base} ${config.unit}`.trim() : base;
  }

  const rawState = stateObj.state;
  const num = Number(rawState);
  if (
    Number.isFinite(num) &&
    config.precision !== undefined &&
    config.precision !== null &&
    config.precision !== ""
  ) {
    const formatted = formatNumeric(num, config.precision);
    const unit = config.unit !== undefined && config.unit !== "" ? config.unit : stateObj.attributes?.unit_of_measurement || "";
    return unit ? `${formatted} ${unit}`.trim() : formatted;
  }

  let formatted = "";
  if (hass && typeof hass.formatEntityState === "function") {
    formatted = hass.formatEntityState(stateObj);
  } else {
    const unit = stateObj.attributes?.unit_of_measurement || "";
    formatted = unit ? `${rawState} ${unit}`.trim() : String(rawState);
  }

  if (config.unit !== undefined && config.unit !== "") {
    const existingUnit = stateObj.attributes?.unit_of_measurement;
    if (existingUnit && formatted.endsWith(existingUnit)) {
      formatted = formatted.slice(0, -existingUnit.length).trim();
    }
    formatted = `${formatted} ${config.unit}`.trim();
  }
  return formatted;
}

function formatValue(stateObj, config, hass, nowMs = Date.now()) {
  if (!stateObj) return "Unavailable";

  let text = "";
  if (config.state_content) {
    const items = Array.isArray(config.state_content)
      ? config.state_content
      : [config.state_content];
    const parts = [];
    for (const item of items) {
      if (item === "state") {
        parts.push(formatSingleStateValue(stateObj, config, hass));
      } else if (item === "last_changed") {
        const rel = formatRelativeTime(stateObj.last_changed, nowMs);
        if (rel) parts.push(rel);
      } else if (item === "last_updated") {
        const rel = formatRelativeTime(stateObj.last_updated, nowMs);
        if (rel) parts.push(rel);
      } else if (item === "name") {
        parts.push(stateObj.attributes?.friendly_name || stateObj.entity_id);
      } else if (stateObj.attributes?.[item] !== undefined) {
        parts.push(String(stateObj.attributes[item]));
      }
    }
    text = parts.filter(Boolean).join(" · ");
  } else {
    text = formatSingleStateValue(stateObj, config, hass);
  }

  const prefix = config.prefix ? String(config.prefix) : "";
  const suffix = config.suffix ? String(config.suffix) : "";
  return `${prefix}${text}${suffix}`;
}

// --- MAIN BADGE ELEMENT ---

class PassableBadge extends LitElement {
  static get properties() {
    return {
      hass: {},
      config: {},
      preview: { type: Boolean, reflect: true },
      _templateValues: { state: true },
      _armedConfirm: { state: true },
      _nowTick: { state: true },
      _pressing: { state: true },
    };
  }

  constructor() {
    super();
    this.preview = false;
    this._templateValues = {};
    this._templateUnsubs = new Map();
    this._templateSignature = "";
    this._armedConfirm = false;
    this._armedAction = null;
    this._confirmTimer = null;
    this._holdTimer = null;
    this._tapTimer = null;
    this._holdFired = false;
    this._tickInterval = null;
    this._nowTick = Date.now();
    this._pressing = false;
  }

  static getConfigElement() {
    return document.createElement("passable-badge-editor");
  }

  static getStubConfig(hass, entities) {
    const list = Array.isArray(entities) && entities.length > 0
      ? entities
      : Object.keys(hass?.states || {});
    const optimal =
      list.find((e) => e.startsWith("sensor.")) ||
      list.find((e) => e.startsWith("binary_sensor.")) ||
      list[0] ||
      "sun.sun";
    return {
      entity: optimal,
      variant: "tonal",
      shape: "pill",
      show_name: true,
      show_state: true,
      show_icon: true,
    };
  }

  setConfig(config) {
    if (!config) {
      throw new Error("Invalid Passable Badge configuration");
    }
    this.config = {
      variant: "tonal",
      shape: "pill",
      size: "default",
      layout: "horizontal",
      icon_style: "well",
      label_position: "above",
      show_icon: true,
      show_state: true,
      show_name: true,
      indicator: "none",
      min: 0,
      max: 100,
      secondary_style: "subtext",
      animation: "none",
      ...config,
    };
    this._syncRelativeTicker();
    this._syncTemplateSubscriptions();
  }

  connectedCallback() {
    super.connectedCallback();
    this._syncRelativeTicker();
    this._syncTemplateSubscriptions();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._clearTemplateSubscriptions();
    if (this._tickInterval) {
      clearInterval(this._tickInterval);
      this._tickInterval = null;
    }
    if (this._holdTimer) {
      clearTimeout(this._holdTimer);
      this._holdTimer = null;
    }
    if (this._tapTimer) {
      clearTimeout(this._tapTimer);
      this._tapTimer = null;
    }
    if (this._confirmTimer) {
      clearTimeout(this._confirmTimer);
      this._confirmTimer = null;
    }
  }

  updated(changedProps) {
    super.updated(changedProps);
    if (changedProps.has("hass") && this._templateUnsubs.size === 0) {
      this._syncTemplateSubscriptions();
    }
  }

  _syncRelativeTicker() {
    const sc = this.config?.state_content;
    const list = Array.isArray(sc) ? sc : sc ? [sc] : [];
    const needsTicker = list.includes("last_changed") || list.includes("last_updated");
    if (needsTicker && !this._tickInterval) {
      this._tickInterval = setInterval(() => {
        this._nowTick = Date.now();
      }, 15000);
    } else if (!needsTicker && this._tickInterval) {
      clearInterval(this._tickInterval);
      this._tickInterval = null;
    }
  }

  _clearTemplateSubscriptions() {
    for (const unsub of this._templateUnsubs.values()) {
      if (typeof unsub === "function") {
        try {
          unsub();
        } catch (_err) {
          // Ignore already-closed subscriptions
        }
      }
    }
    this._templateUnsubs.clear();
    this._templateSignature = "";
  }

  _syncTemplateSubscriptions() {
    const cfg = this.config;
    if (!cfg) return;
    const fields = ["label", "name", "content", "secondary_text", "icon", "color", "background_color", "text_color"];
    const entries = [];
    for (const f of fields) {
      if (hasTemplate(cfg[f])) {
        entries.push([f, cfg[f]]);
      }
    }
    const sig = JSON.stringify({ entity: cfg.entity || "", entries });
    if (sig === this._templateSignature && this._templateUnsubs.size === entries.length) {
      return;
    }

    this._clearTemplateSubscriptions();
    this._templateSignature = sig;
    this._templateValues = {};

    if (entries.length === 0 || !this.hass?.connection?.subscribeMessage) {
      return;
    }

    for (const [field, template] of entries) {
      try {
        const unsubPromise = this.hass.connection.subscribeMessage(
          (msg) => {
            if (msg && msg.result !== undefined) {
              this._templateValues = {
                ...this._templateValues,
                [field]: String(msg.result),
              };
            }
          },
          {
            type: "render_template",
            template,
            variables: {
              config: this.config,
              entity: this.config.entity,
            },
          }
        );
        Promise.resolve(unsubPromise)
          .then((unsub) => {
            if (this._templateSignature !== sig) {
              if (typeof unsub === "function") unsub();
              return;
            }
            this._templateUnsubs.set(field, unsub);
          })
          .catch(() => {
            // Template subscription failed; keep graceful fallback
          });
      } catch (_err) {
        // Ignore when connection is unavailable
      }
    }
  }

  _isPreviewMode() {
    if (this.preview) return true;
    try {
      let node = this;
      while (node) {
        if (node.classList && (node.classList.contains("preview") || node.tagName === "HUI-BADGE-ELEMENT-EDITOR")) {
          return true;
        }
        node = node.parentElement || (node.getRootNode && node.getRootNode().host);
      }
    } catch (_err) {
      // Ignore DOM traversal errors
    }
    return false;
  }

  _getDefaultTapAction() {
    if (this.config?.tap_action) return this.config.tap_action;
    if (this.config?.entity) return { action: "more-info" };
    return { action: "none" };
  }

  _isInteractive() {
    const tap = this._getDefaultTapAction();
    const hold = this.config?.hold_action;
    const dbl = this.config?.double_tap_action;
    return (
      (tap && tap.action && tap.action !== "none") ||
      (hold && hold.action && hold.action !== "none") ||
      (dbl && dbl.action && dbl.action !== "none")
    );
  }

  _onPointerDown(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    if (!this._isInteractive()) return;
    this._pressing = true;
    this._holdFired = false;

    const holdAction = this.config?.hold_action;
    if (holdAction && holdAction.action && holdAction.action !== "none") {
      if (this._holdTimer) clearTimeout(this._holdTimer);
      this._holdTimer = setTimeout(() => {
        this._holdFired = true;
        this._pressing = false;
        this._triggerAction(holdAction);
      }, 500);
    }
  }

  _onPointerUp(ev) {
    if (ev.button !== undefined && ev.button !== 0) return;
    this._pressing = false;
    if (this._holdTimer) {
      clearTimeout(this._holdTimer);
      this._holdTimer = null;
    }
    if (this._holdFired) {
      this._holdFired = false;
      return;
    }
    if (!this._isInteractive()) return;

    const dblAction = this.config?.double_tap_action;
    const hasDoubleTap = dblAction && dblAction.action && dblAction.action !== "none";
    const tapAction = this._getDefaultTapAction();

    if (hasDoubleTap) {
      if (this._tapTimer) {
        clearTimeout(this._tapTimer);
        this._tapTimer = null;
        this._triggerAction(dblAction);
      } else {
        this._tapTimer = setTimeout(() => {
          this._tapTimer = null;
          this._triggerAction(tapAction);
        }, 260);
      }
    } else {
      this._triggerAction(tapAction);
    }
  }

  _onPointerCancel() {
    this._pressing = false;
    if (this._holdTimer) {
      clearTimeout(this._holdTimer);
      this._holdTimer = null;
    }
  }

  _onKeyDown(ev) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      this._triggerAction(this._getDefaultTapAction());
    }
  }

  _onIconClick(ev) {
    const iconAction = this.config?.icon_tap_action;
    if (!iconAction || !iconAction.action || iconAction.action === "none") return;
    ev.stopPropagation();
    this._triggerAction(iconAction);
  }

  _triggerAction(actionConfig) {
    if (!actionConfig || !actionConfig.action || actionConfig.action === "none") return;

    const needsConfirm = Boolean(actionConfig.confirmation || this.config?.confirmation);
    if (needsConfirm && !this._armedConfirm) {
      this._armedConfirm = true;
      this._armedAction = actionConfig;
      if (this._confirmTimer) clearTimeout(this._confirmTimer);
      this._confirmTimer = setTimeout(() => {
        this._armedConfirm = false;
        this._armedAction = null;
      }, 4000);
      return;
    }

    if (this._armedConfirm) {
      this._armedConfirm = false;
      this._armedAction = null;
      if (this._confirmTimer) {
        clearTimeout(this._confirmTimer);
        this._confirmTimer = null;
      }
    }

    this._executeAction(actionConfig);
  }

  _executeAction(actionConfig) {
    const action = actionConfig.action;
    const fallbackEntity = actionConfig.entity || this.config?.entity;

    if (action === "more-info") {
      if (!fallbackEntity) return;
      const ev = new Event("hass-more-info", { bubbles: true, composed: true });
      ev.detail = { entityId: fallbackEntity };
      this.dispatchEvent(ev);
      return;
    }

    if (action === "toggle") {
      if (!fallbackEntity || !this.hass) return;
      const domain = fallbackEntity.split(".")[0];
      if (domain === "button") {
        this.hass.callService("button", "press", { entity_id: fallbackEntity });
      } else if (domain === "scene") {
        this.hass.callService("scene", "turn_on", { entity_id: fallbackEntity });
      } else if (domain === "script") {
        this.hass.callService("script", "turn_on", { entity_id: fallbackEntity });
      } else if (domain === "lock") {
        const current = this.hass.states?.[fallbackEntity]?.state;
        const service = current === "locked" ? "unlock" : "lock";
        this.hass.callService("lock", service, { entity_id: fallbackEntity });
      } else {
        this.hass.callService("homeassistant", "toggle", { entity_id: fallbackEntity });
      }
      return;
    }

    if (action === "perform-action" || action === "call-service") {
      if (!this.hass) return;
      const serviceStr = actionConfig.perform_action || actionConfig.service || "";
      if (!serviceStr.includes(".")) return;
      const [domain, service] = serviceStr.split(".");
      const data = { ...(actionConfig.data || actionConfig.service_data || {}) };
      const target = actionConfig.target ? { ...actionConfig.target } : undefined;
      if (!target && !data.entity_id && fallbackEntity) {
        data.entity_id = fallbackEntity;
      }
      this.hass.callService(domain, service, data, target);
      return;
    }

    if (action === "navigate") {
      const path = actionConfig.navigation_path;
      if (!path) return;
      history.pushState(null, "", path);
      window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
      return;
    }

    if (action === "url") {
      const url = actionConfig.url_path;
      if (!url) return;
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    if (action === "assist") {
      const ev = new CustomEvent("show-dialog", {
        bubbles: true,
        composed: true,
        detail: {
          dialogTag: "hass-voice-command-dialog",
          dialogImport: () => {},
          dialogParams: {},
        },
      });
      this.dispatchEvent(ev);
      return;
    }

    if (action === "fire-dom-event") {
      const ev = new Event("ll-custom", { bubbles: true, composed: true, cancelable: false });
      ev.detail = actionConfig;
      this.dispatchEvent(ev);
    }
  }

  _resolveField(fieldName, ruleOverrides, fallback) {
    if (ruleOverrides && ruleOverrides[fieldName] !== undefined) {
      return ruleOverrides[fieldName];
    }
    const cfgVal = this.config?.[fieldName];
    if (hasTemplate(cfgVal)) {
      return this._templateValues[fieldName] ?? fallback;
    }
    return cfgVal !== undefined ? cfgVal : fallback;
  }

  render() {
    if (!this.config) return html``;
    const cfg = this.config;
    const primaryEntity = cfg.entity;
    const stateObj = primaryEntity && this.hass?.states ? this.hass.states[primaryEntity] : null;
    const previewMode = this._isPreviewMode();

    const multiResult = evaluateMultiEntities(cfg, this.hass);
    const ruleOverrides = evaluateRules(
      cfg.rules,
      this.hass,
      primaryEntity,
      Boolean(cfg.merge_rules),
      multiResult
    );
    const thresholdOverrides = evaluateThresholds(cfg, this.hass, stateObj, multiResult);
    const mergedOverrides =
      thresholdOverrides || ruleOverrides
        ? { ...(thresholdOverrides || {}), ...(ruleOverrides || {}) }
        : null;

    const isUnavailable =
      Boolean(primaryEntity) &&
      (!stateObj || ["unavailable", "unknown"].includes(String(stateObj.state).toLowerCase()));

    const shouldHide =
      Boolean(mergedOverrides?.hide) ||
      (Boolean(cfg.hide_when_unavailable) && isUnavailable) ||
      Boolean(multiResult?.shouldHideZero);

    if (shouldHide && !previewMode) {
      this.hidden = true;
      return html``;
    }
    this.hidden = false;

    const variant = mergedOverrides?.variant || cfg.variant || "tonal";
    const shape = cfg.shape || "pill";
    const size = cfg.size || "default";
    const layout = cfg.layout || "horizontal";
    const iconStyle = mergedOverrides?.icon_style || cfg.icon_style || "well";
    const animation = mergedOverrides?.animation || cfg.animation || "none";

    const rawColor = this._resolveField("color", mergedOverrides, "primary");
    const resolvedColor = resolveColor(rawColor, stateObj);

    const indicator = computeIndicator(cfg, this.hass, resolvedColor, multiResult);
    const activeAccent = indicator?.color || resolvedColor;

    const rawTextColor = this._resolveField("text_color", mergedOverrides, null);
    const rawBgColor = this._resolveField("background_color", mergedOverrides, null);
    const explicitTextColor = rawTextColor ? resolveColor(rawTextColor, stateObj) : null;
    const explicitBgColor = rawBgColor ? resolveColor(rawBgColor, stateObj) : null;
    const filledText = explicitTextColor || getContrastTextColor(explicitBgColor || activeAccent);

    // Resolve Label / Name
    const defaultName = stateObj?.attributes?.friendly_name || primaryEntity || "";
    const labelTpl = hasTemplate(cfg.label)
      ? this._templateValues.label
      : hasTemplate(cfg.name)
      ? this._templateValues.name
      : undefined;
    const labelText =
      mergedOverrides?.label ??
      (hasTemplate(cfg.label) || hasTemplate(cfg.name)
        ? labelTpl ?? defaultName
        : cfg.label ?? cfg.name ?? defaultName);

    // Resolve Value / Content
    let valueText = "";
    if (mergedOverrides?.value_text !== undefined) {
      valueText = String(mergedOverrides.value_text);
    } else if (cfg.content !== undefined) {
      valueText = hasTemplate(cfg.content)
        ? this._templateValues.content ?? ""
        : String(cfg.content);
    } else if (multiResult) {
      const prefix = cfg.prefix ? String(cfg.prefix) : "";
      const suffix = cfg.suffix ? String(cfg.suffix) : "";
      const unit = cfg.unit ? ` ${cfg.unit}` : "";
      valueText = `${prefix}${multiResult.displayValue}${unit}${suffix}`;
    } else if (primaryEntity) {
      valueText = formatValue(stateObj, cfg, this.hass, this._nowTick);
    }

    // Resolve Secondary Text
    let secondaryText = "";
    if (mergedOverrides?.secondary_text !== undefined) {
      secondaryText = String(mergedOverrides.secondary_text);
    } else if (cfg.secondary_entity && this.hass?.states?.[cfg.secondary_entity]) {
      const secObj = this.hass.states[cfg.secondary_entity];
      const secVal = cfg.secondary_attribute
        ? secObj.attributes?.[cfg.secondary_attribute] ?? ""
        : formatSingleStateValue(secObj, { unit: cfg.secondary_unit }, this.hass);
      secondaryText = `${cfg.secondary_prefix || ""}${secVal}${cfg.secondary_suffix || ""}`;
    } else if (cfg.secondary_text !== undefined) {
      secondaryText = hasTemplate(cfg.secondary_text)
        ? this._templateValues.secondary_text ?? ""
        : String(cfg.secondary_text);
    }

    // Resolve Icon
    const resolvedIcon = this._resolveField("icon", mergedOverrides, null);
    const showIcon = cfg.show_icon !== false && iconStyle !== "none";
    const hasAvatar = showIcon && iconStyle === "avatar" && Boolean(stateObj?.attributes?.entity_picture);
    const showName = cfg.show_name !== false && Boolean(labelText) && layout !== "icon_only";
    const showState = cfg.show_state !== false && Boolean(valueText) && layout !== "icon_only";

    const confirmObj = this._armedAction?.confirmation || cfg.confirmation;
    const confirmLabel =
      typeof confirmObj === "object" && confirmObj?.text ? confirmObj.text : "Confirm?";

    const interactive = this._isInteractive();
    const iconInteractive = Boolean(cfg.icon_tap_action?.action && cfg.icon_tap_action.action !== "none");

    const hostStyle = [
      `--pb-accent: ${activeAccent}`,
      variant === "filled" ? `--pb-filled-fg: ${filledText}` : "",
      explicitTextColor ? `--pb-custom-fg: ${explicitTextColor}` : "",
      explicitTextColor ? `--pb-label-fg: color-mix(in srgb, ${explicitTextColor} 84%, transparent)` : "",
      explicitTextColor ? `--pb-secondary-fg: color-mix(in srgb, ${explicitTextColor} 78%, transparent)` : "",
      explicitBgColor ? `--pb-custom-bg: ${explicitBgColor}` : "",
    ]
      .filter(Boolean)
      .join("; ");

    const rootClasses = [
      "badge-root",
      `variant-${variant}`,
      `shape-${shape}`,
      `size-${size}`,
      `layout-${layout}`,
      `anim-${animation}`,
      interactive ? "is-interactive" : "",
      this._pressing ? "is-pressing" : "",
      this._armedConfirm ? "is-confirming" : "",
      shouldHide && previewMode ? "preview-hidden" : "",
      indicator?.mode === "bar" ? "has-bottom-bar" : "",
    ]
      .filter(Boolean)
      .join(" ");

    const iconNode = this._armedConfirm
      ? html`<ha-icon icon="mdi:check-circle-outline"></ha-icon>`
      : resolvedIcon
      ? html`<ha-icon .icon=${resolvedIcon}></ha-icon>`
      : stateObj
      ? html`<ha-state-icon .hass=${this.hass} .stateObj=${stateObj}></ha-state-icon>`
      : html`<ha-icon icon="mdi:circle-small"></ha-icon>`;

    return html`
      <div
        class=${rootClasses}
        style=${hostStyle}
        role=${interactive ? "button" : "status"}
        tabindex=${interactive ? "0" : "-1"}
        aria-label=${`${labelText ? labelText + ": " : ""}${valueText}`.trim() || "Passable Badge"}
        @pointerdown=${this._onPointerDown}
        @pointerup=${this._onPointerUp}
        @pointercancel=${this._onPointerCancel}
        @pointerleave=${this._onPointerCancel}
        @keydown=${this._onKeyDown}
      >
        ${showIcon
          ? indicator?.mode === "ring"
            ? this._renderRingSlot(indicator, iconNode, iconInteractive)
            : hasAvatar
            ? html`
                <div
                  class="icon-wrap icon-style-avatar ${iconInteractive ? "icon-clickable" : ""}"
                  @click=${this._onIconClick}
                >
                  <img class="avatar-img" src=${stateObj.attributes.entity_picture} alt="" />
                </div>
              `
            : html`
                <div
                  class="icon-wrap icon-style-${iconStyle} ${iconInteractive ? "icon-clickable" : ""}"
                  @click=${this._onIconClick}
                >
                  ${iconNode}
                  ${indicator?.mode === "dot" ? html`<span class="status-dot"></span>` : ""}
                </div>
              `
          : indicator?.mode === "dot"
          ? html`<span class="leading-dot"></span>`
          : ""}

        ${this._armedConfirm
          ? html`
              <div class="text-col">
                <span class="badge-value confirm-text">${confirmLabel}</span>
              </div>
            `
          : (showName || showState || (secondaryText && cfg.secondary_style !== "chip"))
          ? html`
              <div class="text-col label-pos-${cfg.label_position || "above"}">
                ${showName ? html`<span class="badge-label">${labelText}</span>` : ""}
                ${showState ? html`<span class="badge-value">${valueText}</span>` : ""}
                ${secondaryText && cfg.secondary_style !== "chip" && layout !== "icon_only"
                  ? html`<span class="badge-secondary">${secondaryText}</span>`
                  : ""}
              </div>
            `
          : ""}

        ${!this._armedConfirm && secondaryText && cfg.secondary_style === "chip" && layout !== "icon_only"
          ? html`<span class="trailing-chip">${secondaryText}</span>`
          : ""}

        ${indicator?.mode === "bar"
          ? html`
              <div class="bottom-bar-track" aria-hidden="true">
                <div class="bottom-bar-fill" style="width: ${indicator.pct}%"></div>
              </div>
            `
          : ""}
      </div>
    `;
  }

  _renderRingSlot(indicator, iconNode, iconInteractive) {
    const r = 15;
    const circ = 2 * Math.PI * r;
    const offset = circ - (indicator.pct / 100) * circ;
    return html`
      <div
        class="ring-wrap ${iconInteractive ? "icon-clickable" : ""}"
        @click=${this._onIconClick}
      >
        <svg class="ring-svg" viewBox="0 0 36 36" aria-hidden="true">
          <circle class="ring-track" cx="18" cy="18" r=${r}></circle>
          <circle
            class="ring-fill"
            cx="18"
            cy="18"
            r=${r}
            stroke-dasharray=${circ}
            stroke-dashoffset=${offset}
          ></circle>
        </svg>
        <div class="ring-center">${iconNode}</div>
      </div>
    `;
  }

  static get styles() {
    return css`
      :host {
        display: inline-flex;
        max-width: 100%;
        vertical-align: middle;
        box-sizing: border-box;
        font-family: var(--ha-font-family-body, var(--font-family, inherit));

        /* Material 3 Expressive Surface Hierarchy (Nerwyn Material You v5 + HA fallbacks) */
        --m3-surface-low: var(--md-sys-color-surface-container-low, var(--card-background-color, #fff));
        --m3-surface: var(--md-sys-color-surface-container, rgba(128, 128, 128, 0.1));
        --m3-surface-high: var(--md-sys-color-surface-container-high, rgba(128, 128, 128, 0.14));
        --m3-surface-highest: var(--md-sys-color-surface-container-highest, rgba(128, 128, 128, 0.2));
        --m3-on-surface: var(--md-sys-color-on-surface, var(--primary-text-color));
        --m3-on-surface-variant: var(--md-sys-color-on-surface-variant, var(--secondary-text-color));
        --m3-outline-variant: var(--md-sys-color-outline-variant, var(--divider-color, rgba(128, 128, 128, 0.24)));

        /* Material 3 Accent Roles */
        --m3-primary: var(--md-sys-color-primary, var(--primary-color, #03a9f4));
        --m3-on-primary: var(--md-sys-color-on-primary, var(--text-primary-color, #fff));
        --m3-primary-container: var(--md-sys-color-primary-container, color-mix(in srgb, var(--m3-primary) 18%, transparent));
        --m3-on-primary-container: var(--md-sys-color-on-primary-container, var(--m3-primary));
        --m3-secondary-container: var(--md-sys-color-secondary-container, color-mix(in srgb, var(--m3-primary) 14%, var(--m3-surface-high)));

        /* Semantic Colors */
        --m3-good: var(--success-color, #16a34a);
        --m3-warn: var(--warning-color, #d97706);
        --m3-danger: var(--error-color, #dc2626);
        --m3-info: var(--info-color, #0284c7);

        /* Material 3 Expressive Shape & Motion */
        --m3-radius-full: var(--md-sys-shape-corner-full, 9999px);
        --m3-radius-lg: var(--md-sys-shape-corner-large, 16px);
        --m3-radius-md: var(--md-sys-shape-corner-medium, 12px);
        --m3-radius-sm: var(--md-sys-shape-corner-small, 8px);
        --m3-spatial-fast: var(--md-sys-motion-expressive-spatial-fast, 350ms cubic-bezier(0.42, 1.67, 0.21, 0.9));
        --m3-spatial-default: var(--md-sys-motion-expressive-spatial-default, 500ms cubic-bezier(0.38, 1.21, 0.22, 1));
        --m3-effects-fast: var(--md-sys-motion-expressive-effects-fast, 150ms cubic-bezier(0.31, 0.94, 0.34, 1));
        --m3-effects-default: var(--md-sys-motion-expressive-effects-default, 200ms cubic-bezier(0.34, 0.8, 0.34, 1));
        --m3-focus-ring: var(--wa-focus-ring, 3px solid var(--md-sys-color-secondary, var(--m3-primary)));
      }

      :host([hidden]) {
        display: none !important;
      }

      .badge-root {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 36px;
        padding: 4px 12px 4px 6px;
        border-radius: var(--m3-radius-full);
        background: var(--pb-custom-bg, var(--m3-surface));
        color: var(--pb-custom-fg, var(--m3-on-surface));
        border: 1px solid transparent;
        box-sizing: border-box;
        overflow: hidden;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        transition:
          transform var(--m3-spatial-fast),
          background var(--m3-effects-default),
          border-color var(--m3-effects-fast),
          box-shadow var(--m3-effects-default);
      }

      .badge-root:focus-visible {
        outline: var(--m3-focus-ring);
        outline-offset: 2px;
      }

      .badge-root.is-interactive {
        cursor: pointer;
      }
      .badge-root.is-interactive:hover {
        filter: brightness(1.04);
        box-shadow: var(--md-sys-elevation-level1, 0 2px 6px rgba(0, 0, 0, 0.12));
      }
      .badge-root.is-interactive.is-pressing,
      .badge-root.is-interactive:active {
        transform: scale(0.96);
      }

      .badge-root.preview-hidden {
        opacity: 0.5;
        border-style: dashed !important;
        border-color: var(--m3-outline-variant) !important;
      }

      /* Variants */
      .badge-root.variant-tonal {
        background: var(--pb-custom-bg, var(--m3-surface-high));
        color: var(--pb-custom-fg, var(--m3-on-surface));
      }
      .badge-root.variant-filled {
        background: var(--pb-custom-bg, var(--pb-accent, var(--m3-primary)));
        color: var(--pb-custom-fg, var(--pb-filled-fg, #ffffff));
      }
      .badge-root.variant-tinted {
        background: var(--pb-custom-bg, color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 16%, var(--m3-surface-low)));
        border-color: color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 28%, transparent);
        color: var(--pb-custom-fg, var(--m3-on-surface));
      }
      .badge-root.variant-outlined {
        background: var(--pb-custom-bg, transparent);
        border-color: var(--m3-outline-variant);
        color: var(--pb-custom-fg, var(--m3-on-surface));
      }
      .badge-root.variant-elevated {
        background: var(--pb-custom-bg, var(--m3-surface-low));
        box-shadow: var(--ha-card-box-shadow, var(--md-sys-elevation-level1, 0 2px 6px rgba(0, 0, 0, 0.12)));
        color: var(--pb-custom-fg, var(--m3-on-surface));
      }
      .badge-root.variant-glass {
        background: var(--pb-custom-bg, color-mix(in srgb, var(--m3-surface-low) 65%, transparent));
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        border-color: color-mix(in srgb, var(--m3-on-surface) 14%, transparent);
        color: var(--pb-custom-fg, var(--m3-on-surface));
      }

      /* Shapes */
      .badge-root.shape-pill {
        border-radius: var(--m3-radius-full);
      }
      .badge-root.shape-rounded {
        border-radius: var(--m3-radius-md);
      }
      .badge-root.shape-squircle {
        border-radius: var(--m3-radius-lg);
      }

      /* Sizes */
      .badge-root.size-compact {
        min-height: 30px;
        padding: 3px 10px 3px 5px;
        gap: 6px;
      }
      .badge-root.size-compact .icon-wrap,
      .badge-root.size-compact .ring-wrap {
        width: 22px;
        height: 22px;
        --mdc-icon-size: 14px;
      }
      .badge-root.size-compact .badge-label {
        font-size: 10px;
      }
      .badge-root.size-compact .badge-value {
        font-size: 11px;
      }

      .badge-root.size-large {
        min-height: 44px;
        padding: 6px 14px 6px 8px;
        gap: 10px;
      }
      .badge-root.size-large .icon-wrap,
      .badge-root.size-large .ring-wrap {
        width: 32px;
        height: 32px;
        --mdc-icon-size: 20px;
      }
      .badge-root.size-large .badge-label {
        font-size: 11px;
      }
      .badge-root.size-large .badge-value {
        font-size: 13.5px;
      }

      /* Layouts */
      .badge-root.layout-stacked {
        flex-direction: column;
        justify-content: center;
        text-align: center;
        padding: 8px 14px;
        gap: 4px;
      }
      .badge-root.layout-stacked .text-col {
        align-items: center;
      }
      .badge-root.layout-icon_only {
        padding: 4px;
        min-width: 36px;
        justify-content: center;
      }

      .badge-root.has-bottom-bar {
        padding-bottom: 6px;
      }

      /* Icon Wrappers */
      .icon-wrap {
        position: relative;
        width: 28px;
        height: 28px;
        border-radius: var(--m3-radius-full);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        --mdc-icon-size: 17px;
        transition: background var(--m3-effects-default), color var(--m3-effects-default);
      }
      .icon-wrap.icon-style-well {
        background: color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 18%, transparent);
        color: var(--pb-accent, var(--m3-primary));
      }
      .variant-filled .icon-wrap.icon-style-well {
        background: color-mix(in srgb, var(--pb-filled-fg, #fff) 18%, transparent);
        color: var(--pb-filled-fg, #fff);
      }
      .icon-wrap.icon-style-plain {
        background: transparent;
        color: var(--pb-accent, var(--m3-primary));
      }
      .variant-filled .icon-wrap.icon-style-plain {
        color: var(--pb-filled-fg, #fff);
      }
      .icon-wrap.icon-style-filled {
        background: var(--pb-accent, var(--m3-primary));
        color: #ffffff;
      }
      .variant-filled .icon-wrap.icon-style-filled {
        background: color-mix(in srgb, var(--pb-filled-fg, #fff) 24%, transparent);
        color: var(--pb-filled-fg, #fff);
      }
      .icon-wrap.icon-style-avatar {
        overflow: hidden;
        padding: 0;
      }
      .avatar-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }
      .icon-clickable {
        cursor: pointer;
      }

      /* Gauge Ring */
      .ring-wrap {
        position: relative;
        width: 30px;
        height: 30px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        --mdc-icon-size: 15px;
      }
      .ring-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        transform: rotate(-90deg);
      }
      .ring-track {
        fill: none;
        stroke: color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 22%, transparent);
        stroke-width: 3.2;
      }
      .variant-filled .ring-track {
        stroke: color-mix(in srgb, var(--pb-filled-fg, #fff) 25%, transparent);
      }
      .ring-fill {
        fill: none;
        stroke: var(--pb-accent, var(--m3-primary));
        stroke-width: 3.2;
        stroke-linecap: round;
        transition: stroke-dashoffset var(--m3-spatial-default), stroke var(--m3-effects-default);
      }
      .variant-filled .ring-fill {
        stroke: var(--pb-filled-fg, #fff);
      }
      .ring-center {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--pb-accent, var(--m3-primary));
      }
      .variant-filled .ring-center {
        color: var(--pb-filled-fg, #fff);
      }

      /* Status Dots */
      .status-dot {
        position: absolute;
        top: 0;
        right: 0;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--pb-accent, var(--m3-primary));
        border: 1.5px solid var(--m3-surface-low);
      }
      .leading-dot {
        width: 8px;
        height: 8px;
        margin-left: 4px;
        border-radius: 50%;
        background: var(--pb-accent, var(--m3-primary));
        flex-shrink: 0;
      }

      /* Text Column */
      .text-col {
        display: flex;
        flex-direction: column;
        justify-content: center;
        min-width: 0;
        line-height: 1.15;
      }
      .text-col.label-pos-below {
        flex-direction: column-reverse;
      }
      .text-col.label-pos-inline {
        flex-direction: row;
        align-items: baseline;
        gap: 6px;
      }
      .badge-label {
        font-size: 10.5px;
        font-weight: 500;
        color: var(--pb-label-fg, var(--m3-on-surface-variant));
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .variant-filled .badge-label {
        color: var(--pb-label-fg, color-mix(in srgb, var(--pb-filled-fg, #fff) 84%, transparent));
      }
      .badge-value {
        font-size: 12.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .badge-secondary {
        font-size: 10px;
        color: var(--pb-secondary-fg, var(--m3-on-surface-variant));
        white-space: nowrap;
      }
      .variant-filled .badge-secondary {
        color: var(--pb-secondary-fg, color-mix(in srgb, var(--pb-filled-fg, #fff) 78%, transparent));
      }

      .trailing-chip {
        padding: 2px 8px;
        border-radius: var(--m3-radius-full);
        font-size: 10.5px;
        font-weight: 600;
        background: color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 16%, transparent);
        color: var(--pb-accent, var(--m3-primary));
        white-space: nowrap;
        flex-shrink: 0;
      }
      .variant-filled .trailing-chip {
        background: color-mix(in srgb, var(--pb-filled-fg, #fff) 20%, transparent);
        color: var(--pb-filled-fg, #fff);
      }

      /* Bottom Progress Bar */
      .bottom-bar-track {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        height: 3px;
        background: color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 18%, transparent);
        overflow: hidden;
      }
      .bottom-bar-fill {
        height: 100%;
        background: var(--pb-accent, var(--m3-primary));
        transition: width var(--m3-spatial-default), background-color var(--m3-effects-default);
      }
      .variant-filled .bottom-bar-track {
        background: color-mix(in srgb, var(--pb-filled-fg, #fff) 24%, transparent);
      }
      .variant-filled .bottom-bar-fill {
        background: var(--pb-filled-fg, #fff);
      }

      /* Confirming State */
      .badge-root.is-confirming {
        border-color: var(--m3-warn);
        background: color-mix(in srgb, var(--m3-warn) 18%, var(--m3-surface-low));
        color: var(--m3-on-surface);
      }
      .confirm-text {
        color: var(--m3-warn);
      }

      /* Expressive Animations */
      .anim-pulse {
        animation: pb-pulse 2s ease-in-out infinite;
      }
      .anim-glow {
        animation: pb-glow 2.2s ease-in-out infinite;
      }
      .anim-breathe {
        animation: pb-breathe 3s ease-in-out infinite;
      }
      .anim-spin .icon-wrap ha-icon,
      .anim-spin .icon-wrap ha-state-icon {
        animation: pb-spin 2.4s linear infinite;
      }
      .anim-shake {
        animation: pb-shake 0.7s ease-in-out infinite;
      }

      @keyframes pb-pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.03); }
      }
      @keyframes pb-glow {
        0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 45%, transparent); }
        50% { box-shadow: 0 0 0 5px color-mix(in srgb, var(--pb-accent, var(--m3-primary)) 0%, transparent); }
      }
      @keyframes pb-breathe {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.72; }
      }
      @keyframes pb-spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes pb-shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-2px); }
        75% { transform: translateX(2px); }
      }

      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
        }
      }
    `;
  }
}

// --- VISUAL UI EDITOR ---

class PassableBadgeEditor extends LitElement {
  static get properties() {
    return {
      hass: {},
      config: {},
      _expandedRules: { state: true },
    };
  }

  constructor() {
    super();
    this._expandedRules = {};
  }

  setConfig(config) {
    this.config = { ...config };
  }

  _emit(updated) {
    this.config = updated;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: this.config },
        bubbles: true,
        composed: true,
      })
    );
  }

  _valueChanged(ev) {
    if (!this.config) return;
    const target = ev.target;
    const key = target.configValue;
    if (!key) return;

    let val;
    if (ev.detail && ev.detail.value !== undefined) {
      val = ev.detail.value;
    } else if (target.type === "checkbox" || target.tagName === "HA-SWITCH") {
      val = target.checked;
    } else {
      val = target.value;
    }

    const updated = { ...this.config };
    if (val === "" || val === undefined || val === null) {
      delete updated[key];
    } else if (key === "min" || key === "max" || key === "precision") {
      const n = Number(val);
      if (Number.isFinite(n)) updated[key] = n;
      else delete updated[key];
    } else {
      updated[key] = val;
    }
    this._emit(updated);
  }

  _toggleStateContent(item) {
    const current = Array.isArray(this.config.state_content)
      ? [...this.config.state_content]
      : this.config.state_content
      ? [this.config.state_content]
      : ["state"];
    const idx = current.indexOf(item);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(item);
    }
    const updated = { ...this.config };
    if (current.length === 0) {
      delete updated.state_content;
    } else {
      updated.state_content = current;
    }
    this._emit(updated);
  }

  _addSegment() {
    const segs = [...(this.config.segments || []), { from: 0, color: "primary" }];
    this._emit({ ...this.config, segments: segs });
  }

  _updateSegment(idx, field, val) {
    const segs = [...(this.config.segments || [])];
    const next = { ...segs[idx] };
    if (val === "" || val === undefined) delete next[field];
    else next[field] = field === "from" ? Number(val) : val;
    segs[idx] = next;
    this._emit({ ...this.config, segments: segs });
  }

  _removeSegment(idx) {
    const segs = [...(this.config.segments || [])];
    segs.splice(idx, 1);
    const updated = { ...this.config };
    if (segs.length === 0) delete updated.segments;
    else updated.segments = segs;
    this._emit(updated);
  }

  _addRule() {
    const rules = [...(this.config.rules || []), { operator: "==", value: "", color: "primary" }];
    this._expandedRules = { ...this._expandedRules, [rules.length - 1]: true };
    this._emit({ ...this.config, rules });
  }

  _updateRule(idx, field, val) {
    const rules = [...(this.config.rules || [])];
    const next = { ...rules[idx] };
    if (val === "" || val === undefined || val === false) {
      delete next[field];
    } else {
      next[field] = val;
    }
    rules[idx] = next;
    this._emit({ ...this.config, rules });
  }

  _moveRule(idx, dir) {
    const rules = [...(this.config.rules || [])];
    const target = idx + dir;
    if (target < 0 || target >= rules.length) return;
    [rules[idx], rules[target]] = [rules[target], rules[idx]];
    this._emit({ ...this.config, rules });
  }

  _removeRule(idx) {
    const rules = [...(this.config.rules || [])];
    rules.splice(idx, 1);
    const updated = { ...this.config };
    if (rules.length === 0) delete updated.rules;
    else updated.rules = rules;
    this._emit(updated);
  }

  _addThreshold() {
    const thresholds = [...(this.config.thresholds || []), { value: 50, color: "warn" }];
    this._emit({ ...this.config, thresholds });
  }

  _applyCpuTempPreset() {
    const thresholds = [
      { value: 0, color: "good" },
      { value: 50, color: "warn" },
      { value: 70, color: "danger" },
      { value: 85, color: "danger", variant: "filled", animation: "pulse" },
    ];
    this._emit({
      ...this.config,
      threshold_apply_to: this.config.threshold_apply_to || "text",
      thresholds,
    });
  }

  _updateThreshold(idx, field, val) {
    const thresholds = [...(this.config.thresholds || [])];
    const next = { ...thresholds[idx] };
    if (val === "" || val === undefined) {
      delete next[field];
    } else if (field === "value") {
      const n = Number(val);
      if (Number.isFinite(n)) next.value = n;
      else delete next.value;
    } else {
      next[field] = val;
    }
    thresholds[idx] = next;
    this._emit({ ...this.config, thresholds });
  }

  _removeThreshold(idx) {
    const thresholds = [...(this.config.thresholds || [])];
    thresholds.splice(idx, 1);
    const updated = { ...this.config };
    if (thresholds.length === 0) delete updated.thresholds;
    else updated.thresholds = thresholds;
    this._emit(updated);
  }

  _renderColorInput(label, value, onChange, placeholder = "Color, #hex, or var(--...)") {
    const strVal = value ? String(value) : "";
    const isHex = /^#[0-9a-fA-F]{6}$/.test(strVal.trim());
    const swatchVal = isHex ? strVal.trim() : "#0284c7";
    return html`
      <div class="field-col">
        ${label ? html`<label class="field-label">${label}</label>` : ""}
        <div class="color-input-row">
          <input
            class="color-swatch"
            type="color"
            .value=${swatchVal}
            title="Pick hex color"
            @input=${(e) => onChange(e.target.value)}
          />
          <input
            class="input-text"
            type="text"
            placeholder=${placeholder}
            .value=${strVal}
            @change=${(e) => onChange(e.target.value)}
          />
          ${strVal
            ? html`<button type="button" class="btn-small btn-clear" title="Clear" @click=${() => onChange("")}>✕</button>`
            : ""}
        </div>
      </div>
    `;
  }

  _updateAction(actionKey, field, val) {
    const current = { ...(this.config[actionKey] || { action: actionKey === "tap_action" ? "more-info" : "none" }) };
    if (val === "" || val === undefined) {
      delete current[field];
    } else {
      current[field] = val;
    }
    const updated = { ...this.config, [actionKey]: current };
    this._emit(updated);
  }

  _renderActionEditor(actionKey, title) {
    const act = this.config[actionKey] || {};
    const type = act.action || (actionKey === "tap_action" && this.config.entity ? "more-info" : "none");
    if (type === "fire-dom-event") {
      return html`
        <div class="rule-card">
          <div class="field-label">${title}: Custom Event / browser_mod</div>
          <div class="hint-text">Preserving existing <code>fire-dom-event</code> payload (edit in YAML if needed).</div>
        </div>
      `;
    }
    return html`
      <div class="rule-card">
        <div class="field-col">
          <label class="field-label">${title}</label>
          <select class="input-select" .value=${type} @change=${(e) => this._updateAction(actionKey, "action", e.target.value)}>
            <option value="more-info">More Info</option>
            <option value="toggle">Toggle Entity</option>
            <option value="navigate">Navigate</option>
            <option value="url">Open URL</option>
            <option value="perform-action">Perform Action (Service)</option>
            <option value="assist">Assist</option>
            <option value="none">None</option>
          </select>
        </div>
        ${type === "navigate"
          ? html`<input class="input-text" type="text" placeholder="/lovelace/home" .value=${act.navigation_path || ""} @change=${(e) => this._updateAction(actionKey, "navigation_path", e.target.value)} />`
          : type === "url"
          ? html`<input class="input-text" type="text" placeholder="https://..." .value=${act.url_path || ""} @change=${(e) => this._updateAction(actionKey, "url_path", e.target.value)} />`
          : type === "perform-action" || type === "call-service"
          ? html`<input class="input-text" type="text" placeholder="domain.service (e.g. button.press)" .value=${act.perform_action || act.service || ""} @change=${(e) => this._updateAction(actionKey, "perform_action", e.target.value)} />`
          : ""}
      </div>
    `;
  }

  render() {
    if (!this.hass || !this.config) return html``;
    const c = this.config;
    const scList = Array.isArray(c.state_content)
      ? c.state_content
      : c.state_content
      ? [c.state_content]
      : ["state"];

    return html`
      <div class="editor-container">
        <details class="section-card" open>
          <summary class="section-header">Entity & Content</summary>
          <div class="section-content">
            <ha-selector
              .hass=${this.hass}
              .selector=${{ entity: {} }}
              .value=${c.entity || ""}
              .label=${"Primary Entity"}
              .configValue=${"entity"}
              @value-changed=${this._valueChanged}
            ></ha-selector>

            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Custom Label / Name</label>
                <input class="input-text" type="text" placeholder="Auto or {{ template }}" .value=${c.label ?? c.name ?? ""} .configValue=${"label"} @change=${this._valueChanged} />
              </div>
              <div class="field-col">
                <label class="field-label">Custom Content / Template</label>
                <input class="input-text" type="text" placeholder="Auto or {{ template }}" .value=${c.content ?? ""} .configValue=${"content"} @change=${this._valueChanged} />
              </div>
            </div>

            <ha-selector
              .hass=${this.hass}
              .selector=${{ icon: {} }}
              .value=${c.icon || ""}
              .label=${"Custom Icon (Optional)"}
              .configValue=${"icon"}
              @value-changed=${this._valueChanged}
            ></ha-selector>

            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Entity Attribute</label>
                <input class="input-text" type="text" placeholder="Optional attribute" .value=${c.attribute || ""} .configValue=${"attribute"} @change=${this._valueChanged} />
              </div>
              <div class="field-col">
                <label class="field-label">Label Position</label>
                <select class="input-select" .value=${c.label_position || "above"} .configValue=${"label_position"} @change=${this._valueChanged}>
                  <option value="above">Above Value</option>
                  <option value="below">Below Value</option>
                  <option value="inline">Inline</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Prefix</label>
                <input class="input-text" type="text" .value=${c.prefix || ""} .configValue=${"prefix"} @change=${this._valueChanged} />
              </div>
              <div class="field-col">
                <label class="field-label">Suffix / Unit Override</label>
                <input class="input-text" type="text" .value=${c.unit || ""} .configValue=${"unit"} @change=${this._valueChanged} />
              </div>
            </div>

            <div class="field-col">
              <label class="field-label">State Content</label>
              <div class="chip-row">
                ${["state", "last_changed", "last_updated"].map(
                  (item) => html`
                    <button
                      type="button"
                      class="chip-btn ${scList.includes(item) ? "active" : ""}"
                      @click=${() => this._toggleStateContent(item)}
                    >
                      ${item}
                    </button>
                  `
                )}
              </div>
            </div>

            <div class="toggle-row">
              <span>Show Icon</span>
              <ha-switch .checked=${c.show_icon !== false} .configValue=${"show_icon"} @change=${this._valueChanged}></ha-switch>
            </div>
            <div class="toggle-row">
              <span>Show Label / Name</span>
              <ha-switch .checked=${c.show_name !== false} .configValue=${"show_name"} @change=${this._valueChanged}></ha-switch>
            </div>
            <div class="toggle-row">
              <span>Show State / Value</span>
              <ha-switch .checked=${c.show_state !== false} .configValue=${"show_state"} @change=${this._valueChanged}></ha-switch>
            </div>
          </div>
        </details>

        <details class="section-card">
          <summary class="section-header">Appearance & M3 Theme</summary>
          <div class="section-content">
            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Variant</label>
                <select class="input-select" .value=${c.variant || "tonal"} .configValue=${"variant"} @change=${this._valueChanged}>
                  <option value="tonal">Tonal (M3 Surface)</option>
                  <option value="filled">Filled (Solid Accent)</option>
                  <option value="tinted">Tinted (Soft Accent)</option>
                  <option value="outlined">Outlined</option>
                  <option value="elevated">Elevated</option>
                  <option value="glass">Glass</option>
                </select>
              </div>
              <div class="field-col">
                <label class="field-label">Shape</label>
                <select class="input-select" .value=${c.shape || "pill"} .configValue=${"shape"} @change=${this._valueChanged}>
                  <option value="pill">Pill</option>
                  <option value="rounded">Rounded</option>
                  <option value="squircle">Squircle</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Size</label>
                <select class="input-select" .value=${c.size || "default"} .configValue=${"size"} @change=${this._valueChanged}>
                  <option value="compact">Compact</option>
                  <option value="default">Default</option>
                  <option value="large">Large</option>
                </select>
              </div>
              <div class="field-col">
                <label class="field-label">Layout</label>
                <select class="input-select" .value=${c.layout || "horizontal"} .configValue=${"layout"} @change=${this._valueChanged}>
                  <option value="horizontal">Horizontal</option>
                  <option value="stacked">Stacked</option>
                  <option value="icon_only">Icon Only</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Icon Style</label>
                <select class="input-select" .value=${c.icon_style || "well"} .configValue=${"icon_style"} @change=${this._valueChanged}>
                  <option value="well">Tonal Well</option>
                  <option value="plain">Plain Icon</option>
                  <option value="filled">Filled Circle</option>
                  <option value="avatar">Entity Avatar</option>
                  <option value="none">None</option>
                </select>
              </div>
              <div class="field-col">
                <label class="field-label">Animation</label>
                <select class="input-select" .value=${c.animation || "none"} .configValue=${"animation"} @change=${this._valueChanged}>
                  <option value="none">None</option>
                  <option value="pulse">Pulse</option>
                  <option value="glow">Glow</option>
                  <option value="breathe">Breathe</option>
                  <option value="spin">Spin Icon</option>
                  <option value="shake">Shake</option>
                </select>
              </div>
            </div>

            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Accent Color Preset</label>
                <select class="input-select" .value=${c.color || "primary"} .configValue=${"color"} @change=${this._valueChanged}>
                  <option value="primary">M3 Primary</option>
                  <option value="state">Auto by Entity State</option>
                  <option value="good">Good / Green</option>
                  <option value="warn">Warn / Amber</option>
                  <option value="danger">Danger / Red</option>
                  <option value="info">Info / Blue</option>
                  <option value="purple">Purple</option>
                  <option value="teal">Teal</option>
                  <option value="neutral">Neutral</option>
                </select>
              </div>
              ${this._renderColorInput(
                "Custom Accent Color",
                c.color || "",
                (val) => this._valueChanged({ target: { configValue: "color", value: val } }),
                "#00A650 or var(--...)"
              )}
            </div>

            <div class="grid-2">
              ${this._renderColorInput(
                "Background Color",
                c.background_color || "",
                (val) => this._valueChanged({ target: { configValue: "background_color", value: val } }),
                "Auto, #hex, or semantic"
              )}
              ${this._renderColorInput(
                "Text Color",
                c.text_color || "",
                (val) => this._valueChanged({ target: { configValue: "text_color", value: val } }),
                "Auto, #hex, or semantic"
              )}
            </div>
          </div>
        </details>

        <details class="section-card">
          <summary class="section-header">Value Thresholds (${(c.thresholds || []).length})</summary>
          <div class="section-content">
            <div class="hint-text">Change badge, text, or background color automatically based on numeric value (e.g. CPU temperature).</div>
            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Apply Threshold Color To</label>
                <select class="input-select" .value=${c.threshold_apply_to || "auto"} .configValue=${"threshold_apply_to"} @change=${this._valueChanged}>
                  <option value="auto">Auto (Use per-threshold fields)</option>
                  <option value="text">Text &amp; Accent Color</option>
                  <option value="background">Background &amp; Accent Color</option>
                  <option value="all">All (Accent + Text)</option>
                </select>
              </div>
              <div class="field-col">
                <label class="field-label">Threshold Attribute (Optional)</label>
                <input class="input-text" type="text" placeholder="Defaults to state" .value=${c.threshold_attribute || ""} .configValue=${"threshold_attribute"} @change=${this._valueChanged} />
              </div>
            </div>

            <ha-selector
              .hass=${this.hass}
              .selector=${{ entity: {} }}
              .value=${c.threshold_entity || ""}
              .label=${"Threshold Entity (Defaults to Primary)"}
              .configValue=${"threshold_entity"}
              @value-changed=${this._valueChanged}
            ></ha-selector>

            <div class="btn-group">
              <button type="button" class="btn-small" @click=${this._addThreshold}>+ Add Threshold</button>
              <button type="button" class="btn-small" @click=${this._applyCpuTempPreset}>CPU Temp Preset</button>
            </div>

            ${(c.thresholds || []).map(
              (th, idx) => html`
                <div class="rule-card">
                  <div class="row-between">
                    <span class="field-label">From &ge; ${th.value ?? th.from ?? 0}</span>
                    <button type="button" class="btn-small danger" @click=${() => this._removeThreshold(idx)}>✕</button>
                  </div>
                  <div class="grid-2">
                    <div class="field-col">
                      <label class="field-label">From Value (&ge;)</label>
                      <input class="input-text" type="number" step="any" .value=${th.value ?? th.from ?? 0} @change=${(e) => this._updateThreshold(idx, "value", e.target.value)} />
                    </div>
                    ${this._renderColorInput(
                      "Accent Color",
                      th.color || "",
                      (val) => this._updateThreshold(idx, "color", val),
                      "good, warn, danger, #hex"
                    )}
                  </div>
                  <div class="grid-2">
                    ${this._renderColorInput(
                      "Background Color",
                      th.background_color || "",
                      (val) => this._updateThreshold(idx, "background_color", val),
                      "Optional bg color"
                    )}
                    ${this._renderColorInput(
                      "Text Color",
                      th.text_color || "",
                      (val) => this._updateThreshold(idx, "text_color", val),
                      "Optional text color"
                    )}
                  </div>
                  <div class="grid-3">
                    <input class="input-text" type="text" placeholder="Icon (mdi:...)" .value=${th.icon || ""} @change=${(e) => this._updateThreshold(idx, "icon", e.target.value)} />
                    <select class="input-select" .value=${th.variant || ""} @change=${(e) => this._updateThreshold(idx, "variant", e.target.value)}>
                      <option value="">Variant (Default)</option>
                      <option value="tonal">Tonal</option>
                      <option value="filled">Filled</option>
                      <option value="tinted">Tinted</option>
                      <option value="outlined">Outlined</option>
                      <option value="elevated">Elevated</option>
                      <option value="glass">Glass</option>
                    </select>
                    <select class="input-select" .value=${th.animation || ""} @change=${(e) => this._updateThreshold(idx, "animation", e.target.value)}>
                      <option value="">Anim (Default)</option>
                      <option value="none">None</option>
                      <option value="pulse">Pulse</option>
                      <option value="glow">Glow</option>
                      <option value="breathe">Breathe</option>
                      <option value="shake">Shake</option>
                    </select>
                  </div>
                </div>
              `
            )}
          </div>
        </details>

        <details class="section-card">
          <summary class="section-header">Gauge Ring, Progress Bar & Secondary Info</summary>
          <div class="section-content">
            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Indicator</label>
                <select class="input-select" .value=${c.indicator || "none"} .configValue=${"indicator"} @change=${this._valueChanged}>
                  <option value="none">None</option>
                  <option value="ring">Circular Gauge Ring</option>
                  <option value="bar">Bottom Progress Bar</option>
                  <option value="dot">Status Dot</option>
                </select>
              </div>
              <div class="field-col">
                <label class="field-label">Secondary Style</label>
                <select class="input-select" .value=${c.secondary_style || "subtext"} .configValue=${"secondary_style"} @change=${this._valueChanged}>
                  <option value="subtext">Subtext</option>
                  <option value="chip">Trailing Pill Chip</option>
                </select>
              </div>
            </div>

            <ha-selector
              .hass=${this.hass}
              .selector=${{ entity: {} }}
              .value=${c.indicator_entity || ""}
              .label=${"Indicator Entity (Defaults to Primary)"}
              .configValue=${"indicator_entity"}
              @value-changed=${this._valueChanged}
            ></ha-selector>

            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Min Value</label>
                <input class="input-text" type="number" .value=${c.min ?? 0} .configValue=${"min"} @change=${this._valueChanged} />
              </div>
              <div class="field-col">
                <label class="field-label">Max Value</label>
                <input class="input-text" type="number" .value=${c.max ?? 100} .configValue=${"max"} @change=${this._valueChanged} />
              </div>
            </div>

            <div class="field-col">
              <div class="row-between">
                <label class="field-label">Color Segments</label>
                <button type="button" class="btn-small" @click=${this._addSegment}>+ Add Segment</button>
              </div>
              ${(c.segments || []).map(
                (seg, idx) => html`
                  <div class="seg-row">
                    <input class="input-text" type="number" placeholder="From" .value=${seg.from ?? 0} @change=${(e) => this._updateSegment(idx, "from", e.target.value)} />
                    <input class="input-text" type="text" placeholder="Color" .value=${seg.color || ""} @change=${(e) => this._updateSegment(idx, "color", e.target.value)} />
                    <button type="button" class="btn-small danger" @click=${() => this._removeSegment(idx)}>✕</button>
                  </div>
                `
              )}
            </div>

            <ha-selector
              .hass=${this.hass}
              .selector=${{ entity: {} }}
              .value=${c.secondary_entity || ""}
              .label=${"Secondary Entity (Optional)"}
              .configValue=${"secondary_entity"}
              @value-changed=${this._valueChanged}
            ></ha-selector>

            <div class="field-col">
              <label class="field-label">Secondary Text / Template</label>
              <input class="input-text" type="text" .value=${c.secondary_text || ""} .configValue=${"secondary_text"} @change=${this._valueChanged} />
            </div>
          </div>
        </details>

        <details class="section-card">
          <summary class="section-header">State & Threshold Rules (${(c.rules || []).length})</summary>
          <div class="section-content">
            <div class="toggle-row">
              <span>Merge All Matching Rules</span>
              <ha-switch .checked=${c.merge_rules === true} .configValue=${"merge_rules"} @change=${this._valueChanged}></ha-switch>
            </div>
            <button type="button" class="btn-small" @click=${this._addRule}>+ Add Rule</button>
            ${(c.rules || []).map(
              (rule, idx) => html`
                <div class="rule-card">
                  <div class="row-between">
                    <span class="field-label">Rule ${idx + 1}: ${rule.operator || "=="} ${rule.value ?? ""}</span>
                    <div class="btn-group">
                      <button type="button" class="btn-small" @click=${() => this._moveRule(idx, -1)}>↑</button>
                      <button type="button" class="btn-small" @click=${() => this._moveRule(idx, 1)}>↓</button>
                      <button type="button" class="btn-small danger" @click=${() => this._removeRule(idx)}>✕</button>
                    </div>
                  </div>
                  <div class="grid-2">
                    <select class="input-select" .value=${rule.operator || "=="} @change=${(e) => this._updateRule(idx, "operator", e.target.value)}>
                      <option value="==">Equals (==)</option>
                      <option value="!=">Not Equals (!=)</option>
                      <option value=">">Greater (&gt;)</option>
                      <option value=">=">Greater/Eq (&gt;=)</option>
                      <option value="<">Less (&lt;)</option>
                      <option value="<=">Less/Eq (&lt;=)</option>
                      <option value="between">Between</option>
                      <option value="contains">Contains</option>
                      <option value="regex">Regex</option>
                      <option value="unavailable">Unavailable</option>
                      <option value="default">Default (Fallback)</option>
                    </select>
                    ${rule.operator === "between"
                      ? html`
                          <div class="grid-2">
                            <input class="input-text" type="number" step="any" placeholder="Min" .value=${rule.min ?? ""} @change=${(e) => this._updateRule(idx, "min", e.target.value)} />
                            <input class="input-text" type="number" step="any" placeholder="Max" .value=${rule.max ?? ""} @change=${(e) => this._updateRule(idx, "max", e.target.value)} />
                          </div>
                        `
                      : html`<input class="input-text" type="text" placeholder="Value" .value=${rule.value ?? ""} @change=${(e) => this._updateRule(idx, "value", e.target.value)} />`}
                  </div>
                  <div class="grid-2">
                    ${this._renderColorInput(
                      "Accent Color",
                      rule.color || "",
                      (val) => this._updateRule(idx, "color", val),
                      "red, #00A650"
                    )}
                    <div class="field-col">
                      <label class="field-label">Icon</label>
                      <input class="input-text" type="text" placeholder="Icon (mdi:...)" .value=${rule.icon || ""} @change=${(e) => this._updateRule(idx, "icon", e.target.value)} />
                    </div>
                  </div>
                  <div class="grid-2">
                    ${this._renderColorInput(
                      "Background Color",
                      rule.background_color || "",
                      (val) => this._updateRule(idx, "background_color", val),
                      "Optional bg color"
                    )}
                    ${this._renderColorInput(
                      "Text Color",
                      rule.text_color || "",
                      (val) => this._updateRule(idx, "text_color", val),
                      "Optional text color"
                    )}
                  </div>
                  <div class="grid-2">
                    <select class="input-select" .value=${rule.variant || ""} @change=${(e) => this._updateRule(idx, "variant", e.target.value)}>
                      <option value="">Variant (Default)</option>
                      <option value="tonal">Tonal</option>
                      <option value="filled">Filled</option>
                      <option value="tinted">Tinted</option>
                      <option value="outlined">Outlined</option>
                      <option value="elevated">Elevated</option>
                      <option value="glass">Glass</option>
                    </select>
                    <select class="input-select" .value=${rule.animation || ""} @change=${(e) => this._updateRule(idx, "animation", e.target.value)}>
                      <option value="">Animation (Default)</option>
                      <option value="none">None</option>
                      <option value="pulse">Pulse</option>
                      <option value="glow">Glow</option>
                      <option value="breathe">Breathe</option>
                      <option value="spin">Spin</option>
                      <option value="shake">Shake</option>
                    </select>
                  </div>
                  <div class="grid-2">
                    <input class="input-text" type="text" placeholder="Label override" .value=${rule.label || ""} @change=${(e) => this._updateRule(idx, "label", e.target.value)} />
                    <input class="input-text" type="text" placeholder="Value override" .value=${rule.value_text || ""} @change=${(e) => this._updateRule(idx, "value_text", e.target.value)} />
                  </div>
                  <div class="toggle-row">
                    <span>Hide Badge When Matched</span>
                    <ha-switch .checked=${rule.hide === true} @change=${(e) => this._updateRule(idx, "hide", e.target.checked)}></ha-switch>
                  </div>
                </div>
              `
            )}
          </div>
        </details>

        <details class="section-card">
          <summary class="section-header">Multi-Entity Aggregation</summary>
          <div class="section-content">
            <ha-selector
              .hass=${this.hass}
              .selector=${{ entity: { multiple: true } }}
              .value=${c.entities || []}
              .label=${"Entities List"}
              .configValue=${"entities"}
              @value-changed=${this._valueChanged}
            ></ha-selector>
            <div class="grid-2">
              <div class="field-col">
                <label class="field-label">Aggregate Mode</label>
                <select class="input-select" .value=${c.aggregate || "count_active"} .configValue=${"aggregate"} @change=${this._valueChanged}>
                  <option value="count_active">Count Active</option>
                  <option value="count_inactive">Count Inactive</option>
                  <option value="sum">Sum</option>
                  <option value="avg">Average</option>
                  <option value="min">Minimum</option>
                  <option value="max">Maximum</option>
                </select>
              </div>
              <div class="field-col">
                <label class="field-label">Hide When Count is 0</label>
                <ha-switch .checked=${c.hide_when_zero === true} .configValue=${"hide_when_zero"} @change=${this._valueChanged}></ha-switch>
              </div>
            </div>
          </div>
        </details>

        <details class="section-card">
          <summary class="section-header">Actions & Visibility</summary>
          <div class="section-content">
            ${this._renderActionEditor("tap_action", "Tap Action")}
            ${this._renderActionEditor("hold_action", "Hold Action")}
            ${this._renderActionEditor("double_tap_action", "Double-Tap Action")}
            ${this._renderActionEditor("icon_tap_action", "Icon Tap Action")}
            <div class="toggle-row">
              <span>Hide When Unavailable</span>
              <ha-switch .checked=${c.hide_when_unavailable === true} .configValue=${"hide_when_unavailable"} @change=${this._valueChanged}></ha-switch>
            </div>
            <div class="toggle-row">
              <span>Require Inline Confirmation</span>
              <ha-switch .checked=${Boolean(c.confirmation)} .configValue=${"confirmation"} @change=${this._valueChanged}></ha-switch>
            </div>
          </div>
        </details>
      </div>
    `;
  }

  static get styles() {
    return css`
      :host {
        font-family: var(--ha-font-family-body, var(--font-family, inherit));
        --m3-surface: var(--md-sys-color-surface-container, rgba(128, 128, 128, 0.08));
        --m3-on-surface: var(--md-sys-color-on-surface, var(--primary-text-color));
        --m3-on-surface-variant: var(--md-sys-color-on-surface-variant, var(--secondary-text-color));
        --m3-outline-variant: var(--md-sys-color-outline-variant, var(--divider-color, rgba(128, 128, 128, 0.22)));
        --m3-primary: var(--md-sys-color-primary, var(--primary-color, #03a9f4));
        --m3-radius-lg: var(--md-sys-shape-corner-large, 16px);
        --m3-focus-ring: var(--wa-focus-ring, 3px solid var(--md-sys-color-secondary, var(--m3-primary)));
      }
      select:focus-visible, input:focus-visible, summary:focus-visible, button:focus-visible {
        outline: var(--m3-focus-ring);
        outline-offset: 2px;
      }
      .editor-container { display: flex; flex-direction: column; gap: 10px; padding: 8px 0; color: var(--m3-on-surface); }
      .section-card { border: 1px solid var(--m3-outline-variant); border-radius: var(--m3-radius-lg); background: var(--m3-surface); overflow: hidden; }
      .section-header { padding: 12px 14px; font-weight: 700; font-size: 13px; cursor: pointer; color: var(--m3-on-surface); }
      .section-content { padding: 12px 14px; display: flex; flex-direction: column; gap: 12px; border-top: 1px solid var(--m3-outline-variant); }
      .grid-2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      .color-input-row { display: flex; align-items: center; gap: 6px; }
      .color-input-row .input-text { flex: 1; min-width: 0; }
      .color-swatch {
        width: 34px;
        height: 34px;
        padding: 2px;
        border: 1px solid var(--m3-outline-variant);
        border-radius: 6px;
        background: transparent;
        cursor: pointer;
        flex-shrink: 0;
      }
      .btn-clear { padding: 4px 8px; flex-shrink: 0; }
      .field-col { display: flex; flex-direction: column; gap: 4px; }
      .field-label { font-size: 12px; font-weight: 600; color: var(--m3-on-surface-variant); }
      .input-select, .input-text {
        min-height: 38px;
        padding: 6px 10px;
        border-radius: var(--md-sys-shape-corner-extra-small, 4px);
        border: 1px solid var(--md-sys-color-outline, var(--m3-outline-variant));
        background: transparent;
        color: var(--m3-on-surface);
        font-family: inherit;
        box-sizing: border-box;
      }
      .toggle-row, .row-between { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 500; gap: 8px; }
      .chip-row, .btn-group { display: flex; flex-wrap: wrap; gap: 6px; }
      .chip-btn, .btn-small {
        padding: 5px 10px;
        border-radius: 9999px;
        border: 1px solid var(--m3-outline-variant);
        background: transparent;
        color: var(--m3-on-surface);
        font-size: 12px;
        cursor: pointer;
      }
      .chip-btn.active {
        background: var(--m3-primary);
        color: #ffffff;
        border-color: var(--m3-primary);
      }
      .btn-small.danger { color: var(--error-color, #dc2626); }
      .seg-row { display: grid; grid-template-columns: 1fr 1fr auto; gap: 6px; align-items: center; }
      .rule-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border: 1px solid var(--m3-outline-variant);
        border-radius: 12px;
      }
      .hint-text { font-size: 12px; color: var(--m3-on-surface-variant); }
    `;
  }
}

if (!customElements.get("passable-badge")) {
  customElements.define("passable-badge", PassableBadge);
}
if (!customElements.get("passable-badge-editor")) {
  customElements.define("passable-badge-editor", PassableBadgeEditor);
}

window.customBadges = window.customBadges || [];
if (!window.customBadges.some((b) => b.type === "passable-badge")) {
  window.customBadges.push({
    type: "passable-badge",
    name: "Passable Badge",
    preview: true,
    description:
      "Material 3 Expressive custom badge with tonal/filled/tinted variants, no-code state & threshold rules, circular gauge rings, progress bars, multi-entity counts, Jinja templates, and browser_mod actions.",
    documentationURL: "https://github.com/GBear09/passable-badge",
  });
}

export {
  PassableBadge,
  PassableBadgeEditor,
  evaluateRules,
  evaluateThresholds,
  evaluateMultiEntities,
  computeIndicator,
  resolveColor,
  getContrastTextColor,
  formatRelativeTime,
  formatValue,
  hasTemplate,
};
