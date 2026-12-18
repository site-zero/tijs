import { InputBoxApi } from "../ti-input-box3-types";

/**
 *
 * @param api
 * @param input
 */
export function try_clear_value(api: InputBoxApi) {
  // 只读时不允许改值：清除图标虽然可见，但点击不应产生任何动作
  if (api.isReadonly.value) {
    return;
  }
  api.setFocused(false);
  api.tryNotifyChange(null);
  api.setCurrentItem(null);
  api.clearLastHints();
}
