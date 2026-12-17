import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import geometry from "vislite/geometry";
import orbitControl from "vislite/orbit";

// 渲染器（tools/webgl 下的公共工具）通过 window 拿这四个构造器，避免在 classic script 里重复 import
window.getWebGLContext = getWebGLContext;
window.Shader = Shader;
window.Buffer = Buffer;
window.Matrix4 = Matrix4;
window.VLOrbit = orbitControl;
window.VLCamera = OrbitCamera;
window.VLGeometry = geometry;

var L = window.WGLit;
var G = window.WGGeometry;
var C = window.WGColor;
var TAU = C.TAU;
var mix = C.mixColor;

// ---------- 场景：略俯视，看得到环线定位 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.976, 0.978, 0.988],
    camera: { scale: 1.04, rx: 0.42, oy: 0.06, speed: 0.0016 }
});

// ---------- 4 环 × 6 槽 = 24 根圆柱，环间错开一点角度 ----------
// 用圆柱而不是方块：方块默认轴对齐，绕一圈摆下来朝向全一样，看着像一堆斜插的板子
var BAR_LO = [0.60, 0.80, 0.97], BAR_HI = [0.10, 0.26, 0.62];
var columns = [];

for (var a = 0; a < 24; a++) {
    var ring = a % 4, slot = Math.floor(a / 4);
    var ang = slot / 6 * TAU + ring * 0.2;
    var rad = 0.26 + ring * 0.19;
    // 高度沿圆周平滑起伏：同环的柱子连成一道波，比随机高矮干净得多
    var h = 0.16 + 0.50 * (0.5 + 0.5 * Math.sin(ang * 1.6 + ring * 0.7));
    var color = mix(BAR_LO, BAR_HI, h / 0.8);
    var x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;

    columns.push(L.tube(
        [[x, 0, z], [x, h, z]],
        function () { return 0.060; },
        function (t) { return mix(color, mix(color, [1, 1, 1], 0.30), t * t); },
        16
    ));
    // 柱顶收一个圆头，圆柱才不会看出空腔
    columns.push(L.transform(
        L.sphere(10, 14, 0.060, function () { return mix(color, [1, 1, 1], 0.16); }),
        1, [x, h, z]
    ));
}
scene.lit(L.merge(columns), { shine: 0.55 });

// ---------- 基面：底盘 + 对齐柱心的同心环 + 六条放射线 ----------
scene.lit(L.disc(0.98, 80, [0.955, 0.965, 0.985], -0.006), { shine: 0 });

var lp = [], lc = [];
for (var gr = 0; gr < 4; gr++) {
    var ringPts = [];
    var rr = 0.26 + gr * 0.19;
    for (var ga = 0; ga <= 96; ga++) {
        var aa = ga / 96 * TAU;
        ringPts.push([Math.cos(aa) * rr, 0.004, Math.sin(aa) * rr]);
    }
    G.lineStrip(lp, lc, ringPts, [0.52, 0.62, 0.82], 0.75);
}
for (var sp = 0; sp < 6; sp++) {
    var ray = sp / 6 * TAU;
    G.lineStrip(lp, lc, [
        [Math.cos(ray) * 0.12, 0.004, Math.sin(ray) * 0.12],
        [Math.cos(ray) * 0.92, 0.004, Math.sin(ray) * 0.92]
    ], [0.58, 0.68, 0.86], 0.6);
}
scene.lines(lp, lc, 1.1);

scene.start();




