<script lang="ts" setup>
  import _ from "lodash";
  import { computed, onMounted, ref, useTemplateRef, watch } from "vue";
  import { Bank, Num, tiGetDefaultComPropValue } from "../../../core";
  import { COM_TYPES } from "../../lib-com-types";
  import { makeBoxAspectStyle } from "../box3/_fea/use-box-aspect";
  import { useBoxPrefixSuffix } from "../box3/_fea/use-box-prefix-suffix";
  import type { BoxIconEmit, BoxIconHandler } from "../box3/_fea/types-box-icon";
  import { InputNumProps, InputNumValueType } from "./ti-input-num-types";
  //-----------------------------------------------------
  defineOptions({
    inheritAttrs: false,
  });
  //-----------------------------------------------------
  const emit = defineEmits<{
    (event: "change", payload: number | string | null): void;
  }>();
  //-----------------------------------------------------
  const props = withDefaults(defineProps<InputNumProps>(), {
    value: null,
    precision: 0,
    decimalPlaces: 0,
    partSep: ",",
    partWidth: 3,
    partTo: "left",
    align: "right",
    autoSelect: true,
    mode: "input",
    step: 1,
    stepPlacement: "right",
    sliderOrientation: "vertical",
    sliderHeight: 120,
  });
  //-----------------------------------------------------
  const $input = useTemplateRef<HTMLInputElement>("input");
  const _input_val = ref("");
  const _is_focused = ref(false);
  //-----------------------------------------------------
  const InputMode = computed(() => props.mode ?? "input");
  const ValueType = computed((): InputNumValueType => {
    let vt: InputNumValueType | "auto" =
      props.valueType ||
      tiGetDefaultComPropValue(COM_TYPES.InputNum, "ValueType", "auto");
    if ("auto" == vt) {
      if (!_.isNil(props.value) && _.isString(props.value)) {
        return "str";
      }
      return "num";
    }
    return vt;
  });
  const IsRightStep = computed(
    () =>
      InputMode.value === "spin" &&
      (props.stepPlacement ?? "right") !== "ends"
  );
  const IsEndsStep = computed(
    () => InputMode.value === "spin" && props.stepPlacement === "ends"
  );
  const IsVerticalSlider = computed(
    () => (props.sliderOrientation ?? "vertical") !== "horizontal"
  );
  const TopClass = computed(() => ({
    "is-readonly": !!props.readonly,
    "is-focused": _is_focused.value,
    "mode-input": InputMode.value === "input",
    "mode-spin": InputMode.value === "spin",
    "mode-slider": InputMode.value === "slider",
    "is-horizontal":
      InputMode.value === "slider" && !IsVerticalSlider.value,
    "is-vertical":
      InputMode.value === "slider" && IsVerticalSlider.value,
  }));
  const RootStyle = computed(() =>
    makeBoxAspectStyle(props, (align) => align || undefined)
  );
  const StepValue = computed(() => {
    const s = props.step;
    return typeof s === "number" && Number.isFinite(s) && s > 0 ? s : 1;
  });
  const SliderMin = computed(() => props.minValue ?? 0);
  const SliderMax = computed(() =>
    Math.max(SliderMin.value, props.maxValue ?? 100)
  );
  const SliderRangeStyle = computed(() => {
    if (!IsVerticalSlider.value) {
      return {};
    }
    const h = props.sliderHeight;
    return {
      height: typeof h === "number" ? `${h}px` : h || "120px",
    };
  });
  const SliderValue = computed(() => {
    const v = currentNumeric();
    return Math.min(SliderMax.value, Math.max(SliderMin.value, v));
  });
  const PrefixSuffix = computed(() =>
    useBoxPrefixSuffix<any>(props, {
      getBoxIcon: () => undefined,
      getBoxValue: () => props.value ?? _input_val.value,
      toOptionItem: (it: any) => ({ value: it?.value ?? it }),
      isReadonly: () => !!props.readonly,
      onInvoke: (hdl: BoxIconHandler<any>) => hdl({ value: _input_val.value }),
      onEmit: (clickEmit: BoxIconEmit) =>
        (emit as any)(clickEmit, _input_val.value),
      onClear: () => {
        if (props.readonly) {
          return;
        }
        _input_val.value = "";
        emit("change", null);
      },
      onCopy: () => {
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(_input_val.value).catch(() => {});
        }
      },
      onLoadOptions: () => {},
    })
  );
  const Prefix = computed(() => PrefixSuffix.value.getBoxPrefix());
  const Suffix = computed(() => PrefixSuffix.value.getBoxSuffix());
  //-----------------------------------------------------
  function formatInputValue(val?: any) {
    if (_.isUndefined(val)) {
      val = props.value;
    }
    if (_.isNil(val)) {
      _input_val.value = "";
      return;
    }
    if (_.isBoolean(val)) {
      _input_val.value = val ? "1" : "0";
      return;
    }
    let re = `${val}`;
    // 移除分隔符号
    if (props.partSep) {
      re = re.replaceAll(props.partSep, "");
    }
    // 格式化
    let { partWidth, partSep, partTo } = props;
    if (_.isNumber(partWidth) && partWidth > 0 && partSep) {
      re = Bank.toBankText(re, {
        width: partWidth,
        sep: partSep ?? " ",
        to: partTo,
        decimalPlaces: props.decimalPlaces,
      });
    }
    // 填充星号
    if (props.padStart) {
      let pad_char = props.padChar || "0";
      re = _.padStart(re, props.padStart, pad_char);
    }
    _input_val.value = re;
  }
  //-----------------------------------------------------
  function emitNumeric(v2: number, rawVal: number) {
    if ("num" == ValueType.value) {
      emit("change", v2);
    } else if (props.decimalPlaces > 0 && "fixed" == ValueType.value) {
      emit("change", rawVal.toFixed(props.decimalPlaces));
    } else {
      emit("change", `${v2}`);
    }
  }
  //-----------------------------------------------------
  function clampRange(v: number): number {
    let re = v;
    if (!_.isNil(props.maxValue) && re > props.maxValue) {
      re = props.maxValue;
    }
    if (!_.isNil(props.minValue) && re < props.minValue) {
      re = props.minValue;
    }
    return re;
  }
  //-----------------------------------------------------
  function currentNumeric(): number {
    const raw = props.partSep
      ? _input_val.value.replaceAll(props.partSep, "")
      : _input_val.value;
    const s = raw.trim();
    const n = Number(s);
    if (s && Number.isFinite(n)) {
      return n;
    }
    if (_.isNumber(props.value) && Number.isFinite(props.value)) {
      return props.value;
    }
    return SliderMin.value;
  }
  //-----------------------------------------------------
  function commitStepValue(next: number) {
    if (props.readonly || !Number.isFinite(next)) {
      return;
    }
    const before = currentNumeric();
    let v = clampRange(next);
    if (props.precision) {
      v = Num.round(v, props.precision);
    } else {
      const stepStr = `${StepValue.value}`;
      const decimals = stepStr.includes(".")
        ? stepStr.split(".")[1].length
        : 0;
      const factor = Math.pow(10, decimals);
      v = Math.round(v * factor) / factor;
    }
    formatInputValue(v);
    if (v === before) {
      return;
    }
    emitNumeric(v, v);
  }
  //-----------------------------------------------------
  function onChange(s: string) {
    let str = _.trim(s);
    if (!str) {
      emit("change", null);
      return;
    }
    if (props.partSep) {
      str = str.replaceAll(props.partSep, "");
    }
    let v = (str as any) * 1;
    let v2 = Num.round(v, props.precision ?? 1);
    if (!_.isNil(props.maxValue) && v2 > props.maxValue) {
      v2 = props.maxValue;
    }
    if (!_.isNil(props.minValue) && v2 < props.minValue) {
      v2 = props.minValue;
    }

    formatInputValue(v2);
    emitNumeric(v2, v);
  }
  //-----------------------------------------------------
  function onNativeInput(evt: Event) {
    const el = evt.target as HTMLInputElement | null;
    if (el) {
      _input_val.value = el.value;
    }
  }
  //-----------------------------------------------------
  function onNativeChange(evt: Event) {
    const el = evt.target as HTMLInputElement | null;
    if (!el) {
      return;
    }
    if (props.readonly) {
      formatInputValue();
      el.value = _input_val.value;
      return;
    }
    onChange(el.value);
  }
  //-----------------------------------------------------
  function onNativeFocus(evt: FocusEvent) {
    _is_focused.value = true;
    const el = evt.target as HTMLInputElement | null;
    if (el && props.autoSelect && !props.readonly) {
      el.select?.();
    }
  }
  //-----------------------------------------------------
  function onNativeBlur() {
    _is_focused.value = false;
  }
  //-----------------------------------------------------
  function applyStep(dir: 1 | -1) {
    if (props.readonly) {
      return;
    }
    const cur = currentNumeric();
    commitStepValue(cur + dir * StepValue.value);
  }
  //-----------------------------------------------------
  function onSliderInput(evt: Event) {
    const el = evt.target as HTMLInputElement | null;
    if (!el) {
      return;
    }
    commitStepValue(Number(el.value));
  }
  //-----------------------------------------------------
  function onRootKeydown(evt: KeyboardEvent) {
    if (props.readonly || InputMode.value === "input") {
      return;
    }
    if (evt.key === "ArrowUp") {
      evt.preventDefault();
      applyStep(1);
    } else if (evt.key === "ArrowDown") {
      evt.preventDefault();
      applyStep(-1);
    }
  }
  //-----------------------------------------------------
  function refreshDisplay() {
    formatInputValue();
    const el = $input.value;
    if (el && el.value !== _input_val.value) {
      el.value = _input_val.value;
    }
  }
  //-----------------------------------------------------
  watch(
    () => props.value,
    (newVal) => {
      formatInputValue(newVal);
    },
    { immediate: true, deep: true }
  );
  //-----------------------------------------------------
  onMounted(() => {
    if (props.autoFocus) {
      $input.value?.focus();
    }
  });
  //-----------------------------------------------------
  defineExpose({ refreshDisplay, applyStep });
  //-----------------------------------------------------
</script>
<template>
  <div
    class="ti-input-num"
    :class="[$attrs.class, props.className, TopClass]"
    :style="RootStyle"
    @keydown="onRootKeydown">
    <div class="part-main" :class="{ 'hide-border': props.hideBorder }">
      <button
        v-if="IsEndsStep"
        type="button"
        class="part-step-btn is-dec"
        title="Decrease"
        :disabled="!!props.readonly"
        @click.stop="applyStep(-1)">
        <i class="fas fa-minus" aria-hidden="true"></i>
      </button>
      <div
        v-if="Prefix.hasIcon.value"
        class="icon-part at-prefix"
        :class="Prefix.IconPartClass.value"
        v-html="Prefix.IconPartHtml.value"
        @click.left.stop="Prefix.onClick"></div>
      <input
        ref="input"
        class="part-input"
        type="text"
        inputmode="decimal"
        spellcheck="false"
        :style="props.inputStyle"
        :value="_input_val"
        :readonly="!!props.readonly"
        :placeholder="props.placeholder"
        @input="onNativeInput"
        @change="onNativeChange"
        @focus="onNativeFocus"
        @blur="onNativeBlur" />
      <div
        v-if="Suffix.hasIcon.value"
        class="icon-part at-suffix"
        :class="Suffix.IconPartClass.value"
        v-html="Suffix.IconPartHtml.value"
        @click.left.stop="Suffix.onClick"></div>
      <button
        v-if="IsEndsStep"
        type="button"
        class="part-step-btn is-inc"
        title="Increase"
        :disabled="!!props.readonly"
        @click.stop="applyStep(1)">
        <i class="fas fa-plus" aria-hidden="true"></i>
      </button>
      <div v-if="IsRightStep" class="part-spin">
        <button
          type="button"
          class="part-step is-up"
          title="Increase"
          :disabled="!!props.readonly"
          @click.stop="applyStep(1)">
          <i class="fas fa-caret-up" aria-hidden="true"></i>
        </button>
        <button
          type="button"
          class="part-step is-down"
          title="Decrease"
          :disabled="!!props.readonly"
          @click.stop="applyStep(-1)">
          <i class="fas fa-caret-down" aria-hidden="true"></i>
        </button>
      </div>
    </div>
    <div
      v-if="InputMode === 'slider'"
      class="part-slider-wrap"
      :class="{ 'is-horizontal': !IsVerticalSlider }">
      <input
        type="range"
        class="part-slider"
        :style="SliderRangeStyle"
        :min="SliderMin"
        :max="SliderMax"
        :step="StepValue"
        :value="SliderValue"
        :disabled="!!props.readonly"
        :aria-valuenow="SliderValue"
        :aria-valuemin="SliderMin"
        :aria-valuemax="SliderMax"
        @input.stop="onSliderInput" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
  @use "./ti-input-num.scss";
</style>
