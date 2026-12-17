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
var mix = C.mixColor;

// ---------- 场景：深色底，靠透明度叠出层次 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.04, 0.06, 0.10],
    camera: { scale: 0.98, rx: 0.58, speed: 0.0014, oy: 0.02 }
});

// ---------- 13 × 13 玻璃柱阵，低洼处直接不画 ----------
var N = 13;
var cells = [];

for (var gi = 0; gi < N; gi++) {
    for (var gj = 0; gj < N; gj++) {
        var gu = (gi / (N - 1) - 0.5) * 2.0;
        var gv = (gj / (N - 1) - 0.5) * 2.0;
        var h = 0.10 + (Math.sin(gu * 2.2) * Math.cos(gv * 2.4) + 1) / 2 * 0.85;
        if (h < 0.12) continue;

        var c = mix([0.30, 0.62, 0.98], [0.55, 0.94, 0.86], h / 0.95);
        cells.push(L.box(gu * 0.78, gv * 0.78, 0.105, 0.105, h, c, mix(c, [1, 1, 1], 0.30)));
    }
}

// 合成一块整体几何再半透明绘制：避免一堆半透明小块互相打架出现的"闪烁"
scene.lit(L.merge(cells), { shine: 0.85, alpha: 0.46, transparent: true });

// ---------- 地面网格：透过玻璃柱仍能看见，帮助判断高度 ----------
var gp = [], gc = [];
for (var gn = 0; gn <= 8; gn++) {
    var gpos = -0.92 + gn * 0.23;
    G.lineStrip(gp, gc, [[gpos, 0, -0.92], [gpos, 0, 0.92]], [0.30, 0.54, 0.84], 0.55);
    G.lineStrip(gp, gc, [[-0.92, 0, gpos], [0.92, 0, gpos]], [0.30, 0.54, 0.84], 0.55);
}
scene.lines(gp, gc, 0.8);

scene.start();
