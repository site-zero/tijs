import _ from 'lodash';
import MD5 from 'crypto-js/md5';
import SHA1 from 'crypto-js/sha1';
import SHA256 from 'crypto-js/sha256';

// CryptoJS 定义在 @types/crypto-js
function __prepare_str(str: any) {
  if (!_.isString(str)) {
    return JSON.stringify(str);
  }
  return str;
}

export function md5(str: any) {
  let s = __prepare_str(str);
  return MD5(s).toString();
}

export function sha1(str: any) {
  let s = __prepare_str(str);
  return SHA1(s).toString();
}

export function sha256(str: any) {
  let s = __prepare_str(str);
  return SHA256(s).toString();
}
