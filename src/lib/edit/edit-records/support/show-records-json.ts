import { AppModalProps, openAppModal, Vars } from "@site0/tijs";
import _ from "lodash";

/**
 * 用只读代码视图展示当前工作副本的格式化 JSON。
 */
export async function show_records_json(data: Vars[]) {
  let text = JSON.stringify(data ?? [], null, 2);
  let has_ace = typeof (globalThis as any).ace !== "undefined";

  let comType = has_ace ? "TiCodeEditor" : "TiHtmlSnippet";
  let comConf = has_ace
    ? {
        className: "cover-parent",
        type: "json",
        value: text,
        readonly: true,
      }
    : {
        className: "cover-parent",
        style: { overflow: "auto", padding: "12px" },
        content: [
          '<pre style="margin:0;white-space:pre;',
          "font-family:Consolas,'Courier New',monospace;",
          'line-height:1.5;font-size:14px;">',
          _.escape(text),
          "</pre>",
        ].join(""),
      };

  let modal: AppModalProps = {
    title: "i18n:ti-edit-records-json-title",
    icon: "zmdi-code",
    type: "primary",
    position: "center",
    width: "72%",
    minWidth: "640px",
    maxWidth: "1200px",
    height: "100%",
    minHeight: "360px",
    clickMaskToClose: true,
    textOk: null,
    textCancel: "i18n:close",
    // 默认 model 会把 result 写到 value，覆盖下面的 JSON 文本
    model: { data: null, event: null },
    comType,
    comConf,
  };

  await openAppModal(modal);
}
