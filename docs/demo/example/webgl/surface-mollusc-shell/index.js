import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import geometry from "vislite/geometry";
import orbitControl from "vislite/orbit";

// 渲染器（tools/webgl 下的公共工具）通过 window 拿这四个构造器，避免在 classic script 里重复 import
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
    clear: [0.985, 0.980, 0.972],
    camera: { scale: 1.42, rx: 0.52, oy: -0.34, speed: 0.0009 }
});

// ---------- 鹦鹉螺：对数螺线当轴，圆形截面边绕边放大 ----------
// 参数满足「一圈的半径增量 = 截面直径」→ 相邻螺层正好相切，中间留一道螺沟。
// 2*TUBE0 = R0*(每圈放大倍率 - 1)，所以 GROW = TURNS * ln(1 + 2*TUBE0/R0)。
var TURNS = 4.2;          // 4 圈多一点
var R0 = 0.160;           // 起点螺旋半径
var TUBE0 = 0.035;        // 起点截面半径
var GROW = TURNS * Math.log(1 + 2 * TUBE0 / R0);
var RIBS = 26;            // 周向细肋（顺螺层的生长纹）
var STRIPES = 34;         // 沿螺层的深色斑纹
var DRIFT = 1.45;          // 轴向抬升：螺层一圈圈往上叠，长成螺塔而不是平盘

function center(u) {
    var a = u * TAU * TURNS;
    var R = R0 * Math.exp(GROW * u);
    return { a: a, R: R, p: [Math.cos(a) * R, Math.sin(a) * R] };
}

// 螺尖收成尖；壳口往里收一段再暗下去，看上去是个有深度的口，而不是被剪断的管口
function tubeR(u) {
    var tip = 0.05 + 0.95 * Math.min(1, u / 0.07);
    var lip = 1 + 0.05 * Math.pow(Math.max(0, u - 0.94) / 0.06, 2);   // 口沿外翻磨厚
    var mouth = 1 - 0.62 * Math.pow(Math.max(0, u - 0.965) / 0.035, 1.1);
    return TUBE0 * Math.exp(GROW * u) * tip * lip * mouth;
}

function shell(u, v) {
    var c = center(u);
    var th = v * TAU;
    var r = tubeR(u);
    r *= 1 + 0.028 * Math.cos(RIBS * th);        // 生长纹：截面半径轻微起伏
    var rr = r * Math.cos(th);
    var zz = r * Math.sin(th);
    // 螺旋面放在 xoz 上、轴向朝 y；同时沿轴向上抬，螺层叠成一座螺塔
    var up = -DRIFT * (c.R - R0);
    return [
        c.p[0] + Math.cos(c.a) * rr,
        up + zz,
        c.p[1] + Math.sin(c.a) * rr
    ];
}

var CREAM = [0.95, 0.90, 0.79];
var STRIPE = [0.50, 0.28, 0.16];
var CREASE = [0.30, 0.19, 0.14];

function shellColor(p, u, v) {
    // 底色：螺尖偏深，越往壳口越浅
    var base = mix([0.80, 0.64, 0.45], CREAM, Math.pow(u, 0.45));
    // 斑纹：沿螺层周期性出现，pow 把余弦收成一条条
    var s = Math.pow(0.5 + 0.5 * Math.cos(u * STRIPES * TAU), 6.0);
    base = mix(base, STRIPE, s * 0.68);
    // 螺沟：两螺层相切处（截面内侧）压暗
    var inward = Math.max(0, -Math.cos(v * TAU));
    base = mix(base, CREASE, Math.pow(inward, 2.2) * 0.60);
    // 壳口口沿磨亮，再往里一层迅速暗下去，做出壳腔的深度
    var lip = Math.pow(Math.max(0, u - 0.88) / 0.12, 2);
    var cave = Math.pow(Math.max(0, u - 0.958) / 0.042, 1.0);
    return mix(mix(base, [1.0, 0.97, 0.91], lip * 0.35), [0.09, 0.06, 0.05], cave * 0.86);
}

scene.lit(L.parametric(420, 46, shell, shellColor), { shine: 0.32 });

scene.start();
