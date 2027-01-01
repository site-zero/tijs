import _ from 'lodash';
import { Str } from '../';
import { Vars } from '../../_type';
import { DictFactoryImpl } from './dict-factory';
import { _gen_data_loader, _gen_data_query, _gen_dict_opt_getter, _gen_item_loader } from './dict-options';
import { DictName, DictOptions, DictSetup, DynDictMaker, TiDict } from './dict-types';
import { DictWrapper } from './dict-wrapper';
import { DynDictFactoryImpl } from './dyn-dict-factory';

export * from './dict-types';

/**
 * 把简化配置 DictSetup 编译成标准字典配置 DictOptions。
 */
export function makeDictOptions(setup = {} as DictSetup): DictOptions<any, any> {
  const re: DictOptions<any, any> = {
    data: _gen_data_loader(setup.data),
    getText: _gen_dict_opt_getter(setup.text || 'text'),
    getIcon: _gen_dict_opt_getter(setup.icon || 'icon'),
    getTip: _gen_dict_opt_getter(setup.tip || 'tip'),
  };
  if (setup.query) {
    re.query = _gen_data_query(setup.query);
  }
  if (setup.item) {
    re.item = _gen_item_loader(setup.item);
  }

  if (_.isFunction(setup.value)) {
    re.getValue = setup.value;
  } else {
    const valueKey = setup.value ?? 'value';
    re.getValue = (item: any, index: number): any => {
      const v = _.get(item, valueKey);
      return _.isNil(v) && index >= 0 ? `row-${index}` : v;
    };
  }
  return re;
}

const STATIC_DICT = new DictFactoryImpl<any, any>();

export function getOrCreate(options: DictOptions<any, any>, name?: string): TiDict {
  const dict = name ? STATIC_DICT.getDict(name) : undefined;
  return dict ?? STATIC_DICT.createDict(options, name);
}

export function createDict(options: DictOptions<any, any>, name?: string): TiDict {
  return STATIC_DICT.createDict(options, name);
}

export function setDict(name: string, dict: TiDict): TiDict | undefined {
  return STATIC_DICT.setDict(name, dict);
}

export function hasDict(name: string): boolean {
  return STATIC_DICT.hasDict(name);
}

export function getDict(name: string): TiDict | undefined {
  return STATIC_DICT.getDict(name);
}

export function checkDict(name: string): TiDict {
  return STATIC_DICT.checktDict(name);
}

/**
 * 包裹字典实例，在不改源字典的前提下替换标准取值/文本/图标等抽取规则。
 */
export function wrapDict(dict: TiDict, options: DictOptions<any, any>): TiDict {
  return new DictWrapper(dict, options);
}

/**
 * 去掉字典引用名前缀（`#pets` 或 `@Dict:pets` -> `pets`）。
 */
export function dictReferName(str: string): string {
  const m = /^(@Dict:|#)(.+)$/.exec(str);
  return m && m[2] ? _.trim(m[2]) : str;
}

export function explainDictName(dictName: string): DictName {
  const re = {} as DictName;
  const m = /^([^:()]+)(\(([^)]*)\))?(:(.+))?$/.exec(dictName);
  if (m) {
    re.name = m[1];
    re.args = Str.joinArgs(m[3]);
    re.vkey = m[5];
    if (re.args.length == 1 && /^=/.test(re.args[0])) {
      re.dynamic = true;
      re.dictKey = _.trim(re.args[0].substring(1));
    }
  }
  return re;
}

const DYN_DICTS = new DynDictFactoryImpl<any, any>();

export function createDynamicDict(creator: DynDictMaker<any, any>, name: string): void {
  DYN_DICTS.setCreator(name, creator);
}

export function getDynamicDict(name: string, key: any, vars: Vars): TiDict | undefined {
  return DYN_DICTS.getDict(name, key, vars);
}

export function checkDynamicDict(name: string, key: any, vars: Vars): TiDict {
  return DYN_DICTS.checktDict(name, key, vars);
}
