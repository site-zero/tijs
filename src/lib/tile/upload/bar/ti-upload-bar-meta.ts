import type { App } from "vue";
import type { TiComInfo } from "../../../../_type/core-types";
import { TiComRace } from "../../../../_type/core-types";
import { COM_TYPES } from "../../../lib-com-types";
import example from "./example";
import type { ComGroup } from "../../../../core/load-mode";

export const en_us = {
  "com-name": "Upload Bar",
  "example-in-progress": "In Progress",
  "example-nil": "Nil Value",
  "upload": "Upload",
  "clean": "Clean",
  "stop": "Stop",
  "choose": "Choose Uploaded Files",
};
export const zh_cn = {
  "com-name": "上传条",
  "example-in-progress": "带进度条",
  "example-nil": "空值",
  "upload": "上传",
  "clean": "清除",
  "stop": "停止",
  "choose": "选择已上传文件",
};
export const COM_TYPE = COM_TYPES.UploadBar;

/** TiUploadBar 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiUploadBarMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: "@com-upload-bar",
  race: TiComRace.TILE,
  name: COM_TYPE,
  text: "i18n:ti-upload-bar-com-name",
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  liveStyle: {
    width: "62%",
    minWidth: "300px",
    maxWidth: "500px",
    padding: "20px",
  },
  defaultProps: "simple",
  exampleProps: [example.simple, example.inProgress, example.nil],
  exampleModel: {
    "upload": "upload",
    "clear": "clear",
    "fire": "fire",
    "stop-upload": "stop-upload",
  },
  group: "upload" as const,
};