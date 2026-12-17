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
var G = window.WGGeometry;

var SERIES = [
    { name: "华东", color: [0.20, 0.40, 0.94], z: -0.62, phase: 0.0 },
    { name: "华南", color: [0.16, 0.72, 0.52], z: 0.0, phase: 1.1 },
    { name: "华北", color: [0.98, 0.60, 0.16], z: 0.62, phase: 2.2 }
];

var NODE = 26;
var X0 = -1.35, X1 = 1.35, BASE = -0.62;

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.972, 0.976, 0.988],
    camera: { scale: 0.94, rx: 0.45, oy: -0.04, speed: 0.0016 }
});

// ---------- 数据点：缓慢起伏的三条趋势 ----------
SERIES.forEach(function (item) {
    item.points = [];
    for (var i = 0; i < NODE; i++) {
        var t = i / (NODE - 1);
        // 以原点为纵向中心起伏，画面里曲线才不会整条压在下方
        var y = Math.sin(i * 0.52 + item.phase) * 0.30
            + 0.12 * Math.cos(i * 0.9);
        item.points.push([X0 + (X1 - X0) * t, y, item.z]);
    }
});

// ---------- 曲线：Catmull-Rom 加密成平滑路径，再拉成有粗细的圆管 ----------
function smooth(points, per) {
    var out = [];
    var at = function (i) { return points[Math.max(0, Math.min(points.length - 1, i))]; };

    for (var i = 0; i < points.length - 1; i++) {
        var p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
        for (var s = 0; s < per; s++) {
            var t = s / per, t2 = t * t, t3 = t2 * t;
            var f = function (k) {
                return 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t
                    + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
                    + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
            };
            out.push([f(0), f(1), f(2)]);
        }
    }
    out.push(points[points.length - 1]);
    return out;
}

var tubes = [], nodes = [];

SERIES.forEach(function (item) {
    var path = smooth(item.points, 10);

    tubes.push(L.tube(path, function () { return 0.032; },
        function (t) {
            var k = 0.86 + 0.14 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
            return [item.color[0] * k, item.color[1] * k, item.color[2] * k];
        }, 16));

    // 数据点：小球 + 稍微提亮，看起来像串起来的珠子
    item.points.forEach(function (p) {
        nodes.push(L.transform(
            L.sphere(10, 14, 0.055, function () {
                return [Math.min(1, item.color[0] + 0.22), Math.min(1, item.color[1] + 0.22), Math.min(1, item.color[2] + 0.22)];
            }),
            [1, 1, 1], p
        ));
    });
});

scene.lit(L.merge(tubes), { shine: 0.85 });
scene.lit(L.merge(nodes), { shine: 1.1 });

// ---------- 底面：网格 + 三条竖向基准线，撑住三维空间感 ----------
var gp = [], gc = [];
var gridColor = [0.60, 0.68, 0.84];
var FY = -0.78;

for (var zz = -0.9; zz <= 0.91; zz += 0.36) {
    G.lineStrip(gp, gc, [[-1.5, FY, zz], [1.5, FY, zz]], gridColor, 0.34);
}
for (var xx = -1.5; xx <= 1.51; xx += 0.3) {
    G.lineStrip(gp, gc, [[xx, FY, -0.9], [xx, FY, 0.9]], gridColor, 0.34);
}
scene.lines(gp, gc, 0.9);

// 每条曲线到地面的投影，提示"高度"这一维
var tp = [], tc = [];
SERIES.forEach(function (item) {
    var drop = item.points.map(function (p) { return [p[0], FY, p[2]]; });
    G.lineStrip(tp, tc, drop, item.color, 0.34);
});
scene.lines(tp, tc, 0.8);

// ---------- 悬停说明 ----------
var picker = window.createWebGLInteraction(scene.gl, {
    el: document.getElementById("content"),
    Shader: Shader,
    Buffer: Buffer
});
SERIES.forEach(function (item, i) {
    picker.add({
        id: "line3d-" + item.name,
        label: item.name,
        detail: "26 个数据点 · 单位：万元",
        data: L.interleave(tubes[i].pos, tubes[i].col),
        stride: 6,
        mode: "triangles"
    });
});

scene.onFrame(function (matrix) {
    picker.setMatrix(matrix.value());
    picker.render();
});

scene.start();
