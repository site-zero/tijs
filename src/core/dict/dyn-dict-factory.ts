import _ from 'lodash';
import { Vars } from '../../_type';
import { DynDictFactory, DynDictMaker, IDict } from './dict-types';

/**
 * 动态字典实例缓存键：`${name}.${key}`（key 为数组时用 `.` 连接多级键）。
 */
function _DK(name: string, key: any): string {
  const ks = _.isArray(key) ? key.join('.') : key;
  return `${name}.${ks}`;
}

export class DynDictFactoryImpl<T, V> implements DynDictFactory<T, V> {
  private _creators: Map<string, DynDictMaker<T, V>> = new Map();
  private _dicts: Map<string, IDict<T, V>> = new Map();

  setCreator(name: string, creator: DynDictMaker<T, V>): void {
    this._creators.set(name, creator);
  }

  hasDict(name: string, key: any): boolean {
    return this._dicts.has(_DK(name, key));
  }

  getDict(name: string, key: any, vars: Vars): IDict<T, V> | undefined {
    const dkey = _DK(name, key);
    let dict = this._dicts.get(dkey);
    if (dict) {
      return dict;
    }
    const creator = this._creators.get(name);
    if (!creator) {
      return undefined;
    }
    dict = creator(vars);
    if (!dict) {
      return undefined;
    }
    (dict as IDict<T, V> & { __create_name?: string }).__create_name = dkey;
    this._dicts.set(dkey, dict);
    return dict;
  }

  checktDict(name: string, key: any, vars: Vars): IDict<T, V> {
    const dict = this.getDict(name, key, vars);
    if (!dict) {
      throw new Error(`Dynamic Dictionary<${_DK(name, key)}> NOT Exists!!!`);
    }
    return dict;
  }
}
