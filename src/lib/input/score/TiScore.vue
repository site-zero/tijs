<script lang="ts" setup>
  import {
    CssUtils,
    toAspectFontSize,
    toAspectGap,
    toLogicColor,
    Vars,
  } from "@site0/tijs";
  import { computed, useTemplateRef } from "vue";
  import TiIcon from "../../tile/icon/TiIcon.vue";
  import { ScoreEmitter, ScoreProps } from "./ti-score-types";
  import { useScoreApi } from "./use-score-api";
  //-----------------------------------------------------
  const emit = defineEmits<ScoreEmitter>();
  const $ul = useTemplateRef("ul");
  //-----------------------------------------------------
  const props = withDefaults(defineProps<ScoreProps>(), {
    value: 0,
    minValue: 0,
    maxValue: 10,
    starts: 5,
    allowHalfStart: true,
  });
  //-----------------------------------------------------
  const api = useScoreApi(props, () => $ul.value, emit);
  //-----------------------------------------------------
  const TopClass = computed(() => CssUtils.mergeClassName(props.className));
  //-----------------------------------------------------
  const TopStyle = computed(() => {
    let re = CssUtils.mergeStyles([
      props.style,
      {
        "--star-fontsz": toAspectFontSize(props.starFontSize),
        "--star-gap": toAspectGap(props.starGap),
        "--star-item-padding": toAspectGap(props.starItemPadding),
        "--star-color": toLogicColor(
          props.starColorType,
          props.starColorSuffix
        ),
        "--star-border-color": toLogicColor(
          props.starBorderColorType,
          props.starBorderColorSuffix
        ),
      } as Vars,
    ]);
    return re;
  });
  //-----------------------------------------------------
</script>
<template>
  <div class="ti-score" :class="TopClass" :style="TopStyle">
    <ul ref="ul">
      <li
        v-for="(item, index) in api.Starts.value.list"
        :key="index"
        :data-index="index"
        class="score-start"
        :style="starStyle"
        @click="api.onClickStar(index, $event)">
        <!-- 满星 / 半星 / 空星（走逻辑图标，可被应用统一替换） -->
        <TiIcon
          :value="
            item === 'full'
              ? '@star-full'
              : item === 'half'
                ? '@star-half'
                : '@star-empty'
          "
          :style="starIconStyle" />
      </li>
    </ul>
  </div>
</template>
<style lang="scss" scoped>
  @use "./ti-score.scss";
</style>
