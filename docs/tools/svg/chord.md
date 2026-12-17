# svg/chord.js：和弦图

分组弧、关系带与连线都由数据生成，主打「谁和谁有关、有多强」。

```html
<script src="./tools/svg/chord.js"></script>
```

```js
window.SVGChord.draw(kit, names, matrix, {
    title: "和弦图", subtitle: "8 个分组之间的相互流量",
    style: "fill",        // fill = 色带，line = 二次曲线
    fillOpacity: 0.54,    // 仅 fill 模式
    centerLabels: ["关系", "强度"]
});
```

- `matrix` 为对称邻接矩阵，只画 `i < j` 的上三角，避免重复。
- 每个分组弧上按流量比例切份额，两侧份额对齐后连成带宽。