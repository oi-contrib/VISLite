import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import geometry from "vislite/geometry";
import orbitControl from "vislite/orbit";
import pick from "vislite/pick";

// 公共工具（tools/webgl）通过 window 拿这些能力，避免在 classic script 里重复 import：
// Matrix4 / Shader / Buffer 是绘图基础，轨道手势（orbit）与屏幕拾取（pick）直接用 vislite 子模块
window.getWebGLContext = getWebGLContext;
window.Shader = Shader;
window.Buffer = Buffer;
window.Matrix4 = Matrix4;
window.VLOrbit = orbitControl;
window.VLCamera = OrbitCamera;
window.VLGeometry = geometry;
window.VLPick = pick;

var L = window.WGLit;
var C = window.WGColor;
var mix = C.mixColor;

// ---------- 洛伦兹方程：σ=10、ρ=28、β=8/3，经典混沌参数 ----------
var SIGMA = 10, RHO = 28, BETA = 8 / 3;

var state = [0.1, 0, 0];
var trail = [state];

for (var i = 0; i < 9000; i++) {
    var dx = SIGMA * (state[1] - state[0]);
    var dy = state[0] * (RHO - state[2]) - state[1];
    var dz = state[0] * state[1] - BETA * state[2];
    state = [state[0] + dx * 0.004, state[1] + dy * 0.004, state[2] + dz * 0.004];
    trail.push(state);
}

// 归一到单位尺度，并抽稀：管道本身有粗细，不需要每一步都当节点
var SCALE = 0.045;
var CENTER = [0, 0, 25];
var path = [];

for (var k = 0; k < trail.length; k += 3) {
    path.push([
        (trail[k][0] - CENTER[0]) * SCALE,
        (trail[k][2] - CENTER[2]) * SCALE,
        (trail[k][1] - CENTER[1]) * SCALE
    ]);
}

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.055, 0.065, 0.105],
    camera: { scale: 0.92, rx: 0.36, oy: 0.02, speed: 0.0018 }
});

// ---------- 轨迹：整条混沌曲线拉成一根细管，靠光照显出立体缠绕 ----------
var tube = L.tube(path, function () { return 0.011; }, function (t) {
    return mix([0.98, 0.72, 0.30], [0.28, 0.86, 0.92], t);
}, 8);

scene.lit(tube, { shine: 1.15 });

// 一层放大的半透明底：暗底上的曲线贴一层微弱辉光，才不会像细铁丝
var glow = L.tube(path, function () { return 0.030; }, function (t) {
    return mix([0.98, 0.72, 0.30], [0.28, 0.86, 0.92], t);
}, 6);
scene.lit(glow, { shine: 0.0, alpha: 0.13, transparent: true });

// ---------- 片头的小球：把"从哪里出发"标出来 ----------
var head = L.transform(
    L.sphere(12, 18, 0.045, function () { return [1.0, 0.92, 0.62]; }),
    [1, 1, 1], path[0]
);
scene.lit(head, { shine: 1.3 });

scene.start();

