/**
 * 拆分网格轨道定义。`minmax(0, 1fr)` 这类函数内部带空格，不能简单按空白切分。
 */
export function splitGridTracks(input?: string): string[] {
  if (!input) {
    return [];
  }
  let re = [] as string[];
  let buf = '';
  let depth = 0;
  for (let ch of input.trim()) {
    if ('(' == ch) {
      depth++;
      buf += ch;
    } else if (')' == ch) {
      depth = Math.max(0, depth - 1);
      buf += ch;
    } else if (/\s/.test(ch) && depth == 0) {
      if (buf) {
        re.push(buf);
        buf = '';
      }
    } else {
      buf += ch;
    }
  }
  if (buf) {
    re.push(buf);
  }
  return re;
}

/**
 * 弹性轨道：auto / 1fr / minmax(0, 1fr) / fit-content(...) 等。
 * 这类轨道会自己吃掉剩余空间，持久化时必须保留原定义，
 * 不能换算成“按旧总宽算出的百分比”（与固定 px 相加后在窗口变窄时会超过 100%）。
 */
export function isFlexibleTrack(track?: string): boolean {
  if (!track) {
    return false;
  }
  return (
    /^(auto|min-content|max-content|fit-content\()/.test(track) ||
    /[\d.]+fr(?![a-z])/.test(track)
  );
}

/**
 * 修正旧版拖拽持久化的坏数据：固定 px 列 + 把弹性列按旧总宽换算出的百分比。
 * 例如默认 `236px minmax(0, 1fr)` 被存成 `['277.6px', '81.86%']`，
 * 窗口从 1536 缩到 1274 后两列相加超过 100%，整个网格被撑出容器。
 * 这里把原本就是弹性的列还原成默认轨道定义，固定列则保留用户拖出来的像素值。
 */
export function repairStoredTracks(
  saved: string[],
  defaultTracks?: string
): string[] {
  if (!saved || saved.length == 0) {
    return saved;
  }
  let defaults = splitGridTracks(defaultTracks);
  if (defaults.length == 0) {
    return saved;
  }
  // 保存值里已经有弹性轨道，说明格式能自适应，不动
  if (saved.some((it) => isFlexibleTrack(it))) {
    return saved;
  }
  let changed = false;
  let re = saved.map((it, i) => {
    let dft = defaults[i];
    if (dft && isFlexibleTrack(dft) && !/(px|rem|em)$/.test(it)) {
      changed = true;
      return dft;
    }
    return it;
  });
  return changed ? re : saved;
}
