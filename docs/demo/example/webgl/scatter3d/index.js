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
var C = window.WGColor;
var mix = C.mixColor;

// ---------- 固定随机种子，保证每次打开形态一致 ----------
var seed = 20261127;
var random = function () {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
};
var gaussian = function () {
    var u = Math.max(random(), 0.0001), v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

var GROUPS = [
    { center: [-0.72, -0.46, -0.52], color: [0.22, 0.42, 0.96], count: 420, name: "蓝色簇" },
    { center: [0.72, -0.18, 0.56], color: [0.18, 0.72, 0.54], count: 420, name: "绿色簇" },
    { center: [0.0, 0.86, 0.0], color: [0.96, 0.60, 0.18], count: 420, name: "橙色簇" }
];

// ---------- 场景：略俯视，坐标盒完整入画 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.028, 0.042, 0.080],
    camera: { scale: 0.62, rx: -0.34, speed: 0.002 }
});

var EDGE = 1.18;

// ---------- 坐标盒：十二条棱线，只留骨架，画面才干净 ----------
var ep = [], ec = [];

[-EDGE, EDGE].forEach(function (a) {
    [-EDGE, EDGE].forEach(function (b) {
        G.lineStrip(ep, ec, [[-EDGE, a, b], [EDGE, a, b]], [0.38, 0.50, 0.86], 1);
        G.lineStrip(ep, ec, [[a, -EDGE, b], [a, EDGE, b]], [0.38, 0.50, 0.86], 1);
        G.lineStrip(ep, ec, [[a, b, -EDGE], [a, b, EDGE]], [0.38, 0.50, 0.86], 1);
    });
});
scene.lines(ep, ec, 1);

// ---------- 三簇点云：先铺一层柔光晕，再叠实心点，密集处才会有"发光"感 ----------
var picker = window.createWebGLInteraction(scene.gl, {
    el: document.getElementById("content"),
    Shader: Shader,
    Buffer: Buffer
});

GROUPS.forEach(function (group, index) {
    var flat = [], haloCol = [], coreCol = [];

    for (var i = 0; i < group.count; i++) {
        var x = group.center[0] + gaussian() * 0.28;
        var y = group.center[1] + gaussian() * 0.26;
        var z = group.center[2] + gaussian() * 0.28;

        flat.push(x, y, z);
        haloCol.push(group.color[0], group.color[1], group.color[2], 0.22);
        coreCol.push(group.color[0], group.color[1], group.color[2], 1);
    }

    // 光晕层 → 实心层，密集处叠出"发光"感
    scene.points(flat, haloCol, 0.55, 15, 3);
    scene.points(flat, coreCol, 1, 5.5, 4);

    picker.add({
        id: "scatter3d-" + index,
        label: group.name,
        detail: group.count + " 个点 · 正态分布",
        data: flat,
        stride: 3,
        mode: "points",
        instance: true,
        pointSize: 7,
        hitRadius: 8
    });
});

scene.onFrame(function (matrix) {
    picker.setMatrix(matrix.value());
    picker.render();
});

scene.start();
