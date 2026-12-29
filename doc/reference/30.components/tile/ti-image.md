---
title: TiImage 图像
keywords: [图像, 图片, image, img, TiImage, svg, 拖拽文件, object-fit, TILE]
status: done
---

# TiImage 图像

## 介绍

`TiImage` 是小片类（`TILE`）的图片展示控件，把一个图像源渲染成 `<img>`，并在加载期间
显示转圈图标。它比裸 `<img>` 多三件事：源可以是地址、本地 `File` 或图标对象；没有源时回退
到默认占位图标；开启 `canDropFile` 后可以把本地文件拖进来直接预览。

它不负责上传：拖入本地文件只是把它显示出来，并通过 `change` 把 `File` 交给外层，真正的
上传要外层自己接。

使用时需要注意：

- 源的优先级：拖入的本地文件 > `src` > `dftSrc` > 默认占位图标 `zmdi-image-o`。
- 拖入的本地图片会读成 base64 预览；非图片文件则按扩展名 / MIME 选一个文件类型图标代替。
- `canDropFile` 类型注释写的是默认 `true`，但当前代码 `withDefaults` 实际设为 `false`，
  需要显式开启才能拖放。

源码目录：`src/lib/tile/image/`。

## 例子

最小可用配置如下，JSON（`comConf`）与 Vue 标签两种写法 props 严格等价（均已通过挂载 smoke 与 `vue-tsc` 核验）：

### JSON 配置

```json
{
  "src": "/dna.svg",
  "width": 200,
  "height": 120
}
```

（schema / 动态渲染视角的 `comConf` 对象。）

### Vue 标签调用

```xml
<TiImage
  src="/dna.svg"
  :width='200'
  :height='120' />
```

（等价的 `<TiImage ... />` 模板写法。）

## 控件参数

### 数据

- **`src`（`ImageSrcInput`，无默认值）**：`state.local_file ?? props.src ?? props.dftSrc ?? {type:"font", value:"zmdi-image-o"}`（`??` 空值合并，`src: ""` **不回退** `dftSrc`）。**字符串 `src` 一律作 `<img>` URL**；IconObj `image` 分支取 `icon.value` 作 `<img src>`（只给 `src` 字段不给 `value` 得空 `src`）。`props.src` 变化清空本地拖放预览 `local_file`。
- **`dftSrc`（`string | IconObj`，无默认值）**：未指定 `src` 时显示的默认图；再缺省则用
  内置占位图标 `zmdi-image-o`。

### 行为

- **`canDropFile`（`boolean`，默认 `false`）**：开启后拖入第一个 `File` 存为本地预览并 `emit("change", file)`：MIME `/^image\//` 经 `FileReader.readAsDataURL` 读 base64，非图片文件显示类型图标（`.as-icon`）；靠 `<img @load>` 清 `loading`（无 `@error` 处理）。

### 外观

- **`width` / `height`（`number | string`，无默认值）**：容器宽高。
- **`iconFontSize`（`string`，无默认值）**：以图标形式展示时的字号，缺省 `64px`。
- **`objectFit`（`CssObjectFit`，无默认值）**：`ImageStyle = { objectFit, ...imgStyle }`（`imgStyle.objectFit` 可覆盖它）；根 `TopStyle = { width, height, ...style }`（`style.width/height` 可覆盖同名 prop）。
- **`borderRadius`（`AspectSize`，无默认值）**：圆角分级，渲染为 `r-<分级>` 类。
- **`style`（`Vars`，无默认值）**：容器追加的内联样式。
- **`imgStyle`（`Vars`，无默认值）**：`<img>` 追加的内联样式。

### 回调

本组件无此组参数。

### 嵌套

本组件未提供插槽，图片内容完全由 `src` / `dftSrc` 决定，不支持通过 slot 替换内部结构。

### 事件

- **`change`**：`canDropFile` 开启并拖入本地文件时触发，载荷为拖入的第一个 `File`。

> 本组件同时继承 `CommonProps`（`className`、`style`），`className` 会叠加 `drag-enter`、
  `is-loading`、`r-<圆角>` 等状态类；字段含义见
  [共享 Props](../../10.concepts/02-common-props.md)，本篇不再罗列。

## 更多例子

以下 5 个示例按顺序对应注册表 `exampleProps`（示例名与 `exampleProps` 的 `name` 一致；每组 JSON `comConf` 与 XML 标签 props 深等）。与源例有差异处在各示例下注明。

### 简单图片（`simple`）

**JSON 配置**

```json
{
  "src": "https://picsum.photos/200",
  "width": 200,
  "height": 120,
  "objectFit": "cover",
  "borderRadius": "b"
}
```

**Vue 标签**

```xml
<TiImage
  src="https://picsum.photos/200"
  :width='200'
  :height='120'
  object-fit="cover"
  border-radius="b" />
```

### SVG（`svg`）

**JSON 配置**

```json
{
  "src": "/dna.svg"
}
```

**Vue 标签**

```xml
<TiImage
  src="/dna.svg" />
```

### 字体图标（`icon`）

**JSON 配置**

```json
{
  "src": {
    "type": "font",
    "value": "zmdi-flower-alt",
    "style": {
      "fontSize": "64px",
      "color": "red"
    }
  }
}
```

**Vue 标签**

```xml
<TiImage
  :src='{"type":"font","value":"zmdi-flower-alt","style":{"fontSize":"64px","color":"red"}}' />
```

### 任意文件图标（`any`）

**JSON 配置**

```json
{
  "src": {
    "type": "font",
    "value": "zmdi-evernote",
    "style": {
      "fontSize": "64px"
    }
  }
}
```

**Vue 标签**

```xml
<TiImage
  :src='{"type":"font","value":"zmdi-evernote","style":{"fontSize":"64px"}}' />
```

### 本地拖放（`local-any`）

**JSON 配置**

```json
{
  "canDropFile": true,
  "objectFit": "contain",
  "style": {
    "width": "100px",
    "height": "100px"
  },
  "imgStyle": {
    "backgroundColor": "#c0c0c0",
    "objectPosition": "center"
  }
}
```

**Vue 标签**

```xml
<TiImage
  :can-drop-file='true'
  object-fit="contain"
  :style='{"width":"100px","height":"100px"}'
  :img-style='{"backgroundColor":"#c0c0c0","objectPosition":"center"}' />
```

## 总结

`TiImage` 渲染 URL、本地图片预览或图标占位；字符串 `src` 恒作 `<img>` URL，字体图标传 IconObj。

`done` 核验范围：`src`/`dftSrc` 空值合并、IconObj 字段、拖放 `change` 与样式优先级已核对，最小例与 5 组示例挂载 smoke 通过（不拉取外网图片像素）。

## 延伸阅读

- **源码入口**
  - `src/lib/tile/image/ti-image-index.ts` —— 注册表信息与示例配置。
  - `src/lib/tile/image/ti-image-types.ts` —— `ImageProps`、`ImageSrcInput`。
  - `src/lib/tile/image/TiImage.vue` —— 视图、拖放与加载态。
  - `src/lib/tile/image/use-image.ts` —— 源归一化、本地文件转 base64、文件类型图标。
- **相关文档**
  - 图标渲染：[ti-icon](ti-icon.md)。
  - 上传条 / 上传块：[ti-upload-bar](ti-upload-bar.md)、[ti-upload-tile](ti-upload-tile.md)。
  - 拖拽行为 hook：`src/lib/_features/use-dropping.ts`。
