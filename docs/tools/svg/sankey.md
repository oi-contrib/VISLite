# svg/sankey.js：桑基图

分层定位 + 色带路径 + 标签，节点与流量由调用方传入。

```html
<script src="./tools/svg/sankey.js"></script>
```

```js
window.SVGSankey.draw(kit, {
    nodes: [{ name: "煤炭", layer: 0 }],
    links: [{ s: "煤炭", t: "发电", v: 42 }]
}, {
    title: "桑基图", subtitle: "从一次能源到终端消费",
    vertical: false,                 // true = 自上而下
    linkColor: function (i, l) {},   // 可选，返回色带颜色
    linkOpacity: 0.36,
    nodeColor: function (i, n) {}    // 可选
});
```

- 节点宽度按「流入/流出取大」计算，同层内按比例均分可用跨度。
- 流量单位不必换算，保持量纲一致即可。