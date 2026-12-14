# Changelog

## v1.1.1

- Fixed `rules` evaluation on multi-entity aggregated badges (`entities` + `aggregate` without a single `entity`): `evaluateMultiEntities()` now runs before `evaluateRules()` and rules without a target `entity`/`attribute` fall back to `multiResult.numericValue` (matching `thresholds` and `indicator` behavior)

## v1.1.0

- Added explicit `background_color` and `text_color` customization options (supporting semantic names, hex/RGB/CSS variables, and Jinja2 templates)
- Added numeric **Value Thresholds** (`thresholds`, `threshold_apply_to`, `threshold_entity`, `threshold_attribute`) to dynamically change badge, text, or background colors based on numeric sensor values (e.g., CPU temperature)
- Upgraded Visual UI Editor with native color swatches, dedicated **Value Thresholds** section with a one-click **CPU Temp Preset**, and `background_color` / `text_color` / `variant` / `animation` / `between` min-max controls inside Rules

## v1.0.0

- Initial release of **Passable Badge** (`custom:passable-badge`)
- Material 3 Expressive design system aligned with `passable-room-card` and Nerwyn Material You v5 tokens
- 6 visual variants (`tonal`, `filled`, `tinted`, `outlined`, `elevated`, `glass`), 3 shapes (`pill`, `rounded`, `squircle`), 3 sizes (`compact`, `default`, `large`), and 3 layouts (`horizontal`, `stacked`, `icon_only`)
- No-code State & Threshold Rules engine (`==`, `!=`, `>`, `>=`, `<`, `<=`, `between`, `contains`, `regex`, `unavailable`, `default`) with cross-entity and attribute support
- Circular gauge ring (`ring`), bottom progress bar (`bar`), and status dot (`dot`) indicators with threshold `segments`
- Multi-entity aggregation (`count_active`, `count_inactive`, `sum`, `avg`, `min`, `max`) with `hide_when_zero`
- Live Jinja2 template subscriptions (`render_template`) for `label`, `name`, `content`, `secondary_text`, `icon`, and `color`
- Full action support (`more-info`, `toggle`, `perform-action`, `navigate`, `url`, `assist`, `fire-dom-event` / `browser_mod.popup`) with inline M3 confirmation
- Full Lovelace Visual UI Editor (`passable-badge-editor`) and `window.customBadges` registration
