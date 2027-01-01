import _ from 'lodash';
import { Match, Util } from '../';
import { AnyGetter } from '../../_type';
import { LoadData, LoadDictItem, QueryDictItems } from './dict-types';

export function _gen_item_loader(input: any): LoadDictItem<any, any> {
  if (_.isFunction(input)) {
    return input as LoadDictItem<any, any>;
  }
  // 非函数 input 视为固定 Match 条件：忽略传入 val，返回首条命中行
  const am = Match.parse(input);
  return async (dict, _val, signal) => {
    const list = await dict.getData(false, signal);
    for (const li of list) {
      if (am.test(li)) {
        return li;
      }
    }
    return undefined;
  };
}

export function _gen_data_query(query: any): QueryDictItems<any, any, any> {
  if (_.isFunction(query)) {
    return query as QueryDictItems<any, any, any>;
  }
  return async (dict, input, signal) => {
    const str = _.trim(input).toLowerCase();
    const list = await dict.getData(false, signal);
    const re: any[] = [];
    for (const li of list) {
      if (!li) {
        continue;
      }
      if (dict.isMatched(li, str)) {
        re.push(li);
      }
    }
    return re;
  };
}

export function _gen_data_loader(input: any): LoadData<any> {
  if (_.isArray(input)) {
    return () => Util.wrapPromise(input as any[]);
  }
  if (_.isFunction(input)) {
    return input as LoadData<any>;
  }
  throw new Error('Fail to _gen_data_loader by ' + input);
}

export function _gen_dict_opt_getter(input: string | AnyGetter): AnyGetter {
  if (_.isFunction(input)) {
    return input;
  }
  return Util.genObjGetter(input, {
    test: (v: any) => !_.isNil(v),
    enableKeyPath: true,
  });
}
