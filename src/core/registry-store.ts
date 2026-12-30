import _ from "lodash";
import { App } from "vue";
import {
  ComInfoFilter,
  I18nLang,
  I18nSet,
  MessageMap,
  TiCom,
  TiComSet,
} from "../_type";
import en_us from "../i18n/en-us";
import zh_cn from "../i18n/zh-cn";

import { TiComImpl } from "./_top/ti-com";
import { getEnv, setEnv } from "./_top/ti-env";
import * as I18n from "./text/ti-i18n-store";

/**
 * 纯注册表内核：定义全局唯一 ALL_TI_COMS Map 与注册/查询 API，本身不做任何组件预填充。
 * 默认全量预填充由 ti-coms.ts（老入口）执行；按需模式加载由 ./runtime 入口驱动。
 */
const debug = false;

const _REGISTRY_MAP_KEY = Symbol.for("@site0/tijs/ALL_TI_COMS");
const _G = globalThis as Record<symbol, unknown>;
// 生产构建产物（包根入口与 ./runtime 入口分属不同 chunk 构建）通过 globalThis Symbol 共享同一个注册表；
// 开发/Vitest 源码图使用模块局部 Map（与 Phase 1 一致），避免测试同时加载源码 SFC 与 dist SFC 时互相覆盖实例。
export const ALL_TI_COMS: Map<string, TiCom> = import.meta.env.PROD
  ? (_G[_REGISTRY_MAP_KEY] as Map<string, TiCom>) ||
    (_G[_REGISTRY_MAP_KEY] = new Map<string, TiCom>())
  : new Map<string, TiCom>();

// const sum = {
//   ti: 0,  // 75
//   wn: 0,  // 26
//   other: 0,  // 186
// }

export function _put_com_set(coms: TiComSet, onlyIfAbsent = false) {
  _.forEach(coms, (info, key) => {
    //console.log(Str.toComType(key))
    let comType = _.kebabCase(key);
    if (onlyIfAbsent && ALL_TI_COMS.has(comType)) return;
    let com = new TiComImpl(info);
    // console.log(key, info);
    // if(/^Ti/.test(key)){
    //   sum.ti++;
    // }else if(/^Wn/.test(key)){
    //   sum.wn++;
    // }else{
    //   sum.other++;
    // }
    ALL_TI_COMS.set(comType, com);
  });
  // console.log(sum);
}

export function installTiComponents(app: App) {
  let coms = ALL_TI_COMS.values();
  for (let com of coms) {
    // it will call "{com}.install" method to register
    app.use(com.install);
  }
}

export function updateInstalledComponentsLangs(lang: string): void {
  if (debug) console.log("updateInstalledComponentsLangs", lang);
  let langKey: I18nLang = I18n.toLangKey(lang);

  for (let com of ALL_TI_COMS.values()) {
    let messages = com.i18n[langKey];

    // 看看是否字符串是以 com 名称作为前缀
    let prefix = _.kebabCase(com.name) + "-";
    let _msgs = {} as MessageMap;
    _.forEach(messages, (v, k) => {
      if (!k.startsWith(prefix)) {
        _msgs[prefix + k] = v;
      } else {
        _msgs[k] = v;
      }
    });

    I18n.putAll(_msgs);
  }
}

export function installTiCoreI18n(lang: string, updateComponents = false) {
  let cn = zh_cn as MessageMap;
  let en = en_us as MessageMap;
  if (debug) console.log("installTiCoreI18n", lang);
  const app_i18ns = {
    zh_cn: cn,
    en_us: en,
    zh_hk: cn,
    en_uk: en,
  } as I18nSet;

  let langKey = I18n.toLangKey(lang);
  I18n.putAll(app_i18ns[langKey]);
  if (updateComponents) {
    updateInstalledComponentsLangs(langKey);
  }
}

export function tiPutComponents(coms: TiComSet) {
  _put_com_set(coms);
}

export function tiGetComponent(
  key: string,
  dft: string = "TiUnknown"
): TiCom | undefined {
  let comType = _.kebabCase(key);
  let com = ALL_TI_COMS.get(comType);
  if (!com && dft) {
    com = ALL_TI_COMS.get(dft);
  }
  return com;
}

export function tiCheckComponent(key: string): TiCom {
  let info = tiGetComponent(key);
  if (!info) {
    throw `Ti: Component Undefined : '${key}'`;
  }
  return info;
}

export function tiAllComponents() {
  return ALL_TI_COMS;
}

export function tiFindComponents(filter?: ComInfoFilter): TiCom[] {
  let list = [] as TiCom[];
  for (let com of ALL_TI_COMS.values()) {
    if (!filter || filter(com)) {
      list.push(com);
    }
  }
  return list;
}

function _dft_com_prop_key(comType: string, propName: string) {
  return ["ComDefaultProps", comType, propName].join("-");
}

/**
 * 获取控件某个属性的默认值
 *
 * @param comType  控件类型（名称），譬如 `TiLabel`
 * @param propName  属性名称，譬如 `mustInDict`
 * @param dft  如果未定义，那么返回什么默认值
 * @returns  控件某属性的默认值
 */
export function tiGetDefaultComPropValue<T>(
  comType: string,
  propName: string,
  dft?: T
): T {
  let k = _dft_com_prop_key(comType, propName);
  return getEnv(k, dft);
}

/**
 * 为某控件的某属性设置默认值。
 *
 * 这个方法，通常是在 `App` 初始化时预先执行。 它主要用来全局性的修改某些控件的默认行为
 *
 * @param comType  控件类型（名称），譬如 `TiLabel`
 * @param propName  属性名称，譬如 `mustInDict`
 * @param value  具体设置什么默认值
 */
export function tiSetDefaultComPropValue(
  comType: string,
  propName: string,
  value: any
): void {
  let k = _dft_com_prop_key(comType, propName);
  return setEnv(k, value);
}
