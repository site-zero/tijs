<script lang="ts" setup>
  import _ from "lodash";
  import { Ref, computed, onMounted, ref } from "vue";
  import { CssUtils } from "../../../core";
  import TiIcon from "../../tile/icon/TiIcon.vue";
  import TableCell from "./TableCell.vue";
  import {
    TableCellEventPayload,
    TableRowEmitter,
    TableRowEventName,
    TableRowProps,
  } from "./ti-table-types";
  //-------------------------------------------------------
  defineOptions({
    name: "TableRow",
    inheritAttrs: false,
  });

  const $cells = ref() as Ref<Array<HTMLElement> | HTMLElement>;
  //-------------------------------------------------------
  const props = withDefaults(defineProps<TableRowProps>(), {
    showRowMarker: true,
    showChecker: true,
    showRowIndex: true,
    editable: true,
    // canHover: true,
    // canCheck: true,
    // canSelect: true,
  });
  //-------------------------------------------------------
  let emit = defineEmits<TableRowEmitter>();
  //-------------------------------------------------------
  // 是否显示行前的空白标记单元格
  const ShowIndentor = computed(() => (props.indent ?? 0) > 0);
  //-------------------------------------------------------
  const RowIndentStyle = computed(() => {
    if (props.indent && props.indent > 0) {
      let indent;
      if (_.isNumber(props.indentSize)) {
        indent = `${props.indentSize * props.indent}px`;
      } else {
        indent = `calc(${props.indentSize} * ${props.indent})`;
      }
      return {
        width: indent,
      };
    }
  });
  //-------------------------------------------------------
  function getRowCellClass(uniqKey?: string) {
    let isActived = false;
    if (props.activated) {
      // 如果本行是激活的，那么 undefined 表示 marker 列，以及内容列需要判断一下
      isActived = !uniqKey || uniqKey == props.activedColUniqKey;
    }
    let odd = props.row.index % 2 == 1;
    let col = uniqKey ? props.columnMap.get(uniqKey) : undefined;
    return CssUtils.mergeClassName({
      "is-actived": isActived,
      "is-checked": props.checked,
      "has-actived-com": col?.activatedComType ? true : false,
      "can-hover": props.canHover,
      [`is-${props.row.type ?? ""}`]: props.row.type ? true : false,
      "is-odd": odd,
      "is-even": !odd,
    });
  }
  //-------------------------------------------------------
  function onRow(eventName: TableRowEventName, event: Event) {
    emit(eventName, {
      rowIndex: props.row.index,
      colUniqKey: null,
      event,
      row: props.row,
    });
  }
  //-------------------------------------------------------
  function onCell(
    eventName: TableRowEventName,
    payload: TableCellEventPayload
  ) {
    emit(eventName, {
      rowIndex: props.row.index,
      colUniqKey: payload.uniqKey,
      event: payload.event,
      row: props.row,
    });
  }
  //-------------------------------------------------------
  onMounted(() => {
    let els = $cells.value;
    let $cell: HTMLElement;
    if (els instanceof HTMLElement) {
      $cell = els;
    } else if (_.isArray(els)) {
      $cell = els[0];
    } else {
      return;
    }
    let { row, updateRowHeight } = props;
    let H = $cell.getBoundingClientRect().height;
    //console.log(`row ${props.rowIndex} mounted`, H, $cell)
    updateRowHeight(row.index, H);
  });
  //-------------------------------------------------------
</script>
<template>
  <!--空白指示单元格-->
  <div
    v-if="props.showRowMarker"
    class="table-row-marker"
    :class="getRowCellClass()"
    :row-id="props.row.id"
    :row-index="props.row.index"
    @click.stop="onRow('row-select', $event)"
    @dblclick="onRow('row-open', $event)">
    <!--选择框-->
    <template v-if="props.showChecker">
      <span class="as-checker" @click.stop="onRow('row-check', $event)">
        <TiIcon v-if="props.checked" value="@check-on" />
        <TiIcon v-else value="@check-off" />
      </span>
    </template>
    <!--行号-->
    <span v-if="props.showRowIndex" class="as-row-index">{{
      props.row.index + 1
    }}</span>
    <!--Activated 指示器-->
    <span
      v-if="props.activated"
      class="as-active-indicator"
      @click.stop="onRow('row-open', $event)"
      ><TiIcon value="@caret-right" /><TiIcon value="@open"
    /></span>
  </div>
  <!--正式列单元格-->
  <template
    v-for="(cell, i) in props.columns"
    :key="cell.uniqKey"
    class="table-cell as-body"
    :row-id="props.row.id"
    :row-index="props.row.index"
    :col="i"
    :class="getRowCellClass(cell.uniqKey)"
    ref="$cells"
    @click.stop="onCell('cell-select', cell.uniqKey, $event)"
    @dblclick.stop="onCell('cell-open', cell.uniqKey, $event)">
    <!--首列，这里有可能插入缩进占位块-->
    <div
      v-if="0 === i && ShowIndentor"
      class="row-indent"
      :style="RowIndentStyle"></div>
    <!--插入单元格控件-->
    <TableCell
      v-bind="cell"
      :rowIndex="props.row.index"
      :rowId="props.row.id"
      :colIndex="i"
      :data="props.row.rawData"
      :vars="props.vars"
      :show-indentor="ShowIndentor && i === 0"
      :row-indent-style="RowIndentStyle"
      :row-can-hover="props.canHover"
      :row-checked="props.checked"
      :row-type="props.row.type"
      :activated="props.activated && cell.uniqKey == props.activedColUniqKey"
      :editable="props.editable"
      @cell-change="emit('cell-change', $event)"
      @cell-select="onCell('cell-select', $event)"
      @cell-open="onCell('cell-open', $event)" />
  </template>
</template>
