# orbit-controls.js：WebGL 轨道控制

`orbit-controls.js` 只维护 `yaw / pitch / distance` 三个观察参数，支持鼠标、触摸和滚轮。它不绑定任何矩阵库，也不负责场景绘制。

## 用法

```html
<script src="./tools/webgl/orbit-controls.js"></script>
```

```js
var orbit = window.createOrbitControls(canvas, {
    yaw: 0.6,
    pitch: 0.35,
    distance: 5,
    minDistance: 2,
    maxDistance: 12,
    onChange: function (state) { render(); }
});

function render() {
    var state = orbit.getState();
    // 用你自己的 Matrix4 组合：
    // rotateY(state.yaw) -> rotateX(state.pitch) -> translate(0, 0, -state.distance)
}
```

## 交互

- 单指/鼠标拖拽：改变 `yaw` 和 `pitch`。
- 滚轮：按指数缩放 `distance`。
- 双指：旋转 + 捏合缩放。
- `pitch` 自动限制在约 `-86° ~ 86°`，避免翻到背面。

## 返回

```js
orbit.getState();                 // { yaw, pitch, distance }
orbit.setState({ distance: 8 });  // 可选传 silent 阻止 onChange
orbit.destroy();                  // 移除事件并恢复 touchAction / cursor
```

## 注意

- 只改观察参数，不直接生成矩阵；这样不会和你的矩阵实现冲突。
- `target` 可以是 canvas，也可以传 `{ canvas: ... }`。
- 如果页面需要保留触摸滚动，不要把这个工具绑在滚动容器上；它会设置 `touch-action:none`。
