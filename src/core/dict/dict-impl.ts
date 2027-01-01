import _ from 'lodash';
import { AbstractDict } from './dict-abstract';
import {
  dft_children,
  dft_get_item,
  dft_get_str,
  dft_get_value,
  dft_is_matched,
  dft_query,
} from './dict-impl-dft';
import {
  DictOptions,
  GetItemText,
  GetItemValue,
  IsMatched,
  LoadData,
  LoadDictItem,
  QueryDictItems,
} from './dict-types';

export class DictImpl<T, V> extends AbstractDict<T, V> {
  private _data: LoadData<T>;
  private _item: LoadDictItem<T, V>;
  private _query: QueryDictItems<T, V, any>;
  private _children: QueryDictItems<T, V, V>;

  private _get_value: GetItemValue<T, V>;
  private _get_text: GetItemText<T>;
  private _get_tip: GetItemText<T>;
  private _get_icon: GetItemText<T>;
  private _is_matched: IsMatched<T, V>;

  /* 内存缓存：非空数据数组与按值索引的原始行 */
  _cache_data: T[] = [];
  _cache_item: Map<V, T> = new Map<V, T>();

  /**
   * 正在进行的加载请求：并发调用共享同一个 Promise，结束后清空。
   * 成功或失败都会复位，因此失败不会卡死后续加载，也不会让并发等待者永久悬挂。
   */
  private _inflight?: Promise<T[]>;

  /* DebugInfo */
  __create_name: string | undefined = undefined;
  __create_options: DictOptions<T, V>;

  constructor(info: DictOptions<T, V>) {
    super();
    this._data = info.data;
    this._item = info.item ?? dft_get_item<T, V>();
    this._query = info.query ?? dft_query<T, V>();
    this._children = info.children ?? dft_children<T, V>();

    this._get_value = info.getValue ?? dft_get_value<T, V>();
    this._get_text = info.getText ?? dft_get_str<T>('text');
    this._get_tip = info.getTip ?? dft_get_str<T>('tip');
    this._get_icon = info.getIcon ?? dft_get_str<T>('icon');
    this._is_matched = info.isMatched ?? dft_is_matched<T, V>(this);

    this.__create_options = info;
  }

  async getData(force = false, signal?: AbortSignal): Promise<T[]> {
    if (!_.isEmpty(this._cache_data) && !force) {
      return _.cloneDeep(this._cache_data);
    }
    if (!this._inflight) {
      this._inflight = this._loadAll(signal).finally(() => {
        this._inflight = undefined;
      });
    }
    const loaded = await this._inflight;
    return _.cloneDeep(loaded);
  }

  private async _loadAll(signal?: AbortSignal): Promise<T[]> {
    const list = await this._data(signal);
    this._cache_data = list;
    // 按真实下标抽取值键；值为 nil 的行不入键值缓存，避免多行在 undefined 键下互相覆盖
    for (let i = 0; i < list.length; i++) {
      const v = this._get_value(list[i], i);
      if (!_.isNil(v)) {
        this._cache_item.set(v, list[i]);
      }
    }
    return list;
  }

  async getItem(val: V, signal?: AbortSignal): Promise<T | undefined> {
    let it = this._cache_item.get(val);
    if (!it) {
      it = await this._item(this, val, signal);
      if (it) {
        this._cache_item.set(val, it);
      }
    }
    return it;
  }

  async checkItem(val: V, signal?: AbortSignal): Promise<T> {
    const it = await this.getItem(val, signal);
    if (!it) {
      // 保持历史契约：未命中时以字符串 reject（调用方按 'Item NoExists: <val>' 识别）
      throw 'Item NoExists: ' + val;
    }
    return it;
  }

  queryData(args: any, signal?: AbortSignal): Promise<T[]> {
    if (_.isEmpty(args)) {
      return this.getData(false, signal);
    }
    return this._query(this, args, signal);
  }

  getChildren(v: V, signal?: AbortSignal): Promise<T[]> {
    return this._children(this, v, signal);
  }

  getItemValue(it: T): V {
    return this._get_value(it, -1);
  }

  getItemText(it: T): string {
    return this._get_text(it);
  }

  getItemTip(it: T): string {
    return this._get_tip(it);
  }

  getItemIcon(it: T): string {
    return this._get_icon(it);
  }

  isMatched(item: T, val: V): boolean {
    return this._is_matched(item, val);
  }

  clearCache(): void {
    this._cache_data = [];
    this._cache_item.clear();
  }
}
