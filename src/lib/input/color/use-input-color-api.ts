import _ from "lodash";
import { computed, reactive, ref } from "vue";
import * as I18n from "../../../core/text/ti-i18n";
import { useDocking } from "../../_features/use-docking";
import type { InputBoxApi } from "../box3/ti-input-box3-types";
import type {
  InputColorEmitter,
  InputColorProps,
  InputColorResolvedType,
  InputColorValue,
} from "./ti-input-color-types";
import {
  colorToCss,
  formatColorValue,
  hexContrastPair,
  hsvToHex,
  hsvToRgb,
  parseColorInput,
  resolveValueType,
  rgbToHsv,
  roundAlpha,
  type NormalizedColor,
} from "./support";

export type InputColorApiSetup = {
  emit: InputColorEmitter;
  getInputBox: () => InputBoxApi | null | undefined;
};

const DEFAULT_COLOR: NormalizedColor = { r: 0, g: 0, b: 0, a: 1 };

function normalizeColor(color: NormalizedColor): NormalizedColor {
  return {
    r: Math.min(255, Math.max(0, Math.round(color.r))),
    g: Math.min(255, Math.max(0, Math.round(color.g))),
    b: Math.min(255, Math.max(0, Math.round(color.b))),
    a: Math.min(1, Math.max(0, color.a)),
  };
}

function formatDisplayText(
  color: NormalizedColor,
  type: InputColorResolvedType
): string {
  const v = formatColorValue(color, type);
  return Array.isArray(v) ? JSON.stringify(v) : String(v);
}

export function useInputColorApi(
  props: InputColorProps,
  setup: InputColorApiSetup
) {
  const { emit, getInputBox } = setup;
  const dock = useDocking({
    getElement: () => getInputBox()?.getTopElement(),
  });

  //-----------------------------------------------------
  // 数据模型
  //-----------------------------------------------------
  const _color = ref<NormalizedColor>({ ...DEFAULT_COLOR });
  const _is_empty = ref<boolean>(true);
  const _auto_type = ref<InputColorResolvedType>("hex6");
  const _input_text = ref<string>("");
  const _show_panel = ref<boolean>(false);
  const _hue = ref<number>(0);
  const _hover_hex = ref<string | null>(null);
  const _hover_sv = ref<{ s: number; v: number } | null>(null);
  const _last_emitted = ref<{ has: boolean; value: InputColorValue | null }>({
    has: false,
    value: null,
  });

  //-----------------------------------------------------
  // 计算属性
  //-----------------------------------------------------
  const EffectiveType = computed<InputColorResolvedType>(() =>
    resolveValueType(
      undefined,
      props.valueType ?? "auto",
      _auto_type.value
    )
  );
  const Color = computed<NormalizedColor>(() => _color.value);
  const InputText = computed<string>(() => _input_text.value);
  const PanelVisible = computed<boolean>(() => _show_panel.value);
  const IsPureAlpha = computed<boolean>(() => EffectiveType.value === "alpha");
  const CanPickColor = computed<boolean>(
    () => !props.readonly && !IsPureAlpha.value
  );
  const CanEditAlpha = computed<boolean>(() => {
    if (props.readonly) {
      return false;
    }
    const vt = EffectiveType.value;
    return vt === "alpha" || vt === "rgba" || vt === "rgba-tuple";
  });
  const CanClear = computed<boolean>(
    () => !props.readonly && (props.clearable ?? true)
  );
  const AlphaPercent = computed<number>(() =>
    Math.round(Math.min(1, Math.max(0, _color.value.a)) * 100)
  );
  const HexText = computed<string>(
    () => (formatColorValue(_color.value, "hex6") as string).slice(1)
  );
  const PreviewCss = computed<string>(() =>
    _is_empty.value ? "rgba(0,0,0,0)" : colorToCss(_color.value)
  );
  const TopClass = computed(() => ({
    "is-readonly": !!props.readonly,
    "is-open": _show_panel.value,
  }));
  const PopupStyle = computed(() =>
    _show_panel.value ? dock.genDockingStyle() : {}
  );
  const Hue = computed<number>(() => _hue.value);
  const HueThumbStyle = computed(() => ({
    left: `${Math.min(100, Math.max(0, (_hue.value / 360) * 100))}%`,
    backgroundColor: hsvToHex(_hue.value, 1, 1),
  }));
  const BoardColor = computed<string>(() =>
    `hsl(${_hue.value}, 100%, 50%)`
  );
  const BoardCursorStyle = computed(() => {
    const cur = _hover_sv.value;
    let s: number;
    let v: number;
    if (cur) {
      s = cur.s;
      v = cur.v;
    } else {
      const hsv = rgbToHsv(_color.value);
      s = hsv.s;
      v = hsv.v;
    }
    return {
      left: `${s * 100}%`,
      top: `${(1 - v) * 100}%`,
      backgroundColor: hsvToHex(_hue.value, s, v),
    };
  });
  const FooterHexText = computed<string>(
    () =>
      _hover_hex.value ||
      (formatColorValue(_color.value, "hex6") as string)
  );
  const FooterHexStyle = computed<Record<string, string>>(
    () => hexContrastPair(FooterHexText.value) || {}
  );
  const ClearText = computed(() =>
    I18n.text("i18n:ti-input-color-clear-color", "Clear color")
  );
  const LabelR = computed(() =>
    I18n.text("i18n:ti-input-color-label-r", "R")
  );
  const LabelG = computed(() =>
    I18n.text("i18n:ti-input-color-label-g", "G")
  );
  const LabelB = computed(() =>
    I18n.text("i18n:ti-input-color-label-b", "B")
  );
  const LabelAlpha = computed(() =>
    I18n.text("i18n:ti-input-color-label-alpha", "Alpha")
  );

  //-----------------------------------------------------
  // 事件响应
  //-----------------------------------------------------
  function togglePanel() {
    if (props.readonly) {
      _show_panel.value = false;
      return;
    }
    _show_panel.value = !_show_panel.value;
    if (!_show_panel.value) {
      clearBoardHover();
    }
  }

  //-----------------------------------------------------
  function closePanel() {
    _show_panel.value = false;
    clearBoardHover();
  }

  //-----------------------------------------------------
  function selectHueRatio(ratio: number) {
    if (!CanPickColor.value || !Number.isFinite(ratio)) {
      return;
    }
    const r = Math.min(0.999999, Math.max(0, ratio));
    const h = r * 360;
    _hue.value = h;
    const hsv = rgbToHsv(_color.value);
    const s = hsv.s > 0 ? hsv.s : 1;
    const v = hsv.v > 0 ? hsv.v : 1;
    notifyOutput({ ...hsvToRgb(h, s, v), a: _color.value.a });
  }

  //-----------------------------------------------------
  function updateBoardPoint(ratioX: number, ratioY: number, commit: boolean) {
    if (!Number.isFinite(ratioX) || !Number.isFinite(ratioY)) {
      return;
    }
    const s = Math.min(1, Math.max(0, ratioX));
    const v = Math.min(1, Math.max(0, 1 - ratioY));
    _hover_sv.value = { s, v };
    _hover_hex.value = hsvToHex(_hue.value, s, v);
    if (commit && CanPickColor.value) {
      notifyOutput({ ...hsvToRgb(_hue.value, s, v), a: _color.value.a });
    }
  }

  //-----------------------------------------------------
  function clearBoardHover() {
    _hover_hex.value = null;
    _hover_sv.value = null;
  }

  //-----------------------------------------------------
  function commitChannel(
    channel: "r" | "g" | "b",
    raw: string
  ): boolean {
    if (!CanPickColor.value) {
      return false;
    }
    const s = raw.trim();
    if (!/^\d+$/.test(s)) {
      return false;
    }
    const v = Number(s);
    if (v < 0 || v > 255) {
      return false;
    }
    notifyOutput({ ..._color.value, [channel]: v });
    const hsv = rgbToHsv(_color.value);
    if (hsv.s > 0) {
      _hue.value = hsv.h;
    }
    return true;
  }

  //-----------------------------------------------------
  function commitAlpha(raw: string): boolean {
    if (!CanEditAlpha.value) {
      return false;
    }
    const s = raw.trim();
    if (!/^\d+$/.test(s)) {
      return false;
    }
    const v = Number(s);
    if (v < 0 || v > 100) {
      return false;
    }
    notifyOutput({ ..._color.value, a: roundAlpha(v / 100) });
    return true;
  }

  //-----------------------------------------------------
  function commitHex(raw: string): boolean {
    if (!CanPickColor.value) {
      return false;
    }
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw.trim());
    if (!m) {
      return false;
    }
    const parsed = parseColorInput(`#${m[1]}`);
    if (!parsed) {
      return false;
    }
    const nextAuto: InputColorResolvedType =
      m[1].length === 3 ? "hex3" : "hex6";
    notifyOutput(
      { ...parsed, a: _color.value.a },
      nextAuto
    );
    const hsv = rgbToHsv(parsed);
    if (hsv.s > 0) {
      _hue.value = hsv.h;
    }
    return true;
  }

  //-----------------------------------------------------
  function commitText(raw: string): boolean {
    if (props.readonly || props.canInput === false) {
      restoreInputText();
      return false;
    }
    const parsed = parseColorInput(raw);
    if (!parsed) {
      _input_text.value = _is_empty.value
        ? ""
        : formatDisplayText(_color.value, EffectiveType.value);
      restoreInputText();
      return false;
    }
    const nextType = resolveValueType(
      raw,
      props.valueType ?? "auto",
      _auto_type.value
    );
    notifyOutput(parsed, nextType);
    const hsv = rgbToHsv(parsed);
    if (hsv.s > 0) {
      _hue.value = hsv.h;
    }
    restoreInputText();
    return true;
  }

  //-----------------------------------------------------
  function clearColor() {
    if (!CanClear.value) {
      return;
    }
    _is_empty.value = true;
    _input_text.value = "";
    if (!props.valueType || props.valueType === "auto") {
      _auto_type.value = "hex6";
    }
    _show_panel.value = false;
    clearBoardHover();
    _last_emitted.value = { has: true, value: null };
    emit("change", null);
  }

  //-----------------------------------------------------
  // 数据改动
  //-----------------------------------------------------
  function syncFromProps() {
    const raw = props.value;
    const vt = props.valueType ?? "auto";

    // 本组件刚发出的值回写：内部颜色已是最新，避免 alpha 标量把 RGB 重置为 0
    if (
      _last_emitted.value.has &&
      _.isEqual(raw, _last_emitted.value.value)
    ) {
      if (raw === null || raw === undefined || raw === "") {
        _is_empty.value = true;
        _input_text.value = "";
      } else {
        _input_text.value = formatDisplayText(
          _color.value,
          EffectiveType.value
        );
      }
      return;
    }
    _last_emitted.value = { has: false, value: null };

    if (
      raw === null ||
      raw === undefined ||
      (typeof raw === "string" && raw.trim() === "")
    ) {
      _is_empty.value = true;
      _input_text.value = "";
      if (vt === "auto") {
        _auto_type.value = "hex6";
      }
      return;
    }

    const parsed = parseColorInput(raw, vt);
    if (!parsed) {
      _is_empty.value = true;
      _input_text.value = "";
      return;
    }
    const nextType = resolveValueType(raw, vt, _auto_type.value);
    _color.value = parsed;
    const hsv = rgbToHsv(parsed);
    if (hsv.s > 0) {
      _hue.value = hsv.h;
    }
    _is_empty.value = false;
    _auto_type.value = nextType;
    _input_text.value = formatDisplayText(parsed, nextType);
  }

  //-----------------------------------------------------
  function restoreInputText() {
    const el = getInputBox()?.getInputElement();
    if (el) {
      el.value = _input_text.value;
    }
  }

  //-----------------------------------------------------
  function notifyOutput(
    nextColor: NormalizedColor,
    nextAutoType?: InputColorResolvedType
  ) {
    const prevType = EffectiveType.value;
    const prevVal = _is_empty.value
      ? null
      : formatColorValue(_color.value, prevType);
    _color.value = normalizeColor(nextColor);
    _is_empty.value = false;
    if (nextAutoType) {
      _auto_type.value = nextAutoType;
    }
    const outVal = formatColorValue(_color.value, EffectiveType.value);
    _input_text.value = formatDisplayText(_color.value, EffectiveType.value);
    // 与内部改动前的值比较：非受控场景下用户改回原 props.value 仍属于真实变更
    if (
      prevVal !== null &&
      EffectiveType.value === prevType &&
      _.isEqual(prevVal, outVal)
    ) {
      return;
    }
    if (
      _last_emitted.value.has &&
      _.isEqual(_last_emitted.value.value, outVal)
    ) {
      return;
    }
    _last_emitted.value = { has: true, value: outVal };
    emit("change", outVal);
  }

  //-----------------------------------------------------
  // 暴露接口
  //-----------------------------------------------------
  return reactive({
    // 计算属性
    Color,
    InputText,
    PanelVisible,
    IsPureAlpha,
    CanPickColor,
    CanEditAlpha,
    CanClear,
    AlphaPercent,
    HexText,
    PreviewCss,
    TopClass,
    PopupStyle,
    Hue,
    HueThumbStyle,
    BoardColor,
    BoardCursorStyle,
    FooterHexText,
    FooterHexStyle,
    EffectiveType,
    ClearText,
    LabelR,
    LabelG,
    LabelB,
    LabelAlpha,
    // 事件响应
    togglePanel,
    closePanel,
    selectHueRatio,
    updateBoardPoint,
    clearBoardHover,
    commitChannel,
    commitAlpha,
    commitHex,
    commitText,
    clearColor,
    // 数据改动
    syncFromProps,
  });
}
