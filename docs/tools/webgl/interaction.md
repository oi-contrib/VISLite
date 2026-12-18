# WebGL 交互工具

`interaction.js` 给文档站里的 WebGL 示例提供统一的悬浮提示、点击选中和轻微提亮。它不参与场景建模，只读取示例已有的顶点数据和投影矩阵。

命中的数学部分不再自己实现，全部来自 **[vislite/pick](../../pages/api/pick.html)**：

| 环节 | 由谁提供 |
| --- | --- |
| MVP 作用到顶点 | `vislite` 的 `Matrix4.use()` / `setValue()` |
| 世界坐标 → 屏幕坐标 | `pick.projector({ project })`，示例侧只补「NDC → 元素像素」这一步 |
| 三角形命中 + 重心插值 | `pick.screenTriangle(project, a, b, c, x, y)` |
| 折线命中 | `pick.screenPolyline(screenPoints, worldPoints, depths, x, y, tolerance)` |
| 散点半径命中 | 本文件（`pick` 没有点集命中，只有十几行距离判断） |

剩下的都是示例侧的活：每帧读 viewport、AABB 预筛、多物体取最近命中、tooltip / marker / 叠加层。

## 引入

```html
<script src="../../../../tools/webgl/interaction.js"></script>
```

脚本只挂一个全局方法，`Shader`、`Buffer` 必传，`Matrix4`、`pick` 可以传也可以直接用示例入口挂好的 `window.Matrix4` / `window.VLPick`：

```js
var interaction = createWebGLInteraction(gl, {
    Shader: Shader,     // VISLite.Shader，必传
    Buffer: Buffer,     // VISLite.Buffer，必传
    Matrix4: Matrix4,   // VISLite.Matrix4
    pick: pick          // vislite/pick
});
```

示例入口（`index.js`）里通常是这样把能力交给 classic 脚本的：

```js
import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import orbitControl from "vislite/orbit";
import pick from "vislite/pick";

window.Matrix4 = Matrix4;
window.VLOrbit = orbitControl;
window.VLPick = pick;
```

## 注册可交互对象

```js
interaction.add({
    id: "cube-face-0",
    label: "正面",
    detail: "立方体 · 六个面",
    data: faceVertices,       // 交错顶点数组
    stride: 3,
    offset: 0,
    mode: "triangles",        // triangles / triangle-strip / lines / line-strip / points
    count: faceVertices.length / 3,
    pointSize: 6,             // points 模式下的命中半径基准
    hitRadius: 8,             // 额外屏幕容差
    instance: false           // points 时是否按单个点命中
});
```

`label`、`detail` 直接显示在提示框里。需要按数据下标动态生成文案时，用 `instanceLabel` 函数：

```js
interaction.add({
    instanceLabel: function (index) { return "站点 #" + (index + 1); },
    detail: function (hit) { return "纬度 " + hit.world[1].toFixed(1) + "°"; },
    ...
});
```

`instanceLabel`、`tooltip` 也支持函数；`tooltip(hit, isSelected)` 返回完整 HTML 时会覆盖默认的 `label + detail + 已选中` 结构。

## 每帧同步矩阵

拾取和 GPU 必须使用同一个 MVP，所以示例在每次矩阵变化后同步一次。相机矩阵（投影 × 视图）由 **vislite/camera** 给出，示例只乘自己的模型变换：

```js
var matrix = view.matrix()                 // vislite/camera 的 OrbitCamera
    .multiply(model.value(), true)
    .value();

gl.uniformMatrix4fv(u_matrix, false, matrix);

interaction.setMatrix(matrix);
interaction.render();
```

`setMatrix()` 会顺手把值写进内部的 `Matrix4` 实例，投影时逐顶点只做一次矩阵乘法，不会每帧重新构造矩阵对象。

## 命中规则

- `triangles`：屏幕三角形命中，命中点用重心坐标插值出世界坐标，深度取 NDC z 插值，取最近的三角形。
- `triangle-strip`：按条带规则展开成三角形后逐个求交。
- `lines` / `line-strip`：屏幕点到线段距离，默认 6px 容差。
- `points`：屏幕圆半径，`instance: true` 时只高亮命中的单个点。
- 所有模式先做屏幕 AABB 预筛，再精确求交；多个对象重叠时按 NDC 深度取最近（NDC z 越小越近）。
- `pick` 会丢掉 NDC 深度超出 `-1 ~ 1` 的三角形（已被裁剪掉，点不到），比纯屏幕空间求交更贴近画面。
- 点击命中就选中；再次点击同一个对象不会取消，只有点击空白处才取消选中。

## 叠加层

命中对象会用自己的顶点数据重新绘制一次，白色加法混合：

- 悬浮：alpha `0.10`，只提示“会选中谁”。
- 选中：alpha `0.22`，颜色比原图略亮。
- 叠加层绘制时关闭深度测试，避免环体/曲面重叠三角形反复叠加把颜色洗白；绘制结束后再恢复原来的深度状态。

`render()` 会保存并恢复当前 program、ARRAY_BUFFER、各 attribute 的 `vertexAttribPointer` 状态、混合/深度状态，避免污染示例的下一帧。这也是它能和任意自定义着色器示例共存的原因。

拖拽旋转期间不做命中（`scene.js` 的指针记账维护 `canvas.__orbitDragging`，手势本身仍来自 `vislite/orbit`），拖拽结束的那次抬起也会被 `canvas.__orbitDragged` 吞掉，避免“转完视角顺手选中一个物体”。

## 其他 API

```js
interaction.pick(x, y);       // CSS 像素坐标，返回命中结果或 null
interaction.hitTest(x, y);    // pick 的别名
interaction.getTargets();
interaction.clear();          // 清空选中和提示
interaction.destroy();        // 移除事件、DOM，并释放叠加层 Shader / Buffer 资源
```
