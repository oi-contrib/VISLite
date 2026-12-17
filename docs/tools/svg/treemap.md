# svg/treemap.js：矩形树图布局

近似的 squarified 切分，只管面积分配，不含任何业务数据。

```html
<script src="./tools/svg/treemap.js"></script>
```

```js
window.SVGTreemap.layout(items, { x: 28, y: 72, w: 804, h: 368 });
// items: [{ value }]，布局后原地写入 x / y / w / h
```

- 按 `value` 从大到小切分，横竖交替，长宽比尽量接近 1。
- 需要分层时自己对子集再调一次 `layout`。