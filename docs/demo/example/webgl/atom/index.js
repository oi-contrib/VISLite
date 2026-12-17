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
var C = window.WGColor;
var mix = C.mixColor;
var TAU = C.TAU;

// ---------- 场景 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.020, 0.030, 0.062],
    camera: { scale: 0.98, rx: 0.30, speed: 0.0016, oy: 0.0 }
});

// ---------- 三条不在同一平面的电子轨道 ----------
// 轨道用「法线 + 平面内基向量」定义：法线朝哪儿，这个椭圆就立成哪个角度。
// 三条法线都留了足够的 z 分量，任何一条都不会被看成一条线（侧对镜头就成了细线）。
var ORBITS = [
    { a: 1.12, b: 1.00, n: [0.16, 0.36, 0.92], color: [0.26, 0.52, 0.98], phase: 0.0 },
    { a: 1.05, b: 0.96, n: [0.60, 0.44, 0.67], color: [0.16, 0.74, 0.62], phase: 2.1 },
    { a: 1.08, b: 0.94, n: [-0.56, 0.62, 0.55], color: [0.97, 0.60, 0.18], phase: 4.2 }
];

function normalize(v) {
    var len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
}

function cross(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

// 给每条轨道算一组平面内的正交基：u 沿长轴，v 沿短轴
ORBITS.forEach(function (o) {
    var n = normalize(o.n);
    var helper = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    o.u = normalize(cross(n, helper));
    o.v = cross(n, o.u);
});

function orbitPoint(orbit, t) {
    var c = Math.cos(t) * orbit.a;
    var s = Math.sin(t) * orbit.b;
    return [
        orbit.u[0] * c + orbit.v[0] * s,
        orbit.u[1] * c + orbit.v[1] * s,
        orbit.u[2] * c + orbit.v[2] * s
    ];
}

var orbitGeo = [];
ORBITS.forEach(function (o) {
    var path = [];
    for (var i = 0; i <= 200; i++) path.push(orbitPoint(o, i / 200 * TAU));
    orbitGeo.push(L.tube(path, function () { return 0.0125; }, function () { return o.color; }, 8));
});
scene.lit(L.merge(orbitGeo), { alpha: 0.92, shine: 0.6 });

// ---------- 原子核：26 个核子堆成一小团，质子暖橙、中子冷灰蓝 ----------
var nucleus = [];
var NUCLEON_R = 0.086;
for (var i = 0; i < 26; i++) {
    // 斐波那契球面 + 半径按 u^(1/3) 收缩，外密内疏，像一坨实心核
    var u = (i + 0.5) / 26;
    var lat = Math.acos(1 - 2 * u);
    var lon = i * 2.399963;
    var r = 0.215 * Math.cbrt(u);
    var p = [
        Math.sin(lat) * Math.cos(lon) * r,
        Math.cos(lat) * r,
        Math.sin(lat) * Math.sin(lon) * r
    ];
    var isProton = i % 2 === 0;
    var color = isProton
        ? mix([0.99, 0.55, 0.32], [0.93, 0.33, 0.27], Math.random() * 0.6)
        : mix([0.66, 0.74, 0.90], [0.46, 0.54, 0.74], Math.random() * 0.6);
    nucleus.push(L.transform(L.sphere(10, 14, NUCLEON_R, function () { return color; }), 1, p));
}
scene.lit(L.merge(nucleus), { shine: 0.85 });

// ---------- 电子：沿轨道匀速绕行，身后是一条渐细的彗尾 ----------
var t0 = Date.now();
var TRAIL_STEPS = 16;
var TRAIL_SPAN = 0.36;   // 尾巴覆盖的弧度

ORBITS.forEach(function (o) {
    var color = mix(o.color, [1, 1, 1], 0.45);
    var tail = mix(o.color, [0.02, 0.04, 0.08], 0.75);
    scene.lit(function () {
        var t = (Date.now() - t0) / 2200 + o.phase;
        var path = [];
        for (var k = 0; k <= TRAIL_STEPS; k++) {
            path.push(orbitPoint(o, t - TRAIL_SPAN * (1 - k / TRAIL_STEPS)));
        }
        // 从头到尾半径收细、颜色变暗，连起来就是一道彗尾
        var trail = L.tube(path,
            function (u) { return 0.005 + 0.036 * u * u; },
            function (u) { return mix(tail, color, u * u); }, 10);
        var head = L.transform(L.sphere(10, 14, 0.048, function () { return color; }), 1, path[path.length - 1]);
        return L.merge([trail, head]);
    }, { dyn: true, shine: 0.9 });
});

scene.start();
