[English](./README-en.md) · **中文** · [📖 在线文档](https://oi-contrib.github.io/VISLite)

-   💘 开源不易，去 <i>[Github给个Star](https://github.com/oi-contrib/VISLite) </i>吧！

<img src='https://oi-contrib.github.io/VISLite/images/logo.png' height='300px'/>

<p>
    <a href="https://zxl20070701.github.io/toolbox/#/npm-download?packages=vislite&interval=7">
        <img src="https://img.shields.io/npm/dm/vislite.svg" alt="downloads">
    </a>
    <a href="https://www.npmjs.com/package/vislite">
        <img src="https://img.shields.io/npm/v/vislite.svg" alt="npm">
    </a>
    <a href="https://www.jsdelivr.com/package/npm/vislite">
        <img src="https://data.jsdelivr.com/v1/package/npm/vislite/badge" alt="cdn">
    </a>
    <a href="https://github.com/oi-contrib/VISLite/issues">
        <img src="https://img.shields.io/github/issues/oi-contrib/VISLite" alt="issue">
    </a>
    <a href="https://github.com/oi-contrib/VISLite" target='_blank'>
        <img alt="GitHub repo stars" src="https://img.shields.io/github/stars/oi-contrib/VISLite">
    </a>
    <a href="https://github.com/oi-contrib/VISLite">
        <img src="https://img.shields.io/github/forks/oi-contrib/VISLite" alt="forks">
    </a>
    <a href="https://gitee.com/oi-contrib/VISLite" target='_blank'>
        <img alt="Gitee repo stars" src="https://gitee.com/oi-contrib/VISLite/badge/star.svg">
    </a>
    <a href="https://gitee.com/oi-contrib/VISLite">
        <img src="https://gitee.com/oi-contrib/VISLite/badge/fork.svg" alt="forks">
    </a>
</p>

<img src="https://nodei.co/npm/vislite.png?downloads=true&amp;downloadRank=true&amp;stars=true" alt="NPM">

# VISLite

🚀 一款轻量、优雅的跨端数据可视化解决方案

`VISLite` 是一个使用 `TypeScript` 构建的高性能可视化库。官网地址：[https://oi-contrib.github.io/VISLite](https://oi-contrib.github.io/VISLite)

它提供了统一的跨端画布绘制与计算能力，让开发者只需关注业务逻辑，即可轻松实现 Web、uni-app、微信小程序、支付宝小程序等多平台的可视化应用。除初始化配置存在细微平台差异外，核心业务代码完全通用。

## ✨ 能画什么

一套 API，既能画**正经好用**的 2D 图表、地图，也能画**炫酷有趣**的 3D 场景。下面每一张都是**真实运行的在线示例**，点图片就能直接打开玩：

<p align="center">
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=webgl/rose" title="玫瑰 · WebGL 参数曲面">
    <img src="./docs/images/course/showcase/rose.gif" width="440" alt="WebGL 渲染的一朵会旋转的玫瑰">
  </a>
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=webgl/airplane" title="客机巡航 · WebGL">
    <img src="./docs/images/examples/webgl/airplane.webp" width="440" alt="WebGL 渲染的客机巡航场景">
  </a>
</p>

<p align="center">
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=canvas/china" title="中国地图 · Canvas 区域交互">
    <img src="./docs/images/examples/canvas/china.webp" width="285" alt="中国地图">
  </a>
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=canvas/bar-waterfall" title="瀑布图 · Canvas">
    <img src="./docs/images/examples/canvas/bar-waterfall.webp" width="285" alt="瀑布图">
  </a>
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=canvas/sankey" title="能源桑基图 · Canvas">
    <img src="./docs/images/examples/canvas/sankey.webp" width="285" alt="桑基图">
  </a>
</p>

<p align="center">
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=canvas/sunburst-visualMap" title="旭日图 · Canvas">
    <img src="./docs/images/examples/canvas/sunburst-visualMap.webp" width="285" alt="旭日图">
  </a>
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=canvas/gantt" title="甘特图 · Canvas">
    <img src="./docs/images/examples/canvas/gantt.webp" width="285" alt="甘特图">
  </a>
  <a href="https://oi-contrib.github.io/VISLite/run.html?tag=webgl/surface-mollusc-shell" title="海螺曲面 · WebGL">
    <img src="./docs/images/examples/webgl/surface-mollusc-shell.webp" width="285" alt="WebGL 海螺曲面">
  </a>
</p>

👉 [全部示例（125 个，可直接运行） · 3D / WebGL 合集](https://oi-contrib.github.io/VISLite/#/example)

## 简介

🎯 轻量级数据可视化开发库 —— 助你更快速、简洁、高效地构建可视化产品。

> 本项目已在[开源中国](https://www.oschina.net/p/vislite)中开源，欢迎关注和留言。

## 快速开始

### 📦 安装

```bash
npm install --save vislite
```

### 🧩 引入方式

```js
// 按需引入（推荐，打包工具会自动摇树）
import { Canvas, BarLayout } from 'vislite';

// 全量引入
import VISLite from 'vislite';

// 3D 子路径（2.1.0 新增，各自带 ESM 与 UMD）
import geometry from 'vislite/geometry';
import OrbitCamera from 'vislite/camera';
import orbitControl from 'vislite/orbit';

// CDN（暴露 window.VISLite）
// <script src="https://cdn.jsdelivr.net/npm/vislite"></script>
// <script src="https://cdn.jsdelivr.net/npm/vislite/lib/geometry/index.umd.min.js"></script>
// -> VISLite.geometry / VISLite.camera / VISLite.orbit / VISLite.pick / VISLite.color
```

### 🖼️ 准备画布

```html
<div id="root" style="width:500px;height:300px;"></div>
```

### 🎨 开始绘制

获取画笔即可绘制你需要的任意内容。例如，获取 Canvas 画笔绘制一个红色圆：

```js
import { Canvas } from 'vislite';

var painter = new Canvas(document.getElementById('root'));

painter.config({
    fillStyle: "red"
}).fillCircle(200, 150, 100);
```

更复杂的图表？我们提供了丰富的辅助 API。以树布局为例，只需简单几步即可绘制树图：

<img src="https://oi-contrib.github.io/VISLite/images/course/showcase/tree.png" width="500"/>

```js
import { Canvas, TreeLayout } from 'vislite';

var painter = new Canvas(document.getElementById('root'));
var treeLayout = new TreeLayout();

treeLayout.setOption({
    type: "rect",
    direction: "TB",
    x: 250,
    y: 20,
    width: 500,
    height: 260
});

var data = {
    "name": "前端",
    "children": [{
        "name": "基础",
        "children": [{
            "name": "HTML"
        }, {
            "name": "CSS"
        }, {
            "name": "JavaScript"
        }, {
            "name": "DOM"
        }]
    }, {
        "name": "框架"
    }, {
        "name": "小技术"
    }]
};

var tree = treeLayout.use(data);

// 绘制连线
painter.config({
    strokeStyle: 'red'
});
for (var key in tree.node) {
    var pid = tree.node[key].pid;

    if (pid) {
        var dist = (tree.node[key].top - tree.node[pid].top) * 0.5;

        painter
            .beginPath()
            .moveTo(tree.node[key].left, tree.node[key].top)
            .bezierCurveTo(
                tree.node[key].left, tree.node[key].top - dist,
                tree.node[pid].left, tree.node[pid].top + dist,
                tree.node[pid].left, tree.node[pid].top
            ).stroke();
    }
}

// 绘制节点和文字
painter.config({
    strokeStyle: 'red',
    fontSize: 12
});
for (var key in tree.node) {
    painter.config({
        fillStyle: "white"
    }).fullCircle(tree.node[key].left, tree.node[key].top, 10);

    painter.config({
        fillStyle: "black"
    }).fillText(key, tree.node[key].left + 15, tree.node[key].top);
}
```

树布局的详细用法，请参阅：[《教程 / 树布局》](https://oi-contrib.github.io/VISLite/#/course/tree-layout)

## 核心功能

### 🧊 3D 基础模块（2.1.0 新增）

做 3D 不必从零写投影和几何。下面这些能力都是独立子模块，**不进主包**，按需单独引入，也各自带 UMD：

| 模块 | 能力 |
| --- | --- |
| `vislite/camera` | `OrbitCamera`：球坐标轨道相机，透视 / 正交、`project` 到像素、`fit` 自动取景 |
| `vislite/orbit` | 拖拽旋转、滚轮缩放、右键平移、触摸手势，`damping` 可开惯性阻尼 |
| `vislite/geometry` | 12 种几何：box / sphere / plane / torus / cylinder / cone / capsule / ring / tube / lathe / torusKnot / heightmap |
| `vislite/pick` | 屏幕投影、三角形与折线命中、凸包、射线求交 |
| `vislite/color` | 解析、明暗缩放、双色插值，和 `getLoopColors` 同模块 |

```javascript
import OrbitCamera from "vislite/camera"
import geometry from "vislite/geometry"
import orbitControl from "vislite/orbit"

const camera = new OrbitCamera({ distance: 6 })
const vase = geometry.lathe([[0, 0], [0.3, 0.3], [0.16, 1]], 40)

orbitControl(el, camera, { damping: 0.08 })
```

浏览器里也可以直接用子模块的 UMD：`VISLite.camera`、`VISLite.geometry`、`VISLite.orbit`、`VISLite.pick`、`VISLite.color`。

文档站的 24 个 WebGL 示例全部建立在上面这些子模块之上——轨道手势来自 `vislite/orbit`，屏幕拾取来自 `vislite/pick`，相机矩阵来自 `Matrix4`，没有一份自己重写的手势或求交代码。

> 想直接写 3D 数据场景（柱体、散点、曲面、贴图、拾取、标签），用上层插件 [@vislite/renderer3d](https://github.com/oi-contrib/vislite-plugin-renderer3d)：它把这里的相机、几何、拾取、颜色全部复用起来。

### 🧮 可视化算法库

我们封装了可视化开发中常用的算法，助你轻松绘制复杂图表。通过简单的配置，即可将任意格式的数据转换为带坐标的绘制数据：

<img src="https://oi-contrib.github.io/VISLite/images/course/what/what_1.png" width="400"/>

> 示例运行地址：[从左到右树状图](https://oi-contrib.github.io/VISLite/run.html?tag=canvas/tree-layout-lr)

除[树布局](https://oi-contrib.github.io/VISLite/#/api/treeLayout)外，还提供面向数据可视化的地图投影体系（2.1.0）：主包内置 5 种投影——[Eoap 等角斜方位（球极）](https://oi-contrib.github.io/VISLite/#/api/eoap)、[Mercator 墨卡托](https://oi-contrib.github.io/VISLite/#/api/mercator)、[Orthographic 斜轴正射](https://oi-contrib.github.io/VISLite/#/api/orthographic)、[Equirectangular 等距圆柱](https://oi-contrib.github.io/VISLite/#/api/equirectangular)、[AlbersEqualArea 阿尔伯斯等积圆锥](https://oi-contrib.github.io/VISLite/#/api/albersEqualArea)，也都可以通过 `vislite/<Name>` 单独引入；GCJ-02/BD-09 坐标加密由独立模块 `vislite/CoordTransform` 提供。2.1.0 修正了 `Eoap`、`Mercator` 的实现（名称与构造签名不变，像素结果与 2.0 不同），旧视觉可分别用 `Orthographic` 与 `Equirectangular({ xCompression: 0.8 })` 复现。此外还有[刻度尺算法](https://oi-contrib.github.io/VISLite/#/api/ruler)、[插值函数](https://oi-contrib.github.io/VISLite/#/api/cardinal)、[变换矩阵](https://oi-contrib.github.io/VISLite/#/api/matrix4)等。

### 🖌️ 增强型画笔

画笔经过精心设计，使用更简单、功能更强大。以 Canvas 为例，抽象出「区域」概念，无论图形多么不规则，都能轻松实现交互：

<img src="https://oi-contrib.github.io/VISLite/images/course/what/what_2.png" width="400"/>

> 示例运行地址：[中国地图](https://oi-contrib.github.io/VISLite/run.html?tag=canvas/china)

画笔不仅为交互而设计区域，还对原生 API 进行了优雅封装，接口更友好直观（如 WebGL 提供底层 3D 绘制能力，SVG 无需记忆晦涩属性）。同时自动抹平浏览器兼容性差异。

### 📱 跨端支持

除 Web 端外，还支持 uni-app、微信小程序、支付宝小程序等多端，API 统一，极大提升代码复用率：

<img src="https://oi-contrib.github.io/VISLite/images/course/what/what_3.png" width="600"/>

> 示例运行地址：[金额波浪球](https://oi-contrib.github.io/VISLite/run.html?tag=svg/money-schedule)

目前 `Canvas` 已支持：Web、原生微信小程序、原生支付宝小程序、uni-app（编译为 H5、微信小程序、支付宝小程序等）。后续将持续扩展更多端和画笔类型。

## 核心优势

-   **灵活的引入方式**：支持 npm 安装后的具名 ESM / CommonJS 引入，以及 script 标签 CDN 方式
-   **真正按需加载**：提供具名 ESM 入口，配合 `sideEffects: false` 让打包工具自动摇掉未使用的模块
-   **简洁与强大并存**：提供可视化基础组件可自由组合，同时也支持常见场景的封装方案
-   **稳定可靠**：同一大版本完全向下兼容（alpha、beta 版本除外），始终保持最新版本为最优选择

> 版本规范：alpha（开发版）→ beta（测试版）→ rc（候选版）→ 正式版 （ next是下一个大版本实验发布，特殊区分一下 ）

## 🛠️ 命令行工具

v2.0.0 起，CLI 与 skills 文档不再随主包分发，需要单独安装（版本与 `vislite` 锁步）：

```bash
npm install --save-dev @vislite/cli

npx @vislite/cli skills --list                  # 查看内置 skills
npx @vislite/cli skills --copy ./skills         # 复制开发文档到项目
npx @vislite/cli build minialipay               # 构建支付宝小程序组件
```

安装后 `npx vislite-cli` 与 `npx @vislite/cli` 等价；未安装时请使用后者。

## 需求反馈

我们致力于不断完善可视化功能，期待你的宝贵建议！欢迎通过 [留言](https://github.com/oi-contrib/VISLite/issues) 与我们交流。

所有建议将在一周内得到回复。

## 更新日志

详见[正式版更新日志](./CHANGELOG)，每次正式版本发布后更新。

## Roadmap

近期工作重点：

-   提供常用坐标系和布局组件，加速开发
-   持续优化文档（提升可读性、丰富示例、完善教程）

有想要的功能？[告诉我们](https://github.com/oi-contrib/VISLite/issues)，我们会优先考虑！

## 贡献指南

欢迎通过以下方式参与项目：

-   **代码维护**：处理新功能开发与 Bug 修复
-   **文档完善**：接口文档和教程的编写与优化
-   **测试用例**：补充 test 目录下的测试用例和 docs 目录下的示例
-   **方向讨论**：参与项目未来发展的讨论

有意加入？请通过 [issue](https://github.com/oi-contrib/VISLite/issues) 联系我们，请简要说明情况，我们会尽快回复。

详见 [VISLite 贡献指南](./.github/CONTRIBUTING.md)、[开发与发布规范](./docs/SOP.md) 和 [AUTHORS.txt](./AUTHORS.txt)

## 示例项目

基于 VISLite 及相关插件（如 [@vislite/canvas](https://github.com/oi-contrib/vislite-plugin-canvas)、[@vislite/chart](https://github.com/oi-contrib/vislite-plugin-chart)等）开发的示例：

<img src="./docs/images/review/review1.png" style="width:700px;border:2px solid black;margin-bottom:20px;"/>
<img src="./docs/images/review/review2.png" style="width:700px;border:2px solid black;margin-bottom:20px;"/>
<img src="./docs/images/review/review3.png" style="width:300px;border:2px solid black;margin-bottom:20px;"/>

更多示例请访问：[VISLite 示例项目](https://rapid-start.github.io/VISLite-examples/index.html)

## 版权

MIT License

Copyright (c) [zxl20070701](https://zxl20070701.github.io/notebook/home.html) 走一步，再走一步
