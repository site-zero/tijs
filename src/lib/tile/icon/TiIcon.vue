<script setup lang="ts">
  import { computed } from "vue";
  import { CssUtils, Icons } from "../../../core";
  import { IconEmitter, IconProps } from "./ti-icon-types";
  import {
    getIconLogicType,
    getIconStyle,
    getTiIconImgSrc,
    getTiIconRootStyle,
  } from "./use-icon";
  //-----------------------------------------------------

  const props = defineProps<IconProps>();
  const emit = defineEmits<IconEmitter>();
  //-----------------------------------------------------

  const Icon = computed(() => {
    return Icons.toIconObj(props.value, props.defaultValue);
  });
  //-----------------------------------------------------
  const TopClass = computed(() => {
    return CssUtils.mergeClassName(
      props.className,
      Icon.value.topClass,
      `is-type-${Icon.value.type}`,
      {
        "can-hover": props.canHover,
      }
    );
  });
  const TopStyle = computed(() => getTiIconRootStyle(props, Icon.value));
  const MainStyle = computed(() => getIconStyle(props, Icon));
  const FontClass = computed(() =>
    Icon.value.type === "font"
      ? Icons.toFontClass(Icon.value.value)
      : ""
  );
  const ImgSrc = computed(() => getTiIconImgSrc(Icon.value));
  const IsInlineSvg = computed(() => {
    const ic = Icon.value;
    return ic.type === "svg" && ic.link === false;
  });
  const TipText = computed(() => props.tip ?? Icon.value.tip);
  const TipType = computed(() => getIconLogicType(props, Icon.value));
  //-----------------------------------------------------

  function onClickTop() {
    emit("click", props.vars || Icon.value);
  }
  //-----------------------------------------------------
</script>

<template>
  <div
    class="ti-icon"
    :class="TopClass"
    :style="TopStyle"
    :data-tip="TipText"
    :data-tip-type="TipType"
    data-tip-font-size="m"
    @click="onClickTop">
    <!-- Emoji -->
    <div
      v-if="Icon.type === 'emoji'"
      class="part-main as-emoji"
      :style="MainStyle">
      {{ Icon.value }}
    </div>
    <!-- Font -->
    <div
      v-else-if="Icon.type === 'font'"
      class="part-main as-font"
      :style="MainStyle">
      <i :class="FontClass"></i>
    </div>
    <!-- Inline SVG -->
    <div
      v-else-if="IsInlineSvg"
      class="part-main as-svg"
      :style="MainStyle"
      v-html="Icon.value"></div>
    <!-- Image / linked SVG -->
    <img
      v-else
      :src="ImgSrc"
      class="part-main as-image"
      :style="MainStyle" />
  </div>
</template>
<style lang="scss">
  @use "./ti-icon.scss";
</style>
