<script lang="ts" setup>
  import { computed, onBeforeUnmount, useTemplateRef, watch } from "vue";
  import TiInputBox3 from "../box3/TiInputBox3.vue";
  import type { InputBoxApi } from "../box3/ti-input-box3-types";
  import {
    COLOR_SWATCH_MATRIX,
    PURE_COLOR_SWATCHES,
  } from "./support";
  import { useInputColorApi } from "./use-input-color-api";
  import type { InputColorEmitter, InputColorProps } from "./ti-input-color-types";
  //-----------------------------------------------------
  const emit = defineEmits<InputColorEmitter>();
  const props = withDefaults(defineProps<InputColorProps>(), {
    value: null,
    valueType: "auto",
    canInput: true,
    readonly: false,
    clearable: true,
    placeholder: "",
    suffixIcon: "fas-palette",
  });
  //-----------------------------------------------------
  const $input = useTemplateRef<InputBoxApi>("input");
  const api = useInputColorApi(props, {
    emit,
    getInputBox: () => $input.value,
  });
  //-----------------------------------------------------
  const RootStyle = computed(() => ({
    ...(props.width ? { width: props.width } : {}),
    ...(props.style || {}),
  }));
  //-----------------------------------------------------
  function onDocKeydown(evt: KeyboardEvent) {
    if (evt.key === "Escape") {
      api.closePanel();
    }
  }
  //-----------------------------------------------------
  function onInputChange(val: any) {
    api.commitText(val === null || val === undefined ? "" : String(val));
  }
  //-----------------------------------------------------
  function onChannelEvent(channel: "r" | "g" | "b", evt: Event) {
    const el = evt.target as HTMLInputElement | null;
    if (!el) {
      return;
    }
    if (!api.commitChannel(channel, el.value)) {
      el.value = String(api.Color[channel]);
    }
  }
  //-----------------------------------------------------
  function onAlphaEvent(evt: Event) {
    const el = evt.target as HTMLInputElement | null;
    if (!el) {
      return;
    }
    if (!api.commitAlpha(el.value)) {
      el.value = String(api.AlphaPercent);
    }
  }
  //-----------------------------------------------------
  function onHexEvent(evt: Event) {
    const el = evt.target as HTMLInputElement | null;
    if (!el) {
      return;
    }
    if (!api.commitHex(el.value)) {
      el.value = api.HexText;
    }
  }
  //-----------------------------------------------------
  function isSwatchSelected(hex: string): boolean {
    return hex.slice(1).toUpperCase() === api.HexText;
  }
  //-----------------------------------------------------
  watch(
    () => [props.value, props.valueType],
    () => api.syncFromProps(),
    { immediate: true, deep: true }
  );
  //-----------------------------------------------------
  watch(
    () => props.readonly,
    (ro) => {
      if (ro) {
        api.closePanel();
      }
    }
  );
  //-----------------------------------------------------
  watch(
    () => api.PanelVisible,
    (visible) => {
    if (visible) {
      document.addEventListener("keydown", onDocKeydown);
      } else {
        document.removeEventListener("keydown", onDocKeydown);
      }
    }
  );
  //-----------------------------------------------------
  onBeforeUnmount(() => {
    document.removeEventListener("keydown", onDocKeydown);
  });
  //-----------------------------------------------------
</script>

<template>
  <div
    class="ti-input-color"
    :class="[props.className, api.TopClass]"
    :style="RootStyle">
    <TiInputBox3
      ref="input"
      :value="api.InputText"
      :width="props.width"
      :placeholder="props.placeholder"
      :readonly="props.readonly"
      :can-input="props.canInput"
      :suffix-icon="props.suffixIcon"
      suffix-icon-for="click"
      :trimed="false"
      :auto-select="false"
      @change="onInputChange"
      @click:suffix-icon="api.togglePanel">
      <template #head>
        <!-- 色块预览：底层主题棋盘格 + 上层 rgba 叠加层 -->
        <span class="part-preview" aria-hidden="true">
          <span
            class="part-preview-color"
            :style="{ backgroundColor: api.PreviewCss }"></span>
        </span>
      </template>
      <template #tail>
        <template v-if="api.PanelVisible">
          <div
            class="ti-input-color-popmask"
            @click.left.stop="api.closePanel()"></div>
          <div
            class="ti-input-color-popup"
            :style="api.PopupStyle"
            @click.stop>
            <div class="ti-input-color-panel">
              <div class="part-body">
                <!-- 左侧：纯色条、明暗色板矩阵、清除按钮 -->
                <div class="part-left">
                  <div class="part-hues">
                    <button
                      v-for="hex in PURE_COLOR_SWATCHES"
                      :key="hex"
                      type="button"
                      class="part-swatch is-hue"
                      :class="{ 'is-selected': isSwatchSelected(hex) }"
                      :style="{ backgroundColor: hex }"
                      :data-color="hex"
                      :disabled="!api.CanPickColor"
                      @click="api.selectSwatch(hex)"></button>
                  </div>
                  <div class="part-matrix">
                    <div
                      v-for="(row, ri) in COLOR_SWATCH_MATRIX"
                      :key="ri"
                      class="part-matrix-row">
                      <button
                        v-for="hex in row"
                        :key="hex"
                        type="button"
                        class="part-swatch"
                        :class="{ 'is-selected': isSwatchSelected(hex) }"
                        :style="{ backgroundColor: hex }"
                        :data-color="hex"
                        :disabled="!api.CanPickColor"
                        @click="api.selectSwatch(hex)"></button>
                    </div>
                  </div>
                  <button
                    type="button"
                    class="part-clear"
                    :disabled="!api.CanClear"
                    @click="api.clearColor()">
                    {{ api.ClearText }}
                  </button>
                </div>
                <!-- 右侧：R/G/B、透明度与 Hex 输入 -->
                <div class="part-right">
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelR }}</span>
                    <input
                      class="part-num part-r"
                      type="number"
                      min="0"
                      max="255"
                      step="1"
                      :value="api.Color.r"
                      :disabled="!api.CanPickColor"
                      @change="onChannelEvent('r', $event)"
                      @keydown.enter.prevent="onChannelEvent('r', $event)" />
                  </label>
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelG }}</span>
                    <input
                      class="part-num part-g"
                      type="number"
                      min="0"
                      max="255"
                      step="1"
                      :value="api.Color.g"
                      :disabled="!api.CanPickColor"
                      @change="onChannelEvent('g', $event)"
                      @keydown.enter.prevent="onChannelEvent('g', $event)" />
                  </label>
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelB }}</span>
                    <input
                      class="part-num part-b"
                      type="number"
                      min="0"
                      max="255"
                      step="1"
                      :value="api.Color.b"
                      :disabled="!api.CanPickColor"
                      @change="onChannelEvent('b', $event)"
                      @keydown.enter.prevent="onChannelEvent('b', $event)" />
                  </label>
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelAlpha }}</span>
                    <input
                      class="part-alpha"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      :value="api.AlphaPercent"
                      :disabled="!api.CanEditAlpha"
                      @change="onAlphaEvent"
                      @keydown.enter.prevent="onAlphaEvent" />
                  </label>
                  <div
                    class="part-hex-wrap"
                    :class="{ 'is-disabled': !api.CanPickColor }">
                    <span class="part-hex-prefix">#</span>
                    <input
                      class="part-hex"
                      type="text"
                      :value="api.HexText"
                      :disabled="!api.CanPickColor"
                      spellcheck="false"
                      @change="onHexEvent"
                      @keydown.enter.prevent="onHexEvent" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
      </template>
    </TiInputBox3>
  </div>
</template>

<style lang="scss" scoped>
  @use "./ti-input-color.scss";
</style>
