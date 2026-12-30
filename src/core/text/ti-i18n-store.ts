import _ from 'lodash';
import { I18nLang, I18nSet, MessageMap } from '../../_type';

// 与 text/ti-i18n.ts 共享同一个 globalThis.TI_I18N_SET 存储，提供零 Str 依赖的纯字典读写能力，
// 供纯注册表内核（registry-store）使用，避免经由 '../' 桶文件拉入全量组件。
function _I18N_SET() {
  let re = (globalThis as any).TI_I18N_SET;
  if (!re) {
    re = {} as MessageMap;
    (globalThis as any).TI_I18N_SET = re;
  }
  return re;
}

function __MSG(key: string): string | undefined {
  let I18N = _I18N_SET();
  if (I18N) {
    let k2 = key.replace(/\./g, '-');
    return I18N[k2];
  }
}

export function createEmptyI18nSet(): I18nSet {
  return {
    en_us: {},
    en_uk: {},
    zh_cn: {},
    zh_hk: {},
  };
}

export function all() {
  return _I18N_SET();
}

export function putAll(msgs: MessageMap) {
  let I18N = _I18N_SET();
  _.assign(I18N, msgs);
}

export function get(key: string, dft?: string): string {
  return __MSG(key) ?? dft ?? key;
}

export function text(str: string, dft?: string) {
  let m = /^i18n:(.+)$/.exec(str);
  if (m) {
    return get(m[1], dft);
  }
  return dft ?? str;
}

export function textOr(str?: string, dft?: string) {
  if (!str) {
    return;
  }
  return text(str, dft);
}

export function textOrKey(str: string, dft?: string) {
  let m = /^i18n:(.+)$/.exec(str);
  if (m) {
    return get(m[1], dft);
  }
  return get(str, dft);
}

export function translate(str: string) {
  let s = _.trim(str);
  let pos = s.indexOf(':');
  if (pos > 0) {
    let code = _.trim(s.substring(0, pos));
    let data = _.trim(s.substring(pos + 1));
    return get(code) + ' : ' + data;
  }
  return get(s);
}

const _i18n_set = {
  en_us: {},
  en_uk: {},
  zh_cn: {},
  zh_hk: {},
} as I18nSet;

export function toLangKey(lang: string): I18nLang {
  if (_i18n_set[lang as I18nLang]) {
    return lang as I18nLang;
  }

  let key = _.snakeCase(lang);
  if (_i18n_set[key as I18nLang]) {
    return key as I18nLang;
  }

  throw new Error(`Invalid I18n language key: "${lang}"`);
}
