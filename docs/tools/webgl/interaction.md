# WebGL 交互工具

`interaction.js` 给文档站里的 WebGL 示例提供统一的悬浮提示、点击选中和轻微提亮。它不参与场景建模，只读取示例已有的顶点数据和投影矩阵，在 CPU 上做屏幕空间求交，再用一个独立的叠加层把命中的几何重新画一遍。

## 引入

```html
<script src="./tools/webgl/interaction.js"></script>
```

脚本只挂一个全局方法：

```js
var interaction = createWebGLInteraction(gl, {
    distance: 5,              // 和示例着色器里的 dist 保持一致
    projection: "custom",     // custom：示例自定义投影；standard：标准 NDC 投影
    Shader: Shader,           // VISLite Shader，必传
    Buffer: Buffer            // VISLite Buffer，必传
});
```

`gl` 是 `getWebGLContext()` 返回的 WebGL 上下文，画布由 `gl.canvas` 取得。`Shader`、`Buffer` 必须从 `vislite` 导入后传入；叠加层通过 `Shader.attribute()`、`Shader.uniform()`、`Shader.matrix4()`、`Shader.float()` 管理 attribute 和 uniform，不再自己查 location 或编译裸 shader。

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

拾取和 GPU 必须使用同一个矩阵，所以示例在每次矩阵变化后同步一次：

```js
var matrix = new Matrix4()
    .rotate(angle, 0, 1, 0)
    .value();

gl.uniformMatrix4fv(u_matrix, false, matrix);

interaction.setMatrix(matrix);
interaction.render();
```

`projection: "custom"` 时，工具默认按示例着色器里的公式投影：

```glsl
vec4 temp = u_matrix * vec4(position, 1.0);
temp.z = -temp.z;
float dist = 5.0;
gl_Position = vec4(
    (dist + 1.0) * temp.x,
    (dist + 1.0) * temp.y,
    dist * (dist + temp.z) + 1.0 - dist * dist,
    temp.w * 2.0 * (dist + temp.z)
);
```

`projection: "standard"` 时，直接把矩阵当作 MVP 或模型矩阵使用：

```glsl
gl_Position = u_matrix * vec4(position, 1.0);
```

课程里的手写透视、纯 NDC 三角形都走这条路径。标准投影下，叠加层也使用同一个矩阵，因此不需要再传 `distance`。

## 命中规则

- `triangles`：屏幕三角形重心坐标，命中后按三个顶点的 NDC 深度插值，取最近的三角形。
- `triangle-strip`：按条带规则展开成三角形后求交。
- `lines` / `line-strip`：屏幕点到线段距离，默认 6px 容差。
- `points`：屏幕圆半径，`instance: true` 时只高亮命中的单个点；再点同一个点取消选中。
- 所有模式先做屏幕 AABB 预筛，再精确求交；多个对象重叠时按 NDC 深度取最近（NDC z 越小越近）。

## 叠加层

命中对象会用自己的顶点数据重新绘制一次，白色加法混合：

- 悬浮：alpha `0.10`，只提示“会选中谁”。
- 选中：alpha `0.22`，颜色比原图略亮。
- 自定义投影保留深度测试，避免环体/曲面重叠三角形反复叠加把颜色洗白；标准投影关闭深度测试，避免同一平面因浮点误差整片不亮。

`render()` 会保存并恢复当前 program、ARRAY_BUFFER、各 attribute 的 `vertexAttribPointer` 状态、混合/深度状态，避免污染示例的下一帧。这也是它能和任意自定义着色器示例共存的原因。

## 其他 API

```js
interaction.pick(x, y);       // CSS 像素坐标，返回命中结果或 null
interaction.hitTest(x, y);    // pick 的别名
interaction.getTargets();
interaction.clear();          // 清空选中和提示
interaction.destroy();        // 移除事件、DOM，并释放叠加层 Shader / Buffer 资源
```
