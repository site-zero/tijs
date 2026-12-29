import { afterEach, describe, expect, it, vi } from 'vitest';
import { h, reactive } from 'vue';
import { renderToString } from '@vue/server-renderer';
import {
  useSelectable,
  useTreeData,
  type SelectableState,
  type TreeDataProps,
} from '@site0/tijs';

function makeNodeStatus() {
  return reactive(new Map<string | number, 'open' | 'closed'>());
}

afterEach(() => {
  vi.restoreAllMocks();
});

// 以下 7 个用例输入非数组嵌套根（其中含多级非空 children），修前全部因 sub_ids undefined 抛 TypeError
describe('T-FEATURE buildTreeFromRoot 嵌套根修复（修前红 → 修后绿）', () => {
  it('嵌套根带子节点构建成功，层级/深度/叶子/children 与 omit 后数据正确', () => {
    const nodeStatus = makeNodeStatus();
    const tree = useTreeData({ isNodeOpen: 1 }, nodeStatus);
    const rootData = {
      id: 1,
      text: 'root',
      children: [
        { id: 2, text: 'b', children: [{ id: 3, text: 'c' }] },
        { id: 4, text: 'd' },
      ],
    };

    expect(() => tree.buildTree(rootData)).not.toThrow();

    expect(tree.getHierarchy(1)?.depth).toBe(0);
    expect(tree.getHierarchy(2)?.depth).toBe(1);
    expect(tree.getHierarchy(3)?.depth).toBe(2);
    expect(tree.getHierarchy(4)?.depth).toBe(1);
    expect(tree.getNode(1)?.leaf).toBe(false);
    expect(tree.getNode(2)?.leaf).toBe(false);
    expect(tree.getNode(3)?.leaf).toBe(true);
    expect(tree.getNode(4)?.leaf).toBe(true);
    expect(tree.getHierarchy(3)?.children).toBeUndefined();
    expect(tree.getChildren(1).map((d) => d.id)).toEqual([2, 4]);
    expect(tree.getChildren(2).map((d) => d.id)).toEqual([3]);
    expect(tree.getChildren(4)).toEqual([]);
    // nodes 表保存的是 omit(childrenKey) 后的浅拷贝，不是带 children 的原对象
    expect(tree.getNodeData(2)).toEqual({ id: 2, text: 'b' });
    expect(tree.getNodeData(2)).not.toBe(rootData.children[0]);
    expect(tree.getAxis(3, false).map((hie) => hie.id)).toEqual([1, 2]);
    expect(tree.getAxis(3, true).map((hie) => hie.id)).toEqual([1, 2, 3]);

    // isNodeOpen 默认 1：depth 0 的根打开，depth 1 的子节点关闭
    tree.resetNodeStatus({ force: true });
    expect(nodeStatus.get(1)).toBe('open');
    expect(nodeStatus.get(2)).toBe('closed');
    expect(nodeStatus.has(3)).toBe(false); // 叶子不写状态
    // 关闭节点自身仍在结果中，只跳过其子孙
    expect(tree.getFlattenData().map((d) => d.id)).toEqual([1, 2, 4]);

    tree.toggleNodeStatus(2);
    expect(nodeStatus.get(2)).toBe('open');
    expect(tree.getFlattenData().map((d) => d.id)).toEqual([1, 2, 3, 4]);
  });

  it('嵌套根子节点缺 children 或 children 为空数组时按叶子处理且不抛错', () => {
    const tree = useTreeData({}, new Map());
    tree.buildTree({
      id: 'R',
      value: 'r-value',
      children: [{ id: 'L1', children: [] }],
    });
    expect(tree.getNode('L1')?.leaf).toBe(true);
    expect(tree.getHierarchy('L1')?.children).toBeUndefined();
    expect(tree.getHierarchy('R')?.children).toEqual(['L1']);
    expect(tree.getChildren('R').map((d) => d.id)).toEqual(['L1']);

    // 根节点本身也没有 children
    tree.buildTree({ id: 'only' });
    expect(tree.getNode('only')?.leaf).toBe(true);
    expect(tree.getHierarchy('only')?.children).toBeUndefined();
    expect(tree.getChildren('only')).toEqual([]);
  });

  it('嵌套根使用自定义 childrenKey 与 getNodeId 时按配置读取并在重建树时写回该键', () => {
    const tree = useTreeData(
      { childrenKey: 'items', getNodeId: 'uid' },
      new Map(),
    );
    tree.buildTree({
      uid: 'root',
      items: [{ uid: 'child', name: '叶子' }],
    });
    expect(tree.getChildren('root')).toEqual([{ uid: 'child', name: '叶子' }]);
    const rebuilt = tree.getTreeData();
    expect(rebuilt).toEqual({
      uid: 'root',
      items: [{ uid: 'child', name: '叶子' }],
    });
  });

  it('嵌套根 removeNode 从父 children 与两张表删除目标节点，但保留其后代表项', () => {
    const tree = useTreeData({}, new Map());
    tree.buildTree({
      id: 1,
      children: [{ id: 2, children: [{ id: 3 }] }],
    });
    tree.removeNode(2);
    expect(tree.getChildren(1)).toEqual([]);
    expect(tree.getHierarchy(2)).toBeUndefined();
    expect(tree.getNodeData(2)).toBeUndefined();
    expect(tree.getNodeData(3)).toEqual({ id: 3 }); // 后代未递归清理
    expect(tree.removeNode(999)).toBeUndefined();
  });

  it('嵌套根 walkDFS 支持 down/next/stop 与异常透传，walkDepth/walkIndex 从起点计 0', () => {
    const tree = useTreeData({}, new Map());
    tree.buildTree({
      id: 1,
      children: [
        { id: 2, children: [{ id: 4 }] },
        { id: 3 },
      ],
    });
    const visited: string[] = [];
    tree.walkDFS((hie, _data, walkDepth, walkIndex) => {
      visited.push(`${hie.id}:${walkDepth}:${walkIndex}`);
      if (hie.id === 2) return 'next';
      return 'down';
    });
    expect(visited).toEqual(['1:0:0', '2:1:0', '3:1:1']); // 'next' 跳过 4 但不跳过兄弟 3

    const stopped: (string | number)[] = [];
    tree.walkDFS((hie) => {
      stopped.push(hie.id);
      if (hie.id === 2) return 'stop';
      return 'down';
    });
    expect(stopped).toEqual([1, 2]);

    const boom = new Error('walk boom');
    expect(() =>
      tree.walkDFS(() => {
        throw boom;
      }),
    ).toThrowError(boom);
  });

  it('嵌套根 getFlattenData 自定义 filter 需自行 push 第 3 参；getTreeData 深拷贝并按 filter 裁剪', () => {
    const tree = useTreeData({}, new Map());
    tree.buildTree({
      id: 1,
      tag: 'r',
      children: [
        { id: 2, tag: 'keep' },
        { id: 3, tag: 'skip' },
      ],
    });
    // 只 return 数据而不 push 时结果为空数组（当前实现仅返回 results 数组）
    expect(tree.getFlattenData((hie) => (hie.id === 2 ? 'down' : 'next'))).toEqual([]);

    const out = tree.getFlattenData((hie, data, results) => {
      if (data.tag !== 'skip') results.push(data); // 必须自行 push 才会出现在返回值中
      if (hie.id === 2) return 'next';
      return 'down';
    });
    expect(out.map((d) => d.id)).toEqual([1, 2]);

    const selfOnly = tree.getTreeData((hie) => (hie.id === 1 ? 'self' : 'all'));
    expect(selfOnly).toEqual({ id: 1, tag: 'r' }); // 'self' 直接返回自身克隆，不带 children 键

    const ignoreSkip = tree.getTreeData((_h, d) => (d.tag === 'skip' ? 'ignore' : 'all'));
    expect(ignoreSkip).toEqual({ id: 1, tag: 'r', children: [{ id: 2, tag: 'keep' }] });

    const pruned = tree.getTreeData(() => 'ignore', 2);
    expect(pruned).toBeUndefined();

    // 非叶节点即使子节点全被过滤也保留 children: []
    const emptyChildren = tree.getTreeData((_h, d) => (d.id === 1 ? 'all' : 'ignore'));
    expect(emptyChildren).toEqual({ id: 1, tag: 'r', children: [] });

    // getTreeData 返回深拷贝，修改不影响内部节点数据
    const rebuilt = tree.getTreeData() as Record<string, unknown>;
    rebuilt['tag'] = 'mutated';
    expect(tree.getNodeData(1)?.['tag']).toBe('r');
  });

  it('嵌套根 isLeafNode / isNodeOpen 函数与 Match 形态接收 TreeNode（hie + data）', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    warnSpy.mockClear();
    const props: TreeDataProps = {
      isNodeOpen: { 'data.open': true },
      isLeafNode: (nd) => nd.data?.isLeaf === true,
    };
    const st = new Map<string | number, 'open' | 'closed'>();
    const tree = useTreeData(props, st);
    tree.buildTree({
      id: 1,
      open: true,
      children: [{ id: 2, open: false, isLeaf: true, children: [{ id: 3 }] }],
    });
    // isLeafNode 自定义为 true 的节点即使原始有 children 也被判为叶子并清空 children，且打印 warn
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(tree.getNode(2)?.leaf).toBe(true);
    expect(tree.getHierarchy(2)?.children).toBeUndefined();
    expect(tree.getChildren(2)).toEqual([]);
    // 3 在 _build_node 阶段已写入两张表（初始 depth=2），但 walkDFS 因 2 被判叶子未访问它（leaf 未回写）
    expect(tree.getHierarchy(3)?.depth).toBe(2);
    expect(tree.getNode(3)?.leaf).toBeUndefined();
    expect(tree.getTreeData()).toEqual({
      id: 1,
      open: true,
      children: [{ id: 2, open: false, isLeaf: true }],
    }); // 重建树不含未挂载的 3，但保留业务字段

    // 未 resetNodeStatus 时 _node_status 为空，默认 filter 只返回根自身
    expect(tree.getFlattenData().map((d) => d.id)).toEqual([1]);
    tree.resetNodeStatus({ force: true });
    expect(st.get(1)).toBe('open');
    expect(tree.getFlattenData().map((d) => d.id)).toEqual([1, 2]);
  });

  it('嵌套根 forceUseVirtualRoot="node" 的 legacy 结构现状（虚拟根 children 空、真实根 parentId 指虚拟根）', () => {
    const st = new Map<string | number, 'open' | 'closed'>();
    const tree = useTreeData({ forceUseVirtualRoot: 'node' }, st);
    tree.buildTree({ id: 1, children: [{ id: 2 }] });
    tree.resetNodeStatus({ force: true });
    expect(tree.getHierarchy('%VIRTUAL-ROOT%')?.virtual).toBe(true);
    expect(tree.getHierarchy('%VIRTUAL-ROOT%')?.children).toEqual([]);
    expect(tree.getHierarchy(1)?.parentId).toBe('%VIRTUAL-ROOT%');
    expect(tree.getHierarchy(1)?.depth).toBe(0); // DFS 从真实根 1 起步，重置 walkDepth=0
    expect(st.get('%VIRTUAL-ROOT%')).toBeUndefined(); // reset 也从真实根起步
    expect(st.get(1)).toBe('open');
    expect(tree.getFlattenData().map((d) => d.id)).toEqual([1, 2]);
    expect(tree.getAxis(1).map((h) => h.id)).toEqual(['%VIRTUAL-ROOT%', 1]); // getAxis 按 parentId 回溯
  });
});

// 以下用例只喂扁平数组或纯状态操作，修前修后均应全绿（锁定未被本次修复改动的 legacy 默认）
describe('T-FEATURE useTreeData 扁平数组与 legacy 默认快照', () => {
  it('扁平数组：单顶层默认不用虚拟根，多顶层自动用 %VIRTUAL-ROOT%，孤儿父链按现状入表', () => {
    const flat = [
      { id: 10, name: 'a' },
      { id: 11, name: 'b', pid: 10 },
      { id: 12, name: 'c', pid: 11 },
    ];
    const tree = useTreeData({ getNodeId: 'id' }, new Map());
    tree.buildTree(flat);
    expect(tree.getHierarchy('%VIRTUAL-ROOT%')).toBeUndefined();
    expect(tree.getHierarchy(10)?.virtual).not.toBe(true);
    expect(tree.getAxis(12, false).map((h) => h.id)).toEqual([10, 11]);
    tree.resetNodeStatus({ force: true });
    expect(tree.getFlattenData().map((d) => d.id)).toEqual([10, 11]); // 11 closed 故 12 不可见
    tree.toggleNodeStatus(11);
    expect(tree.getFlattenData().map((d) => d.id)).toEqual([10, 11, 12]);

    const multiTops = [{ id: 'a', pid: undefined }, { id: 'b' }];
    const tree2 = useTreeData({}, new Map());
    tree2.buildTree(multiTops);
    expect(tree2.getHierarchy('%VIRTUAL-ROOT%')?.virtual).toBe(true);
    tree2.resetNodeStatus({ force: true });
    expect(tree2.getFlattenData().map((d) => d.id)).toEqual(['a', 'b']);
    expect(tree2.getTreeIndents().get('a')).toBe(0);
    expect(tree2.getTreeIndents().get('%VIRTUAL-ROOT%')).toBe(-1);

    // 孤儿父 ID 会补占位 hierarchy 节点但不进 tops
    const orphan = [{ id: 't1', pid: 'absent' }, { id: 't2' }];
    const tree3 = useTreeData({}, new Map());
    tree3.buildTree(orphan);
    expect(tree3.getHierarchy('absent')?.children).toEqual(['t1']);
    expect(tree3.getHierarchy('%VIRTUAL-ROOT%')).toBeUndefined(); // tops 只有 t2
    expect(tree3.getFlattenData().map((d) => d.id)).toEqual(['t2']); // 未设 open 状态，默认停在 t2
  });

  it('getNodeId 与 getParntNodeId 默认分别回退 id??value 与 parentId??pid', () => {
    const tree = useTreeData({}, new Map());
    tree.buildTree([
      { value: 'v1', label: 'root' },
      { value: 'v2', parentId: 'v1', label: 'child' },
      { value: 'v3', pid: 'v2', label: 'grand' },
    ]);
    expect(tree.getAxis('v3', true).map((h) => h.id)).toEqual(['v1', 'v2', 'v3']);

    // 显式指定键名时不再使用 id/value 或 parentId/pid 回退
    const tree2 = useTreeData({ getNodeId: 'key', getParntNodeId: 'up' }, new Map());
    tree2.buildTree([
      { key: 'K1', id: 'ignored' },
      { key: 'K2', up: 'K1', parentId: 'ignored2' },
    ]);
    expect(tree2.getHierarchy('K1')?.children).toEqual(['K2']);
    expect(tree2.getHierarchy('ignored')).toBeUndefined();
  });

  it('无法解析合法 TableRowID 时抛出 Error("Can not get ID from data")', () => {
    const traceSpy = vi.spyOn(console, 'trace').mockImplementation(() => {});
    traceSpy.mockClear();
    const tree = useTreeData({}, new Map());
    expect(() => tree.buildTree([{ name: 'no-id' }])).toThrowError(
      'Can not get ID from data',
    );
    expect(() => tree.buildTree({ id: true as unknown as string })).toThrowError(
      'Can not get ID from data',
    );
    expect(traceSpy).toHaveBeenCalledTimes(2);
  });

  it('forceUseVirtualRoot="list" 强制扁平单根用虚拟根，"node" 对列表不强制', () => {
    const rows = [{ id: 1 }, { id: 2, parentId: 1 }];
    const treeList = useTreeData({ forceUseVirtualRoot: 'list' }, new Map());
    treeList.buildTree(rows);
    expect(treeList.getHierarchy('%VIRTUAL-ROOT%')?.virtual).toBe(true);
    treeList.resetNodeStatus({ force: true });
    expect(treeList.getFlattenData().map((d) => d.id)).toEqual([1]); // 真实根 depth 1 closed

    const treeNodeOnList = useTreeData({ forceUseVirtualRoot: 'node' }, new Map());
    treeNodeOnList.buildTree(rows);
    expect(treeNodeOnList.getHierarchy('%VIRTUAL-ROOT%')).toBeUndefined();
  });

  it('toggleNodeStatus 对未初始化状态节点为 no-op，须先 resetNodeStatus', () => {
    const st = new Map<string | number, 'open' | 'closed'>();
    const tree = useTreeData({}, st);
    tree.buildTree([{ id: 1 }, { id: 2, parentId: 1 }]);
    tree.toggleNodeStatus(1);
    expect(st.size).toBe(0);

    tree.resetNodeStatus({});
    expect(st.get(1)).toBe('open');
    st.set('external', 'open');
    tree.resetNodeStatus({ force: false });
    expect(st.get('external')).toBe('open');
    st.set(1, 'closed');
    tree.resetNodeStatus({ force: false });
    expect(st.get(1)).toBe('closed'); // force:false 不覆盖已有状态
    tree.resetNodeStatus({ force: true });
    expect(st.get(1)).toBe('open');
    expect(st.has('external')).toBe(false);
  });

  it('tidyNodeStatus 按 nodes 表清理状态，会移除虚拟根状态并影响默认扁平化（legacy 快照）', () => {
    const st = new Map<string | number, 'open' | 'closed'>();
    const tree = useTreeData({}, st);
    tree.buildTree([{ id: 'a' }, { id: 'b' }]);
    tree.resetNodeStatus({ force: true });
    expect(st.get('%VIRTUAL-ROOT%')).toBe('open');
    expect(tree.getFlattenData().map((d) => d.id)).toEqual(['a', 'b']);

    tree.tidyNodeStatus();
    expect(st.has('%VIRTUAL-ROOT%')).toBe(false);
    // 虚拟根状态被删后，默认 getFlattenData 不再下钻虚拟根子节点
    expect(tree.getFlattenData()).toEqual([]);
  });

  it('祖先与轴查询的 includeSelf 默认 true 及对虚拟根的取值差异', () => {
    const tree = useTreeData({}, new Map());
    tree.buildTree([{ id: 'a' }, { id: 'b', pid: 'a' }]);
    expect(tree.getAncestorNodes('b').map((n) => n.id)).toEqual(['a', 'b']);
    expect(tree.getAncestors('b', false).map((n) => n.id)).toEqual(['a']);

    const multi = useTreeData({}, new Map());
    multi.buildTree([{ id: 'x' }, { id: 'y' }]);
    multi.resetNodeStatus({ force: true });
    // 虚拟根只把顶层节点写进自己的 children，不回写顶层节点的 parentId（仍 undefined，depth 为 1）
    expect(multi.getHierarchy('x')?.parentId).toBeUndefined();
    expect(multi.getHierarchy('x')?.depth).toBe(1);
    expect(multi.getHierarchy('%VIRTUAL-ROOT%')?.children).toEqual(['x', 'y']);
    expect(multi.getAxis('x', false)).toEqual([]);
    expect(multi.getAncestorNodes('x', false)).toEqual([]);
    expect(multi.getAncestors('x', false)).toEqual([]);
  });
});

describe('T-FEATURE useSelectable 与树 SSR smoke', () => {
  it('嵌套根建树与选区 hook 在 SSR renderToString（纯 h() 根组件）中可用', async () => {
    const App = {
      setup() {
        const st = reactive(new Map<string | number, 'open' | 'closed'>());
        const tree = useTreeData({}, st);
        tree.buildTree({
          id: 'root',
          name: '根',
          children: [{ id: 'leaf', name: '子叶' }],
        });
        tree.resetNodeStatus({ force: true });
        const rows = tree.getFlattenData();

        const list = rows as { id: string; name: string }[];
        const selection = reactive<SelectableState<string>>({
          currentId: null,
          checkedIds: new Map<string, boolean>(),
          ids: [],
          lastSelectId: undefined,
          lastSelectIndex: -1,
        });
        const sel = useSelectable<string>(
          { multi: true, canSelect: true },
          {
            getItem: (id) => {
              const i = list.findIndex((r) => r.id === id);
              return i < 0 ? undefined : { id, rawData: list[i], index: i };
            },
          },
        );
        sel.updateSelection(selection, list);
        sel.selectId(selection, 'leaf');
        return () =>
          h(
            'div',
            { class: 'ssr-tree' },
            `${rows.length}:${sel.getCurrentData(list, selection)?.name ?? ''}`,
          );
      },
    };
    const html = await renderToString(h(App));
    expect(html).toContain('ssr-tree');
    expect(html).toContain('2:子叶');
  });
});
