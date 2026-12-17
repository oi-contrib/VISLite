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

var RADIUS = 0.52, TURNS = 6.5, TUBE = 0.105;

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.976, 0.98, 0.99],
    camera: { scale: 0.92, rx: 0.18, speed: 0.003 }
});

// ---------- 螺旋中心线：两端各留一小段直头，像真实弹簧的磨平端面 ----------
var path = [];
var STEPS = 460;
for (var i = 0; i <= STEPS; i++) {
    var t = i / STEPS;
    var a = (t - 0.5) * Math.PI * 2 * TURNS;
    path.push([Math.cos(a) * RADIUS, (t - 0.5) * 2.05, Math.sin(a) * RADIUS]);
}

// 半径沿路径两端略收一点，端头才不生硬
var coil = L.tube(path, function (t) {
    return TUBE * (0.72 + 0.28 * Math.min(1, Math.min(t, 1 - t) * 9));
}, function (t) {
    // 冷轧钢的蓝灰色，中段稍亮
    var k = 0.66 + 0.34 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    return [0.36 * k, 0.52 * k, 0.78 * k];
}, 26);

scene.lit(coil, { shine: 1.05 });

// 两端用小球把管口封住，否则正对镜头时是一个黑洞
var capColor = function () { return [0.28, 0.36, 0.55]; };
[path[0], path[path.length - 1]].forEach(function (p) {
    scene.lit(L.transform(L.sphere(12, 18, TUBE * 0.72, capColor), [1, 1, 1], p), { shine: 1.05 });
});

// ---------- 中轴：一根细杆，把螺旋的空间关系交代清楚 ----------
var axis = L.tube([[-0, -1.10, 0], [0, 1.10, 0]], function () { return 0.034; },
    function () { return [0.58, 0.62, 0.70]; }, 16);
scene.lit(axis, { shine: 0.75 });

// ---------- 悬停说明 ----------
var picker = window.createWebGLInteraction(scene.gl, {
    el: document.getElementById("content"),
    Shader: Shader,
    Buffer: Buffer
});
picker.add({
    id: "spring",
    label: "螺旋弹簧",
    detail: "6.5 圈 · 冷轧钢管 · 中轴定位",
    data: L.interleave(coil.pos, coil.col),
    stride: 6,
    mode: "triangles"
});

scene.onFrame(function (matrix) {
    picker.setMatrix(matrix.value());
    picker.render();
});

scene.start();
