import _com_set_action from "../lib/action/all-actions";
import _com_set_edit from "../lib/edit/all-edit";
import _com_set_input from "../lib/input/all-input";
import _com_set_shelf from "../lib/shelf/all-shelf";
import _com_set_tile from "../lib/tile/all-tiles";
import _com_set_view from "../lib/view/all-views";
import { _put_com_set } from "./registry-store";

/**
 * 默认全量预填（76 个注册键）：
 * 仅由包根入口（src/index.ts）与测试环境显式调用；按需运行时入口 ./runtime 不加载本模块。
 * 不在本模块顶层自动执行：package.json 声明 sideEffects 白名单后，Rollup 会把纯副作用 import 摇掉。
 */
export function installDefaultTiComs(onlyIfAbsent = false): void {
  _put_com_set(_com_set_action, onlyIfAbsent);
  _put_com_set(_com_set_edit, onlyIfAbsent);
  _put_com_set(_com_set_input, onlyIfAbsent);
  _put_com_set(_com_set_shelf, onlyIfAbsent);
  _put_com_set(_com_set_tile, onlyIfAbsent);
  _put_com_set(_com_set_view, onlyIfAbsent);
}
