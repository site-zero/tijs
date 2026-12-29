import { ActionBarItemRefer, CommonProps } from "../../../_type";
import {
  LbsMapProps,
  LbsMapValue,
  LbsMapValueCoords,
} from "../../view/all-views";
import { BoxAspectProps } from "../all-input";

export type InputLngLatEmitter = {
  (event: "change", payload: LbsMapValue | null): void;
};

export type InputLngLatProps = CommonProps & {
  /**
   * 值，可以是对象，也可以是元组
   */
  value?: LbsMapValue;

  /**
   * 对于没有值的清空，初次编辑值将会生成 Obj 还是 Tuple
   * 在这里可以指定。
   */
  valueType?: "obj" | "tuple";

  /**
   * 元组输出顺序：缺省或 "lat-lng" 保持 legacy 输出 `[lat, lng, alt]`（三元长度），
   * 与输入解析的 `[lng, lat]` 顺序不同；设为 "lng-lat" 时元组输出规范 `[lng, lat]`。
   * 只影响元组形态的 change 与全量复制，不影响 obj 输出。
   */
  tupleOrder?: "lng-lat" | "lat-lng";
  /**
   * 地图选点编辑器的坐标精度，未传时地图内部默认 8 位；
   * 手打输入当前不做小数位舍入。
   */
  valuePrecision?: number;
  /**
   * 值的坐标系，默认 `WGS84`
   */
  valueCoords?: LbsMapValueCoords;

  /**
   * 地图编辑模式: 'drag' | 'pin'
   */
  editPoint?: "drag" | "pin";

  /**
   * 是否只读
   */
  readonly?: boolean;

  /**
   * 是否可以直接输入经纬度，当然，只读模式下这个属性无效
   */
  canInput?: boolean;

  /**
   * 地图编辑器的定制属性
   */
  mapOptions?: LbsMapProps;

  boxAspect?: BoxAspectProps;

  /**
   * 定制操作按钮, 内置了下面的快捷选项
   * - `COPY`: 复制
   * - `EDIT`: 编辑
   * - `CLEAR`: 清空
   * 如果没有定义，相当于下面的默认设置
   *
   * ```json
   * {
   *    icon: "fas-ellipsis-vertical",
   *    className: "is-primary",
   *    items: ["COPY", {}, "EDIT", "CLEAR"],
   * },
   * ```
   */
  actions?: ActionBarItemRefer[];
};
