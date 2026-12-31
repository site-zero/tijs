import {
  CssUtils,
  EventUtils,
  tiGetComponent,
  TiRoadblock,
  useFuse,
  useSelectable,
  Util,
} from "@site0/tijs";
import type {
  ComRef,
  SelectableState,
  TableRowID,
  TiRawCom,
  Vars,
} from "@site0/tijs";
import _ from "lodash";
import { computed } from "vue";
import type { FallsEmitter, FallsItem, FallsProps } from "./ti-falls-types";

export type FallsApi = ReturnType<typeof useFalls>;

export function useFalls(
  props: FallsProps,
  selection: SelectableState<TableRowID>,
  emit: FallsEmitter
) {
  const selectable = useSelectable<TableRowID>(props, {
    getItem: (id: TableRowID) => getFallsItemById(id),
  });
  //-----------------------------------------------------
  async function OnItemSelect(item: FallsItem, event: Event) {
    if (!props.canSelect) {
      return;
    }
    if (selection.currentId == item.id) {
      return;
    }
    if (props.fuse) {
      const key: string | undefined = _.isString(props.fuse)
        ? props.fuse
        : undefined;
      if (await useFuse().fire(key)) {
        return;
      }
    }

    selectable.doAndEmit(
      selection,
      props.data,
      () => {
        const se = EventUtils.getKeyboardStatus(event);
        if (props.multi) {
          selectable.select(selection, item.id, se);
        } else {
          selectable.selectId(selection, item.id);
        }
      },
      emit
    );
  }
  //-----------------------------------------------------
  function OnItemCheck(item: FallsItem, _event: Event) {
    if (!props.showChecker) {
      return;
    }
    selectable.doAndEmit(
      selection,
      props.data,
      () => {
        if (props.multi) {
          selectable.toggleId(selection, item.id);
        } else {
          selectable.selectId(selection, item.id);
        }
      },
      emit
    );
  }
  //-----------------------------------------------------
  function OnItemCancel() {
    selectable.doAndEmit(
      selection,
      props.data,
      () => {
        selectable.resetSelection(selection, props.data ?? []);
      },
      emit
    );
  }
  //-----------------------------------------------------
  function selectItemByIndex(index: number, quiet?: boolean) {
    const item = getFallsItemByIndex(index);
    if (item) {
      selectItemById(item.id, quiet);
    }
  }
  //-----------------------------------------------------
  function selectItemById(id: TableRowID, quiet?: boolean) {
    if (!_.isNil(id)) {
      if (quiet) {
        selectable.selectId(selection, id);
      } else {
        selectable.doAndEmit(
          selection,
          props.data,
          () => {
            selectable.selectId(selection, id);
          },
          emit
        );
      }
    }
  }
  //-----------------------------------------------------
  function toggleByIndex(index: number, quiet?: boolean) {
    const item = getFallsItemByIndex(index);
    if (item) {
      toggleById(item.id, quiet);
    }
  }
  //-----------------------------------------------------
  function toggleById(id: TableRowID, quiet?: boolean) {
    if (!_.isNil(id)) {
      if (quiet) {
        selectable.toggleId(selection, id);
      } else {
        selectable.doAndEmit(
          selection,
          props.data,
          () => {
            selectable.toggleId(selection, id);
          },
          emit
        );
      }
    }
  }
  //-----------------------------------------------------
  function resolveComConf(conf: ComRef["comConf"], itVars: Vars): Vars {
    if (_.isFunction(conf)) {
      return conf(itVars);
    }
    return (conf ?? {}) as Vars;
  }
  //-----------------------------------------------------
  function resolveComType(comType: unknown): TiRawCom {
    if (typeof comType === "string") {
      return (tiGetComponent(comType)?.com ?? TiRoadblock) as TiRawCom;
    }
    return (comType as TiRawCom) ?? (TiRoadblock as TiRawCom);
  }
  //-----------------------------------------------------
  const Items = computed<FallsItem[]>(() => {
    const list = props.data ?? [];
    const vars = props.vars ?? {};
    const re: FallsItem[] = [];

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const isCurrent = selectable.isDataActived(selection, i, item);
      const isChecked = selectable.isDataChecked(selection, i, item);
      const logicType = props.getItemLogicType?.(item, i);

      // 样式与类契约对齐 TiWall，渲染时由视图统一放到内容内壳，避免冲掉外壳绝对定位
      const style = CssUtils.mergeStyles([
        props.itemStyle,
        props.getItemStyle?.(item, i),
      ]);
      const conStyle = CssUtils.mergeStyles([
        props.itemConStyle,
        props.getItemConStyle?.(item, i),
      ]);
      const className = CssUtils.mergeClassName(
        {
          [`is-${logicType}`]: logicType ? true : false,
          "is-current": isCurrent,
          "is-checked": isChecked,
        },
        props.getItemClass?.(item, i)
      );
      const conClass = CssUtils.mergeClassName(
        {},
        { [`is-${logicType}`]: logicType ? true : false },
        props.getItemConClass?.(item, i)
      );

      const itVars: Vars = {
        ...vars,
        logicType,
        isCurrent,
        isChecked,
        index: i,
        item,
      };

      let com: { comType?: unknown; comConf?: ComRef["comConf"] };
      if (props.wallItem) {
        com = props.wallItem(itVars) ?? {};
      } else {
        com = {
          comType: Util.explainObj(itVars, props.comType ?? "TiThumb"),
          comConf: Util.explainObj(itVars, props.comConf ?? {}) as Vars,
        };
      }

      re.push({
        index: i,
        id: selectable.getDataId(item, i),
        rawData: item,
        type: logicType,
        style,
        className,
        conStyle,
        conClass,
        comType: resolveComType(com.comType),
        comConf: resolveComConf(com.comConf, itVars),
      });
    }
    return re;
  });
  //-----------------------------------------------------
  const isEmpty = computed(() => Items.value.length === 0);
  //-----------------------------------------------------
  function getFallsItemByIndex(index: number): FallsItem | undefined {
    return _.nth(Items.value, index);
  }
  //-----------------------------------------------------
  function getFallsItemById(id: TableRowID): FallsItem | undefined {
    return _.find(Items.value, (it) => it.id === id);
  }
  //-----------------------------------------------------
  function getFallsItemIndex(id: TableRowID): number {
    return _.findIndex(Items.value, (it) => it.id === id);
  }
  //-----------------------------------------------------
  function getFallsItemId(it: Vars, index: number): TableRowID {
    return selectable.getDataId(it, index);
  }
  //-----------------------------------------------------

  return {
    Items,
    isEmpty,
    getFallsItemByIndex,
    getFallsItemById,
    getFallsItemIndex,
    getFallsItemId,
    OnItemSelect,
    OnItemCheck,
    OnItemCancel,
    updateSelection: selectable.updateSelection,
    selectItemById,
    selectItemByIndex,
    toggleById,
    toggleByIndex,
  };
}
