import _ from "lodash";
import { useKeep } from "../_features/use-keep";
import { ModalBox } from "./modal-geometry";

const KEY_PREFIX = "Ti-AppModal-";

export interface ModalKeepStore {
  key: string;
  loadBox(): ModalBox | undefined;
  saveBox(box: ModalBox): void;
  remove(): void;
}

/**
 * 基于 useKeep 的位置/大小记忆存储。
 * - 支持 keepName 自带的 `local:` / `session:` 前缀（透传给 useKeep 解析），未指定时走 useKeep 默认存储方式；
 * - 存储键统一加 `Ti-AppModal-` 命名空间，避免与其他控件的 keep 键冲突。
 */
export function makeModalKeep(keepName?: string): ModalKeepStore | undefined {
  if (!_.isString(keepName) || !keepName.trim()) {
    return undefined;
  }
  const m = /^\s*(local|session)\s*:\s*(.+)$/.exec(keepName);
  const prefix = m ? `${m[1]}:` : "";
  const bare = (m ? m[2] : keepName).trim();
  if (!bare) {
    return undefined;
  }

  const storeKey = `${prefix}${KEY_PREFIX}${bare}`;
  const keep = useKeep(storeKey);

  return {
    key: keep.storeKey || storeKey,
    loadBox() {
      const obj = keep.loadObj();
      if (!isFiniteModalBox(obj)) {
        return undefined;
      }
      return {
        left: obj.left,
        top: obj.top,
        width: obj.width,
        height: obj.height,
      };
    },
    saveBox(box: ModalBox) {
      keep.save({
        left: Math.round(box.left),
        top: Math.round(box.top),
        width: Math.round(box.width),
        height: Math.round(box.height),
      });
    },
    remove() {
      keep.remove();
    },
  };
}

function isFiniteModalBox(obj: any): obj is ModalBox {
  if (!obj || typeof obj !== "object") return false;
  for (const k of ["left", "top", "width", "height"]) {
    if (typeof obj[k] !== "number" || !Number.isFinite(obj[k])) return false;
  }
  return obj.width > 0 && obj.height > 0;
}
