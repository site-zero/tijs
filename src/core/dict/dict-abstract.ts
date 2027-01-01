import { DictItem, IDict } from './dict-types';

/**
 * 原始项与标准项两套方法的桥接基类。
 *
 * 子类只需实现原始项的数据获取与字段抽取（`getData`/`queryData`/`getChildren`/`getItem`/
 * `checkItem`/`getItemValue`/`getItemText`/`getItemTip`/`getItemIcon`），所有 `*Std*` 与
 * 文本/图标/提示读取统一在这里桥接。
 */
export abstract class AbstractDict<T, V> implements IDict<T, V> {
  abstract clearCache(): void;
  abstract getData(force?: boolean, signal?: AbortSignal): Promise<T[]>;
  abstract getItem(val: V, signal?: AbortSignal): Promise<T | undefined>;
  abstract queryData(args: any, signal?: AbortSignal): Promise<T[]>;
  abstract getChildren(v: V, signal?: AbortSignal): Promise<T[]>;
  abstract checkItem(val: V, signal?: AbortSignal): Promise<T>;

  abstract getItemValue(it: T, index: number): V;
  abstract getItemText(it: T): string;
  abstract getItemTip(it: T): string;
  abstract getItemIcon(it: T): string;
  abstract isMatched(item: T, val: V): boolean;

  async getStdData(force?: boolean, signal?: AbortSignal): Promise<DictItem<V>[]> {
    const list = await this.getData(force, signal);
    return list.map((it) => this.toStdItem(it));
  }

  async queryStdData(args: any, signal?: AbortSignal): Promise<DictItem<V>[]> {
    const list = await this.queryData(args, signal);
    return list.map((it) => this.toStdItem(it));
  }

  async getStdChildren(v: V, signal?: AbortSignal): Promise<DictItem<V>[]> {
    const list = await this.getChildren(v, signal);
    return list.map((it) => this.toStdItem(it));
  }

  async checkStdItem(val: V, signal?: AbortSignal): Promise<DictItem<V>> {
    const it = await this.checkItem(val, signal);
    return this.toStdItem(it);
  }

  async getStdItem(
    val: V,
    signal?: AbortSignal
  ): Promise<DictItem<V> | undefined> {
    const it = await this.getItem(val, signal);
    return it ? this.toStdItem(it) : undefined;
  }

  async getText(val: V, signal?: AbortSignal): Promise<string> {
    const it = await this.checkItem(val, signal);
    return this.getItemText(it);
  }

  async getTip(val: V, signal?: AbortSignal): Promise<string> {
    const it = await this.checkItem(val, signal);
    return this.getItemTip(it);
  }

  async getIcon(val: V, signal?: AbortSignal): Promise<string> {
    const it = await this.checkItem(val, signal);
    return this.getItemIcon(it);
  }

  toStdItem(it: T, index: number = -1): DictItem<V> {
    return new DictItem<V>(
      this.getItemValue(it, index),
      this.getItemText(it),
      this.getItemIcon(it),
      this.getItemTip(it)
    );
  }
}
