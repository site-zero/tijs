import { describe, expect, it } from 'vitest';
import { repairStoredTracks } from '../../lib/shelf/layout/grid/grid-tracks';
import { toTrackSize } from '../../lib/shelf/layout/grid/use-grid-resizing';

function mea(tracks: string[], taIndex: number, gap = 1) {
  return { tracks, gap, taIndex } as any;
}

describe('use-grid-resizing 持久化轨道', () => {
  it('被动调整列是 minmax(0, 1fr) 时保留弹性定义，不换算成按旧总宽算出的百分比', () => {
    // 旧实现把 tracks 按空白拆成 ['236px','minmax(0,','1fr)']，
    // 再把第二列存成 81.86%；窗口从 1536 缩到 1274 后 277.6px + 81.86% 超过 100%。
    expect(toTrackSize([277.6, 1257.4], mea(['236px', 'minmax(0, 1fr)'], 1))).toEqual([
      '277.6px',
      'minmax(0, 1fr)',
    ]);
  });

  it('被动调整列是 1fr 时保留 1fr，固定像素列仍存像素', () => {
    expect(toTrackSize([281, 1254], mea(['236px', '1fr'], 1))).toEqual(['281px', '1fr']);
  });

  it('被动调整列是百分比时按新总宽换算为百分比', () => {
    expect(toTrackSize([300, 700], mea(['20%', '80%'], 1, 0))).toEqual(['30%', '70%']);
  });
});

describe('grid-tracks 旧持久化数据修复', () => {
  const LAYOUT = '236px minmax(0, 1fr)';

  it('固定 px + 弹性列被存成百分比时还原弹性列并保留固定列', () => {
    expect(repairStoredTracks(['277.6px', '81.86%'], LAYOUT)).toEqual([
      '277.6px',
      'minmax(0, 1fr)',
    ]);
  });

  it('新格式（含 minmax(0px, 1fr)）原样返回', () => {
    const saved = ['281px', 'minmax(0px, 1fr)'];
    expect(repairStoredTracks(saved, LAYOUT)).toBe(saved);
  });

  it('可自适应的「百分比 + 1fr」原样返回', () => {
    const saved = ['60%', '1fr'];
    expect(repairStoredTracks(saved, '1fr 1fr')).toBe(saved);
  });

  it('默认布局没有弹性轨道时不动', () => {
    const saved = ['200px', '30%'];
    expect(repairStoredTracks(saved, '200px 300px')).toBe(saved);
  });
});
