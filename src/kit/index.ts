/**
 * @site0/tijs/kit —— 面向伴随组件库（如 @site0/ti-walnut）的运行时配套物料入口。
 *
 * 特性：
 * - 只导出纯叶子工具、hooks、弹窗调用与配套内建 SFC，顶层零组件预填副作用；
 * - 在 ./runtime 构建中作为同次 Rollup 多入口之一编译，与 @site0/tijs/runtime 共享 common chunks（模块单例一致）；
 * - 消费端可对该入口继续做语句级摇树。
 */
export { Alert } from "../lib/_modal/support/lib-app-alert";
export { AlertError } from "../lib/_modal/support/lib-app-alert";
export * as Alg from "../core/alg/ti-alg";
export { BUS_KEY } from "../_type/core-types";
export * as Be from "../core/web/behaviors/index";
export { Confirm } from "../lib/_modal/support/lib-app-confirm";
export * as CssUtils from "../core/web/web-css-utils";
export * as DateTime from "../core/time/datetime";
export * as Dicts from "../core/dict/ti-dict";
export * as Dom from "../core/web/web-dom";
export { ENV_KEYS } from "../core/_top/ti-env";
export * as I18n from "../core/text/ti-i18n";
export * as Icons from "../core/_top/ti-icons";
export * as Match from "../core/match/ti-match";
export { Prompt } from "../lib/_modal/support/lib-app-prompt";
export * as Str from "../core/text/ti-str";
export { TI_APP_TIPS } from "../lib/_tipbox/use-app-tips";
export { TI_TIP_API_KEY } from "../_type/core-types";
export { default as TiActionBar } from "../lib/action/actionbar/TiActionBar.vue";
export { TiComRace } from "../_type/core-types";
export { default as TiCrumb } from "../lib/tile/crumb/TiCrumb.vue";
export { default as TiForm } from "../lib/shelf/form/TiForm.vue";
export { default as TiIcon } from "../lib/tile/icon/TiIcon.vue";
export { default as TiLayoutGrid } from "../lib/shelf/layout/grid/TiLayoutGrid.vue";
export { default as TiLayoutTabs } from "../lib/shelf/layout/tabs/TiLayoutTabs.vue";
export { default as TiList } from "../lib/view/list/TiList.vue";
export { default as TiLoading } from "../lib/view/loading/TiLoading.vue";
export { default as TiRoadblock } from "../lib/view/roadblock/TiRoadblock.vue";
export { default as TiSidebar } from "../lib/action/sidebar/TiSidebar.vue";
export * as TiStore from "../core/storage/ti-storage";
export { default as TiSwitcher } from "../lib/input/switcher/TiSwitcher.vue";
export { default as TiTable } from "../lib/view/table/TiTable.vue";
export { default as TiThumb } from "../lib/tile/thumb/TiThumb.vue";
export { default as TiUploadBar } from "../lib/tile/upload/bar/TiUploadBar.vue";
export { default as TiUploadTile } from "../lib/tile/upload/tile/TiUploadTile.vue";
export { default as TiWall } from "../lib/view/wall/TiWall.vue";
export * as Tmpl from "../core/tmpl/ti-tmpl";
export * as Util from "../core/util/index";
export { appendPath } from "../core/util/util-path";
export { applyFieldChangeDiff } from "../_type/lib-type-fields";
export { apply_conflict_list } from "../core/util/util-conflict";
export { buildConflictList } from "../core/util/util-conflict";
export { buildDifferentListItems } from "../core/util/util-diff";
export { evalPasswdStrength } from "../lib/input/passwd/support/eval-passwd-strength";
export { getEnv } from "../core/_top/ti-env";
export { installTiCoreI18n } from "../core/registry-store";
export { openAppModal } from "../lib/_modal/lib-app-modal";
export { setEnv } from "../core/_top/ti-env";
export { tiCheckComponent } from "../core/registry-store";
export { tiGetComponent } from "../core/registry-store";
export { tiPutComponents } from "../core/registry-store";
export { toAspectGap } from "../_type/core-types";
export { toAspectIconSize } from "../_type/core-types";
export { toAspectRadius } from "../_type/core-types";
export { toGender } from "../_type/core-type-util";
export { updateInstalledComponentsLangs } from "../core/registry-store";
export { useBoxAspect } from "../lib/input/box3/_fea/use-box-aspect";
export { useDocking } from "../lib/_features/use-docking";
export { useDropping } from "../lib/_features/use-dropping";
export { useKeep } from "../lib/_features/use-keep";
export { useObjColumns } from "../lib/_features/field/use-obj-columns";
export { useObjFields } from "../lib/_features/field/use-obj-fields";
export { useSelectable } from "../lib/_features/use-selectable";
export { useValuePipe } from "../lib/_features/use-value-pipe";
export { jsonClone } from "../core/util/util-lang";
export { apply_conflict } from "../core/util/util-conflict";
export { buildConflict } from "../core/util/util-conflict";
export { buildDifferentItem } from "../core/util/util-diff";
