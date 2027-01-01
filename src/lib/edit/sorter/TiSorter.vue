<script lang="ts" setup>
  import { computed, onMounted, watch } from "vue";
  import { TagItem, TiTags } from "@site0/tijs";
  import { CssUtils } from "../../../core";
  import TiIcon from "../../tile/icon/TiIcon.vue";
  import { SorterEmitter, SorterProps } from "./ti-sorter-types";
  import { SorterItem, useSorter } from "./use-sorter";
  //-----------------------------------------------------
  const emit = defineEmits<SorterEmitter>();
  //-----------------------------------------------------
  const props = withDefaults(defineProps<SorterProps>(), {
    canSetup: true,
  });
  //-----------------------------------------------------
  const Sorter = computed(() => useSorter(props));
  //-----------------------------------------------------
  const TopClass = computed(() => CssUtils.mergeClassName(props.className));
  //-----------------------------------------------------
  const TopStyle = computed(() => CssUtils.toStyle(props.style));
  //-----------------------------------------------------
  function onRemoveItem(it: TagItem) {
    let sv = Sorter.value.removeValue(it as SorterItem);
    if (props.onChange) {
      props.onChange(sv);
    }
    emit("change", sv);
  }
  //-----------------------------------------------------
  function onToggleItem(it: TagItem) {
    let sv = Sorter.value.toggleValue(it as SorterItem);
    // console.log("onToggleItem", sv);
    if (props.onChange) {
      props.onChange(sv);
    }
    emit("change", sv);
  }
  //-----------------------------------------------------
  async function onSetupSorterFields() {
    let sv = await Sorter.value.onSetupSorterValue();
    // 用户取消
    if (!sv) {
      return;
    }
    // 更新值
    if (props.onChange) {
      props.onChange(sv);
    }
    emit("change", sv);
  }
  //-----------------------------------------------------
  watch(
    () => props.options,
    () => {
      Sorter.value.loadOptions();
    },
    {
      immediate: true,
    }
  );
  //-----------------------------------------------------
  onMounted(() => {
    if (props.exportApi) {
      props.exportApi({
        setupSorterFields: onSetupSorterFields,
      });
    }
  });
  //-----------------------------------------------------
</script>
<template>
  <div class="ti-sorter" :class="TopClass" :style="TopStyle">
    <div class="part-items">
      <TiTags
        :title="props.title"
        :value="Sorter.SorterItems.value"
        :editable="false"
        :tag-clickable="true"
        :default-tag-type="props.colorType"
        @remove="onRemoveItem"
        @click-tag="onToggleItem" />
    </div>
    <div v-if="props.canSetup" class="part-setup" @click="onSetupSorterFields">
      <a><TiIcon value="@setting" /></a>
    </div>
  </div>
</template>
<style lang="scss">
  @use "./ti-sorter.scss";
</style>
