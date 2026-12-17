# svg/tree.js：层级树布局

只做「数据 → 坐标」和节点连线绘制，数据（如 flare.json）由调用方传入。

```html
<script src="./tools/svg/tree.js"></script>
```

```js
window.SVGTree.draw(kit, root, { x: 26, y: 72, w: 808, h: 374 }, "LR", {
    labels: true,      // 一级分支是否写字
    polyline: false,   // 直角折线（默认贝塞尔）
    mono: false,       // 统一用主色，忽略分支配色
    radius: 2.8        // 节点半径
});
```

- `orient`：`LR` / `RL` / `TB` / `BT` / `radial`
- 节点对象直接用 `{ name, children: [...] }`；布局会写入 `x / y / depth`，并接管 `parent` 指针。
- 单独用布局时：`SVGTree.layout(root, box, orient)`。