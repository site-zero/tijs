import _ from "lodash";
import { createApp } from "vue";
import { PopPosition } from "../../_type/core-types";
import { Dom } from "../../core";
import { ToastProps } from "./ti-toast-types";
import TiToast from "./TiToast.vue";

/**
 * 弹出一个轻提示。返回的 Promise 在该提示关闭并销毁后 resolve。
 */
export async function Toast(content: string, setup: ToastProps = {}): Promise<void> {
  return openToast(_.assign({ content }, setup));
}

/**
 * 打开一个轻提示（按 props 配置）。返回的 Promise 在提示销毁后 resolve。
 */
export async function openToast(props: ToastProps): Promise<void> {
  const pos = props.position || "top";
  const $toa = prepareToastItemDom(pos);
  const $con = $toa.parentElement;

  return new Promise<void>((resolve) => {
    let released = false;
    const app = createApp(TiToast, {
      ...props,
      releaseDom: () => {
        if (released) return;
        released = true;
        app.unmount();
        Dom.remove($toa);
        // 位置容器为空时一并回收，避免页面上堆积全屏空的 .toast-con 层
        if ($con && $con.childElementCount === 0) {
          Dom.remove($con);
        }
        resolve();
      },
    });
    app.mount($toa);
  });
}

/**
 * 确保网页中存在对应位置的容器结构，并新建一个 `.toast-item` 挂载点：
 *
 * ```bash
 * <body>
 * |-- div.ti-toast-gasket
 * |   |-- div.toast-con.at-top
 * |   |   |-- div.toast-item  <-- 返回该节点
 * ```
 */
function prepareToastItemDom(pos: PopPosition): HTMLElement {
  const $body = document.body;
  let $gask = Dom.find(":scope > .ti-toast-gasket", $body) as HTMLElement;
  if (!$gask) {
    $gask = Dom.createElement({
      $p: $body,
      tagName: "div",
      className: "ti-toast-gasket",
    });
  }
  let $con = Dom.find(`:scope > .toast-con.at-${pos}`, $gask) as HTMLElement;
  if (!$con) {
    $con = Dom.createElement({
      $p: $gask,
      tagName: "div",
      className: `toast-con at-${pos}`,
    });
  }

  return Dom.createElement({
    $p: $con,
    tagName: "div",
    className: `toast-item`,
  });
}
