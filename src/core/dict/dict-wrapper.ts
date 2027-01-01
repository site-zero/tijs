import { AbstractDict } from './dict-abstract';
import {
  GetItemText,
  GetItemValue,
  IDict,
  IsMatched,
} from './dict-types';

export type DictWrapperOptions<T, V> = {
  getValue?: GetItemValue<T, V>;
  getText?: GetItemText<T>;
  getTip?: GetItemText<T>;
  getIcon?: GetItemText<T>;
  isMatched?: IsMatched<T, V>;
};

/**
 * 包裹一个已有字典：数据读取直接委托给源字典（共享其缓存），
 * 仅按配置覆盖取值/文本/图标/匹配规则；`*Std*` 与 `getText` 等由基类基于覆盖后的方法生成。
 */
export class DictWrapper<T, V> extends AbstractDict<T, V> {
  private _inner_dict: IDict<T, V>;
  private _getter: DictWrapperOptions<T, V>;

  constructor(dict: IDict<T, V>, options: DictWrapperOptions<T, V>) {
    super();
    this._inner_dict = dict;
    this._getter = options;
  }

  clearCache(): void {
    this._inner_dict.clearCache();
  }

  getData(force?: boolean, signal?: AbortSignal): Promise<T[]> {
    return this._inner_dict.getData(force, signal);
  }

  getItem(val: V, signal?: AbortSignal): Promise<T | undefined> {
    return this._inner_dict.getItem(val, signal);
  }

  queryData(args: any, signal?: AbortSignal): Promise<T[]> {
    return this._inner_dict.queryData(args, signal);
  }

  getChildren(v: V, signal?: AbortSignal): Promise<T[]> {
    return this._inner_dict.getChildren(v, signal);
  }

  checkItem(val: V, signal?: AbortSignal): Promise<T> {
    return this._inner_dict.checkItem(val, signal);
  }

  getItemValue(it: T, index: number = -1): V {
    return this._getter.getValue
      ? this._getter.getValue(it, index)
      : this._inner_dict.getItemValue(it, index);
  }

  getItemText(it: T): string {
    return this._getter.getText
      ? this._getter.getText(it)
      : this._inner_dict.getItemText(it);
  }

  getItemTip(it: T): string {
    return this._getter.getTip
      ? this._getter.getTip(it)
      : this._inner_dict.getItemTip(it);
  }

  getItemIcon(it: T): string {
    return this._getter.getIcon
      ? this._getter.getIcon(it)
      : this._inner_dict.getItemIcon(it);
  }

  isMatched(item: T, val: V): boolean {
    return this._getter.isMatched
      ? this._getter.isMatched(item, val)
      : this._inner_dict.isMatched(item, val);
  }
}
