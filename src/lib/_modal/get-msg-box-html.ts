import { IconInput, LogicType, Vars } from "../../_type";
import { Dom, I18n, Icons } from "../../core";

export type MsgBoxHtmlOptions = {
  msg: string;
  type: LogicType;
  bodyIcon: IconInput | undefined;
  msgAsHtml: boolean;
  mainSuffixHtml?: string;
  vars?: Vars;
};

export function __get_msg_box_html(options: MsgBoxHtmlOptions) {
  let { msg, type, bodyIcon, msgAsHtml, mainSuffixHtml, vars } = options;

  // Build text
  const msgWithI18n = vars ? I18n.textf(msg, vars) : I18n.text(msg);

  // Resolve icon: 显式传空串 / null 表示不显示图标；undefined 按 LogicType 取对应逻辑图标
  let iconHtml = "";
  if (bodyIcon !== undefined && bodyIcon !== null && bodyIcon !== "") {
    iconHtml = Icons.iconHtml(bodyIcon, { dft: "@info" });
  } else if (bodyIcon === undefined) {
    iconHtml = Icons.iconHtml("@" + (type || "info"), { dft: "@info" });
  }

  const hasMsgIcon = !!iconHtml;
  const msgClass = [
    hasMsgIcon ? "with-msg-icon" : "no-msg-icon",
    `color-as-${type || "info"}`,
  ];

  const html = [
    `<div class="ti-msg-box ${msgClass.join(" ")}">`,
  ] as string[];

  if (hasMsgIcon) {
    html.push("<aside>");
    html.push(iconHtml);
    html.push("</aside>");
  }

  html.push("<main>");
  html.push(msgAsHtml ? msgWithI18n : Dom.textToHtml(msgWithI18n));
  if (mainSuffixHtml) {
    html.push(mainSuffixHtml);
  }
  html.push("</main></div>");

  return html.join("\n");
}
