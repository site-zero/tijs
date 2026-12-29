<script lang="ts" setup>
  import { ListSelectEmitInfo, TiList, useReadonly } from "@site0/tijs";
  import _ from "lodash";
  import { computed, watch } from "vue";
  import { LogicType, Vars } from "../../../_type";
  import { CheckListEmitter, CheckListProps } from "./ti-check-list-types";
  import { useChecklist } from "./use-checklist";
  //-----------------------------------------------------
  const emit = defineEmits<CheckListEmitter>();
  //-----------------------------------------------------
  const props = withDefaults(defineProps<CheckListProps>(), {
    textAsHtml: true,
    borderStyle: "solid",
    highlightChecked: true,
    canHover: true,
  });
  //-----------------------------------------------------
  const _list = useChecklist(props);
  const _readonly = computed(() => useReadonly(props));
  const isReadonly = computed(() => _readonly.value.isReadonly(props.value));
  //-----------------------------------------------------
  function onSelect(payload: ListSelectEmitInfo) {
    if (isReadonly.value) return;
    let ids = payload.checkedIds;
    let val = _.uniq(_.concat([], ids, props.fixedValues ?? []));
    //console.log("onSelect", ids, val, "value=", props.value);
    if (!_.isEqual(val, props.value)) {
      emit("change", val);
    }
  }
  //-----------------------------------------------------
  function getRowType(data: Vars): LogicType | undefined {
    if (props.fixedValues) {
      if (props.fixedValues.indexOf(data.value) >= 0) {
        return "track";
      }
    }
    return;
  }
  //-----------------------------------------------------
  watch(
    () => props.options,
    (newVal, oldVal) => {
      // console.log(
      //   'CheckList options changed',
      //   _.isEqual(newVal, oldVal),
      //   newVal
      // );
      if (!_.isEqual(newVal, oldVal)) {
        _list.reloadOptions();
      }
    },
    { immediate: true }
  );
  //-----------------------------------------------------
</script>
<template>
  <TiList
    v-bind="_list.ListConfig.value"
    :multi="true"
    :head="props.head"
    :tail="props.tail"
    :data="_list.optionsData.value"
    :showIndexFrom="props.showIndexFrom"
    :max-checked="props.maxChecked"
    :min-checked="props.minChecked"
    :can-select="!isReadonly"
    :showChecker="true"
    :get-row-type="getRowType"
    :currentId="null"
    :checkedIds="props.value"
    :autoPickCurrent="false"
    :styleSheet="props.styleSheet"
    @select="onSelect" />
</template>
