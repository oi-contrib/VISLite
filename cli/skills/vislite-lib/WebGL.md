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

- `compile(vertexShaderSource, fragmentShaderSource)`: 编译并链接程序（会抛错提示编译/链接失败原因），并清空 `attribute / uniform` 位置缓存
- `use()`: 使用该程序（必须晚于 `compile`）
- `attribute(name)`: 获取 attribute 位置，按变量名缓存，未找到返回 `-1`（**2.0.0 新增**）
- `uniform(name)`: 获取 uniform 位置，按变量名缓存，未找到返回 `null`（**2.0.0 新增**）
- `matrix4(name, value)`: 设置 mat4 uniform，`value` 支持 `Float32Array | number[]`（**2.0.0 新增**）
- `float(name, value)`: 设置 float uniform（**2.0.0 新增**）
- `int(name, value)`: 设置 int uniform（**2.0.0 新增**）
- `vec3(name, x, y, z)`: 设置 vec3 uniform（**2.0.0 新增**）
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
- `update(data, offset)`: 更新缓冲区部分数据，`offset` 是**字节偏移**，默认 `0`（**2.0.0 新增**）
- `dispose()`: 释放缓冲区（**2.0.0 新增**）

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

纹理参数在构造时已固定为 `NEAREST` 采样与 `CLAMP_TO_EDGE` 包裹，不再提供单独设置方法。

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
