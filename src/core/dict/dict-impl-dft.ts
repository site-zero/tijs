import _ from 'lodash';
import { Match, NumRange } from '../';
import { DictImpl } from './dict-impl';
import {
  GetItemText,
  GetItemValue,
  IsMatched,
  LoadDictItem,
  QueryDictItems,
} from './dict-types';

export function dft_get_item<T, V>(): LoadDictItem<T, V> {
  return async (dict, val, signal) => {
    const list = await dict.getData(false, signal);
    for (let i = 0; i < list.length; i++) {
      const li = list[i];
      const v = dict.getItemValue(li, i);
      if (v == val || _.isEqual(v, val)) {
        return li;
      }
    }
    return undefined;
  };
}

export function dft_query<T, V>(): QueryDictItems<T, V, any> {
  return async (dict, val, signal) => {
    const list = await dict.getData(false, signal);
    return list.filter((li) => dict.isMatched(li, val));
  };
}

export function dft_children<T, V>(): QueryDictItems<T, V, V> {
  // 默认的 get_children 不取子级，直接返回空数组
  return async () => [];
}

export function dft_get_value<T, V>(): GetItemValue<T, V> {
  return (it: T): V => _.get(it, 'value') as V;
}

export function dft_get_str<T>(key: string): GetItemText<T> {
  return (it: T): string => _.get(it, key) as string;
}

export function dft_is_matched<T, V>(dict: DictImpl<T, V>): IsMatched<T, V> {
  return (it: T, val: V): boolean => {
    const std = dict.toStdItem(it);
    if (_.isString(val)) {
      const text = std.text.toLowerCase();
      const vals = (std.value + '').toLowerCase();
      // 支持正则
      if (val.startsWith('^')) {
        const reg = new RegExp(val, 'ig');
        return reg.test(text) || reg.test(vals);
      }
      // 支持范围
      if (/^[[(]/.test(val) && /[)\]]$/.test(val)) {
        const rg = new NumRange(val);
        const n = parseFloat(vals);
        return rg.contains(n);
      }
      // 普通字符串
      const mts = `${val}`.toLowerCase();
      return text.indexOf(mts) >= 0 || vals.indexOf(mts) >= 0;
    }
    const m = Match.parse(val);
    return m.test(std.value) || m.test(std.text);
  };
}
