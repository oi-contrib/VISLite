import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import geometry from "vislite/geometry";
import orbitControl from "vislite/orbit";

// 公共工具（tools/webgl）通过 window 拿这些能力，避免在 classic script 里重复 import：
// Matrix4 / Shader / Buffer 是绘图基础，轨道手势（orbit）与屏幕拾取（pick）直接用 vislite 子模块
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

// ---------- 场景 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.968, 0.973, 0.988],
    camera: { scale: 0.74, rx: 0.32, speed: 0.0016 }
});

var SIZE = 1.30;
var THICK = 0.070;      // 水面做成一块有厚度的实体板，边界才立得住

// ---------- 波浪曲面：两个方向的正弦叠乘 ----------
var waveY = function (x, z) {
    return Math.sin(x * 3.1) * Math.cos(z * 3.0) * 0.40 + Math.sin(x * 1.2 + z * 0.8) * 0.10 + 0.12;
};

var topAt = function (x, z) { return [x, waveY(x, z) + THICK / 2, z]; };
var botAt = function (x, z) { return [x, waveY(x, z) - THICK / 2, z]; };

// 浪尖偏白、谷底偏深蓝，带一点青色过渡
var ramp = function (p) {
    var t = C.clamp((p[1] + 0.20) / 0.86, 0, 1);
    return C.mixColor(C.mixColor([0.10, 0.28, 0.72], [0.13, 0.66, 0.88], t), [0.94, 0.98, 1], t * t * 0.55);
};

var deep = [0.05, 0.13, 0.34];
var rampBottom = function (p) { return C.mixColor(ramp(p), deep, 0.66); };

scene.lit(L.surface(96, SIZE, topAt, ramp), { shine: 0.70 });
scene.lit(L.surface(96, SIZE, botAt, rampBottom), { shine: 0.16 });

// ---------- 四条侧壁：把上下两片接起来，边缘做圆 ----------
function edge(fixed, alongX) {
    var pts = [], N = 120;
    for (var i = 0; i <= N; i++) {
        var t = i / N * 2 * SIZE - SIZE;
        var p = alongX ? topAt(t, fixed) : topAt(fixed, t);
        pts.push([p[0], p[1] - THICK / 2, p[2]]);
    }
    return pts;
}

[[-SIZE, true], [SIZE, true], [-SIZE, false], [SIZE, false]].forEach(function (e) {
    var path = edge(e[0], e[1]);
    scene.lit(L.tube(path, function () { return THICK * 0.55; },
        function (t) { return C.mixColor(rampBottom(path[Math.round(t * (path.length - 1))]), deep, 0.25); }, 8),
        { shine: 0.55 });
});

// ---------- 细网格线：叠在上表面，强调波面的结构 ----------
var gridPos = [], gridCol = [];
for (var i = 0; i <= 14; i++) {
    var line = [];
    var t = i / 14 * 2 * SIZE - SIZE;
    for (var j = 0; j <= 60; j++) {
        var s = j / 60 * 2 * SIZE - SIZE;
        line.push(topAt(t, s));
    }
    G.lineStrip(gridPos, gridCol, line, [1, 1, 1], 0.14);
}
for (var m = 0; m <= 14; m++) {
    var line2 = [];
    var u = m / 14 * 2 * SIZE - SIZE;
    for (var n = 0; n <= 60; n++) {
        var v = n / 60 * 2 * SIZE - SIZE;
        line2.push(topAt(v, u));
    }
    G.lineStrip(gridPos, gridCol, line2, [1, 1, 1], 0.11);
}
scene.lines(gridPos, gridCol, 1);

scene.start();
