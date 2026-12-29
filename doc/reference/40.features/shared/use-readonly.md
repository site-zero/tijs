---
title: use-readonly 只读状态判定
keywords: [hook, useReadonly, use-readonly, readonly, 只读, ReadonlyProps, Match, isReadonly, 表单上下文]
status: draft
---

# `use-readonly` 只读状态判定

## 解决什么问题

`useReadonly` 把组件的 `readonly` 配置（布尔值、匹配条件、函数等 `Match` 支持的形态）编译成一个 `isReadonly(ctx)` 判定函数（`src/lib/_features/use-readonly.ts:10-14`）。它让同一组件在不同业务上下文（如某行数据、当前表单状态）下动态决定是否只读，而不只是静态开关。

> **关键限制**：`useReadonly` 只负责计算 `isReadonly(ctx)`，**不会自动阻止事件或改组件样式**；是否禁用输入、跳过 `change`、显示只读样式由调用方 api hook 或组件模板决定。

## 适用组件

`ReadonlyProps` 只有 `readonly?: any`（`src/lib/_features/use-readonly.ts:3-6`），是否公开支持以组件 `*Props` 是否继承它为准：

- **经输入 api hook 生效**：box3（`use-ti-input-box3-api.ts:57`）、text（`ti-input-text-api.ts:22`）、combo（`use-input-combo-api.ts:48`）、multi-droplist（`use-multi-droplist-api.ts:40`）、passwd（`use-ti-input-password-api.ts:52`）均在 api 层调用本 hook；对应输入组件的 `*Props` 继承 `ReadonlyProps` 时公开生效。
- **布尔输入间接链**：`use-boolean-input.ts:48` 调用本 hook，使 `TiCheck`、`TiToggle` 的 `readonly` 生效——二者的公开 `*Props` 继承 `ReadonlyProps`，可公开传 `readonly`。
- **组件直接调用**：`GFItField`（`src/lib/shelf/grid-fields/GFItField.vue:117` 附近，`GFItField.vue:117`）在字段包装层直调。
- 若某组件 `XxxProps` 未声明 `readonly`（未继承 `ReadonlyProps`），在配置里写 `readonly` 不会自动被本 hook 消费。

## 输入 Props

`useReadonly(props: ReadonlyProps)`（`src/lib/_features/use-readonly.ts:10-14`）：

- `props.readonly?: any`：传给 `Match.parse(props.readonly, false)` 的规则。第二个参数 `false` 表示 `dft`（未命中默认值）为 `false`（`ti-match.ts:69-80`）。
- 支持的典型形态：
  - 布尔字面量 `true`/`false`；
  - 对象条件（如 `{ locked: true }`，按上下文属性匹配）；
  - 函数 `(ctx) => boolean`（按传入上下文返回布尔值）；
  - 数组等 `Match` 支持的其他匹配描述（规则细节见 `Match` 文档与 `ti-match.ts`）。

## 返回值 API

返回 `{ isReadonly }`（`src/lib/_features/use-readonly.ts:12-14`）：

- `isReadonly(_ctx: any): boolean`：用编译好的匹配器对上下文 `_ctx` 求值。
- 当未传 `readonly` 时，`Match.parse(undefined, false)` 恒返回 `false`（即默认非只读）。
- 返回值不是响应式 ref；`_ctx` 由每次调用时传入，因此同一 `isReadonly` 函数可对不同行/不同上下文反复求值而无需重建 hook。

## 配合使用

下面示例同时演示对象 Match 规则、函数规则与缺省规则三种输入；返回 `{ matchLocked: true, matchUnlocked: false, funcCount10: true, defaultEditable: true }`：

```ts
import { useReadonly } from '@site0/tijs';

export function demoReadonly() {
  const byMatch = useReadonly({ readonly: { locked: true } });
  const byFunc = useReadonly({
    readonly: (ctx: { count?: number }) => (ctx.count ?? 0) > 5,
  });
  const dft = useReadonly({}); // 未声明 readonly 时缺省 false
  return {
    matchLocked: byMatch.isReadonly({ locked: true }),
    matchUnlocked: byMatch.isReadonly({ locked: false }),
    funcCount10: byFunc.isReadonly({ count: 10 }),
    defaultEditable: dft.isReadonly({ locked: true }) === false,
  };
}
```

在组件里通常把 `const ro = useReadonly(props)` 建在 setup 顶层（`Match.parse` 只做一次编译），每次判断时调 `ro.isReadonly(currentRow)`。这样比每次行渲染都重新 `useReadonly` 更省开销。

## 注意事项

- 编译结果 `am` 在 `useReadonly` 创建时固定：如果 `props.readonly` 本身从对象规则变成了另一个函数引用，需要重新调用 `useReadonly`（例如在 `computed` 中包一层）才会用新规则。
- 函数规则里抛出的异常不会被 `useReadonly` 捕获，业务侧需保证 `(ctx) => boolean` 对传入上下文健壮（示例中对可选 `count` 使用 `?? 0`）。
- `readonly` 与 `disabled` 不是一回事：只读通常仍允许聚焦/查看与复制，禁用则阻止交互；不要把 `ReadonlyProps` 和 `VisibilityProps` 的 `disabled` 混为一谈。

## 延伸阅读

- **源码入口**
  - `src/lib/_features/use-readonly.ts`
  - `src/lib/input/text/ti-input-text-api.ts`
  - `src/lib/_features/use-boolean-input.ts`
- **相关文档**
  - [共享 Props](../../10.concepts/02-common-props.md)
