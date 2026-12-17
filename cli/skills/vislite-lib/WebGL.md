# WebGL API

WebGL 相关模块，用于 3D 图形渲染。**仅支持 H5 端**（桌面与移动端浏览器）。

## 获取 WebGL 上下文

```js
import { getWebGLContext } from 'vislite';

var gl = getWebGLContext(document.getElementById('canvas'), 1, 'scaleToFill', {
    pixelRatio: 2,
    prepend: true,
    zIndex: 1,
    context: { alpha: true, antialias: true }
});
```

### 参数说明

- **el**: 挂载容器（`HTMLElement`）
- **scale**: 画布缩放比例，默认 `1`
- **mode**: 缩放模式，可选
  - `scaleToFill`：拉伸填充（默认）
  - `aspectFit`：保持比例完整显示
  - `aspectFill`：保持比例覆盖容器
- **options**: 画布和上下文选项，可选，**2.0.0 新增**
  - `pixelRatio`：像素比，默认 `1`；只放大 backing store，不改变 CSS 尺寸
  - `prepend`：是否把画布插入容器首位，默认 `false`（追加到末尾）
  - `zIndex`：画布 `z-index`，不传则不设置
  - `context`：透传给 `canvas.getContext("webgl", context)` 的 `WebGLContextAttributes`

### 返回值

返回 `WebGLRenderingContext`（WebGL 1）。返回前已经根据 `scale` 和 `mode` 设置好 `viewport`，并开启 `DEPTH_TEST`、把 `depthFunc` 设置为 `LEQUAL`。

如果需要 WebGL2，请直接使用原生 `canvas.getContext('webgl2')`。

> 注意：v2.0.0 起 WebGL 画布与 Canvas 画布分开缓存，同一个容器可以先后使用两种画笔，但视觉上会叠加两个 canvas，建议一个容器只使用一种画笔。

## Shader（着色器）

```js
import { Shader } from 'vislite';

var shader = new Shader(gl).compile(
    `
    attribute vec2 position;
    void main() {
        gl_Position = vec4(position, 0.0, 1.0);
    }
    `,
    `
    precision mediump float;
    void main() {
        gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
    }
    `
).use();
```

### 方法

- `compile(vertexShaderSource, fragmentShaderSource)`: 编译并链接程序（会抛错提示编译/链接失败原因），并清空 `attribute / uniform` 位置缓存；链接后自动释放两个 shader 对象（**2.1.0 调整**）
- `use()`: 使用该程序（必须晚于 `compile`）
- `check()`: 返回程序链接状态，成功为空字符串，失败为错误日志（**2.1.0 新增**）
- `attribute(name)`: 获取 attribute 位置，按变量名缓存，未找到返回 `-1`（**2.0.0 新增**）
- `uniform(name)`: 获取 uniform 位置，按变量名缓存，未找到返回 `null`（**2.0.0 新增**）
- `matrix4(name, value)`: 设置 mat4 uniform，`value` 支持 `Float32Array | number[]`（**2.0.0 新增**）
- `matrix3(name, value)`: 设置 mat3 uniform，`value` 为长度 9 的数组（**2.1.0 新增**）
- `float(name, value)`: 设置 float uniform（**2.0.0 新增**）
- `int(name, value)`: 设置 int uniform（**2.0.0 新增**）
- `vec2(name, x, y)`: 设置 vec2 uniform（**2.1.0 新增**）
- `vec3(name, x, y, z)`: 设置 vec3 uniform（**2.0.0 新增**）
- `vec4(name, x, y, z, w)`: 设置 vec4 uniform（**2.1.0 新增**）
- `texture(name, texture, unit)`: 把纹理绑定到采样器，`unit` 默认 `0`（**2.1.0 新增**）
- `destroy()`: 释放着色器程序并清空位置缓存（**2.0.0 新增**）

以上设置方法在 uniform 不存在时会安全忽略，并返回当前实例，支持链式调用。`attribute` 和 `uniform` 必须在 `compile` 之后调用，否则会抛错。

## Buffer（缓冲区）

```js
import { Buffer } from 'vislite';

var shader = new Shader(gl).compile(vertexShaderSource, fragmentShaderSource).use();

var buffer = new Buffer(gl)          // 第二个参数传 true 表示索引缓冲区
    .use()                            // 绑定缓冲区（先于 write）
    .write(new Float32Array([         // 写入类型化数组，自动记录 BYTES_PER_ELEMENT
        -0.5, -0.5,
         0.5, -0.5,
         0.0,  0.5
    ]), gl.STATIC_DRAW)               // usage 可选，默认 STATIC_DRAW
    .divide(
        shader.attribute('position'), // location
        2,                            // size，每个顶点的分量数
        2                             // stride，每组数据的元素个数
    );
```

### 方法

- `use()`: 绑定到 `ARRAY_BUFFER` 或 `ELEMENT_ARRAY_BUFFER`
- `write(data, usage)`: 写入 `Uint8Array` / `Int16Array` / `Uint16Array` / `Int32Array` / `Uint32Array` / `Float32Array`；`usage` 可选，默认 `STATIC_DRAW`，动态数据可传 `DYNAMIC_DRAW`
- `divide(location, size, stride, offset, type, normalized)`: 分配 attribute 并启用。`stride` 与 `offset` 以“元素个数”为单位，内部会乘以 `BYTES_PER_ELEMENT`；`type` 默认 `FLOAT`，`normalized` 默认 `false`
- `divideBytes(location, size, strideBytes, offsetBytes, type, normalized)`: 同 `divide`，但 `stride` 与 `offset` 直接是字节数（**2.1.0 新增**）
- `count()`: 元素缓冲返回索引个数；顶点缓冲在调用过 `divide / divideBytes` 后返回顶点数，否则返回元素总数（**2.1.0 新增**）
- `update(data, offset)`: 更新缓冲区部分数据，`offset` 是**字节偏移**，默认 `0`（**2.0.0 新增**）
- `dispose()`: 释放缓冲区（**2.0.0 新增**）

`write` 失败会抛错，不再静默失败（**2.1.0 调整**）。

## Texture（纹理）

```js
import { Texture } from 'vislite';

// 二维纹理，unit 默认 0
var texture = new Texture(gl, '2d', 0).useImage(image);

// 立方体纹理，需要 6 张图（顺序：右、左、上、下、后、前）
var cubeTexture = new Texture(gl, 'cube', 0).useCube(images, width, height);
```

### 方法

- `useImage(image)`: 绑定单张图片（`TexImageSource`）
- `useCube(images, width, height)`: 绑定立方体纹理的 6 个面
- `wrap(wrapS, wrapT)`: 设置 S、T 方向包裹方式，默认 `REPEAT`（**2.1.0 新增**）
- `filter(minFilter, magFilter)`: 设置缩小、放大过滤方式，默认 `LINEAR`（**2.1.0 新增**）
- `mipmap(enabled)`: 是否生成 mipmap；未调用时保持历史行为（立方纹理生成、二维纹理不生成）（**2.1.0 新增**）
- `flipY(enabled)`: 是否上下翻转，默认 `true`（**2.1.0 新增**）
- `unit(index)`: 切换纹理单元（**2.1.0 新增**）
- `dispose()`: 释放纹理显存（**2.1.0 新增**）

## Geometry（几何数据，子路径）

从子路径单独引入，默认导出包含全部生成函数，不进入主包：

```js
import geometry from 'vislite/geometry';

var geo = geometry.sphere(1, 32, 16); // 也支持 box / plane / torus / cylinder
// geo.position / geo.normal / geo.uv 是 Float32Array，geo.index 是 Uint16Array
```

- `box(width, height, depth)`: 立方体，每面独立顶点，法线正确
- `sphere(radius, widthSegments, heightSegments)`: 球体
- `plane(width, height, widthSegments, heightSegments)`: 平面，位于 xoy 平面朝 +z
- `torus(radius, tube, radialSegments, tubularSegments)`: 圆环，位于 xoy 平面
- `cylinder(radiusTop, radiusBottom, height, radialSegments)`: 圆柱（含上下盖），两端半径不同可做锥台/圆锥

索引是 16 位，单个几何体顶点数不能超过 65535；绘制用 `drawElements` + `UNSIGNED_SHORT`。**2.1.0 新增**。

## OrbitCamera（轨道相机，子路径）

```js
import OrbitCamera from 'vislite/camera';

var camera = new OrbitCamera({ target: [0, 0, 0], distance: 5, phi: Math.PI / 3 });
```

- 属性：`target / distance / theta / phi / fov / aspect / near / far`，可直接读写
- `eye()`: 当前相机位置
- `rotate(dTheta, dPhi)`: 旋转视角，`dPhi` 默认 `0`
- `zoom(scale)`: 小于 1 拉近、大于 1 推远
- `pan(dx, dy)`: 平移目标点
- `fit(min, max)`: 按包围盒自动定距离和目标点
- `view()` / `projection()` / `matrix()`: 视图、投影、两者相乘的 Matrix4 实例

`theta` 是绕 y 轴的水平角，`phi` 从 +y 轴量起（拖拽时建议限制在 0.15 ~ π-0.15）。投影固定为透视，需要正交时取 `view()` 并用 `new Matrix4().ortho(...)` 自行构造。**2.1.0 新增**。

## 完整示例

```js
import { getWebGLContext, Shader, Buffer } from 'vislite';

var gl = getWebGLContext(document.getElementById('canvas'), 1, 'scaleToFill');

var shader = new Shader(gl).compile(
    `
    attribute vec2 position;
    void main() {
        gl_Position = vec4(position, 0.0, 1.0);
    }
    `,
    `
    precision mediump float;
    void main() {
        gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0);
    }
    `
).use();

new Buffer(gl).use().write(new Float32Array([
    -0.5, -0.5,
     0.5, -0.5,
     0.0,  0.5
])).divide(shader.attribute('position'), 2, 2);

gl.clearColor(0, 0, 0, 0);
gl.clear(gl.COLOR_BUFFER_BIT);
gl.drawArrays(gl.TRIANGLES, 0, 3);
```
