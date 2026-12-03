import {
  FormProps,
  I18n,
  LinkFieldChange,
  openAppModal,
  RangeApiProps,
  RangeInfo,
  toRangeInfo,
  Vars,
} from "@site0/tijs";
import _ from "lodash";
import { get_range_info_msg_key } from "./range-msg-key";
import { InputRangeApiSetup } from "./use-input-range-api";

/**
 *
 * @param props 不解释
 * @param info 标准值
 * @param msgPrefix 显示的字符串前缀
 * @returns 标准值
 */
export async function open_range_editor<T, C extends Vars, V extends Vars>(
  props: RangeApiProps<T, C, V>,
  info: RangeInfo<T>,
  setup: InputRangeApiSetup<T>
): Promise<RangeInfo<T> | undefined> {
  const { valueToRange, msgPrefix } = setup;
  const valueComType = props.valueComType || setup.valueComType();
  const editFieldType = setup.editFieldType || "String";
  const defaultValue = setup.defaultValue;
  const rangeEditMode = setup.getRangeEditMode();

  // 帮助函数: 国际化字符串
  const pfx = _.kebabCase(msgPrefix);
  const _T = (s: string) => `i18n:${pfx}-${s}`;

  // 帮助函数: 控件: 录值
  const val_input_config = (conf: Vars = {}) => {
    return _.assign({}, props.valueComConf, conf);
  };

  // 帮助函数: 控件: 包含
  const checkbox_config = (conf: Vars = {}) => {
    return _.assign({}, props.checkComConf, conf);
  };

  const formConf = {
    title: ({ data }) => {
      let info = toRangeInfo(data, setup.isMatchType);
      let nr = valueToRange(info);
      let msgkey = get_range_info_msg_key(info);
      const html = [
        `<div style="
          font-size: var(--ti-fontsz-s);
          display: flex;
          gap: var(--ti-gap-m);
        ">`,
      ];
      html.push(`<span style="
          font-family: var(--ti-font-fixed);
          color: var(--ti-color-success);
          font-size: 1.5em;
        ">`);
      html.push(I18n.textf(_T("expt-" + msgkey), info));
      html.push("</span>");
      html.push(`<strong>${I18n.text(_T("scope"))}:</strong>`);
      html.push(`<code style="
          font-family: var(--ti-font-fixed);
          color: var(--ti-color-primary);
        ">${nr.toString()}</code>`);
      html.push(`</div>`);
      return html.join("");
    },
    titleType: "html",
    layoutHint: 2,
    changeMode: "all",
    maxFieldNameWidth: 80,
    fields: [
      {
        name: "rangeEditMode",
        colStart: 1,
        colSpan: 2,
        comType: "TiSwitcher",
        comConf: {
          autoI18n: true,
          options: [
            {
              value: "range",
              text: _T("mode-as-range"),
              icon: "zmdi-filter-center-focus",
            },
            {
              value: "value",
              text: _T("mode-as-value"),
              icon: "zmdi-n-5-square",
            },
          ],
        },
      },
      {
        title: _T("mode-as-value"),
        visible: {
          rangeEditMode: "value",
        },
        colSpan: 2,
        layoutHint: 1,
        fields: [
          {
            name: "min_max_value",
            type: editFieldType,
            enabled: true,
            comType: valueComType,
            comConf: val_input_config(),
          },
        ],
      },
      {
        title: _T("min"),
        visible: {
          rangeEditMode: "range",
        },
        fields: [
          {
            title: _T("min-val"),
            name: "minValue",
            type: editFieldType,
            enabled: true,
            comType: valueComType,
            comConf: val_input_config(),
          },
          {
            title: "&nbsp;",
            titleType: "html",
            name: "minValueIncluded",
            type: "Boolean",
            enabled: true,
            comType: "TiCheck",
            comConf: checkbox_config({
              text: _T("min-included"),
            }),
          },
        ],
      },
      {
        title: _T("max"),
        visible: {
          rangeEditMode: "range",
        },
        fields: [
          {
            title: _T("max-val"),
            name: "maxValue",
            type: editFieldType,
            enabled: true,
            comType: valueComType,
            comConf: val_input_config(),
          },
          {
            title: "&nbsp;",
            titleType: "html",
            name: "maxValueIncluded",
            type: "Boolean",
            //enabled: { hasMaxValue: true },
            enabled: true,
            //readonly: { hasMaxValue: false },
            comType: "TiCheck",
            comConf: checkbox_config({
              text: _T("max-included"),
            }),
          },
        ],
      },
    ],
    linkFields: {
      min_max_value: async (v): Promise<LinkFieldChange[] | undefined> => {
        if (_.isNil(v)) {
          return [
            { name: "min_max_value", value: defaultValue },
            { name: "minValue", value: defaultValue },
            { name: "maxValue", value: defaultValue },
            { name: "hasMinValue", value: true },
            { name: "hasMaxValue", value: true },
            { name: "minValueIncluded", value: true },
            { name: "maxValueIncluded", value: true },
          ];
        }
        // 默认弄个值
        else {
          return [
            { name: "min_max_value", value: v },
            { name: "minValue", value: v },
            { name: "maxValue", value: v },
            { name: "hasMinValue", value: true },
            { name: "hasMaxValue", value: true },
            { name: "minValueIncluded", value: true },
            { name: "maxValueIncluded", value: true },
          ];
        }
      },
      minValue: async (v): Promise<LinkFieldChange[] | undefined> => {
        if (_.isNil(v)) {
          return [
            { name: "min_max_value", value: defaultValue },
            { name: "minValue", value: null },
            { name: "hasMinValue", value: false },
          ];
        }
        // 默认弄个值
        else {
          return [
            { name: "min_max_value", value: v },
            { name: "minValue", value: v },
            { name: "hasMinValue", value: true },
          ];
        }
      },
      maxValue: async (v): Promise<LinkFieldChange[] | undefined> => {
        if (_.isNil(v)) {
          return [
            { name: "min_max_value", value: defaultValue },
            { name: "maxValue", value: null },
            { name: "hasMaxValue", value: false },
          ];
        }
        // 默认弄个值
        else {
          return [
            { name: "min_max_value", value: v },
            { name: "maxValue", value: v },
            { name: "hasMaxValue", value: true },
          ];
        }
      },
    },
  } as FormProps;

  const cusDialog = setup.editDialog?.() || {};
  if (cusDialog.comConf) {
    _.assign(formConf, cusDialog.comConf);
  }

  // 打开对话框
  let re: RangeInfo<T> = await openAppModal(
    _.assign(
      {
        icon: "zmdi-collection-item-2",
        title: _T("edit-title"),
        type: "info",
        position: "top",
        width: "520px",
        result: {
          ...info,
          rangeEditMode,
          min_max_value: info.minValue ?? info.maxValue ?? defaultValue,
        },
        clickMaskToClose: true,
        model: { data: "data", event: "change" },
        comType: "TiForm",
        comConf: formConf,
      },
      _.omit(cusDialog, "comConf")
    )
  );

  // 用户取消
  if (!re) {
    return;
  }

  // 根据值来确定一下
  re.hasMinValue = !_.isNil(re.minValue);
  re.hasMaxValue = !_.isNil(re.maxValue);

  return toRangeInfo(re, setup.isMatchType);
}
