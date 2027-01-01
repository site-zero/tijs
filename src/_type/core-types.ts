import _ from "lodash";
import { App, DefineComponent, InjectionKey, Ref } from "vue";
import { ActionBarProps, BlockOverflowMode, TipsApi } from "../lib";
import { FieldComProps } from "./lib-type-fields";

export type DocumentIconType = "emoji" | "image/png" | "image/x-icon";
export type EventModifier = "alt" | "ctrl" | "shift" | "meta";
/*---------------------------------------------------`

                     补足原生

---------------------------------------------------*/
export function isArray<T>(input: any): input is T[] {
  return Array.isArray(input);
}

export type PickRequired<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type PickPartial<T, K extends keyof T> = T & Partial<Pick<T, K>>;

/*---------------------------------------------------`

                     类型工具

---------------------------------------------------*/
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type IntersectionKeys<T, U> = keyof T & keyof U;
export type IntersectionType<T, U> = Pick<T, keyof T & keyof U>;
/*---------------------------------------------------`

                     Bus

---------------------------------------------------*/
export type BusMsg<T> = {
  /**
   * 消息发源自哪个 bus
   */
  srcBus: string;
  /**
   * 消息流经的 bus
   */
  busPath: string[];
  /**
   * 消息的名称
   */
  name: string;
  /**
   * 消息的数据
   */
  data?: T;
};

export type BusListenerHanlder<T> = {
  (msg: BusMsg<T>): void;
};

/**
 * 一个注册函数，注册监听器的注销行为。通常是组件的 onUnmounted
 */
export type BusDeposer = {
  (callback: Callback): void;
};

export interface TiBus<T> {
  emit: (name: string, payload?: T) => void;
  send: (msg: BusMsg<T>) => void;
  on: (
    name: string,
    handler: BusListenerHanlder<T>,
    deposer?: BusDeposer
  ) => void;
  onAny: (handler: BusListenerHanlder<T>, deposer?: BusDeposer) => void;
  onMatch: (
    name: string,
    handler: BusListenerHanlder<T>,
    deposer?: BusDeposer
  ) => void;
  onName: (
    name: string,
    handler: BusListenerHanlder<T>,
    deposer?: BusDeposer
  ) => void;
  off: (handler: BusListenerHanlder<T>, name?: string) => void;
  offAny: (handler: BusListenerHanlder<T>) => void;
  offMatch: (handler: BusListenerHanlder<T>, name?: string) => void;
  offName: (name: string, handler: BusListenerHanlder<T>) => void;
  offAll: (handler: BusListenerHanlder<T>) => void;
  depose: () => void;
}

/*---------------------------------------------------`

                      结构/联合类型

---------------------------------------------------*/
export type TextValue<T> = {
  text: string;
  value: T;
};

export type OptionItem<V> = {
  icon?: IconInput;
  text?: string;
  tip?: string;
  className?: any;
  style?: Vars;
  value: V;
};

export type StrOptionItem = OptionItem<string>;
export type NumOptionItem = OptionItem<number>;
export type AnyOptionItem = OptionItem<any>;
export type StdOptionItem = OptionItem<TableRowID>;

export function isStdOptionItem(item: any): item is StdOptionItem {
  if (isTableRowID(item.value) || _.isNull(item.value)) {
    for (let key of _.keys(item)) {
      if (!/^(icon|text|tip|className|value|style)$/.test(key)) {
        return false;
      }
    }
    return true;
  }
  return false;
}

export function isAnyOptionItem(item: any): item is AnyOptionItem {
  if (!_.isUndefined(item.value)) {
    for (let key of _.keys(item)) {
      if (!/^(icon|text|tip|className|value|style)$/.test(key)) {
        return false;
      }
    }
    return true;
  }
  return false;
}

export type OptionValueProps = {
  value: any;
  options: AnyOptionItem[];
};

export type TextStrValue = TextValue<string>;

export type NameValue<N, V> = {
  name: N;
  value: V;
};

export type NameStrValue = NameValue<string, string>;
export type NameAnyValue = NameValue<string, any>;

/**
 * 图标的四种具体渲染类型。
 * 逻辑图标（`"@user"`）与文件图标（`{type:"file", ...}`）是输入形式，
 * 经 `Icons.toIconObj` 归一化后都会得到下面四种 `IconObj` 之一。
 */
export type IconType = "font" | "image" | "emoji" | "svg";

/**
 * 图标通用的外观与提示字段。
 */
export type IconCommonAttrs = {
  tip?: string;
  logicType?: LogicType;
  style?: Vars;
  /** 叠加到 TiIcon 根节点（或 HTML 根标签）上的额外 class */
  topClass?: any;
};

export type FontIconObj = IconCommonAttrs & {
  type: "font";
  /** 字体图标表达式，如 "zmdi-close"、"fas-user"、"fa-user"、"fa-solid fa-flag" */
  value: string;
};

export type EmojiIconObj = IconCommonAttrs & {
  type: "emoji";
  /** emoji 文本 */
  value: string;
};

export type ImageIconObj = IconCommonAttrs & {
  type: "image";
  /** link 为 true 时是图片 URL / data URI；link 为 false 时是裸 base64（或已带 data: 头的 URI） */
  value: string;
  /** 默认 true：value 是链接；false：value 是 base64 内容 */
  link?: boolean;
};

export type SvgIconObj = IconCommonAttrs & {
  type: "svg";
  /** link 为 false 时是内联 `<svg>` 源码；link 为 true 时是 SVG 文件 URL */
  value: string;
  /** 默认 false：value 是内联 SVG 内容；true：value 是 SVG 链接 */
  link?: boolean;
};

export type IconObj =
  | FontIconObj
  | EmojiIconObj
  | ImageIconObj
  | SvgIconObj;

/**
 * 文件图标元信息（扩展名/tp、MIME 与资源类别）。
 */
export type FileIconInfo = {
  tp?: string;
  mime?: string;
  race?: string;
};

/**
 * 文件图标输入对象：按注册的文件类型 / MIME / race 映射解析到具体图标。
 */
export type FileIconObj = IconCommonAttrs & {
  type: "file";
  /** 扩展名/tp（如 "zip"）、MIME（含 "/" 时按 MIME 识别）或 {tp, mime, race}；省略走默认文件图标 */
  value?: string | FileIconInfo;
};

/**
 * 图标输入：支持逻辑键（`"@user"`）、文件图标字符串（`"file:pdf"` / `"mime:..."`）、
 * 字体图标字符串、emoji、图片/SVG 地址字符串，以及 `IconObj` 或 `FileIconObj`。
 */
export type IconInput = string | IconObj | FileIconObj;

export function isIconInput(input: any): input is IconInput {
  if (_.isString(input)) return true;
  if (_.isObject(input)) {
    for (let key of _.keys(input)) {
      if (
        !/^(type|src|logicType|className|value|link|tip|style|topClass)$/.test(
          key
        )
      ) {
        return false;
      }
    }
    return true;
  }
  return false;
}

export interface Iconable {
  tp?: string;
  type?: string;
  mime?: string;
  race?: string;
  name?: string;
  icon?: string | IconObj;
}

/**
 * 判断是否为已归一化的四种具体 IconObj（要求 `type` 合法且 `value` 为非空字符串）。
 */
export function isIconObj(input: any): input is IconObj {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return false;
  }
  if (!/^(font|image|emoji|svg)$/.test(input.type)) {
    return false;
  }
  return typeof input.value === "string" && input.value.length > 0;
}

/**
 * 判断是否为文件图标输入对象 `{ type: "file", value?: ... }`。
 */
export function isFileIconObj(input: any): input is FileIconObj {
  return !!(
    input &&
    typeof input === "object" &&
    !Array.isArray(input) &&
    input.type === "file"
  );
}

export type TiCurrency = {
  value?: number;
  cent?: number;
  yuan?: number;
  currency: string;
};

export type MoneyCurrency = {
  unit?: number;
};

export type TimeInfo = {
  hours?: number;
  minutes?: number;
  seconds?: number;
  milliseconds?: number;
};

export type DateInfo = {
  year?: number;
  month?: number; // 1-12
  day?: number; // 1base date in month
};

export type TimeInput = number | string | Date | TimeInfo;

export type TimeUpdateUnit = "ms" | "s" | "min" | "hr";

export type Limitation = {
  limit: number;
  skip: number;
};

export type TableRowID = number | string;

export function isTableRowID(input: any): input is TableRowID {
  return _.isNumber(input) || _.isString(input);
}

export type FieldName = string | string[];

export type Size2D = {
  width: number;
  height: number;
};

export type Point2D = {
  x: number;
  y: number;
};

export type QuadrantName =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right";

export interface RectInfo {
  width?: number;
  height?: number;
  left?: number;
  right?: number;
  top?: number;
  bottom?: number;
  x?: number;
  y?: number;
}

export type RectZoomToOptions = {
  width: number;
  height: number;
  mode?: string;
  round?: boolean;
};

export type RectCentreToOptions = {
  width: number;
  height: number;
  top?: number;
  left?: number;
};

export interface Rect extends Required<RectInfo> {
  __I_am_rect: () => boolean;
  toString: () => string;
  valueOf: () => string;
  update: (mode?: string) => Rect;
  toSize2D: () => Size2D;
  updateBy: (mode?: string) => Rect;
  raw: (keys?: string, dft?: number) => Record<string, number>;
  round: (precise?: number) => Rect;
  toCss: (keys?: string, viewport?: Size2D) => Vars;
  relative: (rect: Rect, scroll?: Point2D) => Rect;
  coordOnMe: (p2d: Point2D) => Point2D;
  getQuadrant: (p2d: Point2D) => QuadrantName;
  zoom: (scale: Partial<Point2D>, centre?: Point2D) => Rect;
  zoomTo: (options: RectZoomToOptions) => Rect;
  centreTo: (
    options: RectCentreToOptions,
    axis?: { xAxis?: boolean; yAxis?: boolean }
  ) => Rect;
  translate: (p?: Point2D) => Rect;
  moveTo: (pos?: Point2D, offset?: Point2D, mode?: string) => Rect;
  dockTo: (rect: Rect, options?: DockOptions) => string;
  dockIn: (rect: Rect, axis: DockAxis, space?: Point2D) => Rect;
  wrap: (rect: Rect) => Rect;
  wrapCut: (rect: Rect) => Rect;
  union: (...rects: Rect[]) => Rect;
  overlap: (...rects: Rect[]) => Rect;
  contains: (rect: Rect, border?: number) => boolean;
  containsX: (rect: Rect, border?: number) => boolean;
  containsY: (rect: Rect, border?: number) => boolean;
  hasPoint: (point: Point2D, border?: number) => boolean;
  hasPointX: (x?: number, border?: number) => boolean;
  hasPointY: (y?: number, border?: number) => boolean;
  isOverlap: (rect: Rect) => boolean;
  getOverlapRatio: (rect: Rect) => number;
  area: () => number;
  clone: (border?: number) => Rect;
}

export type KeyDisplay =
  | string
  | MessageMap
  | MessageMap[]
  | { (s: string): string };

/** 贴着 水平边 或 垂直边 */
export type DockMode = "H" | "V";

export interface DockAxis {
  x: "left" | "right" | "center" | "auto";
  y: "top" | "bottom" | "center" | "auto";
}

export interface DockOptions {
  mode?: DockMode;
  axis?: Partial<DockAxis>;
  space?: number | Point2D;
  viewport?: Rect;
  viewportBorder?: number;
  wrapCut?: boolean;
}

export type Link = {
  target?: "_blank";
  icon?: IconInput;
  text: string;
  href?: string;
};

export type StrCaseFunc = {
  lowerAll: StrConvertor;
  upperAll: StrConvertor;
  upperFirst: StrConvertor;
  upper: StrConvertor;
  lower: StrConvertor;
  camel: StrConvertor;
  snake: StrConvertor;
  kebab: StrConvertor;
  start: StrConvertor;
  raw: StrConvertor;
};

export type StrCaseMode = keyof StrCaseFunc;
/*---------------------------------------------------

                  数字、货币、汇率换算

---------------------------------------------------*/
export type ExchangeRate = {
  /** 汇率数值字符串形式(4位小数精度) */
  readonly rate: string;
  /** 汇率数值(4位小数精度) */
  readonly value: number;
};

/**
 * 记录一个币种转换的各个交易日的汇率
 */
export type ExchangeRateSet = {
  /**
   * 最新汇率
   */
  last?: ExchangeRate;

  /**
   * 最新汇率的日期: yyyyMMdd
   */
  lastDate?: string;

  /**
   * 一个货币的汇率的集合，键为 `yyyyMMdd` 格式的日期,
   * 值为该日期的汇率
   */
  history: Map<string, ExchangeRate>;
};

export type CurrencyExchangeRate = ExchangeRate & {
  /**
   * 目标货币: CNY, USD, EUR, JPY, GBP, AUD, ...
   * 通常汇率表，会默认本币，譬如 CNY， 这里的 currency 如果是 USD
   * 则表示 1CNY 等于多少 USD
   * 即 rate = 1USD ÷ 1CNY
   * 又比如，本币为 AUD，当前记录 currency 为 CNY
   * 则表示 1AUD 等于多少 CNY
   * 即 rate = 1CNY ÷ 1AUD
   */
  readonly currency: string;
  /** 汇率的有效开始日期: yyyyMMdd */
  readonly beginDate: string;
  /** 汇率的有效结束日期: yyyyMMdd */
  readonly endDate: string | null;
};

/**
 * 汇率转换集合
 *
 * 键: `${from}_${to}`
 * 值: 汇率数值(4位小数精度)
 */
export type ExchangeRateTable = {
  /**
   * 是否加载过最新汇率
   */
  hasLoadedLastRates?: boolean;
  /**
   * 最新汇率的日期: yyyyMMdd
   */
  lastDate?: string;
  /**
   * 为了防止重复读取， 这里记录所加载过汇率的日期
   */
  loadedDates: Set<string>;
  /**
   * 键: `${from}_${to}`
   * 值: 汇率数值(4位小数精度)
   */
  rates: Map<string, ExchangeRateSet>;
};

export type ExchangeOptions = {
  /** 汇率的来源货币: CNY, USD, EUR, JPY, GBP, AUD, ... */
  from?: string;
  /** 汇率的目标货币: CNY, USD, EUR, JPY, GBP, AUD, ... */
  to: string;
  /**
   * 桥接货币（如果不指定，则无法桥接）
   * 在桥接模式下，会自动反算汇率，即如果
   * {CNY_USD: 0.1449, CNY_AUD:0.2117}
   * 计算 1USD 等于多少 AUD
   * 会尝试 :
   * USD_CNY ? 木有找到
   * CNY_USD ? 0.1449   这个汇率是反算的，要除
   * CNY_AUD ? 0.2117   正常汇率
   * 因此，计算公式应该是 1USD ÷ 0.1449 x 0.2117 = 1.46 AUD
   */
  bridge?: string;
  /**
   * 汇率转换的表格
   */
  table: Record<string, number>;
  /**
   * 转换后的币值小数精度，不指定的话，则不做四舍五入
   */
  precision?: number;
};
/*---------------------------------------------------

                      逻辑类型

---------------------------------------------------*/
export type LogicType =
  | "info"
  | "success"
  | "warn"
  | "danger"
  | "track"
  | "disable"
  | "text"
  | "number"
  | "primary"
  | "secondary"
  | "tip"
  | "star"
  | "fog";

export type LogicColorSuffix = "b" | "r";

export function toLogicColor(
  type?: LogicType | null | undefined,
  suffix?: LogicColorSuffix | null | undefined
): string | undefined {
  if (!type) return undefined;
  if (suffix) {
    return `var(--ti-color-${type}-${suffix})`;
  }
  return `var(--ti-color-${type})`;
}

/**
 * 如果通过 type 来指定控件的颜色，有时候，我们希望
 * 整体背景是主颜色，这时候可以设置 colorMode 为 'box'
 *
 * 默认的，我们使用 'text
 */
export type BoxColorMode = "box" | "text" | "no-bg";

export type ObjDataStatus = "loading" | "saving" | "ready" | "empty";
/*---------------------------------------------------

                     容器

---------------------------------------------------*/
export type TiMap = Map<string, any> | Object;

export interface MessageMap {
  [k: string]: string;
}

export type I18nSet = {
  en_us: MessageMap;
  en_uk: MessageMap;
  zh_cn: MessageMap;
  zh_hk: MessageMap;
};

export type I18nLang = keyof I18nSet;

export type Vars = Record<string, any>;

export type ExplainI18n = {
  and: string;
  blank: string;
  or: string;
  not: string;
  func: string;
  mustBoolFalse: string;
  mustBoolTrue: string;
  undefined: string;
  undefinedOf: string;
  equalsType: string;
  equalsIgnoreCase: string;
  equals: string;
  notEquals: string;
  gt: string;
  gte: string;
  lt: string;
  lte: string;
  matchOf: string;
  exists: string;
  noexists: string;
  nil: string;
  nilOf: string;
  notNil: string;
  notNilOf: string;
  null: string;
  nullOf: string;
  empty: string;
  emptyOf: string;
  findInArray: string;
  emptyItems: string;
  regex: string;
  regexNot: string;
  keyDisplayBy?: KeyDisplay;
};

export type TextContentType = "html" | "text";

export type ValueChange<T> = {
  value: T;
  oldVal?: T;
};

export type FieldValueChange = ValueChange<any> & {
  uniqKey: string;
};

export type FieldChange = FieldValueChange & {
  name: FieldName;
};

export type LinkFieldChange = ValueChange<any> & {
  uniqKey?: string;
  name: FieldName;
};

/*---------------------------------------------------

                  回调函数签名

---------------------------------------------------*/
export type FuncA0<R> = () => R;
export type FuncA1<A0, R> = (a0: A0) => R;
export type FuncA2<A0, A1, R> = (a0: A0, a1: A1) => R;
export type FuncA3<A0, A1, A2, R> = (a0: A0, a1: A1, a2: A2) => R;

export type IsType<T> = (input: any) => input is T;

export type Convertor<F, T> = (input: F) => T;

export type AsyncFuncA0<R> = FuncA0<Promise<R>>;
export type AsyncFuncA1<A0, R> = FuncA1<A0, Promise<R>>;
export type AsyncFuncA2<A0, A1, R> = FuncA2<A0, A1, Promise<R>>;
export type AsyncFuncA3<A0, A1, A2, R> = FuncA3<A0, A1, A2, Promise<R>>;

export type AnyConvertor<T> = Convertor<T, T>;

export type ToStr<T> = Convertor<T, string>;

export type ToStrMaybe<T> = Convertor<T, string | undefined>;

export type StrConvertor = Convertor<string, string>;

export type Render<F, T> = (input: F, vars?: Vars) => T;

export type StrRender<T> = Render<T, string>;

export interface TiMatch {
  test: (it: any) => boolean;
  explainText: (i18n: ExplainI18n) => string;
}

export function isTiMatch(input: any): input is TiMatch {
  if (_.isNil(input)) {
    return false;
  }
  if (_.isFunction(input.test) && _.isFunction(input.explainText)) {
    return true;
  }
  return false;
}

export type Predicate<T> = (t: T) => boolean;
export type Iteratee<T> = (t: T) => T;

export type Callback = FuncA0<void>;
export type Callback1<A0> = FuncA1<A0, void>;
export type Callback2<A0, A1> = FuncA2<A0, A1, void>;
export type Callback3<A0, A1, A2> = FuncA3<A0, A1, A2, void>;

export type IsEqual<T> = (t1: T, t2: T) => boolean;

export type ValGetter<T, V> = FuncA1<T, V>;
export type ValTester<V> = ValGetter<V, boolean>;

export type AnyGetter = ValGetter<any, any>;
export type AnyTester = ValGetter<any, boolean>;
export type ItemGetter<T> = (it: Vars, index: number) => T | undefined;
export type AnyItemGetter = ItemGetter<any>;

export type AsyncWaiting<T, E> = {
  resolve: Callback1<T>;
  reject: Callback1<E>;
};

export type FuncSet = {
  [k: string]: Function;
};

/*---------------------------------------------------

                  动态调用

---------------------------------------------------*/

export interface InvokeOptions {
  that?: any;
  context?: Vars;
  args?: any[];
  /**
   * 返回函数调用时的 this， 默认为 context
   */
  funcSet?: any;
  partial?: InvokePartial;
  dft?: Function;
}

export type InvokePartial = "left" | "right" | "left?" | "right?";

export type Invoke = {
  /**
   * Call path
   */
  name: string;
  args: any[];
  /**
   * "left" | "right" | "right?" | Falsy,
   */
  partial?: InvokePartial;
};

export function isInvoke(input: any): input is Invoke {
  if (_.isNil(input)) {
    return false;
  }
  let keys = _.keys(input);
  if (keys.length < 1 || keys.length > 3) {
    return false;
  }
  keys.sort();
  if ("args" != keys[0]) {
    return false;
  }
  if ("name" != keys[1]) {
    return false;
  }
  if (keys.length > 1 && "partial" != keys[2]) {
    return false;
  }
  return true;
}

export type ToJsValueOptions = {
  autoJson?: boolean;
  autoDate?: boolean;
  autoNil?: boolean;
  autoMap?: boolean;
  autoList?: boolean;
  autoNum?: boolean;
  autoBool?: boolean;
  autoVar?: boolean;
  autoDefault?: boolean;
  trimed?: boolean;
  context?: Vars;
};

export interface ExplainOptions {
  funcSet?: any; // 如果不指定，则用 globalThis
  evalFunc?: boolean;
  iteratee?: { (it: any): any };
  jsValue?: ToJsValueOptions | null;
  showTmplKey?: boolean;
}

export interface Explainer {
  explain: { (context: Vars, options: ExplainOptions): any };
}

export type ValueProcesser = (input: any, context: Vars) => string;

/*---------------------------------------------------

                接口

---------------------------------------------------*/

export interface WnStack<T> {
  push(item: T): void;

  pop(): T | undefined;

  peek(): T | undefined;

  isEmpty(): boolean;

  search(item: T, isEqual: IsEqual<T>): number;

  popUtil(filter: Predicate<T>, includesive: boolean): T[];

  popAll(): T[];
}

export type AnyToValue<T> = (v: any) => T;
/**
 * -1: v1 < v2
 *  0: v1 = v2
 *  1: v1 > v2
 */
export type CompareValue<T> = (v1: T, v2: T) => number;
export type MatchValueType<T> = (v: any) => v is T;
/*-------------------------------------------

              dom 相关的类型

--------------------------------------------*/
export type EleOptions = {
  tagName: string;
  attrs?: Vars;
  props?: Vars;
  data?: Vars;
  className?: string;
  style?: Vars;
  $p?: Element;
  $refer?: Element;
};
export type DomSelector = Element | string;
export type DomQueryContext = Document | Element;

export type ElePredicate<T extends Element> = {
  (el: T): boolean;
};
export type EleIteratee<T extends Element> = {
  (el: T): T | undefined;
};
export type EleFilter<T extends Element> =
  | boolean
  | RegExp
  | DomSelector
  | ElePredicate<T>
  | EleFilter<T>[];

export type SeekUtilOptions<T extends Element> = {
  by?: EleIteratee<T>;
  iteratee: Iteratee<Element>;
  includeSelf: boolean;
  includeStop: boolean;
  reverse: boolean;
};

export type FontSizeOptions = {
  $win: Window;
  phoneMaxWidth: number;
  tabletMaxWidth: number;
  designWidth: number;
  max: number;
  min: number;
  callback?: FontSizeCallback;
};

export type FontSizeCallbackOptions = {
  $win: Window;
  $doc: Document;
  $root: Element;
  mode: string;
  fontSize: number;
  width: number;
  height: number;
};

export type FontSizeCallback = {
  (opt: FontSizeCallbackOptions): void;
};

export type ElementScrollIntoViewOptions = {
  to?: "top" | "bottom" | "center" | "auto";
  axis?: "x" | "y" | "xy";
  smooth?: boolean;
};

/*---------------------------------------------------

                      控件

---------------------------------------------------*/
export enum TiComRace {
  /**
   *  输入: 生产比较简单单一的数据类型
   */
  INPUT = "INPUT",
  /**
   *  编辑: 生产比较复杂的数据
   */
  EDIT = "EDIT",
  /**
   * 搁架:组合更多子控件，用作界面布局
   */
  SHELF = "SHELF",
  /**
   *  动作: 按钮、导航条、等执行用户命令
   */
  ACTION = "ACTION",
  /**
   *  小片: 小面积信息展示控件
   */
  TILE = "TILE",
  /**
   *  播放器：展示多媒体内容
   */
  PLAY = "PLAY",
  /**
   *  视图: 通常来处理比较复杂的数据，在页面上占用的面积也比较大
   */
  VIEW = "VIEW",
  /**
   *  内部: 不建议直接使用
   */
  INNER = "INNER",
}

export interface ComPropExample {
  /**
   * 样例唯一名称（控件内）
   */
  name: string;
  /**
   * 样例显示文本（支持 i18n）
   */
  text?: string;
  /**
   * 样例在控件展示区期望的最小宽度
   * 如果 <Playground> 发现自己的展示区不能满足这个宽度
   * 则会将属性配置区折叠，以便最大限度满足控件的展示
   *
   * 当然如果不声明这个属性，就没有这个特性
   */
  expectWidth?: number;
  /**
   * 样例配置内容
   */
  comConf: Vars | (() => Vars);
}

export type ComInfoFilter = (info: TiComInfo) => boolean;

export type TiRawCom = DefineComponent<any, any, any>;

export type DeltaUpdateMode = "merge" | "assign";
export type TiComExampleModelTarget =
  | string
  | ((val: any, oldComConf: Vars) => Vars)
  | {
      key: string;
      val: any;
      mode?: "merge" | "assign";
      scope?: string;
    };

export interface TiComInfo {
  icon?: string;
  race: TiComRace;
  name: string;
  text?: string;
  i18n?: I18nSet;
  com: any;
  asInner?: boolean;
  /** 所属加载分组（可选，用于按模式预加载与按组按需加载） */
  group?: import("../core/load-mode").ComGroup;
  tags?: string[];
  install: (app: App<Element>) => void;
  defaultProps?: string;
  // 在 playground 中，显示时， .play-live-con 应该有什么样的样式
  // 通常是为TiInput 等自适应宽度的控件设置一个演示区的默认尺寸等
  liveStyle?: Vars;
  exampleProps?: ComPropExample[];
  /**
   * 当事件发生，需要将 key 对应的事件，存放到comConf 的哪个字段里
   *
   * @default `{change:"value"}`
   */
  exampleModel?:
    | Record<string, TiComExampleModelTarget | TiComExampleModelTarget[]>
    | ((eventName: string, payload: any) => void);
}

export type TiComSet = Record<string, TiComInfo>;

export type TiCom = Required<TiComInfo> & {
  events: string[];
  getProps: (name?: string) => Vars | undefined;
  checkProps: (name?: string) => Vars;
  toString: () => string;
};

export type ComRef = {
  /**
   * 字段控件定义
   */
  comType?: string;
  /**
   * 字段控件配置
   */
  comConf?: Vars | Convertor<Vars, Vars>;
};

/**
 * 所有控件都有的属性
 */
export type CommonProps = {
  /**
   * 大多数控件都可以接受一个属性，用来特殊指定自己的特殊类选择器
   */
  className?: any;

  style?: Vars;
};
/*---------------------------------------------------

                      事件

---------------------------------------------------*/
export type EventInfo<T> = {
  /**
   * 事件名称
   */
  name: string;
  /**
   * 事件数据参数
   */
  payload?: T;

  /**
   * 是否组要动态渲染事件的payload
   */
  dynamic?: boolean;
};

export function isEventInfo<T>(input: any): input is EventInfo<T> {
  if (_.isNil(input)) {
    return false;
  }
  let keys = _.keys(input);
  for (let k of keys) {
    if (!/^(name|payload|dynamic)$/.test(k)) {
      return false;
    }
  }
  return true;
}

// export type TiEvent<T> = EventInfo<T> & {
//   /**
//    * 创建时的毫秒时间戳
//    */
//   created: Date;

//   /**
//    * 发生控件的控件定义信息
//    */
//   sourceCom: Pick<
//     TiComInfo,
//     'name' | 'race' | 'text' | 'i18n' | 'exampleModel'
//   >;
// };

export enum AppEvents {
  APP_RESIZE = "app-resize",
  APP_SCROLL = "app-scroll",
}

// export type APP_EVENT = keyof typeof AppEvents;

// export type TiEventTrigger<K extends string, T> = (name: K, payload: T) => void;

// export type TiEventLightTrigger<K extends string> = TiEventTrigger<
//   K,
//   undefined
// >;

// export type TiEmit<K extends string, T> = Callback2<K, TiEvent<T>>;

export type TiAppBus = TiBus<any>;
// export type TiAppEventTrigger<K extends string> = TiEventTrigger<K, any>;

export const BUS_KEY: InjectionKey<TiAppBus> = Symbol("EVENT_BUS");

export const TI_TIP_API_KEY: InjectionKey<TipsApi> = Symbol("TIP_API");

/**
 *  如果仅仅是名称适配
 */
export type EmitAdaptorEvent = {
  // 适配后名称
  eventName: string;
  // 原始名称
  orginName: string;
  // 数据
  data: any;
};

// 这个适配函数，接收捕获的事件以及事件参数，然后自行决定 emit 什么
export type EmitAdaptorHandler = (payload: EmitAdaptorEvent) => void;

// export function isCustomizedEmitAdaptor(
//   input: any
// ): input is CustomizedEmitAdaptor {
//   return _.isFunction(input);
// }

export type EmitAdaptor = boolean | string | EmitAdaptorHandler;

export type EmitAdaptorProps = {
  events?: Record<string, EmitAdaptor>;
};
/*-------------------------------------------

              web 相关的类型

--------------------------------------------*/
export type KeyboardStatus = {
  altKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
};

/*-------------------------------------------

              内核需要的控件类型

--------------------------------------------*/
export type VisibilityProps = {
  /**
   * 字段是否可见，是一个 `TiMatch` 匹配 `FormContext`
   */
  visible?: any;
  /**
   * 字段是否隐藏，是一个 `TiMatch` 匹配 `FormContext`
   */
  hidden?: any;
  /**
   * 字段是否不可用，是一个 `TiMatch` 匹配 `FormContext`
   */
  disabled?: any;
  /**
   * 字段是否启用，是一个 `TiMatch` 匹配 `FormContext`
   */
  enabled?: any;
};
/*-------------------------------------------

              动作条

--------------------------------------------*/
export type ActionEventInfo = EventInfo<any> & {
  /**
   * 事件不要 emit 而是发向应用全局总线
   */
  bus?: boolean;
};

export function isActionEventInfo(input: any): input is ActionEventInfo {
  if (_.isNil(input)) {
    return false;
  }
  let keys = _.keys(input);
  for (let k of keys) {
    if (!/^(bus|name|payload|dynamic)$/.test(k)) {
      return false;
    }
  }
  return true;
}

export type ActionBarCallback = (
  value: any,
  vars: Vars,
  bus?: TiAppBus
) => void;
export type ActionBarAction =
  | ActionBarCallback
  | ActionEventInfo
  | Invoke
  | string;
export type ActionBarItemInfo = {
  icon?: IconInput;
  text?: string;
  className?: any;
  style?: Vars;
  tip?: string;
};
export type ActionBarItemAltDisplay = ActionBarItemInfo & {
  test?: any;
};
export type ActionBarItemRefer =
  | ActionBarItem
  | string
  | [string, Partial<ActionBarItem>];
export type ActionBarItem = VisibilityProps &
  ActionBarItemInfo &
  Omit<
    FieldComProps,
    "activatedComType" | "activatedComConf" | "autoValue" | "dynamic"
  > & {
    //.....................................
    uniqKey?: string;
    shortcut?: string;
    //.....................................
    type?: "auto" | "action" | "group" | "sep" | "combin" | "customized";
    //.....................................
    altDisplay?: ActionBarItemAltDisplay | ActionBarItemAltDisplay[];
    //.....................................
    items?: ActionBarItemRefer[];
    action?: ActionBarAction;
    /**
     * 如果指定了项目的值，在 action 回调函数里会用值作为第一个参数传递
     * 否则，将用 uniqKey 代替
     */
    value?: any;
    /**
     * 指定 action 的反弹跳时间(毫秒)，0 表示不要反弹跳。
     * 默认会指定为 300ms
     */
    debounce?: number;
  };
/*-------------------------------------------

              模式框

--------------------------------------------*/
export type BlockAspectClass = {
  blockClass?: any;
  headClass?: any;
  headStyle?: Vars;
  titleStyle?: Vars;

  bodyClass?: any;
  bodyStyle?: Vars;

  mainClass?: any;
  mainStyle?: Vars;

  /**
   * 对于溢出内容的处理模式
   */
  overflowMode?: BlockOverflowMode;
};

export type BlockInfoProps = BlockAspectClass & {
  // 声明标题栏，如果有 icon || title 就显示标题栏
  icon?: IconInput;
  title?: string;

  // 采用 .cover-parent 以便最大限度适配区域
  // 对于 auto 的轨道，会造成内容塌陷
  // auto 是默认
  blockFit?: "fit" | "cover" | "auto";

  /**
   * 块名称
   */
  name?: string;

  //
  // 右上角菜单
  //
  actions?: ActionBarItem[];
  actionVars?: Vars;
  actionBar?: ActionBarProps;
  actionClass?: any;
  actionStyle?: Vars;
};
/**
 * 对应到主控件的哪个 Key, 有下面几种绑定方法：
 *
 * 1. `null` 不传递
 * 2. `"value"` 【默认】将 result 传递给 value 属性
 * 3. `["a","b"] 将 result.a 传递给 a 属性，result.b 传递给 b 属性
 * 4. `{a:"x",b:"y"}` 将 result.a 传递给 x 属性，result.b 传递给 y 属性
 */
export type AppModelBindingData =
  | null
  | string
  | string[]
  | Record<string, string>;
/**
 * 主控件的事件，怎么传递给 result
 *
 * 1. `null` 不传递
 * 2. `"change"` 【默认】将 change 事件的 payload 设置为 result
 * 3. "select.checkedId" 将 select 事件的 payload 中的 checkedIds 设置为 result
 * 4. `{change:["a","b"]}`
 *     将 change 事件的 payload.a =>result.a,payload.b => result.b
 * 5. `{change:{a:"x",b:"y"}}`
 *     将 change 事件的 payload.a =>result.x,payload.b => result.y
 * 6. `{change: (api, payload) => { ... }}` 自定义设置 result 的方法
 */
export type AppModelBindingEvent =
  | null
  | string
  | Record<string, string[] | Record<string, string> | AppModelActionHandler>;

/**
 * 如何将模式框的 result 绑定到主控件上
 */
export type AppModelBinding = {
  data?: AppModelBindingData;
  event?: AppModelBindingEvent;
};

/**
 * 提供模式框打开后的具体操作接口
 */
export type AppModelApi = {
  result: Ref<any>;

  /**
   * @return 查看当前主控件的配置信息
   */
  getComConf: () => Vars;

  assignComConf: (comConf: Vars) => void;
  mergeComConf: (comConf: Vars) => void;

  /**
   * 可以注册多个关闭时回调事件
   *
   * @param callback 关闭时回调
   */
  onClose: (callback: Callback) => void;

  /**
   * 关闭模式框
   */
  close: (withResult?: boolean) => void;
};

export type AppModelActionHandler = (
  api: AppModelApi,
  payload?: any
) => Promise<void>;

export type AppModalProps = CommonProps &
  BlockInfoProps &
  ComRef &
  PopItemProps & {
    type?: LogicType;
    iconOk?: IconInput;
    textOk?: string | null;
    ok?: (re: any) => Promise<boolean>;
    iconCancel?: IconInput;
    textCancel?: string | null;
    cancel?: (re: any) => Promise<boolean>;
    actions?: ActionBarItem[];
    handleActions?: Record<string, AppModelActionHandler>;
    result?: any;
    convertor?: (result: any) => any;
    asyncConvertor?: (result: any) => Promise<any>;
    // 默认 {data:"value",event:"change"}
    model?: AppModelBinding;
    /**
     * 是否深度监控 comConf 的属性变化
     */
    watchDeep?: boolean;
    handleBlocks?: Record<string, AppModelActionHandler>;
    /**
     * 如果用户带上结果关闭对话框，会触发此回调来检查关闭条件
     * 
     * @param api 对话框上下文接口
     * @returns `true` 可以正常关闭模式框 `false` 阻止模式框关闭
     */
    beforeClose?:(api: AppModelApi)=> Promise<boolean>;
    /**
     * 本回调在对话框资源准备完毕后调用，用来获取更多的延迟动态效果
     * 例如：动态设置焦点，动态设置滚动条位置，动态更新数据等
     * 本回调会传递一个 api 对象，用来操作模式框
     *
     * @param api 提供操作模式框的 api
     */
    appear?: (api: AppModelApi) => void;

    /**
     * 本对话框销毁后（消失动画完成后）
     */
    leave?: () => void;
    /**
     * 是否支持拖动移动（拖顶部标题栏非交互区域），默认 `true`
     */
    movable?: boolean;
    /**
     * 是否支持边缘/角落缩放（8 向句柄），默认 `true`。
     * 贴住视口边的边框（及相邻角）句柄会自动禁用；贴住视口边的角圆角为 0，脱离贴边后自动恢复。
     */
    resizable?: boolean;
    /**
     * 指定时记忆对话框的位置与大小，下次打开自动恢复。
     * 直接使用 useKeep 存储（支持 `local:` / `session:` 前缀，未指定走 useKeep 默认），键带 `Ti-AppModal-` 前缀。
     */
    keepName?: string;
  };

export type AppModalInitProps = AppModalProps & {
  returnValue: (re: any) => void;
  releaseDom: () => void;
};

export type TranSpeed = "slow" | "normal" | "fast";
export type TranName =
  | "ti-slide-up"
  | "ti-slide-down"
  | "ti-slide-left"
  | "ti-slide-right"
  | "ti-zoom";

export type PopItemMeasure = {
  width?: string;
  height?: string;
  maxWidth?: string;
  maxHeight?: string;
  minWidth?: string;
  minHeight?: string;
  left?: string;
  right?: string;
  top?: string;
  bottom?: string;
  overflow?: string;
};

export type PopItemProps = PopItemMeasure & {
  position?: PopPosition;
  tranSpeed?: TranSpeed;

  showMask?: boolean;
  showCloser?: boolean;
  escToClose?: boolean;
  clickMaskToClose?: boolean;
};

/**
 * 弹出层的为位置类型，可以适用于 LayoutPaenel，模式对话框，全局弹出框
 */
export type PopPosition =
  | "left"
  | "right"
  | "top"
  | "bottom"
  | "center"
  | "free"
  | "left-top"
  | "right-top"
  | "bottom-left"
  | "bottom-right";

export function isPopPosition(input: any): input is PopPosition {
  if (!input) return false;
  return /^(left|right|top|bottom|center|free|left-top|right-top|bottom-left|bottom-right)$/.test(
    input
  );
}

export function toPopPosition(input: any): PopPosition {
  let str = _.kebabCase(input);
  if (isPopPosition(str)) {
    return str as PopPosition;
  }
  return "center";
}

/*---------------------------------------------------

       算法相关

---------------------------------------------------*/
export type MetaPatcher =
  | Vars
  | ((local: Vars, remote?: Vars) => Vars | undefined);

// 与 MetaPatcher 不同的时候，它的 remote 一定是存在的
export type UpdateMetaPatcher =
  | Vars
  | ((local: Vars, remote: Vars, diff: Vars) => Vars | undefined);

export type MakeDiffOptions = {
  defaultMeta?: MetaPatcher;
  /**
   * 对于指定的 insertMeta 与 updateMeta，如果是定制函数
   * 对于返回的结果如何与 meta 合并的模式
   *
   * - override-all: 直接用定制函数的返回值替换 meta
   * - override-insert: 只在 insertMeta 中用定制函数的返回值替换 meta
   * - override-update: 只在 updateMeta 中用定制函数的返回值替换 meta
   * - assign: 用定制函数的返回值与 meta 合并
   *
   * 默认为 assign
   */
  overrideMode?: MetaPatchMode;
  insertMeta?: MetaPatcher;
  updateMeta?: UpdateMetaPatcher;
};

export type MetaPatchMode =
  | "override-all"
  | "override-insert"
  | "override-update"
  | "assign";

export type DiffItem = {
  //index: number;
  id: TableRowID;

  existsInMine: boolean;
  existsInTarget: boolean;

  myData: Vars | undefined;
  taData: Vars | undefined;

  delta: Vars;
};

export type DiffItemType = "INSERT" | "DELETE" | "CHANGE";

export type ConflictItemValue = {
  // 我值：通常指的是本地值
  myValue: any;
  // 他值: 通常指的是远端值
  taValue: any;
};

export type ConflictItem = {
  /**
   * 冲突记录 ID
   */
  id: TableRowID;
  text: string;
  href?: string;

  myDiffType: DiffItemType;
  taDiffType: DiffItemType;

  myDelta: Vars;
  taDelta: Vars;
  /**
   * 冲突记录具体发生冲突的字段
   * 键为字段名，值分别记录了两个冲突的值
   */
  fields: Record<string, ConflictItemValue>;
};

/*---------------------------------------------------

       不知道如何分类，但是控件里还有用的类型

---------------------------------------------------*/
export type AspectSize = "t" | "s" | "m" | "b" | "h";
export type AspectSizeInput = AspectSize | string | number;
export type HDirecton = "left" | "right";

export function isAspectSize(sz?: any): sz is AspectSize {
  if (!sz) return false;
  return /^[tsmbh]$/.test(sz);
}

export function toAspectSizeValue(
  prefix: string,
  sz?: AspectSizeInput | null | undefined
): string | undefined {
  if (!sz) return undefined;
  if (isAspectSize(sz)) {
    return `var(${prefix}${sz})`;
  }
  if (_.isNumber(sz)) {
    return `${sz}px`;
  }
  return sz;
}

export function toAspectBoxPad(
  sz?: AspectSizeInput | null | undefined
): string | undefined {
  if (isAspectSize(sz)) {
    return toAspectSizeValue("--ti-box-pad-", sz);
  }
  if (sz) {
    return sz as string;
  }
}

export function toAspectGap(
  sz?: AspectSizeInput | null | undefined
): string | undefined {
  return toAspectSizeValue("--ti-gap-", sz);
}

export function toAspectFontSize(
  sz?: AspectSizeInput | null | undefined
): string | undefined {
  return toAspectSizeValue("--ti-fontsz-", sz);
}

export function toAspectRadius(
  sz?: AspectSizeInput | null | undefined
): string | undefined {
  return toAspectSizeValue("--ti-measure-r-", sz);
}

export function toAspectIconSize(
  sz?: AspectSizeInput | null | undefined
): string | undefined {
  return toAspectSizeValue("--ti-iconsz-", sz);
}

export type DateTimeQuickParserSet = {
  /**
   * 假设今年是 2024 年
   *
   * [yy?yy] [mm] [dd] HHmmdd
   *  - 2408 -> 2024-08-01 00:00:00
   *  - 240806 -> 2024-08-06 00:00:00
   *  - 20240806 -> 2024-08-06 00:00:00
   *
   * @return "yyyy-MM-dd" 格式的字符串， undefined 则表示不能接受的字符串
   */
  ymd: (s: string) => string | undefined;
  /**
   * 假设今年是 2024 年
   *
   * [dd] [mm] [yy?yy]
   *  - 1908 -> 2024-08-19 00:00:00
   *  - 190828 -> 2028-08-19 00:00:00
   *  - 19082028 -> 2028-08-19 00:00:00
   *
   * > 如果并未指明年份，则用今年来表示
   *
   * @return "yyyy-MM-dd" 格式的字符串， undefined 则表示不能接受的字符串
   */
  dmy: (s: string) => string | undefined;

  /**
   * 假设今年是 2024 年
   *
   * [dd] [mm] [yy?yy]
   *  - 0819 -> 2024-08-19 00:00:00
   *  - 0819 -> 2028-08-19 00:00:00
   *  - 08192028 -> 2028-08-19 00:00:00
   *
   * > 如果并未指明年份，则用今年来表示
   *
   * @return "yyyy-MM-dd" 格式的字符串， undefined 则表示不能接受的字符串
   */
  mdy: (s: string) => string | undefined;
};

export type DateTimeQuickParseMode = keyof DateTimeQuickParserSet;
export type DateTimeQuickParseOptions = {
  mode?: DateTimeQuickParseMode;
  timezone?: DateParseOptionsZone;
};

/**
 * - `Z`: 表示 UTC 时间
 * - `8`: 表示 GMT+8 时区
 * - `auto`:  表示采用环境变量 `ENV_KEYS.TIMEZONE_OFFSET` 里的时区设置
 * - `null|undefined`: 表示采用用户浏览器本地时区设置
 */
export type DateParseOptionsZone = "Z" | "auto" | number;
export type DateInput = string | number | Date;
export type DateFormatOptions = {
  fmt?: string;
  /**
   * 如果未指定 fmt，将会从环境变量里获取默认格式化字符串
   * - `as:"date"` 将用 `DFT_DATE_FORMAT`
   * - `as:"datetime"` 将用 `DFT_DATETIME_FORMAT`
   * 默认为 as:"datetime"
   */
  as?: "date" | "datetime";
  trimZero?: boolean;
  timezone?: DateParseOptionsZone | null | undefined;
};
export type DateParseOptions = {
  timezone?: DateParseOptionsZone | null | undefined;
  /**
   * 即使时间字符串里包括了时区，也需要强制用选项里的 timezone 覆盖它
   * 当然如果选项是未定义，则不会覆盖
   */
  overrideTimezone?: boolean;
};

export type OpenUrlOptions = {
  target?: "_blank" | "_self";
  method?: "GET" | "POST";
  params?: Vars;
  delay?: number;
};
