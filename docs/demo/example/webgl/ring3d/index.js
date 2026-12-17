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

// ---------- 场景：30° 左右俯视，既看到顶面也看到外侧壁厚度 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.972, 0.976, 0.988],
    camera: { scale: 0.76, rx: 0.44, oy: 0.16, speed: 0.0016 }
});

var DATA = [
    { value: 1048, name: "Search Engine", color: [0.26, 0.44, 0.92] },
    { value: 735, name: "Direct", color: [0.36, 0.72, 0.52] },
    { value: 580, name: "Email", color: [0.98, 0.70, 0.24] },
    { value: 484, name: "Union Ads", color: [0.93, 0.36, 0.38] },
    { value: 300, name: "Video Ads", color: [0.40, 0.66, 0.90] }
];

var INNER = 0.80, OUTER = 1.62, HALF_H = 0.24, GAP = 0.012;

var total = 0;
DATA.forEach(function (d) { total += d.value; });

// ---------- 环体：每块扇区独立几何，顶面亮、侧壁暗一档 ----------
var sectors = [];
var begin = -Math.PI / 2;
var merged = [];

DATA.forEach(function (d, index) {
    var span = d.value / total * TAU;
    var a0 = begin + GAP, a1 = begin + span - GAP;

    var geo = L.sector(INNER, OUTER, HALF_H, a0, a1,
        mix(d.color, [1, 1, 1], 0.16),                       // 顶面提亮
        mix(d.color, [0, 0, 0], 0.18),                       // 侧壁压暗，厚度一眼看得出
        Math.max(6, Math.round(span * 18)));

    merged.push(geo);
    sectors.push({
        name: d.name,
        value: d.value,
        percent: (d.value / total * 100).toFixed(1),
        geo: geo
    });
    begin += span;
});

scene.lit(L.merge(merged), { shine: 0.62 });

// ---------- 基面：一圈淡淡的投影环，帮助判断空间位置 ----------
scene.lit(L.disc(OUTER * 1.16, 72, [0.88, 0.90, 0.94], -HALF_H - 0.02), { shine: 0 });

// ---------- 悬停说明 ----------
var picker = window.createWebGLInteraction(scene.gl, {
    el: document.getElementById("content"),
    Shader: Shader,
    Buffer: Buffer
});
sectors.forEach(function (s, index) {
    picker.add({
        id: "ring3d-" + index,
        label: s.name,
        detail: s.value + " · 占比 " + s.percent + "%",
        data: L.interleave(s.geo.pos, s.geo.col),
        stride: 6,
        mode: "triangles"
    });
});

scene.onFrame(function (matrix) {
    picker.setMatrix(matrix.value());
    picker.render();
});

scene.start();

