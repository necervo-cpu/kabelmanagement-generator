import {
  getParamLabel,
  getPresetLabel,
  getUnitLabel,
  getVariantCopy,
  t,
  type Language,
} from '../core/i18n';
import {
  PARAM_FIELDS,
  QUICK_PRESETS,
  VARIANT_LIST,
  type SingleVariantKey,
  type VariantKey,
} from '../core/params';
import type { AppState } from '../state/store';

export interface ControlsCallbacks {
  onSelectVariant: (variant: VariantKey) => void;
  onChangeParam: (variant: SingleVariantKey, field: string, value: number) => void;
}

function clearElement(el: HTMLElement): void {
  while (el.firstChild) {
    el.removeChild(el.firstChild);
  }
}

export function renderPresetsBar(
  container: HTMLElement,
  lang: Language,
  onApplyPreset: (presetId: string) => void,
): void {
  clearElement(container);
  for (const preset of QUICK_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-chip';
    btn.addEventListener('click', () => onApplyPreset(preset.id));

    const icon = document.createElement('span');
    icon.className = 'material-symbols-rounded';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = preset.icon;

    const label = document.createElement('span');
    label.textContent = getPresetLabel(lang, preset.id, preset.label);

    btn.append(icon, label);
    container.appendChild(btn);
  }
}

export function renderVariantList(
  container: HTMLElement,
  activeVariant: VariantKey,
  lang: Language,
  onSelect: (variant: VariantKey) => void,
  compact = false,
): void {
  clearElement(container);
  for (const meta of VARIANT_LIST) {
    const copy = getVariantCopy(lang, meta.key);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `variant-item${compact ? ' is-compact' : ''}${meta.key === activeVariant ? ' is-active' : ''}`;
    btn.setAttribute('aria-pressed', meta.key === activeVariant ? 'true' : 'false');
    if (compact) {
      btn.title = `${copy.title} – ${copy.description}`;
      btn.setAttribute('aria-label', `${copy.title}: ${copy.description}`);
    }

    const icon = document.createElement('span');
    icon.className = 'material-symbols-rounded';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = meta.icon;

    const textWrap = document.createElement('span');
    textWrap.className = 'variant-item-text';

    const title = document.createElement('span');
    title.className = 'variant-item-title';
    title.textContent = compact ? copy.shortTitle : copy.title;
    textWrap.appendChild(title);

    if (!compact) {
      const desc = document.createElement('span');
      desc.className = 'variant-item-desc';
      desc.textContent = copy.description;
      textWrap.appendChild(desc);
    }

    btn.append(icon, textWrap);
    btn.addEventListener('click', () => onSelect(meta.key));
    container.appendChild(btn);
  }
}

export function renderParamsPanel(
  container: HTMLElement,
  state: AppState,
  onChangeParam: ControlsCallbacks['onChangeParam'],
): void {
  clearElement(container);
  const lang = state.language;

  const variantsToShow: SingleVariantKey[] = [state.activeVariant];

  for (const variantKey of variantsToShow) {
    const copy = getVariantCopy(lang, variantKey);
    const group = document.createElement('div');
    group.className = 'param-group';

    const heading = document.createElement('h3');
    heading.className = 'param-group-title';
    heading.textContent = copy.title;
    group.appendChild(heading);

    const currentValues = state.params[variantKey] as unknown as Record<string, number>;
    for (const field of PARAM_FIELDS[variantKey]) {
      const fieldLabel = getParamLabel(lang, variantKey, field.key);
      if (field.kind === 'toggle') {
        const row = document.createElement('div');
        row.className = 'param-toggle-row';

        const label = document.createElement('span');
        label.className = 'param-label';
        label.textContent = fieldLabel;

        const isChecked = (currentValues[field.key] ?? 0) >= 1;
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = `switch-btn${isChecked ? ' is-on' : ''}`;
        toggleBtn.setAttribute('role', 'switch');
        toggleBtn.setAttribute('aria-checked', isChecked ? 'true' : 'false');
        toggleBtn.setAttribute('aria-label', fieldLabel);

        const knob = document.createElement('span');
        knob.className = 'switch-knob';
        toggleBtn.appendChild(knob);

        toggleBtn.addEventListener('click', () => {
          const next = toggleBtn.getAttribute('aria-checked') === 'true' ? 0 : 1;
          toggleBtn.classList.toggle('is-on', next === 1);
          toggleBtn.setAttribute('aria-checked', next === 1 ? 'true' : 'false');
          onChangeParam(variantKey, field.key, next);
        });

        row.append(label, toggleBtn);
        group.appendChild(row);
        continue;
      }

      const row = document.createElement('div');
      row.className = 'param-row';

      const header = document.createElement('div');
      header.className = 'param-header';

      const label = document.createElement('label');
      label.className = 'param-label';
      const inputId = `${container.id}-${variantKey}-${field.key}`;
      label.htmlFor = inputId;
      label.textContent = fieldLabel;

      const unitText = getUnitLabel(lang, field.unit);
      const inputWrap = document.createElement('div');
      inputWrap.className = 'param-input-wrap';

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.id = inputId;
      numInput.className = 'param-number';
      numInput.min = String(field.min);
      numInput.max = String(field.max);
      numInput.step = String(field.step);
      numInput.value = String(currentValues[field.key]);

      const unit = document.createElement('span');
      unit.className = 'param-unit';
      unit.textContent = unitText;

      inputWrap.append(numInput, unit);
      header.append(label, inputWrap);

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.className = 'param-slider';
      slider.min = String(field.min);
      slider.max = String(field.max);
      slider.step = String(field.step);
      slider.value = String(currentValues[field.key]);
      slider.setAttribute('aria-label', `${fieldLabel} (${unitText})`);

      slider.addEventListener('input', () => {
        const val = Number(slider.value);
        numInput.value = String(val);
        onChangeParam(variantKey, field.key, val);
      });

      numInput.addEventListener('change', () => {
        const val = Number(numInput.value);
        if (Number.isFinite(val)) {
          onChangeParam(variantKey, field.key, val);
        } else {
          numInput.value = slider.value;
        }
      });

      row.append(header, slider);
      group.appendChild(row);
    }

    container.appendChild(group);
  }
}

export function renderDimensionsBadge(
  el: HTMLElement,
  dims: { sizeX: number; sizeY: number; sizeZ: number },
  lang: Language,
): void {
  el.className = 'fit-badge';
  el.textContent = `${t(lang, 'dimensionsPrefix')}: ${dims.sizeX.toFixed(1)} × ${dims.sizeZ.toFixed(1)} × ${dims.sizeY.toFixed(1)} mm`;
}
