import _ from "lodash";
import {
  FileIconInfo,
  Iconable,
  IconInput,
  IconObj,
  ImageIconObj,
  SvgIconObj,
  Vars,
  toLogicColor,
} from "../../_type";
import { CssUtils } from "../web/";
import { BUILTIN_COM_LOGICAL_ICONS } from "./ti-icon-builtin-coms";

/**
 * 图标解析与注册中心。
 *
 * 输入（`IconInput` / `Iconable`）支持五种形式：
 * 1. 逻辑图标：`"@user"`（查逻辑图标注册表键 `"user"`）；
 * 2. 文件图标：`"file:pdf"`、`"mime:text/plain"`、`{ type: "file", value }`（或 `Iconable`）；
 * 3. 字体图标：`"zmdi-close"`、`"fas-user"`、`"fa-user"`、`"fa-solid fa-flag"` 或 `{ type: "font", value }`；
 * 4. Emoji：`"😀"` 或 `{ type: "emoji", value }`；
 * 5. image / svg：`{ type: "image" | "svg", value, link? }` 或对应 URL / 内联 SVG 字符串。
 *
 * 所有输入都经 `toIconObj` 归一化为四种 `IconObj`（`font | image | emoji | svg`）之一；
 * 需要 HTML 字符串（非 `TiIcon` 场景）统一用 `iconHtml`。
 */

//-----------------------------------
// 常量与类型
//-----------------------------------

/** 全局默认逻辑图标键（未命中或空输入的最终回退）。 */
export const DEFAULT_LOGICAL_ICON_KEY = "default";

/** 默认文件逻辑图标键（文件图标解析的最终回退）。 */
export const DEFAULT_FILE_LOGICAL_KEY = "file";

/** 兜底字体图标（即使 `@default` 也被删掉时仍保证返回可用图标）。 */
const FALLBACK_FONT_VALUE = "zmdi-cake";

/** 解析递归深度上限（防御文件映射别名自引用等非逻辑键环路）。 */
const MAX_RESOLVE_DEPTH = 40;

export type IconHtmlOptions = {
  /** 输入为空或无法解析时的回退图标。 */
  dft?: IconInput;
  /** 追加/覆盖到根图标标签上的内联样式。 */
  style?: Vars;
  /** 追加到根图标标签上的 class。 */
  className?: any;
};

type ResolveState = {
  seenLogical: Set<string>;
  depth: number;
  warnOnMissing: boolean;
  /** 调用方传入的回退图标（文件映射未命中时先于内置 @file 回退）。 */
  dftInput?: IconInput;
};

type InternalFileInfo = FileIconInfo & { name?: string };

//-----------------------------------
// 内置默认数据（只读源；resetIcons 从这里重建可变注册表）
//-----------------------------------

const BUILTIN_FILE_LOGICAL_ICONS: Record<string, string> = {
  file: "far-file",
  folder: "fas-folder",
  "file-archive": "fas-file-archive",
  "file-pdf": "far-file-pdf",
  "file-word": "far-file-word",
  "file-excel": "far-file-excel",
  "file-csv": "fas-file-csv",
  "file-image": "far-file-image",
  "file-audio": "far-file-audio",
  "file-video": "far-file-video",
  "file-code": "far-file-code",
  "file-text": "far-file-alt",
  "file-css": "fab-css3",
  "file-html": "fab-html5",
  "file-js": "fab-js-square",
  "file-markdown": "fab-markdown",
  "file-python": "fab-python",
  "file-android": "zmdi-android",
  "file-apple": "fab-apple",
  "file-windows": "zmdi-windows",
  "file-less": "fab-first-order-alt",
  "file-sql": "fas-file-fragment",
  "file-rss": "fas-rss-square",
  "file-sass": "fab-first-order",
  "file-app": "fas-window-maximize",
  "file-flask": "fas-flask",
  "file-youtube": "fab-youtube",
  "file-globe": "zmdi-globe-alt",
  "file-article": "zmdi-file-text",
  "file-sign": "fas-file-signature",
};

/** 原 NAMES 键 + 控件内部共享的结构图标逻辑键（扁平 kebab-case）。 */
const BUILTIN_UI_LOGICAL_ICONS: Record<string, string> = {
  default: FALLBACK_FONT_VALUE,
  user: "zmdi-account",
  add: "zmdi-plus",
  alert: "zmdi-notifications-none",
  backward: "zmdi-chevron-left",
  close: "zmdi-close",
  confirm: "zmdi-help",
  create: "zmdi-audio",
  del: "zmdi-delete",
  done: "fas-thumbs-up",
  download: "zmdi-download",
  edit: "zmdi-edit",
  error: "zmdi-alert-octagon",
  forward: "zmdi-chevron-right",
  help: "zmdi-help-outline",
  info: "zmdi-info-outline",
  loading: "fas fa-spinner fa-spin",
  moved: "zmdi-gamepad",
  processing: "zmdi-settings zmdi-hc-spin",
  ok: "zmdi-check-circle",
  prompt: "zmdi-keyboard",
  refresh: "zmdi-refresh",
  removed: "far-trash-alt",
  setting: "zmdi-settings",
  success: "zmdi-check-circle",
  track: "zmdi-notifications-none",
  warn: "zmdi-alert-triangle",
  // 常用同义别名（@ 前缀表示逻辑键引用）
  danger: "@error",
  settings: "@setting",
  cancel: "@close",
  // 输入控件 / 通用动作
  clear: "zmdi-minus",
  copy: "zmdi-copy",
  open: "zmdi-open-in-new",
  more: "zmdi-more",
  save: "far-save",
  search: "zmdi-search",
  upload: "zmdi-upload",
  send: "zmdi-mail-send",
  attach: "zmdi-attachment",
  // 方向与分页
  "caret-left": "zmdi-caret-left",
  "caret-right": "zmdi-caret-right",
  "caret-down": "zmdi-caret-down",
  "caret-up": "zmdi-caret-up",
  "chevron-left": "zmdi-chevron-left",
  "chevron-right": "zmdi-chevron-right",
  "chevron-down": "zmdi-chevron-down",
  "pager-first": "zmdi-skip-previous",
  "pager-prev": "zmdi-chevron-left",
  "pager-next": "zmdi-chevron-right",
  "pager-last": "zmdi-skip-next",
  // 勾选与消息状态（LogicType 默认可直接用同名逻辑键）
  "check-on": "zmdi-check-square",
  "check-off": "zmdi-square-o",
  disable: "zmdi-alert-octagon",
  text: "zmdi-info-outline",
  number: "zmdi-n-1-square",
  primary: "zmdi-info-outline",
  secondary: "zmdi-info-outline",
  tip: "zmdi-info",
  star: "fas-star",
  fog: "zmdi-blur",
  question: "fas-question",
  // 评分与富文本状态栏结构图标
  "star-full": "fas-star",
  "star-half": "fas-star-half-alt",
  "star-empty": "far fa-star",
  "doc-node": "fa-solid fa-file",
  "selection-anchor": "fa-solid fa-anchor",
  "selection-head": "fa-solid fa-hand-pointer",
  "mark-pen": "fa-solid fa-marker",
  "text-cursor": "fa-solid fa-i-cursor",
  // 输入控件补充图标
  "edit-field": "fa-regular fa-pen-to-square",
  "copy-outline": "far fa-copy",
  // 第二批组件结构图标逻辑键
  "toast-pin": "fa-solid fa-thumbtack",
  "eye": "zmdi-eye",
  "eye-off": "zmdi-eye-off",
  "loading-gear": "fas fa-cog fa-spin",
  "transfer-right": "fa-angles-right",
  "transfer-left": "fa-angles-left",
  "folder-open": "fas-folder-open",
  "map-zoom": "fas fa-search-location",
  "map-center": "fas fa-arrows-alt",
  "map-lat-range": "fas fa-arrows-alt-v",
  "map-lng-range": "fas fa-arrows-alt-h",
  "map-pointer": "fas fa-map-marker",
  "map-click": "fas fa-mouse",
  "move-up": "zmdi-long-arrow-up",
  "move-down": "zmdi-long-arrow-down",
  "move-to-head": "zmdi-long-arrow-tab zmdi-hc-flip-horizontal",
  "move-to-tail": "zmdi-long-arrow-tab",
  "view-code": "zmdi-code",
  "num-range-editor": "zmdi-collection-item-2",
  "map-point-edit": "fas-map-location-dot",
  "map-point-clear": "fas-trash-alt",
  "more-vertical": "fas-ellipsis-vertical",};

const BUILTIN_FILE_TYPE_MAP: Record<string, string> = {
  "7z": "@file-archive",
  apk: "@file-android",
  bin: "@file",
  css: "@file-css",
  csv: "@file-csv",
  doc: "@file-word",
  docx: "@file-word",
  dmg: "@file-apple",
  exe: "@file-windows",
  gz: "@file-archive",
  hmaker_site: "@file-globe",
  html: "@file-html",
  js: "@file-js",
  sql: "@file-sql",
  json: "@file-code",
  less: "@file-less",
  md: "@file-markdown",
  mjs: "@file-js",
  mkv: "@file-video",
  mp: "@file-sign",
  mp3: "@file-audio",
  mp4: "@file-video",
  msi: "@file-windows",
  pdf: "@file-pdf",
  py: "@file-python",
  rar: "@file-archive",
  rss: "@file-rss",
  sass: "@file-sass",
  tar: "@file-archive",
  tgz: "@file-archive",
  comt: "@file-flask",
  wnml: "@file-code",
  xls: "@file-excel",
  xlsx: "@file-excel",
  xml: "@file-code",
  youtube: "@file-youtube",
  zip: "@file-archive",
  category: "@folder",
  article: "@file-article",
};

const BUILTIN_MIME_MAP: Record<string, string> = {
  audio: "@file-audio",
  image: "@file-image",
  text: "@file-text",
  video: "@file-video",
  application: "@file-app",
  "application/pdf": "@file-pdf",
  "application/zip": "@file-archive",
  "application/x-zip-compressed": "@file-archive",
  "application/x-javascript": "@file-js",
  "text/javascript": "@file-js",
  "text/css": "@file-css",
  "text/html": "@file-html",
  "application/vnd.ms-excel": "@file-excel",
  "application/json": "@file-code",
};

/** race → 默认逻辑键；应用覆盖 @file / @folder 即可换文件/目录默认图标。 */
const RACE_LOGICAL_MAP: Record<string, string> = {
  FILE: "@file",
  DIR: "@folder",
};

//-----------------------------------
// 可变注册表（模块级单例）
//-----------------------------------

const logicalRegistry = new Map<string, IconInput>();
const fileTypeRegistry = new Map<string, IconInput>();
const mimeRegistry = new Map<string, IconInput>();
const warnedMissingLogical = new Set<string>();

//-----------------------------------
// 键规范化工具
//-----------------------------------

/** 逻辑键规范化：去掉前导 `@`、首尾空白。 */
export function normalizeLogicalKey(name: string): string {
  return String(name ?? "")
    .trim()
    .replace(/^@/, "");
}

/** 文件类型键规范化：去前导点、转小写；带点路径/文件名取最后一段扩展名。 */
export function normalizeFileTypeKey(tp: string): string {
  let k = String(tp ?? "")
    .trim()
    .toLowerCase()
    .replace(/^\.+/, "");
  const dot = k.lastIndexOf(".");
  if (dot >= 0 && dot < k.length - 1) {
    k = k.slice(dot + 1);
  }
  return k;
}

/** MIME 键规范化：去 `;` 参数、转小写。 */
export function normalizeMimeKey(mime: string): string {
  return String(mime ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
}

//-----------------------------------
// 注册与注销：逻辑图标
//-----------------------------------

function cloneInputValue(input: IconInput): IconInput {
  if (input && typeof input === "object") {
    const re: any = { ...input };
    if (input.style) re.style = { ...input.style };
    return re;
  }
  return input;
}

function cloneIconObj(icon: IconObj): IconObj {
  const re: any = { ...icon };
  if (icon.style) re.style = { ...icon.style };
  if (Array.isArray(icon.topClass)) re.topClass = [...icon.topClass];
  return re as IconObj;
}

export function registerIcon(name: string, icon: IconInput): void {
  const key = normalizeLogicalKey(name);
  if (!key) {
    throw new Error("[TiJS Icons] Logical icon key must not be empty.");
  }
  logicalRegistry.set(key, cloneInputValue(icon));
}

export function registerIcons(map: Record<string, IconInput>): void {
  if (!map) return;
  for (const [name, icon] of Object.entries(map)) {
    registerIcon(name, icon);
  }
}

export function hasLogicalIcon(name: string): boolean {
  const key = normalizeLogicalKey(name);
  return !!key && logicalRegistry.has(key);
}

export function unregisterIcon(name: string): boolean {
  const key = normalizeLogicalKey(name);
  return key ? logicalRegistry.delete(key) : false;
}

export function getLogicalIcon(name: string): IconObj | undefined {
  const icon = resolveLogicalIcon(name, makeState(false));
  return icon ? cloneIconObj(icon) : undefined;
}

//-----------------------------------
// 注册与注销：文件类型图标
//-----------------------------------

export function registerFileTypeIcon(tp: string, icon: IconInput): void {
  const key = normalizeFileTypeKey(tp);
  if (!key) {
    throw new Error("[TiJS Icons] File type key must not be empty.");
  }
  fileTypeRegistry.set(key, cloneInputValue(icon));
}

export function registerFileTypeIcons(map: Record<string, IconInput>): void {
  if (!map) return;
  for (const [tp, icon] of Object.entries(map)) {
    registerFileTypeIcon(tp, icon);
  }
}

export function unregisterFileTypeIcon(tp: string): boolean {
  const key = normalizeFileTypeKey(tp);
  return key ? fileTypeRegistry.delete(key) : false;
}

export function getFileTypeIcon(tp?: string | null): IconObj | undefined {
  if (!tp) return undefined;
  const key = normalizeFileTypeKey(tp);
  if (!fileTypeRegistry.has(key)) return undefined;
  const icon = resolveInput(fileTypeRegistry.get(key), makeState(false));
  return icon ? cloneIconObj(icon) : undefined;
}

//-----------------------------------
// 注册与注销：MIME 图标
//-----------------------------------

export function registerMimeIcon(mime: string, icon: IconInput): void {
  const key = normalizeMimeKey(mime);
  if (!key) {
    throw new Error("[TiJS Icons] MIME key must not be empty.");
  }
  mimeRegistry.set(key, cloneInputValue(icon));
}

export function registerMimeIcons(map: Record<string, IconInput>): void {
  if (!map) return;
  for (const [mime, icon] of Object.entries(map)) {
    registerMimeIcon(mime, icon);
  }
}

export function unregisterMimeIcon(mime: string): boolean {
  const key = normalizeMimeKey(mime);
  return key ? mimeRegistry.delete(key) : false;
}

export function getMimeIcon(mime?: string | null): IconObj | undefined {
  if (!mime) return undefined;
  const icon = resolveByMime(mime, makeState(false));
  return icon ? cloneIconObj(icon) : undefined;
}

/**
 * 重置逻辑图标、文件类型、MIME 三张注册表为内置默认集，
 * 同时清空缺键告警去重缓存（供应用重置与测试隔离）。
 */
export function resetIcons(): void {
  logicalRegistry.clear();
  fileTypeRegistry.clear();
  mimeRegistry.clear();
  warnedMissingLogical.clear();

  const logicalDefaults: Record<string, IconInput> = {
    ...BUILTIN_FILE_LOGICAL_ICONS,
    ...BUILTIN_UI_LOGICAL_ICONS,
    ...BUILTIN_COM_LOGICAL_ICONS,
  };
  for (const [k, v] of Object.entries(logicalDefaults)) {
    logicalRegistry.set(k, cloneInputValue(v));
  }
  for (const [k, v] of Object.entries(BUILTIN_FILE_TYPE_MAP)) {
    fileTypeRegistry.set(k, cloneInputValue(v));
  }
  for (const [k, v] of Object.entries(BUILTIN_MIME_MAP)) {
    mimeRegistry.set(k, cloneInputValue(v));
  }
}

resetIcons();

//-----------------------------------
// 内部解析：状态与基础工具
//-----------------------------------

function makeState(
  warnOnMissing: boolean,
  dftInput?: IconInput
): ResolveState {
  return { seenLogical: new Set(), depth: 0, warnOnMissing, dftInput };
}

function nextState(state: ResolveState): ResolveState {
  if (state.depth + 1 > MAX_RESOLVE_DEPTH) {
    throw new Error(
      "[TiJS Icons] Icon resolution exceeded max depth (possible circular file icon mapping)."
    );
  }
  return { ...state, depth: state.depth + 1 };
}

function warnMissingLogicalOnce(key: string, state: ResolveState): void {
  if (!state.warnOnMissing || warnedMissingLogical.has(key)) return;
  warnedMissingLogical.add(key);
  console.warn(`[TiJS Icons] Unregistered logical icon "@${key}", fallback to default.`);
}

function pickAttrs(raw: Record<string, any>): Partial<IconObj> {
  const attrs: Record<string, any> = {};
  if (raw.tip !== undefined) attrs.tip = raw.tip;
  if (raw.logicType !== undefined) attrs.logicType = raw.logicType;
  if (raw.topClass !== undefined) attrs.topClass = raw.topClass;
  if (raw.style !== undefined && raw.style !== null) {
    attrs.style = { ...raw.style };
  }
  return attrs as Partial<IconObj>;
}

function overlayAttrs(base: IconObj, raw: Record<string, any>): IconObj {
  const attrs = pickAttrs(raw);
  const re: any = { ...base };
  if (attrs.tip !== undefined) re.tip = attrs.tip;
  if (attrs.logicType !== undefined) re.logicType = attrs.logicType;
  if (attrs.topClass !== undefined) re.topClass = attrs.topClass;
  if (attrs.style) re.style = { ...(base.style || {}), ...attrs.style };
  return re as IconObj;
}

function isIconType(value: unknown): value is IconObj["type"] {
  return (
    typeof value === "string" &&
    /^(font|image|emoji|svg)$/.test(value)
  );
}

/** 纯 emoji 字符串（含变体选择符 ZWJ 序列、肤色修饰、旗帜与 keycap）。 */
const PURE_EMOJI_RE =
  /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F|\u200D|[\u{1F3FB}-\u{1F3FF}]|[0-9#*]\u20E3)+$/u;

export function isEmojiText(value: string): boolean {
  return PURE_EMOJI_RE.test(String(value ?? "").trim());
}

const IMAGE_EXT_RE =
  /\.(png|gif|jpe?g|webp|svg|ico|bmp|avif)([?#].*)?$/i;

//-----------------------------------
// 内部解析：逻辑键与文件映射
//-----------------------------------

function resolveLogicalIcon(
  name: string,
  state: ResolveState
): IconObj | undefined {
  const key = normalizeLogicalKey(name);
  if (!key) return undefined;
  if (!logicalRegistry.has(key)) {
    warnMissingLogicalOnce(key, state);
    return undefined;
  }
  if (state.seenLogical.has(key)) {
    const chain = [...state.seenLogical, key]
      .map((k) => "@" + k)
      .join(" -> ");
    throw new Error(
      `[TiJS Icons] Circular logical icon reference detected: ${chain}`
    );
  }
  const subState = nextState(state);
  subState.seenLogical = new Set(state.seenLogical).add(key);
  const raw = logicalRegistry.get(key) as IconInput;
  return resolveInput(raw, subState);
}

function resolveRegistryMapEntry(
  map: Map<string, IconInput>,
  key: string,
  state: ResolveState
): IconObj | undefined {
  if (!key || !map.has(key)) return undefined;
  return resolveInput(map.get(key), nextState(state));
}

function resolveByMime(
  mime: string | undefined,
  state: ResolveState
): IconObj | undefined {
  const mimeKey = normalizeMimeKey(mime || "");
  if (!mimeKey) return undefined;
  const exact = resolveRegistryMapEntry(mimeRegistry, mimeKey, state);
  if (exact) return exact;
  const slash = mimeKey.indexOf("/");
  if (slash > 0) {
    const group = mimeKey.slice(0, slash);
    if (group !== mimeKey) {
      return resolveRegistryMapEntry(mimeRegistry, group, state);
    }
  }
  return undefined;
}

function resolveFile(
  info: InternalFileInfo,
  state: ResolveState,
  fallbackToDefaultFile: boolean
): IconObj | undefined {
  const tpKey = info.tp ? normalizeFileTypeKey(info.tp) : "";
  if (tpKey) {
    const byType = resolveRegistryMapEntry(fileTypeRegistry, tpKey, state);
    if (byType) return byType;
  }
  const byMime = resolveByMime(info.mime, state);
  if (byMime) return byMime;

  const race = String(info.race ?? "")
    .trim()
    .toUpperCase();
  if (race && RACE_LOGICAL_MAP[race]) {
    const byRace = resolveLogicalIcon(RACE_LOGICAL_MAP[race], state);
    if (byRace) return byRace;
  }

  if (info.name) {
    const nameKey = normalizeLogicalKey(info.name);
    if (logicalRegistry.has(nameKey)) {
      const byName = resolveLogicalIcon(nameKey, state);
      if (byName) return byName;
    }
  }

  if (fallbackToDefaultFile) {
    if (state.dftInput !== undefined && state.dftInput !== null) {
      const byDft = resolveInput(
        state.dftInput,
        { ...state, dftInput: undefined }
      );
      if (byDft) return byDft;
    }
    return resolveLogicalIcon(DEFAULT_FILE_LOGICAL_KEY, state);
  }
  return undefined;
}

//-----------------------------------
// 内部解析：任意输入
//-----------------------------------

function resolveFileInput(
  raw: { value?: unknown } & Record<string, any>,
  state: ResolveState
): IconObj | undefined {
  const val = raw.value;
  if (val === undefined || val === null || val === "") {
    return resolveFile({}, state, true);
  }
  if (typeof val === "string") {
    const s = val.trim();
    if (!s) return resolveFile({}, state, true);
    return resolveFile(
      s.includes("/") ? { mime: s } : { tp: s },
      state,
      true
    );
  }
  if (typeof val === "object" && !Array.isArray(val)) {
    const v = val as Record<string, any>;
    return resolveFile(
      { tp: v.tp, mime: v.mime, race: v.race },
      state,
      true
    );
  }
  return undefined;
}

function resolveConcreteObj(
  raw: Record<string, any>
): IconObj | undefined {
  const tp = raw.type as IconObj["type"];
  if (tp === "font") {
    const val = raw.value ?? raw.className;
    if (typeof val !== "string" || !val.trim()) return undefined;
    return {
      ...pickAttrs(raw),
      type: "font",
      value: val.trim(),
    } as IconObj;
  }
  if (tp === "emoji") {
    const val = raw.value;
    if (typeof val !== "string" || !val) return undefined;
    return {
      ...pickAttrs(raw),
      type: "emoji",
      value: val,
    } as IconObj;
  }
  if (tp === "image") {
    const val = raw.value ?? raw.src;
    if (typeof val !== "string" || !val) return undefined;
    return {
      ...pickAttrs(raw),
      type: "image",
      value: val,
      link: raw.link ?? true,
    } as IconObj;
  }
  if (tp === "svg") {
    const val = raw.value ?? raw.src;
    if (typeof val !== "string" || !val) return undefined;
    return {
      ...pickAttrs(raw),
      type: "svg",
      value: val,
      link: raw.link ?? false,
    } as IconObj;
  }
  return undefined;
}

function resolveInput(
  input: unknown,
  state: ResolveState
): IconObj | undefined {
  if (input === undefined || input === null) return undefined;

  if (typeof input === "string") {
    const s = input.trim();
    if (!s) return undefined;

    // 1. 逻辑图标引用
    if (s.startsWith("@")) {
      return resolveLogicalIcon(s, {
        ...nextState(state),
        warnOnMissing: true,
      });
    }
    // 2. 文件图标字符串快捷写法（排除 file:// 协议 URL）
    if (s.startsWith("file:") && !s.startsWith("file://")) {
      return resolveFile({ tp: s.slice(5) }, state, true);
    }
    if (s.startsWith("mime:")) {
      return resolveFile({ mime: s.slice(5) }, state, true);
    }
    // 3. Emoji / 内联 SVG
    if (isEmojiText(s)) return { type: "emoji", value: s };
    if (/^<svg[\s>]/i.test(s)) {
      return { type: "svg", value: s, link: false };
    }
    // 4. 图片 URL / data URI / 含 / 的路径
    if (/^data:image\//i.test(s) || IMAGE_EXT_RE.test(s) || s.includes("/")) {
      return { type: "image", value: s, link: true };
    }
    // 5. 字体图标
    return { type: "font", value: s };
  }

  if (typeof input === "object" && !Array.isArray(input)) {
    const raw = input as Record<string, any>;
    const tp = raw.type;

    // 文件图标对象 { type: "file", value?: ... }
    if (tp === "file") {
      const base = resolveFileInput(
        raw as { value?: unknown } & Record<string, any>,
        state
      );
      return base ? overlayAttrs(base, raw) : undefined;
    }

    // 四种具体 IconObj
    if (isIconType(tp)) {
      return resolveConcreteObj(raw);
    }

    // 兼容历史 Iconable（{ tp, type, mime, race, name, icon }）
    if (raw.icon) {
      const byIcon = resolveInput(raw.icon, nextState(state));
      if (byIcon) return overlayAttrs(byIcon, raw);
    }
    const legacyType =
      typeof tp === "string" && tp.trim() ? tp : undefined;
    return resolveFile(
      {
        tp: legacyType ?? raw.tp,
        mime: raw.mime,
        race: raw.race,
        name: raw.name,
      },
      state,
      false
    );
  }

  return undefined;
}

//-----------------------------------
// 公开解析与 HTML 渲染
//-----------------------------------

/**
 * 唯一归一化解析入口：把逻辑图标 / 文件图标 / 字体 / emoji / image / svg 等输入
 * 解析为具体 `IconObj`（`type` 为 `font | image | emoji | svg`，`value` 非空）。
 *
 * 回退顺序：`input` → `dft` → 逻辑键 `@default` → 内置兜底字体图标。
 */
export function toIconObj(
  input?: IconInput | Iconable | null,
  dft?: IconInput
): IconObj {
  const state = makeState(false, dft);
  const re =
    resolveInput(input, state) ??
    (dft !== undefined && dft !== null
      ? resolveInput(dft, state)
      : undefined) ??
    resolveLogicalIcon(DEFAULT_LOGICAL_ICON_KEY, makeState(false)) ?? {
      type: "font",
      value: FALLBACK_FONT_VALUE,
    };
  return cloneIconObj(re);
}

/**
 * 字体图标表达式 → `<i>` 的 class 字符串。
 * - 已含空格的完整 class 串原样保留（首段为 `zmdi-*` 时确保带基类 `zmdi`）；
 * - `fas-*` / `far-*` / `fab-*` → `<前缀> fa-*`；
 * - `fa-*` → `fa <原串>`；
 * - `zmdi-*` → `zmdi <原串>`；
 * - 其余原样返回。
 */
export function toFontClass(value: string): string {
  const s = String(value ?? "").trim();
  if (!s) return "";
  if (s.includes(" ")) {
    const tokens = s.split(/\s+/);
    if (tokens[0].startsWith("zmdi-") && tokens[0] !== "zmdi") {
      return "zmdi " + s;
    }
    return s;
  }
  const m = /^([a-zA-Z]+)-(.+)$/.exec(s);
  if (m) {
    const prefix = m[1].toLowerCase();
    if (prefix === "zmdi") return "zmdi " + s;
    if (prefix === "fa") return "fa " + s;
    if (/^fa[a-z]$/.test(prefix)) return `${prefix} fa-${m[2]}`;
  }
  return s;
}

/**
 * 取 image / svg 图标的 `<img src>` 地址。
 * `image` 且 `link:false` 时按裸 base64 处理（缺 `data:` 头则补 `image/png` 头）。
 */
export function toIconSrc(icon: ImageIconObj | SvgIconObj): string {
  const val = icon.value || "";
  if (
    icon.type === "image" &&
    icon.link === false &&
    !/^data:/i.test(val)
  ) {
    return "data:image/png;base64," + val;
  }
  return val;
}

/**
 * 生成图标对应的 HTML 字符串（供 `v-html`、富文本/markdown HTML、地图 marker 等非 `TiIcon` 场景使用）。
 * 四种类型分别输出 `<i>`、`<span>`、`<img>` 与包裹内联 SVG 的 `<span class="ti-icon-svg">`。
 * `svg` 的 `link:false` 内联模式会原样输出 SVG 源码，仅用于可信代码或注册表数据。
 */
export function iconHtml(
  input?: IconInput | Iconable | null,
  options: IconHtmlOptions = {}
): string {
  const icon = toIconObj(input, options.dft);

  const baseStyle: Vars = {};
  let tag = "i";
  let baseClass = "";
  let content = "";
  let src = "";

  if (icon.type === "font") {
    baseClass = toFontClass(icon.value);
  } else if (icon.type === "emoji") {
    tag = "span";
    baseClass = "ti-icon-emoji";
    content = _.escape(icon.value);
  } else if (icon.type === "image") {
    tag = "img";
    baseClass = "as-image";
    src = toIconSrc(icon);
    _.assign(baseStyle, {
      width: "1em",
      height: "1em",
      objectFit: "contain",
    });
  } else if (icon.link === false) {
    // 内联 SVG：用 wrapper span 控制尺寸与继承颜色
    baseClass = "ti-icon-svg";
    baseStyle.display = "inline-flex";
    baseStyle.width = "1em";
    baseStyle.height = "1em";
    baseStyle.alignItems = "center";
    baseStyle.justifyContent = "center";
    baseStyle.verticalAlign = "middle";
    content = icon.value;
  } else {
    // SVG 链接：走 <img>
    tag = "img";
    baseClass = "as-image as-svg-link";
    src = icon.value;
    _.assign(baseStyle, {
      width: "1em",
      height: "1em",
      objectFit: "contain",
    });
  }

  const style = CssUtils.mergeStyles([
    baseStyle,
    icon.style || {},
    options.style || {},
  ]);
  if (!style.color && icon.logicType) {
    style.color = toLogicColor(icon.logicType);
  }

  const clsMap = CssUtils.mergeClassName(
    baseClass,
    icon.topClass,
    options.className
  ) as Record<string, any>;
  const cls = Object.keys(clsMap).join(" ");
  const clsAttr = cls ? ` class="${_.escape(cls)}"` : "";
  const cssText = String(CssUtils.renderCssRule(style));
  const styleAttr = cssText ? ` style="${_.escape(cssText)}"` : "";
  const tipAttr = icon.tip
    ? ` data-tip="${_.escape(icon.tip)}"`
    : "";

  if (tag === "img") {
    return `<img src="${_.escape(src)}"${clsAttr}${styleAttr}${tipAttr} />`;
  }
  if (icon.type === "emoji" || icon.type === "svg") {
    return `<span${clsAttr}${styleAttr}${tipAttr}>${content}</span>`;
  }
  return `<i${clsAttr}${styleAttr}${tipAttr}></i>`;
}
