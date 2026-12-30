import _ from "lodash";
import { App, Component, defineAsyncComponent } from "vue";
import { TiComInfo } from "../_type";
import { TiComImpl } from "../core/_top/ti-com";
import {
  ALL_TI_COMS,
  installTiComponents,
  installTiCoreI18n,
  tiAllComponents,
  tiCheckComponent,
  tiFindComponents,
  tiGetComponent,
  tiPutComponents,
  updateInstalledComponentsLangs,
} from "../core/registry-store";
import * as I18nStore from "../core/text/ti-i18n-store";
import {
  COM_GROUP_MEMBERS,
  COM_GROUPS,
  COM_GROUP_OF_COM_TYPE,
  ComGroup,
  ComMode,
  mode_map,
} from "../core/load-mode";
import { COM_TYPE_METAS } from "../core/com-metas";
import { GROUP_LOADERS, TiGroupComponents } from "./group-loaders";

export { COM_GROUPS, COM_GROUP_MEMBERS, COM_GROUP_OF_COM_TYPE, mode_map };
export type { ComGroup, ComMode };
// 纯增量：供伴随组件库（如 ti-walnut）在 ./runtime 入口直接复用同一全局 i18n store 的语言包写入与键归一化
export {
  putAll as putI18nMessages,
  toLangKey as toI18nLangKey,
} from "../core/text/ti-i18n-store";
export {
  ALL_TI_COMS,
  installTiComponents,
  installTiCoreI18n,
  tiAllComponents,
  tiCheckComponent,
  tiFindComponents,
  tiGetComponent,
  tiPutComponents,
  updateInstalledComponentsLangs,
};

export interface TiInitOptions {
  /**
   * 加载模式键（内置 `full` | `site` | `admin`，或经 `tiRegisterMode` 注册的自定义模式）。
   * 默认 `'full'`（全量模式，包含所有分组）。
   */
  mode?: ComMode | (string & {});
  /**
   * 组件 i18n 文案注入语言（默认 `'zh-cn'`），与 installTiCoreI18n 的语言键一致。
   */
  lang?: string;
}

const groupPromises = new Map<ComGroup, Promise<TiGroupComponents>>();

/** 确保所有组件的注册键在 COM_GROUP_MEMBERS 中一一对应 */
function _kebabOf(key: string): string {
  return _.kebabCase(key);
}

function _upgradeGroupEntries(group: ComGroup, components: TiGroupComponents): void {
  for (const key of COM_GROUP_MEMBERS[group] || []) {
    const sfc = components[key];
    if (!sfc) continue;
    const mapKey = _kebabOf(key);
    const existing = ALL_TI_COMS.get(mapKey);
    if (existing && existing.com !== sfc) {
      existing.com = sfc;
      existing.install = (app: App) => {
        app.component(existing.name, sfc);
      };
      if ((sfc as Record<string, unknown>).emits) {
        existing.events = [...((sfc as Record<string, unknown>).emits as string[])];
      }
    }
  }
}

/** 加载指定分组（带 Promise 缓存，多次调用只下载/执行一次；每次返回前幂等校准注册表项为真实 SFC） */
export function tiLoadGroup(group: ComGroup): Promise<TiGroupComponents> {
  let p = groupPromises.get(group);
  if (!p) {
    const loader = GROUP_LOADERS[group];
    if (!loader) {
      return Promise.reject(new Error(`Ti: Unknown load group '${group}'`));
    }
    p = loader();
    groupPromises.set(group, p);
  }
  return p.then((components) => {
    // 下载完成后，将注册表中该组尚未升级的组件原地升级为真实 SFC（后续渲染走同步路径）；
    // 即使命中 Promise 缓存也重新校准，覆盖模式切换/重初始化期间新建的异步壳条目。
    _upgradeGroupEntries(group, components);
    return components;
  });
}

/** 为按需组件生成异步包装壳（Vue <component :is> 与全局组件解析均原生支持） */
function _makeAsyncCom(meta: Omit<TiComInfo, "com" | "install">, key: string) {
  const group = (meta.group || "basic") as ComGroup;
  const mapKey = _kebabOf(key);
  const loader = async () => {
    const comps = await tiLoadGroup(group);
    return (comps[key] || undefined) as Component;
  };
  const wrapper = defineAsyncComponent({
    loader,
    loadingComponent: {
      template: `<div class="ti-async-loading">Loading ${key}...</div>`,
    },
    errorComponent: {
      template: `<div class="ti-async-error">Fail to load ${key}</div>`,
    },
  });
  void mapKey;
  return wrapper;
}

/**
 * 按模式初始化 TiJS 组件（在 app.mount 之前 await）。
 *
 * 两波加载：
 * - 第一波：预加载 mode 所包含的全部 group 分组 chunk，将真实 SFC 注入注册表；
 * - 第二波：其余分组先在注册表放置 defineAsyncComponent 壳，JSON 中实际渲染到该 comType 时自动整组拉取。
 *
 * 兼容两种调用方式：
 * - `await tiInitComponents({ mode: 'admin' })`
 * - `await tiInitComponents(app, { mode: 'admin' })`（同时执行全局组件注册，等价于 installTiComponents）
 */
export async function tiInitComponents(
  appOrOptions?: App | TiInitOptions,
  maybeOptions?: TiInitOptions,
): Promise<void> {
  let app: App | undefined;
  let options: TiInitOptions;
  if (appOrOptions && typeof (appOrOptions as App).component === "function" && typeof (appOrOptions as App).use === "function") {
    app = appOrOptions as App;
    options = maybeOptions || {};
  } else {
    app = undefined;
    options = (appOrOptions as TiInitOptions) || {};
  }

  const mode = options.mode ?? "full";
  const groups = (mode_map as Record<string, readonly ComGroup[] | undefined>)[mode];
  if (!groups) {
    throw new Error(`Ti: Unknown load mode '${mode}'. Register it in mode_map or tiRegisterMode first.`);
  }
  const preloadGroups = new Set<ComGroup>(groups);

  // 1) 先把全部 76 个组件的纯元数据写入注册表（保证 comType 字符串立即可查）
  for (const key of Object.keys(COM_TYPE_METAS)) {
    const meta = COM_TYPE_METAS[key];
    const mapKey = _kebabOf(key);
    const group = (meta.group || "basic") as ComGroup;
    if (preloadGroups.has(group)) {
      // 首屏分组稍后统一用真 SFC 覆盖；先放轻量占位避免中间态缺失
      continue;
    }
    const asyncCom = _makeAsyncCom(meta, key);
    const info: TiComInfo = {
      ...(meta as TiComInfo),
      com: asyncCom,
      install: (appInst: App) => {
        appInst.component(meta.name || key, asyncCom);
      },
    };
    ALL_TI_COMS.set(mapKey, new TiComImpl(info));
  }

  // 2) 第一波：并行预加载模式包含的分组 chunk，注入真实 SFC
  const loadedMaps = await Promise.all([...preloadGroups].map((g) => tiLoadGroup(g)));
  for (let i = 0; i < loadedMaps.length; i++) {
    const group = [...preloadGroups][i];
    const comps = loadedMaps[i];
    for (const key of COM_GROUP_MEMBERS[group] || []) {
      const meta = COM_TYPE_METAS[key];
      const sfc = comps[key];
      if (!meta || !sfc) continue;
      const info: TiComInfo = {
        ...(meta as TiComInfo),
        com: sfc,
        install: (appInst: App) => {
          appInst.component(meta.name || key, sfc);
        },
      };
      ALL_TI_COMS.set(_kebabOf(key), new TiComImpl(info));
    }
  }

  // 3) 注入核心 i18n 与组件级 i18n（全部 76 个组件的文案一次性注入，按需组件渲染时文案不会缺失）
  const langKey = I18nStore.toLangKey(options.lang || "zh-cn");
  installTiCoreI18n(langKey);
  updateInstalledComponentsLangs(langKey);

  // 4) 若传入了 app，执行与 installTiComponents 一致的全局安装
  if (app) {
    for (const com of ALL_TI_COMS.values()) {
      com.install(app);
    }
  }
}

/**
 * 预加载单个 comType 所属分组并返回真实组件（可选 API，供高级预取/预热场景使用）。
 */
export async function tiPreloadComponent(comType: string): Promise<Component | undefined> {
  const targetKey = Object.keys(COM_TYPE_METAS).find(
    (k) => k === comType || _kebabOf(k) === _kebabOf(comType),
  );
  const group = targetKey ? COM_GROUP_OF_COM_TYPE[targetKey] : undefined;
  if (targetKey && group) {
    const comps = await tiLoadGroup(group);
    return (comps[targetKey] || undefined) as Component | undefined;
  }
  return undefined;
}

/** 扩展自定义加载模式 */
export function tiRegisterMode(name: string, groups: readonly ComGroup[]): void {
  (mode_map as Record<string, readonly ComGroup[]>)[name] = groups;
}
