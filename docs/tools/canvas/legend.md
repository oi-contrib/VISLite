# legend.js：图例

`legend.js` 只画图例，并提供命中测试。只依赖 Canvas 画笔的 `textWidth`，不负责图例点击后的图表联动。

## 用法

```html
<script src="./tools/canvas/legend.js"></script>
```

```js
var rects = window.drawLegend(painter, {
    items: [
        { name: "2025 年", color: "#5470c6" },
        { name: "2026 年", color: "#91cc75" }
    ],
    x: 60, y: 46,
    maxWidth: 640,      // 超宽自动换行；不传则不换行
    active: [true, false],
    fontSize: 12,
    gap: 18,
    iconSize: 10,
    color: "#4a4a4a"
});

var index = window.hitLegend(rects, event.offsetX, event.offsetY);
if (index >= 0) {
    // 切换 active 后重绘
}
```

## API

- `drawLegend(painter, options)`：返回每个图例项的命中矩形。
- `hitLegend(rects, x, y)`：返回命中的索引，未命中返回 `-1`。

## 注意

- 图例本身不注册 Canvas region，避免区域数量被图例占满；交互用 `hitLegend` 自己判断。
- 未激活的图例使用灰色，颜色由 `active` 数组控制。
- 只适用于支持 `textWidth` 的 Canvas 画笔。
