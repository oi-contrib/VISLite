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
var TAU = C.TAU;

var R = 0.86;
var WIDTH = 0.74;
var THICK = 0.042;      // 带子的厚度：有了厚度，翻面处才有看得见的棱

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.966, 0.970, 0.982],
    camera: { scale: 1.06, rx: 0.62, oy: -0.06, speed: 0.0022 }
});

// ---------- 莫比乌斯带的中面 ----------
// u 绕一圈、v 是带宽方向，绕半圈翻一个面，所以整条带子只有一个面
function surface(u, v) {
    var a = u * TAU;
    var w = (v - 0.5) * WIDTH;
    return [
        (R + w * Math.cos(a / 2)) * Math.cos(a),
        w * Math.sin(a / 2),
        (R + w * Math.cos(a / 2)) * Math.sin(a)
    ];
}

// 数值法求法线：沿 u、v 各取一个微小步长做叉积
function normalAt(u, v) {
    var e = 1e-3;
    var p = surface(u, v);
    var pu = surface(u + e, v);
    var pv = surface(u, Math.min(1, v + e));
    var du = [pu[0] - p[0], pu[1] - p[1], pu[2] - p[2]];
    var dv = [pv[0] - p[0], pv[1] - p[1], pv[2] - p[2]];
    var n = [
        du[1] * dv[2] - du[2] * dv[1],
        du[2] * dv[0] - du[0] * dv[2],
        du[0] * dv[1] - du[1] * dv[0]
    ];
    var len = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]) || 1;
    return [n[0] / len, n[1] / len, n[2] / len];
}

// 沿环向的青 → 紫渐变，带面翻过来时颜色跟着转
function tint(u, v) {
    var t = 0.5 + 0.5 * Math.sin(u * TAU);
    return mix([0.18, 0.58, 0.95], [0.56, 0.30, 0.88], t * 0.85 + v * 0.15);
}

function sheet(offset, darken) {
    return L.parametric(240, 26, function (u, v) {
        var p = surface(u, v);
        var n = normalAt(u, v);
        return [p[0] + n[0] * offset, p[1] + n[1] * offset, p[2] + n[2] * offset];
    }, function (p, u, v) {
        var c = tint(u, v);
        return darken ? mix(c, [0.10, 0.12, 0.24], darken) : c;
    });
}

// 正面亮、背面暗，两层之间夹出厚度
scene.lit(sheet(THICK / 2, 0), { shine: 1.0 });
scene.lit(sheet(-THICK / 2, 0.55), { shine: 0.35 });

// ---------- 两条边：做成圆截面，看起来才像一条有厚度的实体带 ----------
[0, 1].forEach(function (v) {
    var path = [];
    for (var i = 0; i <= 240; i++) path.push(surface(i / 240, v));
    scene.lit(L.tube(path, function () { return THICK * 0.52; },
        function (u) { return tint(u, v); }, 8), { shine: 0.9 });
});

// ---------- 中心线：把「只有一个面」这件事点出来 ----------
var lp = [], lc = [];
for (var i = 0; i <= 240; i++) {
    var p = surface(i / 240, 0.5);
    var n = normalAt(i / 240, 0.5);
    lp.push(p[0] + n[0] * (THICK / 2 + 0.002), p[1] + n[1] * (THICK / 2 + 0.002), p[2] + n[2] * (THICK / 2 + 0.002));
    lc.push(0.99, 0.99, 1.0, 0.45);
}
scene.lines(lp, lc, 1.4);

scene.start();
