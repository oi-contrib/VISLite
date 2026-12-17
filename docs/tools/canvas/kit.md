# canvas/kit.js：Canvas 通用工具

只放与示例无关的方法：坐标系、渐变条、标题、挂载与悬停提示。具体业务（数据、图形）写在各示例自己的 `index.js`。

## 用法

```html
<script src="./tools/canvas/kit.js"></script>
```

```js
window.renderCanvasExample(content, Canvas, {
    title: "柱状图", subtitle: "VISLite Canvas · bar", badge: "Canvas",
    duration: 1500,
    draw: function (ctx) {
        // ctx：{ p, w, h, state, addRegion, color }
    },
    onClick: function (id, state, redraw) { /* 可选：点中某个区域 */ }
});
```

## API

- `clamp` / `ease` / `fmt` / `color(i)` / `PALETTE` / `TAU`
- `text(p, 文案, x, y, 字号, 颜色, 字重, 对齐, 基线)`
- `line(p, x1, y1, x2, y2, 颜色, 线宽, 虚线)`
- `shade(hex, k)`：把颜色调亮（k>0）或调暗（k<0）
- `barGrad` / `hbarGrad`：竖/横渐变矩形
- `header(p, cfg, w)`：标题、副标题、右上角徽标
- `axis(p, box, xLabels, yMin, yMax, { ySteps, skipX })`：返回 `值 → y` 的映射
- `mount(el, Canvas, cfg)`：尺寸、入场动画、尺寸变化重绘、事件只绑一次

## 约定

- 悬停：在 `draw` 里用 `p.setRegion(id)` 包住图形，并用 `addRegion(id, html)` 登记提示内容。
- 挂载只负责「一块画布 + 一次重绘」，不猜业务；数据和坐标都写在示例里。