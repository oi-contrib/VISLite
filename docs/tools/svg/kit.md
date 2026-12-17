# svg/kit.js：SVG 通用工具

节点工厂与挂载脚手架。图形与数据写在各示例自己的 `index.js`。

## 用法

```html
<script src="./tools/svg/kit.js"></script>
```

```js
window.renderSVGExample(content, SVG, {
    render: function (kit) { /* 在 kit 上画图 */ }
});
```

按 860×470 的设计稿绘制，最后整体缩放到实际画布（`kit.W` / `kit.H` 恒为 860 / 470）。

## API

- `kit.node(tag, 属性表)` / `kit.text(x, y, 文案, 字号, 颜色, 对齐, 字重)`
- `kit.title(标题, 副标题)`
- `kit.path(d, fill, stroke, 线宽, 透明度)`
- `kit.circle` / `kit.rect` / `kit.line` / `kit.arc` / `kit.ring`
- `kit.clear()`：清空绘图层（做定时重绘时用）
- `kit.tip(el, html)`：给元素挂悬浮提示，内部用事件委托，绑定一次
- `SVGKit.color(i)` / `SVGKit.rgba(hex, a)` / `SVGKit.lerp(a, b, t)` / `SVGKit.TAU`