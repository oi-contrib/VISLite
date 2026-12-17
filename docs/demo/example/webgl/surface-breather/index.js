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
    clear: [0.968, 0.972, 0.990],
    camera: { scale: 0.88, rx: 0.40, speed: 0.0012 }
});

var SIZE = 1.22;      // 水池半径
var THICK = 0.055;    // 板的厚度

// ---------- 呼吸曲面：中心发出一圈涟漪，按距离指数衰减 ----------
var surfaceY = function (x, z) {
    var r = Math.sqrt(x * x + z * z);
    return Math.cos(r * 7.0) * 0.30 * Math.exp(-r * 0.75) + 0.10;
};

// 峰顶偏青白、谷底偏蓝紫
var ramp = function (p) {
    var t = C.clamp((p[1] + 0.10) / 0.50, 0, 1);
    return C.mixColor(C.mixColor([0.16, 0.24, 0.62], [0.12, 0.62, 0.86], t), [0.92, 0.99, 1], t * t * 0.7);
};

var deep = [0.06, 0.10, 0.30];
var rampBottom = function (p) { return C.mixColor(ramp(p), deep, 0.68); };

// 极坐标网格铺成一块圆池：边界是一圈圆，四角不会支棱出来
function disk(offset, colorFn) {
    return L.parametric(64, 150, function (u, v) {
        var r = (0.03 + u * 0.97) * SIZE, th = v * Math.PI * 2;
        var x = Math.cos(th) * r, z = Math.sin(th) * r;
        return [x, surfaceY(x, z) + offset, z];
    }, function (p) { return colorFn(p); });
}

scene.lit(disk(THICK / 2, ramp), { shine: 0.76 });

// 极坐标网格在圆心会退化，用一个很小的顶盖把那个洞补上
var apexY = surfaceY(0, 0);
scene.lit(L.transform(L.sphere(10, 16, 0.055, function () { return ramp([0, apexY, 0]); }), 1, [0, apexY + THICK / 2 - 0.026, 0]), { shine: 0.8 });
scene.lit(disk(-THICK / 2, rampBottom), { shine: 0.16 });

// ---------- 池壁：沿外圈接起上下两片 ----------
var rim = [];
for (var i = 0; i <= 200; i++) {
    var th = i / 200 * Math.PI * 2;
    var x = Math.cos(th) * SIZE, z = Math.sin(th) * SIZE;
    rim.push([x, surfaceY(x, z) - THICK / 2, z]);
}
scene.lit(L.tube(rim, function () { return THICK * 0.58; },
    function (u) { return C.mixColor(rampBottom(rim[Math.round(u * (rim.length - 1))]), deep, 0.2); }, 8),
    { shine: 0.5 });

// ---------- 同心涟漪线：水面的等相位圈 ----------
var ringPos = [], ringCol = [];
for (var k = 0; k < 9; k++) {
    var r0 = 0.14 + k * 0.145;
    if (r0 > SIZE * 0.94) break;
    var pts = [];
    for (var a = 0; a <= 120; a++) {
        var thi = a / 120 * Math.PI * 2;
        var px = Math.cos(thi) * r0, pz = Math.sin(thi) * r0;
        pts.push([px, surfaceY(px, pz) + THICK / 2 + 0.003, pz]);
    }
    G.lineStrip(ringPos, ringCol, pts, [1, 1, 1], 0.26 - k * 0.016);
}
scene.lines(ringPos, ringCol, 1);

// 缓慢俯仰，让曲面一直是“活着”的
var t0 = Date.now();
scene.onFrame(function () {
    scene.camera.rx = 0.40 + Math.sin((Date.now() - t0) / 2600) * 0.05;
});

scene.start();
