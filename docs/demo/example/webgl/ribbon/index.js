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

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.974, 0.977, 0.990],
    camera: { scale: 0.66, rx: 0.40, speed: 0.0018, oy: 0.02 }
});

var WIDTH = 0.90;
var TILT = -0.55;
var THICK = 0.026;      // 丝带不是一张纸：给它一点料子自身的厚度

function spine(u) {
    var x = (u - 0.5) * 2.6;
    return [x, 0.62 * Math.sin(x * 1.25 + 0.3), 0.52 * Math.sin(x * 0.95 + 0.9)];
}

// 宽度方向沿竖直方向固定，靠 z 方向起伏产生纵深；
// 法向不会在拐点处翻转，整片是连续曲面
function across(u, half) {
    var p = spine(u);

    // 两端把宽度收细，丝带是"断"的
    var taper = Math.min(1, Math.min(u, 1 - u) / 0.18);
    half *= 0.03 + 0.97 * taper * taper;

    // 布边外翻：两个频率叠起来，褶皱才不呆板
    var bend = Math.sin(u * Math.PI) * 0.30 + Math.sin(u * Math.PI * 3.4) * 0.09;

    var X = p[0];
    var Y = p[1] + half * WIDTH;
    var Z = p[2] + half * half * 4 * WIDTH * bend;

    // 整片向后仰：竖直面完全对镜头时法线没有向上分量，顶光照不到，整片会发黑
    var ct = Math.cos(TILT), st = Math.sin(TILT);
    return [X, Y * ct - Z * st, Y * st + Z * ct];
}

// 数值法线：让两个面各偏移半个厚度，丝料的厚度和边缘的高光才立得住
function normalAt(u, v) {
    var e = 1e-3;
    var p = across(u, v);
    var pu = across(Math.min(1, u + e), v);
    var pv = across(u, v + e);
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

// 顺纹路的靛蓝 → 青绿渐变，边缘压暗一点，像真丝的光泽走向
function silkColor(u, v) {
    var k = 0.74 + 0.26 * Math.cos((v - 0.5) * Math.PI);
    var base = mix([0.20, 0.34, 0.86], [0.16, 0.72, 0.62], u);
    return [base[0] * k, base[1] * k, base[2] * k];
}

function sheet(offset, darken) {
    return L.parametric(210, 20, function (u, v) {
        var p = across(u, v);
        var n = normalAt(u, v);
        return [p[0] + n[0] * offset, p[1] + n[1] * offset, p[2] + n[2] * offset];
    }, function (p, u, v) {
        var c = silkColor(u, v);
        return darken ? mix(c, [0.10, 0.16, 0.34], darken) : c;
    });
}

scene.lit(sheet(THICK / 2, 0), { shine: 0.62 });
scene.lit(sheet(-THICK / 2, 0.55), { shine: 0.25 });

// ---------- 两条布边：圆截面收口，边缘有一道细高光 ----------
[0, 1].forEach(function (v) {
    var path = [];
    for (var i = 0; i <= 210; i++) path.push(across(i / 210, v));
    scene.lit(L.tube(path, function (t) {
        // 两头也跟着收细，管口才不会露出一对小圆片
        var taper = Math.min(1, Math.min(t, 1 - t) / 0.16);
        return THICK * (0.35 + 0.65 * taper);
    }, function (t) { return mix(silkColor(t, v), [0.92, 0.96, 1], 0.35); }, 8), { shine: 0.9 });
});

scene.start();
