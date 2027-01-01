<script lang="ts" setup>
  import { InputBoxApi, InputBoxProps, TiInput, Vars } from "@site0/tijs";
  import _ from "lodash";
  import {
    computed,
    nextTick,
    onMounted,
    ref,
    useTemplateRef,
    watch,
  } from "vue";
  import { AnyOptionItem, ToStr } from "../../../_type";
  import { Be, CssUtils, Util } from "../../../core";
  import TiIcon from "../../tile/icon/TiIcon.vue";
  import { on_click_top } from "../box3/support";
  import { InputCodeProps } from "./ti-input-code-types";
  //-----------------------------------------------------
  const debug = false;
  //-----------------------------------------------------
  const emit = defineEmits<{
    (event: "change", payload: string): void;
  }>();
  //-----------------------------------------------------
  const props = withDefaults(defineProps<InputCodeProps>(), {
    tipShowTime: "focus",
    tipUseHint: false,
    canInput: true,
    trimed: true,
    mustInOptions: true,
    gap: "t",
    autoSelect: true,
    useRawValue: true,
    valueCase: "upperAll",
    codeWidth: "5em",
    hideDescription: false,
  });
  //-------------------------------------------------
  const _box = useTemplateRef<InputBoxApi>("box");
  //-----------------------------------------------------
  const _rawItem = ref<Vars | null>(null);
  const _item = ref<AnyOptionItem | null>(null);
  //-----------------------------------------------------
  const InputConfig = computed(() => {
    let re: InputBoxProps = _.omit(
      props,
      "style",
      "className",
      "codeWidth",
      "textStyle",
      "gap",
      "getDescription",
      "hideDescription",
      "tipListWidth"
    );
    if (!re.tipFormat) {
      re.tipFormat = "VT";
    }
    if (props.codeWidth && !props.hideDescription) {
      re.mainBodyStyle = {
        width: CssUtils.toSize(props.codeWidth),
        flex: "0 0 auto",
      };
    }
    if (CustomizedStyle.value?.boxAspect) {
      _.assign(re, CustomizedStyle.value.boxAspect);
    }
    return re;
  });
  //-----------------------------------------------------
  const CustomizedStyle = computed(() => {
    if (props.customizeStyle) {
      return props.customizeStyle(_rawItem.value);
    }
    return {};
  });
  //-----------------------------------------------------
  const CodeTextStyle = computed(() => {
    let re = _.cloneDeep(props.textBoxStyle ?? {});
    if (props.gap) {
      re.marginLeft = `var(--ti-gap-${props.gap})`;
    }
    if (CustomizedStyle.value?.codeTextStyle) {
      re = _.assign(re, CustomizedStyle.value.codeTextStyle);
    }
    return re;
  });
  //-----------------------------------------------------
  const GetDescription = computed((): ToStr<AnyOptionItem> => {
    // 默认
    if (!props.getDescription) {
      // [val] [txt]
      if (props.useRawValue) {
        return (item: AnyOptionItem): string => {
          return item.text ?? item.tip ?? item.value;
        };
      }
      // [txt] [tip]
      return (item: AnyOptionItem): string => {
        return item.tip ?? item.text ?? item.value;
      };
    }
    // 指定了键
    if (_.isString(props.getDescription)) {
      return Util.genObjGetter(props.getDescription);
    }
    // 完全定制
    return props.getDescription;
  });
  //-----------------------------------------------------
  const CodeText = computed(() => {
    if (!_item.value) {
      return props.descriptionPlaceholder ?? "";
    }
    return GetDescription.value(_item.value);
  });
  //-----------------------------------------------------
  function onBoxItemChange(it: AnyOptionItem | null) {
    _item.value = it ?? null;
    emit("change", it?.value || null);
  }
  //-----------------------------------------------------
  /**
   * 点击右侧的只读描述文字时：
   * - 若用户正在拖选文字（例如复制船名），不要把选区抢走；
   * - 否则保持原来的行为：点击整体聚焦输入框。
   */
  function onDescriptionClick() {
    let selected = window.getSelection?.()?.toString() ?? "";
    if (selected) {
      return;
    }
    if (_box.value) {
      on_click_top(_box.value, props as InputBoxProps);
    }
  }
  //-----------------------------------------------------
  /** 点击描述灰框右侧的复制图标：把 description 文本写入剪贴板 */
  function onCopyDescription(ev: MouseEvent) {
    let text = CodeText.value ?? "";
    if (!text) {
      return;
    }
    ev.stopPropagation();
    Be.Clipboard.write(text);
    let el = (ev.currentTarget as HTMLElement | null)?.closest(
      ".as-code-text"
    ) as HTMLElement | null;
    if (el) {
      Be.BlinkIt(el);
    }
  }
  //-----------------------------------------------------
  async function updateItem() {
    _item.value = null;
    //......................................
    if (props.value) {
      //....................................
      const boxApi = _box.value;
      if (!boxApi) {
        console.warn(`TiInputCode[${props.value}]: _box.value is undefined`);
        return;
      }
      //....................................
      if (debug) console.log(`TiInputCode: updateItem(${props.value})`);
      //....................................
      let it = await boxApi.reloadItem(props.value);
      if (it) {
        _rawItem.value = it as Vars;
        _item.value = boxApi.toOptionItem(it) ?? null;
      }
    }
    //......................................
    if (debug)
      console.log(
        `TiInputCode: updateItem(${props.value}) _item.value=`,
        JSON.stringify(_item.value)
      );
  }
  //-----------------------------------------------------
  watch(
    () => [props.dictVars, props.options, props.value, _box.value],
    async () => {
      nextTick(() => {
        updateItem();
      });
    }
  );
  //-----------------------------------------------------
  onMounted(() => {
    nextTick(() => {
      updateItem();
    });
  });
  //-----------------------------------------------------
</script>
<template>
  <TiInput
    ref="box"
    v-bind="InputConfig"
    :value="_.cloneDeep(_item)"
    valueType="std-item"
    @change="onBoxItemChange">
    <template v-slot:tail>
      <div
        v-if="!props.hideDescription"
        class="box-part as-code-text"
        :style="CodeTextStyle"
        @click.stop="onDescriptionClick">
        <span class="as-text">{{ CodeText }}</span>
        <span
          v-if="_item"
          class="as-copy"
          role="button"
          aria-label="Copy"
          data-tip="Click To Copy Description"
          @click.stop="onCopyDescription">
          <TiIcon value="@copy-outline" />
        </span>
      </div>
    </template>
  </TiInput>
</template>
<style lang="scss">
  .box-part.as-code-text {
    display: flex;
    align-items: center;
    position: relative;
    border: 1px solid var(--ti-color-border-weak);
    background-color: var(--ti-color-disable-r);
    color: var(--ti-color-disable);
    font-size: calc(var(--box-fontsz) * 0.8);
    border-radius: var(--box-radius);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    width: 10px;
    > .as-text {
      flex: 1 1 auto;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    > .as-copy {
      position: absolute;
      right: 2px;
      top: 50%;
      transform: translateY(-50%);
      display: flex;
      align-items: center;
      justify-content: center;
      width: 1.6em;
      height: 1.6em;
      border-radius: var(--box-radius);
      background-color: var(--ti-color-disable-r);
      cursor: pointer;
      opacity: 0;
      pointer-events: none;
      transition:
        opacity 0.15s,
        color 0.15s,
        background-color 0.15s;
      > .ti-icon {
        width: 1em;
        height: 1em;
        font-size: inherit;
      }
      &:hover {
        color: var(--ti-color-primary);
        background-color: var(--ti-color-highlight);
      }
    }
    &:hover > .as-copy {
      opacity: 1;
      pointer-events: all;
    }
  }
</style>
