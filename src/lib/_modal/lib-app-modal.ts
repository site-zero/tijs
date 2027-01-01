import _ from "lodash";
import { createApp } from "vue";
import { AppModalInitProps, AppModalProps, EleOptions } from "../../_type";
import { Dom } from "../../core";
import TiAppModal from "./TiAppModal.vue";

/**
 * 打开一个应用级模式对话框，返回关闭时携带的结果（取消/未带结果关闭为 undefined）。
 * 同一实例的 returnValue 与 releaseDom 均幂等保护，避免重复关闭导致重复卸载或多次 resolve。
 */
export async function openAppModal(props: AppModalProps): Promise<any> {
  const wrapperElment = {
    tagName: "div",
    className: "app-modal-wrapper",
    style: {
      position: "fixed",
      top: 0,
      left: 0,
    },
    $p: document.body,
  } as EleOptions;
  const $gasket = Dom.createElement(wrapperElment);

  return new Promise<any>((_resolve) => {
    let settled = false;
    let released = false;

    function returnValue(re?: any) {
      if (settled) {
        return;
      }
      settled = true;
      _resolve(_.isUndefined(re) ? undefined : _.cloneDeep(re));
    }

    function releaseDom() {
      if (released) {
        return;
      }
      released = true;
      app.unmount();
      Dom.remove($gasket);
    }

    const app = createApp(TiAppModal, {
      ...props,
      returnValue,
      releaseDom,
    } as AppModalInitProps);
    app.mount($gasket);
  });
}
