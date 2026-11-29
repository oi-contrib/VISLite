# WebGL API

WebGL 相关模块，用于 3D 图形渲染。**仅支持 H5 端**（桌面与移动端浏览器）。

## 获取 WebGL 上下文

```js
import { getWebGLContext } from 'vislite';

var gl = getWebGLContext(document.getElementById('canvas'), 1, 'scaleToFill');
```

### 参数说明

- **el**: 挂载容器（`HTMLElement`）
- **scale**: 画布缩放比例，默认 `1`
- **mode**: 缩放模式，可选
  - `scaleToFill`：拉伸填充（默认）
  - `aspectFit`：保持比例完整显示
  - `aspectFill`：保持比例覆盖容器

### 返回值

返回 `WebGLRenderingContext`（WebGL 1）。如果需要 WebGL2，请直接使用原生 `canvas.getContext('webgl2')`。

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

- `compile(vertexShaderSource, fragmentShaderSource)`: 编译并链接程序（会抛错提示编译/链接失败原因）
- `use()`: 使用该程序（必须晚于 `compile`）

## Buffer（缓冲区）

```js
import { Buffer } from 'vislite';

var buffer = new Buffer(gl)          // 第二个参数传 true 表示索引缓冲区
    .use()                            // 绑定缓冲区（先于 write）
    .write(new Float32Array([         // 写入类型化数组，自动记录 BYTES_PER_ELEMENT
        -0.5, -0.5,
         0.5, -0.5,
         0.0,  0.5
    ]))
    .divide(0, 2, 2);                 // location, 每个顶点分量数, 顶点分量总数（用作 stride）
```

### 方法

- `use()`: 绑定到 `ARRAY_BUFFER` 或 `ELEMENT_ARRAY_BUFFER`
- `write(data)`: 写入 `Uint8Array` / `Int16Array` / `Uint16Array` / `Int32Array` / `Uint32Array` / `Float32Array`
- `divide(location, size, stride, offset)`: 分配 attribute 并启用，`stride` 与 `offset` 以“分量个数”为单位，内部会乘以元素字节数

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
])).divide(0, 2, 2);

gl.clearColor(0, 0, 0, 0);
gl.clear(gl.COLOR_BUFFER_BIT);
gl.drawArrays(gl.TRIANGLES, 0, 3);
```
