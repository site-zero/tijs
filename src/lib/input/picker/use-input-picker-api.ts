import _ from "lodash";
import { computed, getCurrentInstance, nextTick, ref } from "vue";
import type { IconInput, TableRowID, Vars } from "../../../_type/core-types";
import { CssUtils } from "../../../core";
import { useOptionItem } from "../../_features/use-option-item";
import { useOptionsFilter } from "../../_features/use-options-filter";
import type { ListProps, ListSelectEmitInfo } from "../../view/list/ti-list-types";
import type { TableProps, TableSelectEmitInfo } from "../../view/table/ti-table-types";
import type { PagerProps } from "../../action/pager/ti-pager-types";
import type { InputBoxProps } from "../box3/ti-input-box3-types";
import type {
  InputPickerEmitter,
  InputPickerProps,
  InputPickerQuery,
} from "./ti-input-picker-types";
import {
  buildDefaultPickerColumns,
  decodePickerValue,
  encodeManualPickerInput,
  encodePickerValue,
  filterPickerEntries,
  getPickerValueKey,
  normalizePickerPageSize,
  toPickerRowKey,
} from "./support";
import type { PickerOptionEntry } from "./support";

const DIALOG_I18N_PREFIX = "i18n:ti-input-picker-";

const PICKER_OWN_PROP_KEYS = new Set([
  "multi",
  "valueType",
  "clearable",
  "viewMode",
  "query",
  "pageSize",
  "queryVars",
  "input",
  "list",
  "table",
  "pager",
  "dialog",
  "className",
  "style",
]);

export type InputPickerApiSetup = {
  emit: InputPickerEmitter;
  getSearchInput: () => HTMLInputElement | null;
  getInnerInputElement: () => HTMLInputElement | null;
};

function assignDefined(target: Record<string, any>, source?: Record<string, any>) {
  if (!source) return target;
  for (const key of Object.keys(source)) {
    if (source[key] !== undefined) {
      target[key] = source[key];
    }
  }
  return target;
}

export function useInputPickerApi(
  props: InputPickerProps,
  setup: InputPickerApiSetup
) {
  const { emit } = setup;
  const _instance = getCurrentInstance();

  //-----------------------------------------------------
  // 数据模型
  //-----------------------------------------------------
  const _is_open = ref(false);
  const _keyword = ref("");
  const _draft_values = ref<any[]>([]);
  const _page_number = ref(1);
  const _page_size = ref(normalizePickerPageSize(props.pageSize));
  const _total_count = ref(0);
  const _page_count = ref(0);
  const _count = ref(0);
  const _remote_rows = ref<Vars[]>([]);
  const _loading = ref(false);
  const _error = ref("");
  // 跨页与回显共享的已见行缓存；_cache_tick 驱动显示文本重算
  const _row_cache = new Map<string, PickerOptionEntry>();
  const _cache_tick = ref(0);

  let _request_seq = 0;
  let _search_timer: ReturnType<typeof setTimeout> | undefined;

  //-----------------------------------------------------
  // 计算属性
  //-----------------------------------------------------
  const ValueType = computed<"str" | "array">(() => props.valueType ?? "str");
  const Multi = computed(() => props.multi ?? false);
  const IsReadonly = computed(() => !!(props.readonly || props.input?.readonly));
  const CanClear = computed(() => props.clearable !== false && !IsReadonly.value);
  const IsRemote = computed(() => typeof props.query === "function");
  const ViewMode = computed<"list" | "table">(
    () =>
      props.viewMode ??
      ((props.table?.columns?.length ?? 0) > 0 ? "table" : "list")
  );
  const TopClass = computed(() =>
    CssUtils.mergeClassName(props.className, {
      "is-readonly": IsReadonly.value,
      "is-open": _is_open.value,
    })
  );
  const TopStyle = computed(() => CssUtils.mergeStyles([props.style]));

  const MergedOptionSource = computed(
    () =>
      ({
        ...props,
        ...(props.input ?? {}),
      }) as InputPickerProps
  );
  const OptionItemApi = computed(() =>
    useOptionItem(MergedOptionSource.value as any)
  );
  const OptionsFilterApi = computed(() =>
    useOptionsFilter(MergedOptionSource.value as any, { getHint: () => "" })
  );

  function getRawOptionValue(raw: Vars, index: number): any {
    try {
      return OptionItemApi.value.getValue(raw);
    } catch {
      return (
        raw?.value ??
        raw?.id ??
        raw?.uniqKey ??
        raw?.key ??
        index
      );
    }
  }

  function makeOptionEntry(raw: Vars, index: number): PickerOptionEntry | null {
    const value = getRawOptionValue(raw, index);
    if (value === null || value === undefined) {
      return null;
    }
    const helper = OptionItemApi.value;
    let text = helper.getText(raw);
    if (text === undefined || text === null || text === "") {
      text = raw?.name ?? String(value);
    }
    let icon: IconInput | undefined;
    try {
      icon = helper.getIcon(raw);
    } catch {
      icon = raw?.icon;
    }
    let tip: string | undefined;
    try {
      tip = helper.getTip(raw);
    } catch {
      tip = raw?.tip;
    }
    return {
      key: getPickerValueKey(value),
      rowKey: toPickerRowKey(value),
      value,
      text: String(text),
      icon,
      tip,
      raw,
    };
  }

  const LocalEntries = computed<PickerOptionEntry[]>(() => {
    const opts = MergedOptionSource.value.options;
    const rawList = Array.isArray(opts) ? opts : [];
    const oflt = OptionsFilterApi.value;
    const filterFn = oflt.createFilter();
    const fixed = oflt.getFixedOptions();
    const entries: PickerOptionEntry[] = [];
    const seen = new Set<string>();

    const pushRaw = (raw: Vars, index: number) => {
      const entry = makeOptionEntry(raw, index);
      if (!entry || seen.has(entry.key)) return;
      seen.add(entry.key);
      entries.push(entry);
    };
    fixed.forEach((raw, index) => pushRaw(raw, index));
    rawList.forEach((raw, index) => {
      const probe =
        raw && typeof raw === "object" ? { ...raw, __val_hint: "" } : raw;
      if (filterFn(probe)) {
        pushRaw(raw, index);
      }
    });
    return entries;
  });

  const FilteredLocalEntries = computed(() =>
    filterPickerEntries(LocalEntries.value, _keyword.value)
  );

  const RemoteEntries = computed<PickerOptionEntry[]>(() =>
    _remote_rows.value
      .map((raw, index) => makeOptionEntry(raw, index))
      .filter((it): it is PickerOptionEntry => !!it)
  );

  const CurrentViewEntries = computed<PickerOptionEntry[]>(() =>
    IsRemote.value ? RemoteEntries.value : FilteredLocalEntries.value
  );

  const CurrentRawRows = computed<Vars[]>(() =>
    CurrentViewEntries.value.map((it) => it.raw)
  );

  const ManualOptionTexts = computed(() => {
    _cache_tick.value;
    const merged = new Map<string, { text: string; value: any }>();
    for (const it of LocalEntries.value) {
      merged.set(it.key, { text: it.text, value: it.value });
    }
    for (const [k, entry] of _row_cache.entries()) {
      if (!merged.has(k)) {
        merged.set(k, { text: entry.text, value: entry.value });
      }
    }
    return Array.from(merged.values());
  });

  const InputDisplayValue = computed(() => {
    _cache_tick.value;
    const rawVal = props.value;
    if (rawVal === null || rawVal === undefined || rawVal === "") {
      return "";
    }
    const values = decodePickerValue(rawVal, ValueType.value, Multi.value);
    const localMap = new Map(LocalEntries.value.map((it) => [it.key, it]));
    const texts = values
      .map((v) => {
        const key = getPickerValueKey(v);
        const entry = _row_cache.get(key) ?? localMap.get(key);
        if (entry) return entry.text;
        if (v === null || v === undefined) return "";
        return String(v);
      })
      .filter((t) => t !== "");
    return texts.join(", ");
  });

  const InputConfig = computed<InputBoxProps>(() => {
    const base: Record<string, any> = {
      canInput: true,
      width: "100%",
      tipShowTime: () => false,
      suffixIcon: "zmdi-more",
      suffixIconFor: "click",
    };
    const topLevel: Record<string, any> = {};
    const rawProps = _instance?.vnode.props ?? {};
    for (const key of Object.keys(props)) {
      if (
        PICKER_OWN_PROP_KEYS.has(key) ||
        key === "value" ||
        key === "valueType" ||
        key === "readonly"
      ) {
        continue;
      }
      const val = (props as Record<string, any>)[key];
      // Vue 会给未传入的 Boolean prop 隐式补 false；只透传调用方显式给出的布尔值，
      // 避免隐式 canInput:false / flexAuto:false / autoI18n:false 覆盖底座默认。
      if (typeof val === "boolean") {
        const kebabKey = key.replace(/[A-Z]/g, (ch) => "-" + ch.toLowerCase());
        if (!(key in rawProps) && !(kebabKey in rawProps)) continue;
      }
      topLevel[key] = val;
    }
    assignDefined(base, topLevel);
    const inputOverrides: Record<string, any> = { ...(props.input ?? {}) };
    delete inputOverrides.value;
    delete inputOverrides.valueType;
    delete inputOverrides.readonly;
    assignDefined(base, inputOverrides);

    base.value = InputDisplayValue.value;
    base.valueType = "val";
    base.readonly = IsReadonly.value;
    return base as InputBoxProps;
  });

  const DraftRowKeys = computed(() => _draft_values.value.map(toPickerRowKey));
  const DraftSingleRowKey = computed<TableRowID | undefined>(() =>
    _draft_values.value.length > 0
      ? toPickerRowKey(_draft_values.value[_draft_values.value.length - 1])
      : undefined
  );

  const ListConfig = computed<ListProps>(() => {
    const custom = (props.list ?? {}) as ListProps;
    const customGetText = custom.getText;
    const rows = CurrentViewEntries.value.map((it) => {
      let text = it.text;
      if (customGetText) {
        text =
          typeof customGetText === "string"
            ? String(_.get(it.raw, customGetText) ?? it.text)
            : String(customGetText(it.raw) ?? it.text);
      }
      return {
        ...it.raw,
        value: it.rowKey,
        text,
        icon: it.icon,
        tip: it.tip,
      };
    });
    return {
      ...custom,
      className: ["fit-parent", custom.className].filter(Boolean) as any,
      data: rows,
      multi: Multi.value,
      showChecker: custom.showChecker ?? Multi.value,
      getId: (row: Vars) => row?.value as TableRowID,
      getValue: undefined,
      getText: (row: Vars) => String(row?.text ?? ""),
      getIcon: (row: Vars) => row?.icon,
      getTip: (row: Vars) => row?.tip,
      currentId: Multi.value ? undefined : DraftSingleRowKey.value,
      checkedIds: Multi.value ? DraftRowKeys.value : undefined,
    } as ListProps;
  });

  const TableColumns = computed(() => {
    if (props.table?.columns?.length) {
      return props.table.columns;
    }
    return buildDefaultPickerColumns(CurrentRawRows.value);
  });

  const TableConfig = computed<TableProps>(() => {
    const custom = (props.table ?? {}) as TableProps;
    return {
      ...custom,
      columns: TableColumns.value,
      data: CurrentRawRows.value,
      multi: Multi.value,
      editable: custom.editable ?? false,
      columnResizable: custom.columnResizable ?? false,
      rightPadding: custom.rightPadding ?? 0,
      showChecker: custom.showChecker ?? Multi.value,
      getId: (row: Vars) => {
        const val = getRawOptionValue(row, 0);
        return toPickerRowKey(val);
      },
      currentId: Multi.value ? undefined : DraftSingleRowKey.value,
      checkedIds: Multi.value ? DraftRowKeys.value : undefined,
      style: { height: "100%", ...(custom.style ?? {}) },
    } as TableProps;
  });

  const PagerConfig = computed<PagerProps>(() => ({
    ...(props.pager ?? {}),
    pageNumber: _page_number.value,
    pageSize: _page_size.value,
    pageCount: _page_count.value,
    totalCount: _total_count.value,
    count: _count.value,
  }));

  const DialogTitle = computed(
    () => props.dialog?.title ?? DIALOG_I18N_PREFIX + "dialog-title"
  );
  const DialogIcon = computed(() => props.dialog?.icon ?? "zmdi-more");
  const DialogType = computed(() => props.dialog?.type ?? "primary");
  const DialogPosition = computed(() => props.dialog?.position ?? "center");
  const DialogTextOk = computed(() =>
    props.dialog?.textOk === undefined ? "i18n:ok" : props.dialog?.textOk
  );
  const DialogTextCancel = computed(() =>
    props.dialog?.textCancel === undefined ? "i18n:cancel" : props.dialog?.textCancel
  );
  const DialogStyle = computed(() => ({
    width: props.dialog?.width ?? "860px",
    height: props.dialog?.height ?? "560px",
    minWidth: props.dialog?.minWidth ?? "480px",
    minHeight: props.dialog?.minHeight ?? "320px",
    maxWidth: props.dialog?.maxWidth ?? "92vw",
    maxHeight: props.dialog?.maxHeight ?? "90vh",
    ...(props.dialog?.style ?? {}),
  }));
  const SearchPlaceholder = computed(() => DIALOG_I18N_PREFIX + "search-placeholder");
  const NoResultText = computed(() => DIALOG_I18N_PREFIX + "no-result");
  const LoadingText = computed(() => DIALOG_I18N_PREFIX + "loading");
  const QueryErrorText = computed(() => "Query failed");
  const RetryText = computed(() => DIALOG_I18N_PREFIX + "retry");
  const ClearText = computed(() => DIALOG_I18N_PREFIX + "clear");

  //-----------------------------------------------------
  // 事件响应
  //-----------------------------------------------------
  function onClickSuffixIcon() {
    if (IsReadonly.value) return;
    if (typeof InputConfig.value.suffixIconFor === "function") return;
    openDialog();
  }

  function onInputChange(payload: any) {
    if (IsReadonly.value) return;
    const text = payload === null || payload === undefined ? "" : String(payload);
    const encoded = encodeManualPickerInput(
      text,
      ManualOptionTexts.value,
      ValueType.value,
      Multi.value
    );
    if (!_.isEqual(props.value, encoded)) {
      emit("change", encoded);
    }
  }

  function onSearchInput(evt: Event) {
    const target = evt.target as HTMLInputElement | null;
    onKeywordChange(target?.value ?? "");
  }

  function onKeywordChange(keyword: string) {
    _keyword.value = keyword;
    if (!IsRemote.value) return;
    clearSearchTimer();
    _search_timer = setTimeout(() => {
      _search_timer = undefined;
      if (!_is_open.value) return;
      _page_number.value = 1;
      void loadRemoteRows();
    }, 300);
  }

  function onChangePageNumber(pageNumber: number) {
    if (!Number.isInteger(pageNumber) || pageNumber < 1) return;
    if (pageNumber === _page_number.value) return;
    clearSearchTimer();
    _page_number.value = pageNumber;
    void loadRemoteRows();
  }

  function onChangePageSize(pageSize: number) {
    const nextSize = normalizePickerPageSize(pageSize);
    if (nextSize === _page_size.value) return;
    clearSearchTimer();
    _page_size.value = nextSize;
    _page_number.value = 1;
    void loadRemoteRows();
  }

  function onRetryQuery() {
    if (!IsRemote.value) return;
    clearSearchTimer();
    void loadRemoteRows();
  }

  function onListSelect(payload: ListSelectEmitInfo) {
    applyExternalSelection(payload.checkedIds ?? [], payload.currentId);
  }

  function onTableSelect(payload: TableSelectEmitInfo) {
    applyExternalSelection(payload.checkedIds ?? [], payload.currentId);
  }

  function onViewClickCapture(evt: MouseEvent) {
    const entry = findEntryFromDomEvent(evt);
    if (!entry) return;
    toggleDraftEntry(entry);
    evt.stopPropagation();
  }

  function onViewDblClickCapture(evt: MouseEvent) {
    const entry = findEntryFromDomEvent(evt);
    if (!entry) return;
    evt.stopPropagation();
    if (!Multi.value) {
      _draft_values.value = [entry.value];
      confirmSelection();
    }
  }

  function onDialogKeydown(evt: KeyboardEvent) {
    if (!_is_open.value) return;
    if (evt.key === "Escape" && props.dialog?.escToClose !== false) {
      evt.preventDefault();
      evt.stopPropagation();
      closeDialog();
    }
  }

  function onMaskClick(evt: MouseEvent) {
    if (evt.target !== evt.currentTarget) return;
    if (props.dialog?.clickMaskToClose === true) {
      closeDialog();
    }
  }

  //-----------------------------------------------------
  // 数据改动
  //-----------------------------------------------------
  function openDialog() {
    if (IsReadonly.value) return;
    clearSearchTimer();
    cacheEntries(LocalEntries.value);
    _keyword.value = "";
    _page_number.value = 1;
    _page_size.value = normalizePickerPageSize(props.pageSize);
    _draft_values.value = decodePickerValue(
      props.value,
      ValueType.value,
      Multi.value
    );
    _error.value = "";
    _loading.value = false;
    _is_open.value = true;
    if (IsRemote.value) {
      void loadRemoteRows();
    }
    nextTick(() => {
      try {
        setup.getSearchInput()?.focus();
      } catch {
        // 焦点恢复尽力而为
      }
    });
  }

  function closeDialog(restoreFocus = true) {
    if (!_is_open.value) return;
    _is_open.value = false;
    clearSearchTimer();
    _request_seq++;
    _loading.value = false;
    _error.value = "";
    if (restoreFocus) {
      nextTick(() => {
        try {
          setup.getInnerInputElement()?.focus();
        } catch {
          // 焦点恢复尽力而为
        }
      });
    }
  }

  function dispose() {
    clearSearchTimer();
    _request_seq++;
    _is_open.value = false;
  }

  function confirmSelection() {
    const selected = _draft_values.value.slice();
    const newValue = encodePickerValue(selected, ValueType.value, Multi.value);
    if (!_.isEqual(props.value, newValue)) {
      emit("change", newValue);
    }
    if (selected.length > 0) {
      const rawRows = selected.map(
        (v) => resolveEntryForValue(v)?.raw ?? { value: v }
      );
      emit("select", Multi.value ? rawRows : rawRows[0]);
    }
    closeDialog();
  }

  function clearSelection() {
    if (!CanClear.value) return;
    _draft_values.value = [];
    const newValue = encodePickerValue([], ValueType.value, Multi.value);
    if (!_.isEqual(props.value, newValue)) {
      emit("change", newValue);
    }
    closeDialog();
  }

  function toggleDraftEntry(entry: PickerOptionEntry) {
    cacheEntries([entry]);
    if (!Multi.value) {
      _draft_values.value = [entry.value];
      return;
    }
    const idx = _draft_values.value.findIndex(
      (v) => getPickerValueKey(v) === entry.key
    );
    const next = _draft_values.value.slice();
    if (idx >= 0) {
      next.splice(idx, 1);
    } else {
      next.push(entry.value);
    }
    _draft_values.value = next;
  }

  function clearSearchTimer() {
    if (_search_timer !== undefined) {
      clearTimeout(_search_timer);
      _search_timer = undefined;
    }
  }

  function findEntryFromDomEvent(
    evt: MouseEvent
  ): PickerOptionEntry | undefined {
    const target = evt.target as HTMLElement | null;
    if (!target || typeof target.closest !== "function") return;
    // 行内交互控件与树展开指示器必须放行给子组件/按钮自身处理，
    // 不能在祖先捕获阶段被草稿选中拦截（否则按钮回调和树展开都不触发）。
    if (
      target.closest(
        'button, a, .ti-button, [role="button"], .as-indicator, .column-resize-hdl, input, textarea, select'
      )
    ) {
      return;
    }
    if (ViewMode.value === "list") {
      const $item = target.closest(".list-item");
      if (!$item || !$item.parentElement) return;
      const siblings = Array.from($item.parentElement.children).filter((el) =>
        el.classList.contains("list-item")
      );
      const index = siblings.indexOf($item);
      return CurrentViewEntries.value[index];
    }
    if (target.closest(".column-resize-hdl")) return;
    if (target.closest("input, textarea, select")) return;
    const $cell = target.closest("[row-index]");
    if (!$cell) return;
    const index = Number($cell.getAttribute("row-index"));
    if (!Number.isInteger(index) || index < 0) return;
    return CurrentViewEntries.value[index];
  }

  function resolveEntryForValue(value: any): PickerOptionEntry | undefined {
    const key = getPickerValueKey(value);
    const cached = _row_cache.get(key);
    if (cached) return cached;
    const fromLocal = LocalEntries.value.find((it) => it.key === key);
    if (fromLocal) return fromLocal;
    return CurrentViewEntries.value.find((it) => it.key === key);
  }

  function cacheEntries(entries: PickerOptionEntry[]) {
    let changed = false;
    for (const entry of entries) {
      _row_cache.set(entry.key, entry);
      changed = true;
    }
    if (changed) _cache_tick.value++;
  }

  function _resolveCheckedEntry(rawKey: any): PickerOptionEntry | undefined {
    const direct = CurrentViewEntries.value.find(
      (it) =>
        it.rowKey === rawKey ||
        it.value === rawKey ||
        getPickerValueKey(it.value) === getPickerValueKey(rawKey)
    );
    return direct;
  }

  function applyExternalSelection(checkedIds: any[], currentId?: any) {
    if (!Multi.value) {
      const candidate = checkedIds.length > 0 ? checkedIds[0] : currentId;
      const entry =
        candidate !== undefined && candidate !== null
          ? _resolveCheckedEntry(candidate)
          : undefined;
      _draft_values.value = entry ? [entry.value] : [];
      return;
    }
    const pageKeys = new Set(CurrentViewEntries.value.map((it) => it.key));
    const next = _draft_values.value.filter(
      (v) => !pageKeys.has(getPickerValueKey(v))
    );
    const added = new Set(next.map((v) => getPickerValueKey(v)));
    for (const rawId of checkedIds) {
      const entry = _resolveCheckedEntry(rawId);
      if (!entry || added.has(entry.key)) continue;
      next.push(entry.value);
      added.add(entry.key);
    }
    _draft_values.value = next;
  }

  //-----------------------------------------------------
  // 远程操作
  //-----------------------------------------------------
  async function loadRemoteRows(): Promise<void> {
    const queryFn = props.query;
    if (!queryFn) return;
    const seq = ++_request_seq;
    const params: InputPickerQuery = {
      keyword: _keyword.value,
      pageNumber: _page_number.value,
      pageSize: _page_size.value,
      vars: props.queryVars,
    };
    _loading.value = true;
    _error.value = "";
    try {
      const result = await queryFn(params);
      if (seq !== _request_seq || !_is_open.value) return;
      const data = Array.isArray(result?.data) ? result.data : [];
      const totalCount = Number.isFinite(result?.totalCount)
        ? result.totalCount
        : data.length;
      const pageCount =
        Number.isFinite(result?.pageCount) && (result?.pageCount ?? -1) >= 0
          ? result.pageCount!
          : Math.ceil(totalCount / params.pageSize);
      const count = Number.isFinite(result?.count)
        ? result.count!
        : data.length;
      _remote_rows.value = data;
      _total_count.value = totalCount;
      _page_count.value = pageCount;
      _count.value = count;
      _error.value = "";
      cacheEntries(RemoteEntries.value);
    } catch {
      if (seq !== _request_seq || !_is_open.value) return;
      _error.value = "Query failed";
    } finally {
      if (seq === _request_seq) {
        _loading.value = false;
      }
    }
  }

  //-----------------------------------------------------
  // 暴露接口
  //-----------------------------------------------------
  return {
    // 计算属性
    ValueType,
    Multi,
    IsReadonly,
    CanClear,
    IsRemote,
    ViewMode,
    TopClass,
    TopStyle,
    IsOpen: computed(() => _is_open.value),
    Keyword: computed(() => _keyword.value),
    DraftValues: computed(() => _draft_values.value),
    IsLoading: computed(() => _loading.value),
    ErrorText: computed(() => _error.value),
    CurrentViewEntries,
    InputDisplayValue,
    InputConfig,
    ListConfig,
    TableConfig,
    PagerConfig,
    DialogTitle,
    DialogIcon,
    DialogType,
    DialogPosition,
    DialogTextOk,
    DialogTextCancel,
    DialogStyle,
    SearchPlaceholder,
    NoResultText,
    LoadingText,
    QueryErrorText,
    RetryText,
    ClearText,
    // 事件响应
    onClickSuffixIcon,
    onInputChange,
    onSearchInput,
    onKeywordChange,
    onChangePageNumber,
    onChangePageSize,
    onRetryQuery,
    onListSelect,
    onTableSelect,
    onViewClickCapture,
    onViewDblClickCapture,
    onDialogKeydown,
    onMaskClick,
    // 数据改动
    openDialog,
    closeDialog,
    dispose,
    confirmSelection,
    clearSelection,
  };
}

export type InputPickerApi = ReturnType<typeof useInputPickerApi>;
