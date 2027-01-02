import _ from 'lodash';
import { useKeep } from '../../../';
import { Vars } from '../../../../_type';
import {
  GridResizingState,
  LayoutGridKeepFeature,
  LayoutGridKeepProps,
  LayoutGridProps,
  LayoutGridState,
} from './ti-layout-grid-types';
import { repairStoredTracks } from './grid-tracks';

export function useKeepLayoutGrid(
  props: LayoutGridProps
): LayoutGridKeepFeature {
  return {
    KeepShown: useKeep(props.keepShown),
    KeepSizes: useKeep(props.keepSizes),
  };
}

export function loadAllState(
  props: LayoutGridKeepProps & {
    layout?: {
      gridTemplateColumns?: string;
      gridTemplateRows?: string;
    };
  },
  state: LayoutGridState,
  Keep: LayoutGridKeepFeature
) {
  let shown = Keep.KeepShown.loadObj();
  if (shown) {
    state.shown = shown;
  } else {
    state.shown = props.shown || {};
  }

  let sizes = Keep.KeepSizes.loadObj();
  let repaired = false;
  if (sizes && sizes.columns) {
    let cols = repairStoredTracks(
      sizes.columns,
      props.layout?.gridTemplateColumns
    );
    repaired = repaired || cols !== sizes.columns;
    state.columns = cols;
  } else {
    state.columns = props.sizes?.columns || [];
  }
  if (sizes && sizes.rows) {
    let rows = repairStoredTracks(sizes.rows, props.layout?.gridTemplateRows);
    repaired = repaired || rows !== sizes.rows;
    state.rows = rows;
  } else {
    state.rows = props.sizes?.rows || [];
  }
  // 修复后的行列尺寸写回持久化，避免每次加载都重复修补
  if (repaired) {
    keepSizesState(state, Keep);
  }
}

export function keepAllState(
  state: LayoutGridState,
  Keep: LayoutGridKeepFeature
) {
  //  保存块显示
  if (!_.isEmpty(state.shown)) {
    Keep.KeepShown.save(state.shown);
  }
  // 保存行列布局尺寸
  keepSizesState(state, Keep);
}

export function keepSizesState(
  state: GridResizingState,
  Keep: LayoutGridKeepFeature
) {
  let sizes = {} as Vars;
  if (!_.isEmpty(state.columns)) {
    sizes.columns = state.columns;
  }
  if (!_.isEmpty(state.rows)) {
    sizes.rows = state.rows;
  }
  if (!_.isEmpty(sizes)) {
    Keep.KeepSizes.save(sizes);
  }
}

export function resetSizeState(
  state: GridResizingState,
  Keep: LayoutGridKeepFeature
) {
  state.columns = [];
  state.rows = [];
  Keep.KeepSizes.remove();
}

export function resetShownState(
  state: LayoutGridState,
  Keep: LayoutGridKeepFeature
) {
  state.shown = {};
  Keep.KeepShown.remove();
}
