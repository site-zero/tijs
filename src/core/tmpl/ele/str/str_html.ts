import { StrConvertor } from "../../../../_type";

export const str_html: StrConvertor = (input): string => {
  // 先处理 &，避免把后续转义产生的 & 再转义一次
  let s = input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
  // 统一换行符，再转换为 <br>
  s = s.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return s.replace(/\n/g, "<br>");
};
