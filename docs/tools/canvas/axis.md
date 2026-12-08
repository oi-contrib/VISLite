# axis.js：直角坐标轴

`axis.js` 只画直角坐标系：网格、轴线、刻度、刻度文字和轴名，并返回两个坐标换算函数。它不画柱子、折线等具体图形。

## 适用

- Canvas 画笔（包括 RawCanvas 包装的 2D 上下文）。
- SVG 画笔不能直接复用，需要另写 SVG 版本。

## 用法

```html
<script src="./tools/canvas/axis.js"></script>
```

```js
var scale = window.drawAxis(painter, {
    x: 60, y: 440, width: 640, height: 340,   // 绘图区：左下角 + 宽高
    xAxis: { type: "category", data: ["1月", "2月", "3月"] },
    yAxis: { type: "value", data: [0, 50, 100, 150] },
    grid: { color: "#eff3f9", dash: [] },       // false 表示不画网格
    axisLine: { color: "#c9d0da" },              // false 表示不画轴线
    label: {
        color: "#70727b",
        fontSize: 12,
        formatter: function (value) { return value; }
    },
    xName: "月份",
    yName: "销售额（万元）"
});
```

## 返回

```js
scale.x2px(1);    // 分类轴传序号
scale.y2px(120);  // 数值轴传数值
```

- 分类轴按“每个分类的中间位置”取点，适合和柱状图的小矩形对齐。
- 数值轴使用 `yAxis.data[0]` 和 `yAxis.data[last]` 作为值域。

## 注意

- `x` / `y` 是绘图区左下角，不是左上角。
- `height` 是绘图区高度，`y` 会向上减。
- 这个文件包含“网格 + 轴线 + 刻度 + 轴名”一组完整坐标系，不是零散 API；复制时整体拿走即可。
