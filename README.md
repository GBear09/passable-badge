# Passable Badge

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/default)
[![version](https://img.shields.io/badge/version-v1.1.0-blue.svg)](https://github.com/GBear09/passable-badge/releases)
[![license](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A robust, customizable **Material 3 Expressive** custom badge for Home Assistant (`custom:passable-badge`) aligned with the Passable dashboard card suite (`passable-room-card`, `passable-status-summary-card`, `passable-safety-card`, and Nerwyn Material You v5 tokens).

Designed to replace native `entity` badges, `mushroom-template-badge`, `modern-circular-gauge-badge`, and fragile `mod-card` + `card_mod` CSS hacks with one cohesive, UI-editable badge.

---

## Features

- **Material 3 Expressive Variants & Shapes**: `tonal`, `filled`, `tinted`, `outlined`, `elevated`, and `glass` variants; `pill`, `rounded`, and `squircle` shapes; `compact`, `default`, and `large` sizes; `horizontal`, `stacked`, and `icon_only` layouts.
- **No-Code State & Threshold Rules**: Evaluate ordered `rules` (`==`, `!=`, `>`, `>=`, `<`, `<=`, `between`, `contains`, `regex`, `unavailable`, `default`) against the primary entity, another entity, or an attribute to dynamically override `color`, `variant`, `icon`, `label`, `value_text`, `secondary_text`, `animation`, or `hide`.
- **Circular Gauge Rings & Bottom Progress Bars**: Built-in `ring`, `bar`, and `dot` indicators with configurable `min`/`max` and color `segments`.
- **Multi-Entity Aggregation**: Aggregate `entities` with `count_active`, `count_inactive`, `sum`, `avg`, `min`, or `max`, plus `hide_when_zero`.
- **Live Jinja2 Templates**: Native `render_template` subscriptions for `label`, `name`, `content`, `secondary_text`, `icon`, and `color` when Jinja syntax (`{{ ... }}` / `{% ... %}`) is used.
- **Rich Actions & Inline M3 Confirmation**: Supports `more-info`, `toggle`, `perform-action`, `navigate`, `url`, `assist`, and `fire-dom-event` (`browser_mod.popup`), plus `hold_action`, `double_tap_action`, `icon_tap_action`, and non-blocking inline M3 confirmation.
- **Full Visual UI Editor**: Registered in `window.customBadges` with `getConfigElement()` and `getStubConfig()`.

---

## Installation

### HACS (Custom Repository)
1. Open **HACS** in Home Assistant → **Frontend** → **Custom repositories**.
2. Add `https://github.com/GBear09/passable-badge` with category **Dashboard** (or **Lovelace**).
3. Install **Passable Badge** and reload your browser.

### Manual
1. Copy `passable-badge.js` to `/config/www/passable-badge.js`.
2. Add `/local/passable-badge.js` as a **JavaScript Module** in **Settings → Dashboards → Resources**.

---

## Configuration Parameters

| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `type` | string | **Required** | `custom:passable-badge` |
| `entity` | string | — | Primary entity ID |
| `entities` | list | — | Multiple entity IDs for aggregation |
| `aggregate` | string | `"count_active"` | `"count_active"`, `"count_inactive"`, `"sum"`, `"avg"`, `"min"`, `"max"` |
| `variant` | string | `"tonal"` | `"tonal"`, `"filled"`, `"tinted"`, `"outlined"`, `"elevated"`, `"glass"` |
| `shape` | string | `"pill"` | `"pill"`, `"rounded"`, `"squircle"` |
| `size` | string | `"default"` | `"compact"`, `"default"`, `"large"` |
| `layout` | string | `"horizontal"` | `"horizontal"`, `"stacked"`, `"icon_only"` |
| `icon_style` | string | `"well"` | `"well"`, `"plain"`, `"filled"`, `"avatar"`, `"none"` |
| `color` | string | `"primary"` | Named token (`primary`, `state`, `good`, `warn`, `danger`, `info`, `purple`, `teal`, `neutral`) or any CSS color |
| `background_color` | string | — | Custom background color override (named token, hex/RGB/CSS var, or Jinja template) |
| `text_color` | string | — | Custom text color override (named token, hex/RGB/CSS var, or Jinja template) |
| `thresholds` | list | — | Numeric color stops (`value` / `from`, `color`, `background_color`, `text_color`, `icon`, `variant`, `animation`) |
| `threshold_apply_to` | string | `"auto"` | Where threshold `color` applies: `"auto"`, `"text"`, `"background"`, or `"all"` |
| `threshold_entity` | string | Primary | Optional entity ID to read numeric threshold value from |
| `threshold_attribute` | string | — | Optional attribute to read numeric threshold value from |
| `indicator` | string | `"none"` | `"none"`, `"ring"`, `"bar"`, `"dot"` |
| `min` / `max` | number | `0` / `100` | Range for `ring` and `bar` indicators |
| `segments` | list | — | List of `{ from, color }` threshold segments |
| `rules` | list | — | Ordered list of conditional override rules |
| `secondary_entity` | string | — | Optional secondary entity readout |
| `secondary_style` | string | `"subtext"` | `"subtext"` or `"chip"` |
| `animation` | string | `"none"` | `"none"`, `"pulse"`, `"glow"`, `"breathe"`, `"spin"`, `"shake"` |
| `hide_when_unavailable` | boolean | `false` | Hide badge when entity is `unavailable` or `unknown` |
| `hide_when_zero` | boolean | `false` | Hide badge when multi-entity count is `0` |
| `confirmation` | boolean / object | `false` | Require inline M3 second-tap confirmation |

---

## Recipes (Replacing Installed Badges)

### 1. Solid Filled Alert Pill (Replaces `mod-card` + `card_mod` Hacks)

```yaml
type: custom:passable-badge
entity: binary_sensor.my_home_storm_watch_active
label: Storm Watch
icon: mdi:weather-lightning-rainy
variant: filled
color: warn
animation: pulse
rules:
  - operator: "=="
    value: "off"
    hide: true
```

### 2. Multi-State Lock Badge with `browser_mod.popup` (Replaces Jinja / 3x Duplicated Badges)

```yaml
type: custom:passable-badge
entity: sensor.entry_door_lock_status
label: Entry Door Locks
variant: tinted
rules:
  - operator: "=="
    value: Jammed
    color: danger
    icon: mdi:lock-alert
    variant: filled
    animation: shake
  - operator: "=="
    value: Unlocked
    color: warn
    icon: mdi:lock-open-variant
  - operator: default
    color: good
    icon: mdi:lock
tap_action:
  action: fire-dom-event
  browser_mod:
    service: browser_mod.popup
    data:
      title: Entry Door Locks & Access
      content:
        type: custom:passable-lock-manager-card
```

### 3. Circular Gauge Ring & Value Thresholds (CPU Temperature)

```yaml
type: custom:passable-badge
entity: sensor.touchkio_ha_wall_panel_processor_temperature
label: CPU Temp
variant: tonal
indicator: ring
min: 30
max: 90
threshold_apply_to: text
thresholds:
  - value: 0
    color: good
  - value: 50
    color: warn
  - value: 70
    color: danger
  - value: 85
    color: danger
    variant: filled
    animation: pulse
```

### 4. Multi-Entity Open Doors/Windows Count

```yaml
type: custom:passable-badge
label: Open Doors
icon: mdi:door-open
color: warn
variant: tinted
hide_when_zero: true
entities:
  - binary_sensor.front_door_contact
  - binary_sensor.mudroom_door_contact
  - binary_sensor.garage_door_contact
aggregate: count_active
suffix: " open"
```

### 5. Quick Action Pill with Inline Confirmation (Replaces `mushroom-template-badge`)

```yaml
type: custom:passable-badge
entity: button.passable_climate_refresh_window_recommendation
label: Window Check
content: Refresh
icon: mdi:home-thermometer-outline
variant: tonal
color: primary
confirmation:
  text: Tap again to refresh
tap_action:
  action: perform-action
  perform_action: button.press
```

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
