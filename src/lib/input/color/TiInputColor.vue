<script lang="ts" setup>
  import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
  import TiInputBox3 from "../box3/TiInputBox3.vue";
  import type { InputBoxApi } from "../box3/ti-input-box3-types";
  import TiInputNum from "../num/TiInputNum.vue";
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
  type NumInputExpose = { refreshDisplay?: () => void };
  const $input = useTemplateRef<InputBoxApi>("input");
  const $board = useTemplateRef<HTMLElement>("board");
  const $hueBar = useTemplateRef<HTMLElement>("hueBar");
  const $rNum = useTemplateRef<NumInputExpose>("rNum");
  const $gNum = useTemplateRef<NumInputExpose>("gNum");
  const $bNum = useTemplateRef<NumInputExpose>("bNum");
  const $aNum = useTemplateRef<NumInputExpose>("aNum");
  const _preview_size = ref<number>(32);
  let _preview_ro: ResizeObserver | null = null;
  //-----------------------------------------------------
  const api = useInputColorApi(props, {
    emit,
    getInputBox: () => $input.value,
  });
  //-----------------------------------------------------
  const RootStyle = computed(() => ({
    ...(props.width ? { width: props.width } : {}),
    ...(props.style || {}),
  }));
  const PreviewStyle = computed(() => ({
    width: `${_preview_size.value}px`,
  }));
  //-----------------------------------------------------
  let _dragging_hue = false;
  let _dragging_board = false;
  //-----------------------------------------------------
  function onDocKeydown(evt: KeyboardEvent) {
    if (evt.key === "Escape") {
      api.closePanel();
      endWindowDrag();
    }
  }
  //-----------------------------------------------------
  function onInputChange(val: any) {
    api.commitText(val === null || val === undefined ? "" : String(val));
  }
  //-----------------------------------------------------
  function refreshChannelInput(channel: "r" | "g" | "b" | "a") {
    const refs: Record<string, NumInputExpose | null> = {
      r: $rNum.value,
      g: $gNum.value,
      b: $bNum.value,
      a: $aNum.value,
    };
    refs[channel]?.refreshDisplay?.();
  }
  //-----------------------------------------------------
  function onChannelNumChange(
    channel: "r" | "g" | "b",
    val: number | string | null
  ) {
    if (val === null || val === "") {
      refreshChannelInput(channel);
      return;
    }
    const n = Number(val);
    if (!Number.isFinite(n)) {
      refreshChannelInput(channel);
      return;
    }
    if (!api.commitChannel(channel, String(Math.round(n)))) {
      refreshChannelInput(channel);
    }
  }
  //-----------------------------------------------------
  function onAlphaNumChange(val: number | string | null) {
    if (val === null || val === "") {
      refreshChannelInput("a");
      return;
    }
    const n = Number(val);
    if (!Number.isFinite(n)) {
      refreshChannelInput("a");
      return;
    }
    if (!api.commitAlpha(String(Math.round(n)))) {
      refreshChannelInput("a");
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
  function hueRatioFromEvent(evt: MouseEvent): number | null {
    const el = $hueBar.value;
    if (!el) {
      return null;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) {
      return null;
    }
    return (evt.clientX - rect.left) / rect.width;
  }
  //-----------------------------------------------------
  function boardPointFromEvent(evt: MouseEvent): { x: number; y: number } | null {
    const el = $board.value;
    if (!el) {
      return null;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return null;
    }
    return {
      x: (evt.clientX - rect.left) / rect.width,
      y: (evt.clientY - rect.top) / rect.height,
    };
  }
  //-----------------------------------------------------
  function endWindowDrag() {
    _dragging_hue = false;
    _dragging_board = false;
    window.removeEventListener("pointermove", onWindowPointerMove);
    window.removeEventListener("pointerup", onWindowPointerUp);
  }
  //-----------------------------------------------------
  function onWindowPointerMove(evt: PointerEvent) {
    if (_dragging_hue) {
      const ratio = hueRatioFromEvent(evt);
      if (ratio !== null) {
        api.selectHueRatio(ratio);
      }
    } else if (_dragging_board) {
      const p = boardPointFromEvent(evt);
      if (p) {
        api.updateBoardPoint(p.x, p.y, true);
      }
    }
  }
  //-----------------------------------------------------
  function onWindowPointerUp() {
    endWindowDrag();
  }
  //-----------------------------------------------------
  function startWindowDrag() {
    window.removeEventListener("pointermove", onWindowPointerMove);
    window.removeEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
  }
  //-----------------------------------------------------
  function onHuePointerDown(evt: PointerEvent) {
    if (!api.CanPickColor || evt.button !== 0) {
      return;
    }
    evt.preventDefault();
    _dragging_hue = true;
    const ratio = hueRatioFromEvent(evt);
    if (ratio !== null) {
      api.selectHueRatio(ratio);
    }
    startWindowDrag();
  }
  //-----------------------------------------------------
  function onBoardPointerDown(evt: PointerEvent) {
    if (!api.CanPickColor || evt.button !== 0) {
      return;
    }
    evt.preventDefault();
    _dragging_board = true;
    const p = boardPointFromEvent(evt);
    if (p) {
      api.updateBoardPoint(p.x, p.y, true);
    }
    startWindowDrag();
  }
  //-----------------------------------------------------
  function onBoardPointerMove(evt: PointerEvent) {
    if (_dragging_board || !api.CanPickColor) {
      return;
    }
    const p = boardPointFromEvent(evt);
    if (p) {
      api.updateBoardPoint(p.x, p.y, false);
    }
  }
  //-----------------------------------------------------
  function onBoardPointerLeave() {
    if (!_dragging_board) {
      api.clearBoardHover();
    }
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
        endWindowDrag();
        document.removeEventListener("keydown", onDocKeydown);
      }
    }
  );
  //-----------------------------------------------------
  onMounted(() => {
    const mainBody = $input
      .value?.getTopElement()
      ?.querySelector(".main-body") as HTMLElement | null | undefined;
    if (!mainBody) {
      return;
    }
    const syncSize = () => {
      const h = mainBody.getBoundingClientRect().height;
      if (h > 0) {
        _preview_size.value = h;
      }
    };
    syncSize();
    if (typeof ResizeObserver !== "undefined") {
      _preview_ro = new ResizeObserver(syncSize);
      _preview_ro.observe(mainBody);
    }
  });
  //-----------------------------------------------------
  onBeforeUnmount(() => {
    _preview_ro?.disconnect();
    _preview_ro = null;
    endWindowDrag();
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
      class-name="fixed-font"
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
        <!-- 色块预览：与输入区域等高，底层棋盘格 + 上层 rgba 叠加层 -->
        <span class="part-preview" :style="PreviewStyle" aria-hidden="true">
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
                <!-- 左侧：顶部色相条、二维饱和度/明度色板、清除与悬停 HEX6 -->
                <div class="part-left">
                  <div
                    class="part-hue-bar"
                    ref="hueBar"
                    role="slider"
                    aria-label="Hue"
                    :aria-valuenow="Math.round(api.Hue)"
                    :aria-disabled="!api.CanPickColor"
                    :class="{ 'is-disabled': !api.CanPickColor }"
                    @pointerdown="onHuePointerDown">
                    <span
                      class="part-hue-thumb"
                      :style="api.HueThumbStyle"></span>
                  </div>
                  <div
                    class="part-sv-board"
                    ref="board"
                    :style="{ backgroundColor: api.BoardColor }"
                    :class="{ 'is-disabled': !api.CanPickColor }"
                    :aria-disabled="!api.CanPickColor"
                    role="application"
                    aria-label="Saturation and value"
                    @pointerdown="onBoardPointerDown"
                    @pointermove="onBoardPointerMove"
                    @pointerleave="onBoardPointerLeave">
                    <span
                      class="part-board-cursor"
                      :style="api.BoardCursorStyle"></span>
                  </div>
                  <div class="part-left-footer">
                    <button
                      type="button"
                      class="part-clear"
                      :disabled="!api.CanClear"
                      @click="api.clearColor()">
                      {{ api.ClearText }}
                    </button>
                    <span class="part-footer-hex">{{ api.FooterHexText }}</span>
                  </div>
                </div>
                <!-- 右侧：R/G/B、透明度与 Hex 输入 -->
                <div class="part-right">
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelR }}</span>
                    <TiInputNum
                      ref="rNum"
                      class-name="part-num part-r"
                      :class="{ 'is-disabled': !api.CanPickColor }"
                      :value="api.Color.r"
                      :readonly="!api.CanPickColor"
                      :min-value="0"
                      :max-value="255"
                      :precision="1"
                      :part-sep="''"
                      :part-width="0"
                      :step="1"
                      box-padding="s"
                      width="100%"
                      @change="onChannelNumChange('r', $event)" />
                  </label>
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelG }}</span>
                    <TiInputNum
                      ref="gNum"
                      class-name="part-num part-g"
                      :class="{ 'is-disabled': !api.CanPickColor }"
                      :value="api.Color.g"
                      :readonly="!api.CanPickColor"
                      :min-value="0"
                      :max-value="255"
                      :precision="1"
                      :part-sep="''"
                      :part-width="0"
                      :step="1"
                      box-padding="s"
                      width="100%"
                      @change="onChannelNumChange('g', $event)" />
                  </label>
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelB }}</span>
                    <TiInputNum
                      ref="bNum"
                      class-name="part-num part-b"
                      :class="{ 'is-disabled': !api.CanPickColor }"
                      :value="api.Color.b"
                      :readonly="!api.CanPickColor"
                      :min-value="0"
                      :max-value="255"
                      :precision="1"
                      :part-sep="''"
                      :part-width="0"
                      :step="1"
                      box-padding="s"
                      width="100%"
                      @change="onChannelNumChange('b', $event)" />
                  </label>
                  <label class="part-field">
                    <span class="part-label">{{ api.LabelAlpha }}</span>
                    <TiInputNum
                      ref="aNum"
                      class-name="part-num part-alpha"
                      :class="{ 'is-disabled': !api.CanEditAlpha }"
                      :value="api.AlphaPercent"
                      :readonly="!api.CanEditAlpha"
                      :min-value="0"
                      :max-value="100"
                      :precision="1"
                      :part-sep="''"
                      :part-width="0"
                      :step="1"
                      box-padding="s"
                      width="100%"
                      @change="onAlphaNumChange" />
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
