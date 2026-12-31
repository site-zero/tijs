<script lang="ts" setup>
  import { computed, onUnmounted, useTemplateRef, watch } from "vue";
  import * as I18n from "../../../core/text/ti-i18n";
  import TiButton from "../../action/button/TiButton.vue";
  import TiPager from "../../action/pager/TiPager.vue";
  import TiIcon from "../../tile/icon/TiIcon.vue";
  import TiList from "../../view/list/TiList.vue";
  import TiTable from "../../view/table/TiTable.vue";
  import TiInput from "../box3/TiInputBox3.vue";
  import type { InputPickerEmitter, InputPickerProps } from "./ti-input-picker-types";
  import { useInputPickerApi } from "./use-input-picker-api";
  //-----------------------------------------------------
  const emit = defineEmits<InputPickerEmitter>();
  const props = withDefaults(defineProps<InputPickerProps>(), {
    multi: false,
    valueType: "str",
    clearable: true,
    pageSize: 20,
  });
  //-----------------------------------------------------
  const $searchInput = useTemplateRef<HTMLInputElement>("searchInput");
  const $innerInput = useTemplateRef<{
    getInputElement?: () => HTMLInputElement | null;
  }>("innerInput");
  //-----------------------------------------------------
  const api = useInputPickerApi(props, {
    emit,
    getSearchInput: () => $searchInput.value,
    getInnerInputElement: () => {
      try {
        return $innerInput.value?.getInputElement?.() ?? null;
      } catch {
        return null;
      }
    },
  });
  //-----------------------------------------------------
  function tr(text: string | undefined | null, dft: string) {
    if (!text) return dft;
    return text.startsWith("i18n:") ? I18n.text(text, dft) : text;
  }
  //-----------------------------------------------------
  const DialogTitleText = computed(() =>
    tr(api.DialogTitle.value, "Select")
  );
  const SearchPlaceholderText = computed(() =>
    tr(api.SearchPlaceholder.value, "Search...")
  );
  const NoResultText = computed(() =>
    tr(api.NoResultText.value, "No matching items")
  );
  const LoadingText = computed(() =>
    tr(api.LoadingText.value, "Loading...")
  );
  const RetryText = computed(() => tr(api.RetryText.value, "Retry"));
  const ClearText = computed(() => tr(api.ClearText.value, "Clear"));
  //-----------------------------------------------------
  function bindKeydown(open: boolean) {
    if (open) {
      document.addEventListener("keydown", api.onDialogKeydown, true);
    } else {
      document.removeEventListener("keydown", api.onDialogKeydown, true);
    }
  }
  //-----------------------------------------------------
  watch(api.IsOpen, (open) => {
    bindKeydown(open);
  });
  //-----------------------------------------------------
  onUnmounted(() => {
    document.removeEventListener("keydown", api.onDialogKeydown, true);
    api.dispose();
  });
  //-----------------------------------------------------
</script>
<template>
  <div class="ti-input-picker" :class="api.TopClass.value" :style="api.TopStyle.value">
    <TiInput
      ref="innerInput"
      v-bind="api.InputConfig.value"
      @change="api.onInputChange"
      @click:suffix-icon="api.onClickSuffixIcon" />

    <Teleport to="body">
      <div
        v-if="api.IsOpen.value"
        class="ti-input-picker-modal-mask app-modal-mask show-mask"
        :modal-at="api.DialogPosition.value"
        @click="api.onMaskClick">
        <div
          class="ti-input-picker-dialog"
          :class="`is-${api.DialogType.value}`"
          :style="api.DialogStyle.value"
          role="dialog"
          aria-modal="true"
          @click.stop>
          <header class="part-head">
            <span class="part-title-icon">
              <TiIcon :value="api.DialogIcon.value" />
            </span>
            <span class="part-title">{{ DialogTitleText }}</span>
            <button
              type="button"
              class="part-close"
              aria-label="Close"
              @click.left="api.closeDialog()">
              <i class="zmdi zmdi-close"></i>
            </button>
          </header>

          <div class="part-body">
            <!-- 顶部关键词搜索 -->
            <div class="part-search">
              <input
                ref="searchInput"
                type="text"
                class="part-search-input"
                :value="api.Keyword.value"
                :placeholder="SearchPlaceholderText"
                @input="api.onSearchInput" />
            </div>

            <!-- 中部候选视图 -->
            <div
              class="part-view"
              @click.capture="api.onViewClickCapture"
              @dblclick.capture="api.onViewDblClickCapture">
              <TiList
                v-if="api.ViewMode.value === 'list'"
                v-bind="api.ListConfig.value"
                @select="api.onListSelect" />
              <TiTable
                v-else
                v-bind="api.TableConfig.value"
                @select="api.onTableSelect" />
            </div>

            <!-- 稳定的加载/错误/空态状态行 -->
            <div class="part-status">
              <span v-if="api.IsLoading.value" class="part-loading">
                {{ LoadingText }}
              </span>
              <template v-else-if="api.ErrorText.value">
                <span class="part-error">{{ api.QueryErrorText.value }}</span>
                <TiButton
                  class-name="part-retry"
                  :text="RetryText"
                  color-mode="text"
                  box-padding="s"
                  @click="api.onRetryQuery" />
              </template>
              <span
                v-else-if="api.CurrentViewEntries.value.length === 0"
                class="part-empty">
                {{ NoResultText }}
              </span>
            </div>

            <!-- 仅 query 模式渲染翻页器 -->
            <div v-if="api.IsRemote.value" class="part-pager">
              <TiPager
                v-bind="api.PagerConfig.value"
                @change-page-number="api.onChangePageNumber"
                @change-page-size="api.onChangePageSize" />
            </div>
          </div>

          <footer class="part-foot">
            <div class="at-left">
              <TiButton
                v-if="api.CanClear.value"
                class-name="part-clear"
                :text="ClearText"
                type="primary"
                color-mode="text"
                @click="api.clearSelection" />
            </div>
            <div class="at-right">
              <TiButton
                v-if="api.DialogTextCancel.value"
                class-name="part-cancel"
                :text="api.DialogTextCancel.value"
                type="primary"
                color-mode="text"
                @click="api.closeDialog()" />
              <TiButton
                v-if="api.DialogTextOk.value"
                class-name="part-ok"
                :text="api.DialogTextOk.value"
                :type="api.DialogType.value"
                color-mode="box"
                @click="api.confirmSelection" />
            </div>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>
<style lang="scss">
  @use "./ti-input-picker.scss";
</style>
