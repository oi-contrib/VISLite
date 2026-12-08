# drawPolarRuler.js：极坐标刻度尺

`drawPolarRuler.js` 只画一圈极坐标刻度：弧线、刻度线、刻度值，可选小刻度。它不画饼图、仪表盘或数据图形。

## 用法

```html
<script src="./tools/canvas/drawPolarRuler.js"></script>
```

```js
window.drawPolarRuler(painter, function (cx, cy, angle, x, y) {
    // 绕 (cx, cy) 旋转 angle 后的点
    return [
        cx + (x - cx) * Math.cos(angle) - (y - cy) * Math.sin(angle),
        cy + (x - cx) * Math.sin(angle) + (y - cy) * Math.cos(angle)
    ];
}, {
    cx: 240, cy: 210, radius: 150,
    value: ["0", "25", "50", "75", "100"],
    begin: Math.PI,
    deg: Math.PI * 2,
    color: "#3b6cf6",
    "value-position": "mark",   // mark / between
    "mark-direction": "outer",  // outer / inner
    "font-size": 12,
    "font-weight": 400,
    "font-rotate": true,
    "small-mark": false
});
```

## 注意

- 只适用于 Canvas 画笔。
- `value` 是刻度文字数组，不是数据值。
- `rotate` 必须由调用方提供，工具不绑定特定矩阵/旋转实现。
- 这是单个“极坐标刻度尺”组件；数据图形需要另外绘制。
