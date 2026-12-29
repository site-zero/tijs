<script lang="ts" setup>
  import { ListSelectEmitInfo, TiList, useReadonly } from "@site0/tijs";
  import _ from "lodash";
  import { computed, watch } from "vue";
  import { RadioListEmitter, RadioListProps } from "./ti-radio-list-types";
  import { useRadioList } from "./use-radio-list";
  //-----------------------------------------------------
  const emit = defineEmits<RadioListEmitter>();
  //-----------------------------------------------------
  const props = withDefaults(defineProps<RadioListProps>(), {
    textAsHtml: true,
    borderStyle: "solid",
    highlightChecked: true,
    canHover: true,
  });
  //-----------------------------------------------------
  const _list = computed(() => useRadioList(props));
  const _readonly = computed(() => useReadonly(props));
  const isReadonly = computed(() => _readonly.value.isReadonly(props.value));
  //-----------------------------------------------------
  const checkedIds = computed(() => {
    if (_.isNil(props.value)) return {};
    return [props.value];
  });
  //-----------------------------------------------------
  function onSelect(payload: ListSelectEmitInfo) {
    if (isReadonly.value) return;
    let ids = payload.checkedIds;
    let val = ids.length > 0 ? ids[0] : null;
    //console.log('onSelect', val);
    if (!_.isEqual(val, props.value)) {
      emit("change", val);
    }
  }
  //-----------------------------------------------------
  watch(
    () => props.options,
    () => {
      _list.value.reloadOptions();
    },
    { immediate: true }
  );
</script>
<template>
  <TiList
    v-bind="_list.ListConfig.value"
    :multi="true"
    :marker-icon="'auto'"
    :head="props.head"
    :tail="props.tail"
    :data="_list.optionsData.value"
    :marker-icons="['zmdi-circle-o', 'zmdi-dot-circle']"
    :showIndexFrom="props.showIndexFrom"
    :max-checked="1"
    :can-select="!isReadonly"
    :showChecker="true"
    :currentId="null"
    :checkedIds="checkedIds"
    :autoPickCurrent="false"
    :styleSheet="props.styleSheet"
    @select="onSelect" />
</template>
