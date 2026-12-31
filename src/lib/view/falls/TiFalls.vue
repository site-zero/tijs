<script lang="ts" setup>
  import {
    CssUtils,
    Dom,
    TiRoadblock,
    TiTextSnippet,
    Util,
  } from "@site0/tijs";
  import type {
    ElementScrollIntoViewOptions,
    RoadblockProps,
    SelectableState,
    TableRowID,
  } from "@site0/tijs";
  import _ from "lodash";
  import {
    computed,
    nextTick,
    onMounted,
    onUnmounted,
    reactive,
    useTemplateRef,
    watch,
  } from "vue";
  import { useFallsMeasure } from "./support";
  import type {
    FallsEmitter,
    FallsItem,
    FallsProps,
    TiFallsApi,
  } from "./ti-falls-types";
  import { useFalls } from "./use-falls";

  //-----------------------------------------------------
  const emit = defineEmits<FallsEmitter>();
  const props = withDefaults(defineProps<FallsProps>(), {
    data: () => [],
    vars: () => ({}),
    dftIdPrefix: "item",
    width: "100%",
    minColumnWidth: "240px",
    gap: "12px",
    autoScrollIntoView: false,
  });
  //-----------------------------------------------------
  const $root = useTemplateRef<HTMLElement>("$root");
  const $body = useTemplateRef<HTMLElement>("$body");
  const selection = reactive({
    currentId: undefined,
    checkedIds: new Map<TableRowID, boolean>(),
    ids: [],
    lastSelectIndex: -1,
  } as SelectableState<TableRowID>);
  const api = useFalls(props, selection, emit);
  const measure = useFallsMeasure({
    props,
    getBodyEl: () => $body.value,
    getItems: () => api.Items.value,
  });
  //-----------------------------------------------------
  const TopClass = computed(() =>
    CssUtils.mergeClassName(props.className, {
      "can-select": props.canSelect,
      "can-check": props.showChecker,
      "has-fixed-height": !!props.height,
      "is-empty": !props.data || props.data.length === 0,
    })
  );
  //-----------------------------------------------------
  const TopStyle = computed(() =>
    CssUtils.mergeStyles([
      {
        width: props.width ?? "100%",
        ...(props.height ? { height: props.height } : {}),
      },
      CssUtils.toStyle(props.style),
    ])
  );
  //-----------------------------------------------------
  const BodyClass = computed(() => ({
    "is-measuring": measure.isMeasuring.value,
  }));
  //-----------------------------------------------------
  const BodyStyle = computed(() =>
    CssUtils.mergeStyles([
      props.conStyle ?? {},
      { position: "relative" },
      measure.BodyHeight.value ? { height: measure.BodyHeight.value } : {},
    ])
  );
  //-----------------------------------------------------
  const FallsRoadblock = computed<RoadblockProps>(() =>
    _.assign(
      {
        mode: "fit",
        layout: "B",
        size: "s",
        className: "is-track",
        text: "i18n:nil-content",
        icon: "zmdi-view-module",
      } as RoadblockProps,
      props.emptyRoadblock
    )
  );
  //-----------------------------------------------------
  function getItemShellStyle(index: number) {
    const pos = measure.Positions.value[index];
    return {
      position: "absolute" as const,
      left: `${pos?.left ?? 0}px`,
      top: `${pos?.top ?? 0}px`,
      width: pos ? `${pos.width}px` : "100%",
    };
  }
  //-----------------------------------------------------
  function getItemInnerStyle(wit: FallsItem) {
    return CssUtils.toStyle(
      CssUtils.mergeStyles([wit.style ?? {}, wit.conStyle ?? {}])
    );
  }
  //-----------------------------------------------------
  function makeItemEventsHandler(item: FallsItem): Record<string, Function> {
    const handlers: Record<string, Function> = {};
    _.forEach(props.itemEventHandlers, (fn, key) => {
      handlers[key] = (payload: any) => {
        fn({ wall: api, item, payload });
      };
    });
    return handlers;
  }
  //-----------------------------------------------------
  function scrollIntoViewByIndex(
    index: number,
    options?: ElementScrollIntoViewOptions
  ) {
    if (!$root.value) {
      return;
    }
    const $item = Dom.find(
      `.part-item[it-index="${index}"]`,
      $root.value
    ) as HTMLElement | undefined;
    if ($item) {
      const $viewport = props.scrollViewPort?.() ?? $root.value;
      if ($viewport) {
        Dom.scrollIntoView($viewport, $item, options);
      }
    }
  }
  //-----------------------------------------------------
  function scrollCheckedIntoView(smooth = true) {
    const checkedIds = Util.mapTruthyKeys(selection.checkedIds);
    if (checkedIds.length > 0) {
      const index = api.getFallsItemIndex(checkedIds[0]);
      if (index >= 0) {
        scrollIntoViewByIndex(index, { to: "center", smooth });
      }
    }
  }
  //-----------------------------------------------------
  watch(
    () => [props.currentId, props.checkedIds, props.data],
    () => {
      api.updateSelection(
        selection,
        props.data ?? [],
        props.currentId,
        props.checkedIds
      );
      nextTick(() => {
        measure.scheduleReflow();
        if (props.autoScrollIntoView) {
          scrollCheckedIntoView(false);
        }
      });
    },
    { immediate: true }
  );
  //-----------------------------------------------------
  watch(
    () => [
      props.columns,
      props.minColumnWidth,
      props.gap,
      props.width,
      props.height,
      props.wallItem,
      props.comType,
      props.comConf,
    ],
    () => {
      nextTick(() => {
        measure.measureNow();
        measure.scheduleReflow();
      });
    }
  );
  //-----------------------------------------------------
  watch(
    () => props.data,
    () => {
      nextTick(() => {
        measure.refreshObserverTargets();
        measure.measureNow();
        measure.scheduleReflow();
      });
    },
    { deep: true }
  );
  //-----------------------------------------------------
  onMounted(() => {
    measure.start();
  });
  onUnmounted(() => {
    measure.stop();
  });
  //-----------------------------------------------------
  defineExpose<TiFallsApi>({
    scrollIntoViewByIndex,
    scrollCheckedIntoView,
  });
  //-----------------------------------------------------
</script>
<template>
  <div
    ref="$root"
    class="ti-falls"
    :class="TopClass"
    :style="TopStyle"
    @click.left="api.OnItemCancel()">
    <!--===: Falls Head :===-->
    <slot name="head">
      <TiTextSnippet
        v-if="props.head"
        className="bar-head"
        :class="props.head.className"
        :style="props.head.style"
        :prefixIcon="props.head.icon"
        :text="props.head.text ?? ''"
        :auto-i18n="true"
        :textType="props.head.textType"
        :comType="props.head.comType"
        :comConf="props.head.comConf" />
    </slot>
    <!--===: Falls Body :===-->
    <div ref="$body" class="part-falls-body" :class="BodyClass" :style="BodyStyle">
      <TiRoadblock v-if="api.isEmpty.value" v-bind="FallsRoadblock" />
      <template v-else>
        <div
          v-for="(wit, i) in api.Items.value"
          :key="wit.id"
          class="part-item"
          :class="wit.className"
          :style="getItemShellStyle(i)"
          :it-index="wit.index"
          :it-type="wit.type">
          <div
            class="part-item-inner"
            :class="wit.conClass"
            :style="getItemInnerStyle(wit)"
            @click.left.stop="api.OnItemSelect(wit, $event)"
            @dblclick="emit('open', wit)">
            <component
              :is="wit.comType"
              v-bind="wit.comConf"
              v-on="makeItemEventsHandler(wit)" />
          </div>
        </div>
      </template>
    </div>
    <!--===: Falls Tail :===-->
    <slot name="tail">
      <TiTextSnippet
        v-if="props.tail"
        className="bar-tail"
        :class="props.tail.className"
        :style="props.tail.style"
        :prefixIcon="props.tail.icon"
        :text="props.tail.text ?? ''"
        :textType="props.tail.textType"
        :comType="props.tail.comType"
        :comConf="props.tail.comConf" />
    </slot>
  </div>
</template>
<style lang="scss" scoped>
  @use "./ti-falls.scss";
</style>
