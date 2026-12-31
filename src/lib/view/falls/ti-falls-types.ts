import type {
  AspectSize,
  CommonProps,
  ComRef,
  ElementScrollIntoViewOptions,
  LogicType,
  TableRowID,
  TextFragment,
  Vars,
} from "../../../_type";
import type {
  SelectableProps,
  SelectEmitInfo,
} from "../../_features/use-selectable";
import type { RoadblockProps } from "../roadblock/ti-roadblock-types";
import type { WallItem } from "../wall/ti-wall-types";
import type { FallsApi } from "./use-falls";

/**
 * 瀑布流卡片视图模型，字段与 `TiWall` 的 `WallItem` 完全一致。
 * 注意 `open` 载荷中的 `comType` 是解析后的组件 SFC 对象，而非 prop 里的字符串名。
 */
export type FallsItem = WallItem;

/** `select` 事件载荷，与 `TiWall` 的 `WallSelectEmitInfo` 同构。 */
export type FallsSelectEmitInfo = SelectEmitInfo<TableRowID>;

export type FallsItemEventContext = {
  wall: FallsApi;
  item: FallsItem;
  payload: any;
};

export type FallsItemEventHandlers = Record<
  string,
  (ctx: FallsItemEventContext) => Promise<void> | void
>;

export type FallsEmitter = {
  (event: "select", payload: FallsSelectEmitInfo): void;
  (event: "open", payload: FallsItem): void;
};

export type TiFallsApi = {
  scrollIntoViewByIndex(
    index: number,
    options?: ElementScrollIntoViewOptions | undefined
  ): void;
  scrollCheckedIntoView(smooth?: boolean): void;
};

export type FallsProps = CommonProps &
  ComRef &
  SelectableProps<TableRowID> & {
    /**
     * 数据源数组。
     * @default () => []
     */
    data?: Vars[];

    /**
     * 渲染上下文附加变量，与 `TiWall.vars` 一致：
     * 每项的模板上下文为 `{ ...vars, logicType, isCurrent, isChecked, index, item }`。
     */
    vars?: Vars;

    /** 是否支持多选（透传给选择 hook）。 */
    multi?: boolean;

    /** 无数据时渲染 `TiRoadblock` 的配置；未传时显示默认空态标牌。 */
    emptyRoadblock?: RoadblockProps;

    /**
     * 自定义每项渲染控件，契约与 `TiWall` 一致。
     * 回调收到 `{ ...vars, logicType, isCurrent, isChecked, index, item }`，
     * 返回 `{ comType, comConf }`（`comType` 为已注册控件名字符串，亦兼容直接传组件对象）。
     * 未传时按 `comType`（默认 `"TiThumb"`）与 `comConf` 经 `Util.explainObj` 解析渲染。
     */
    wallItem?: (itemContext: Vars) => Required<ComRef>;

    /** 选择保险丝：切换选区前尝试引爆，熔断则阻止本次选择。与 `TiWall` 一致。 */
    fuse?: string | boolean;

    /** 定制卡片内控件事件处理，回调上下文为 `{ wall, item, payload }`。 */
    itemEventHandlers?: FallsItemEventHandlers;

    /**
     * 卡片样式。
     * 注意：与 `itemConStyle`/`getItemStyle`/`getItemConStyle` 一样只作用于内容内壳
     * `.part-item-inner`，不会写到布局外壳 `.part-item` 上，
     * 因此无法覆盖瀑布定位独占的 `position/top/left/width`。
     */
    itemStyle?: Vars;

    /** 卡片内容样式，作用于 `.part-item-inner`（在 `itemStyle` 之后合并）。 */
    itemConStyle?: Vars;

    /** 按项返回附加样式（同样只作用于 `.part-item-inner`）。 */
    getItemStyle?: (item: Vars, index: number) => Vars;

    /** 按项返回内容内壳附加样式（作用于 `.part-item-inner`）。 */
    getItemConStyle?: (item: Vars, index: number) => Vars;

    /** 按项返回外壳附加类（`.part-item`，与 `is-current`/`is-checked` 合并）。 */
    getItemClass?: (item: Vars, index: number) => Vars;

    /** 按项返回内壳附加类（`.part-item-inner`）。 */
    getItemConClass?: (item: Vars, index: number) => Vars;

    /** 按项返回逻辑色类型，生成 `is-<type>` 类，语义同 `TiWall`。 */
    getItemLogicType?: (item: Vars, index: number) => LogicType | undefined;

    /**
     * 固定列数。有限正数向下取整并至少为 1（如 `2.7` → `2`）；
     * 未传、`0`、负数、`NaN`、无穷大时走 `minColumnWidth` 自动列数模式。
     */
    columns?: number;

    /**
     * 自动列数模式下每列期望的最小宽度（CSS 长度，如 `"200px"`、`"12rem"`、`"20%"`）。
     * 非法或无法解析为正数时回退 `"240px"`。
     * @default "240px"
     */
    minColumnWidth?: string;

    /**
     * 列间距与行间距（水平与垂直一致），支持 `AspectSize`（`"t" | "s" | "m" | "b" | "h"`，
     * 经 `toAspectGap` 转为 `--ti-gap-*` 变量）或任意 CSS 长度字符串；非法值回退 `"12px"`。
     * @default "12px"
     */
    gap?: AspectSize | string;

    /** 组件根元素宽度。 */
    width?: string;

    /**
     * 组件根元素高度：指定时根元素固定该高度并 `overflow-y: auto` 内部滚动；
     * 未指定时根元素高度由瀑布内容总高度撑开。
     */
    height?: string;

    /** 布局容器 `.part-falls-body` 的附加样式（`position`/`height` 由瀑布布局接管）。 */
    conStyle?: Vars;

    /** 首尾部扩展片段，默认渲染 `TiTextSnippet`，可被同名插槽替换。 */
    head?: TextFragment;
    tail?: TextFragment;

    /**
     * 选区变化时是否自动滚动首个选中项到可视区域（也可调用 `defineExpose` 的滚动方法）。
     * @default false
     */
    autoScrollIntoView?: boolean;

    /** 自动滚动时的滚动视口获取函数。 */
    scrollViewPort?: () => HTMLElement | undefined;
  };

/** 与 `TiWall` 对应的 `TiFalls` 别名，兼容 `TiXxxProps` 命名习惯。 */
export type TiFallsProps = FallsProps;

export type { FallsApi };
