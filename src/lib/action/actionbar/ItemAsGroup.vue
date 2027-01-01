<script lang="ts" setup>
  import _ from "lodash";
  import { computed, inject, ref, watch } from "vue";
  import { BUS_KEY, DockMode, Point2D } from "../../../_type";
  import { Dom } from "../../../core";
  import TiIcon from "../../tile/icon/TiIcon.vue";
  import BarItemTmpl from "./BarItemTmpl.vue";
  import ItemAsAction from "./ItemAsAction.vue";
  import ItemAsCombin from "./ItemAsCombin.vue";
  import ItemAsCustomized from "./ItemAsCustomized.vue";
  import { useAsyncFire } from "./support/use-async-fire";
  import { ABAR_STATE, ABarUsedItem } from "./ti-action-bar-types";
  import { openBarItem } from "./use-action-bar";
  //-------------------------------------------------------
  defineOptions({
    inheritAttrs: false,
  });
  //-------------------------------------------------------
  const state = inject(ABAR_STATE);
  const bus = inject(BUS_KEY);
  //-------------------------------------------------------
  const props = defineProps<ABarUsedItem>();
  //-------------------------------------------------------
  // 阻止用户频繁点击
  const _async_fire = computed(() => {
    let val = props.value ?? props.uniqKey;
    let args = [val, state?.vars || {}, bus];
    return useAsyncFire({
      fn: props.action,
      args,
      logName: "ItemAsGroup:" + props.uniqKey,
    });
  });
  //-------------------------------------------------------
  const OpenStatus = computed(() => {
    if (state) {
      return state.opened.get(props.uniqKey);
    }
  });
  //-------------------------------------------------------
  const isOpened = computed(() => "opened" == OpenStatus.value);
  const isReady = computed(() => "ready" == OpenStatus.value);
  // 如果不指定自己的 action，那么就没必要显示 suffixIcon
  // 毕竟这个 suffixIcon 仅仅是为了区分两种操作
  const showTopSuffixIcon = computed(() => {
    return props.action ? true : false;
  });
  //-------------------------------------------------------
  const ConClass = computed(() => {
    return {
      "is-opened": isOpened.value,
      "is-ready": isReady.value,
    };
  });
  //-------------------------------------------------------
  async function OnClickHead() {
    //console.log('OnClickHead', props.uniqKey);
    // 指定了动作
    if (props.action) {
      // // 上一个动作还未执行完毕
      // if (_in_action.value) {
      //   console.warn("OnClickHead: action is running");
      //   return;
      // }
      // console.log("OnClickHead", props);
      // _in_action.value = true;
      // let val = props.value ?? props.uniqKey;
      // console.log("OnClickHead: in_action=", _in_action.value);
      // await props.action(val, state?.vars || {}, bus);
      // _in_action.value = false;
      // console.log("OnClickHead: in_action=", _in_action.value);
      await _async_fire.value();
    }
    // 否则就相当于 ClickSuffix
    else {
      OnClickSuffix();
    }
  }
  //-------------------------------------------------------
  function OnClickSuffix() {
    let st = OpenStatus.value ?? "closed";
    //console.log('OnClickSuffix', st);
    if (state && /^(closed)$/.test(st)) {
      openBarItem(state, props);
    }
  }
  //-------------------------------------------------------
  const $con = ref<HTMLElement>();
  const MENU_SPACE = 8;
  //-------------------------------------------------------
  watch(
    () => $con.value,
    () => {
      if (!$con.value) {
        return;
      }
      //console.log('Show!!!', $con.value);
      let mode: DockMode =
        props.depth > 0 || "V" == props.layoutMode ? "V" : "H";
      let space: Point2D =
        "H" == mode ? { x: 0, y: MENU_SPACE } : { x: MENU_SPACE, y: 0 };
      let $menu = $con.value;
      let $info = $menu.previousElementSibling as HTMLElement;
      if (!$info) {
        return;
      }
      Dom.dockTo($menu, $info, {
        mode,
        space,
        position: "fixed",
      });
      _.delay(() => {
        state?.opened.set(props.uniqKey, "ready");
      }, 0);
    }
  );
  //-------------------------------------------------------
</script>
<template>
  <!-- 显示自己-->
  <BarItemTmpl v-bind="props" @click="OnClickHead">
    <template v-slot:suffix>
      <!-- 显示向右展开的指示按钮-->
      <div
        v-if="props.depth > 0 || 'V' == props.layoutMode"
        class="suffix-icon"
        @click.stop="OnClickSuffix">
        <TiIcon value="@chevron-right" />
      </div>
      <!-- 显示下拉指示按钮-->
      <div
        v-else-if="showTopSuffixIcon"
        class="suffix-icon"
        @click.stop="OnClickSuffix">
        <TiIcon value="@chevron-down" />
      </div>
    </template>
    <!--++++++: Children :+++++++-->
    <div
      v-if="isOpened || isReady"
      class="bar-item-con"
      :class="ConClass"
      ref="$con">
      <template v-for="it in props.items" :key="it.uniqKey">
        <template v-if="!it.hidden">
          <!--......|< Action >|......-->
          <ItemAsAction v-if="'action' == it.type" v-bind="it" />
          <!--......|< Group >|......-->
          <ItemAsGroup v-else-if="'group' == it.type" v-bind="it" />
          <!--......|< Combin >|......-->
          <ItemAsCombin v-else-if="'combin' == it.type" v-bind="it" />
          <!--......|< Customized >|......-->
          <ItemAsCustomized v-else-if="'customized' == it.type" v-bind="it" />
          <!--......|< Sep >|......-->
          <div
            v-else-if="'sep' == it.type"
            class="bar-sep"
            :aspect="it.aspect"
            :item-depth="it.depth"
            :item-index="it.index"></div>
          <!--......|< Unknown >|......-->
          <div
            v-else
            class="bar-unknwon"
            :aspect="it.aspect"
            :item-depth="it.depth"
            :item-index="it.index">
            {{ it }}
          </div>
        </template>
      </template>
    </div>
  </BarItemTmpl>
</template>
