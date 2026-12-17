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

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.045, 0.055, 0.10],
    camera: { scale: 0.90, rx: 0.14, speed: 0 },
    angle: 0
});

// ---------- 隧道：一串沿 z 轴后退的圆环，半径恒定、间距恒定，靠透视吃到深处 ----------
var RINGS = 22, RADIUS = 0.98, GAP = 0.34;

var rings = [];

for (var i = 0; i < RINGS; i++) {
    var t = i / (RINGS - 1);
    var z = -i * GAP;
    // 每深一层微微转一点，隧道就有了螺旋的味道
    var turn = i * 0.055;
    var color = mix([0.34, 0.92, 1.0], [0.30, 0.42, 0.95], t);

    var path = [];
    for (var s = 0; s <= 72; s++) {
        var a = s / 72 * TAU + turn;
        path.push([Math.cos(a) * RADIUS, Math.sin(a) * RADIUS, z]);
    }

    rings.push(L.tube(path, function () { return 0.026 - t * 0.008; },
        function (u) {
            var k = 0.72 + 0.28 * Math.cos(u * TAU * 2);
            return [color[0] * k, color[1] * k, color[2] * k];
        }, 12));
}

scene.lit(L.merge(rings), { shine: 0.9 });

// ---------- 纵向龙骨：把一圈圈环连成一条真的隧道，而不是一排套在一起的圈 ----------
var RIBS = 28;
var ribs = [];
for (var r = 0; r < RIBS; r++) {
    var ang = r / RIBS * TAU + 0.028;
    var rib = [];
    for (var q = 0; q <= 40; q++) {
        var qt = q / 40;
        var rr = RADIUS * (1 - 0.006 * Math.sin(Math.PI * qt));   // 中段微微内收，像被压出弧度的隧道壁
        rib.push([Math.cos(ang) * rr, Math.sin(ang) * rr, -qt * (RINGS - 1) * GAP]);
    }
    ribs.push(L.tube(rib, function () { return 0.0075; }, function (t) {
        return mix([0.10, 0.26, 0.46], [0.06, 0.12, 0.32], t);     // 近处亮、深处收进黑里
    }, 6));
}
scene.lit(L.merge(ribs), { shine: 0.55 });

// ---------- 中轴小珠：把"往里推进"的方向指出来 ----------
var beads = [];
for (var b = 1; b < RINGS; b++) {
    var bt = b / (RINGS - 1);
    beads.push(L.transform(L.sphere(8, 12, 0.035, function () {
        return mix([0.90, 1.0, 1.0], [0.35, 0.50, 1.0], bt);
    }), [1, 1, 1], [0, 0, -b * GAP]));
}
scene.lit(L.merge(beads), { shine: 1.2 });

scene.start();
