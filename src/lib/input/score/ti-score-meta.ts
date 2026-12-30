import type { App } from "vue";
import type { TiComInfo } from "../../../_type/core-types";
import { TiComRace } from "../../../_type/core-types";
import { COM_TYPES } from '../../lib-com-types';
import { ScoreProps } from './ti-score-types';
import type { ComGroup } from "../../../core/load-mode";

export const en_us = {
  'com-name': 'Score Bar',
  'example-allow-half': 'Allow Half',
  'example-in-scope': 'Custom Range',
  'example-10stars': '10 Stars',
};
export const zh_cn = {
  'com-name': '评分条',
  'example-allow-half': '允许半星',
  'example-in-scope': '定制范围',
  'example-10stars': '10星',
};
export const COM_TYPE = COM_TYPES.Score;

/** TiScore 组件的纯元数据（不含 .vue 实现引用，用于按模式/分组加载与物料清单） */
export const TiScoreMeta: Omit<TiComInfo, "com" | "install"> & { group?: ComGroup } = {
  icon: 'zmdi-star-half',
  race: TiComRace.INPUT,
  name: COM_TYPE,
  text: 'i18n:ti-score-com-name',
  i18n: {
    en_us: en_us,
    en_uk: en_us,
    zh_cn: zh_cn,
    zh_hk: zh_cn,
  },
  defaultProps: 'simple',
  exampleProps: [
    {
      name: 'simple',
      text: 'i18n:simple',
      comConf: {
        value: 6.8,
      } as ScoreProps,
    }, {
      name: 'allow-half',
      text: 'i18n:ti-score-example-allow-half',
      comConf: {
        value: 2.4,
        allowHalf: true,
        starColorType: 'success',
      } as ScoreProps,
    }, {
      name: 'in-scope',
      text: 'i18n:ti-score-example-in-scope',
      comConf: {
        value: 70,
        allowHalf: true,
        minValue: 40,
        maxValue: 100,
        starColorType: 'info',
        starColorSuffix: 'r',
        starBorderColorType: 'info'
      } as ScoreProps,
    }, {
      name: '10stars',
      text: 'i18n:ti-score-example-10stars',
      comConf: {
        value: 70,
        allowHalf: false,
        maxValue: 100,
        stars: 10,
        starFontSize: 't'
      } as ScoreProps,
    }
  ],
  group: "form-core" as const,
};