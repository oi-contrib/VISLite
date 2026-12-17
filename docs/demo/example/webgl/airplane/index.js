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

// ---------- 场景：3/4 侧后上视角，缓慢摆荡保持巡航姿态 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.09, 0.20, 0.36],
    camera: { scale: 0.86, rx: 0.32, oy: -0.02, speed: 0.0016 },
    angle: -0.95,
    yaw: function (angle) { return -0.95 + Math.sin(angle * 9.0) * 0.12; }
});

var BODY = [0.975, 0.98, 0.99];          // 机身白
var BELLY = [0.10, 0.20, 0.42];          // 深蓝腹
var BELT = [0.86, 0.24, 0.22];           // 红色腰线
var GLASS = [0.05, 0.08, 0.14];          // 舷窗（贴在机身上的灯点用）
var WINGC = [0.90, 0.925, 0.965];
var METAL = [0.62, 0.66, 0.74];
var TAILC = [1.0, 0.42, 0.34];

// ---------- 机身：沿 x 轴放样，一环环半径渐变 ----------
var body = L.tube([
    [-1.74, 0, 0], [-1.60, 0, 0], [-1.38, 0, 0], [-0.96, 0, 0],
    [-0.25, 0, 0], [0.49, 0, 0], [1.06, 0, 0], [1.38, 0, 0],
    [1.55, 0, 0], [1.63, 0, 0]
], function (t) {
    // 机头做圆一点：航空器的鼻子是圆的，收成尖锥会像飞镖
    var rs = [0.020, 0.042, 0.066, 0.090, 0.104, 0.104, 0.094, 0.074, 0.056, 0.048];
    var k = t * (rs.length - 1);
    var i0 = Math.min(rs.length - 2, Math.floor(k));
    return C.lerp(rs[i0], rs[i0 + 1], k - i0);
}, function (t, ang, n) {
    if (n[1] < -0.62) return BELLY;                     // 腹部深蓝
    if (n[1] < -0.50) return BELT;                      // 腰线红
    if (n[1] > 0.72) return mix(BODY, [1, 1, 1], 0.6);   // 机背高光面
    return BODY;
}, 26);

// ---------- 机翼 / 平尾：一串截面 loft 成有后掠、带上反角的薄板 ----------
function wing(sign, span, rootChord, tipChord, sweep, yRoot, thick, dihedral) {
    var sections = [];
    for (var i = 0; i <= 8; i++) {
        var t = i / 8;
        var chord = rootChord + (tipChord - rootChord) * t;
        // 前缘不是直线：中间略往前凸一点，翼型才不像尺子画出来的
        var le = 0.34 - sweep * t - 0.05 * Math.sin(Math.PI * t);
        sections.push({
            a: [le, yRoot + t * dihedral, sign * (0.02 + span * t)],
            b: [le - chord, yRoot + t * dihedral, sign * (0.02 + span * t)],
            t: thick * (1 - 0.45 * t)
        });
    }
    return L.slab(sections, function (k) { return mix(WINGC, [0.99, 0.995, 1.0], k); });
}

// 翼梢小翼：现代客机的标志，一小片往上折的板
function winglet(sign) {
    var z = sign * 1.475;
    return L.slab([
        { a: [-0.32, 0.145, z], b: [-0.47, 0.145, z], t: 0.052 },
        { a: [-0.35, 0.235, z - sign * 0.006], b: [-0.46, 0.235, z - sign * 0.006], t: 0.042 },
        { a: [-0.38, 0.305, z - sign * 0.010], b: [-0.45, 0.305, z - sign * 0.010], t: 0.030 }
    ], function (k) { return mix(WINGC, [1.0, 0.55, 0.45], k * 0.55); }, "z");
}

var wings = [
    wing(1, 1.46, 0.66, 0.14, 0.92, -0.02, 0.105, 0.24),
    wing(-1, 1.46, 0.66, 0.14, 0.92, -0.02, 0.105, 0.24),
    wing(1, 0.36, 0.26, 0.09, 0.26, 0.015, 0.028, 0.06),
    wing(-1, 0.36, 0.26, 0.09, 0.26, 0.015, 0.028, 0.06),
    winglet(1),
    winglet(-1)
];

// ---------- 垂尾：竖直薄板（厚度朝 z） ----------
var fin = L.slab([
    { a: [0.52, 0.03, 0], b: [1.02, 0.03, 0], t: 0.12 },
    { a: [0.64, 0.20, 0], b: [0.99, 0.20, 0], t: 0.095 },
    { a: [0.78, 0.36, 0], b: [0.96, 0.36, 0], t: 0.062 }
], function (k) { return mix(TAILC, [1.0, 0.62, 0.42], k * 0.7); }, "z");

// ---------- 两台发动机吊舱 + 挂架 ----------
function engine(sign) {
    var path = [];
    for (var e = 0; e <= 5; e++) path.push([0.30 - e * 0.115, -0.045, sign * 0.52]);

    var nac = L.tube(path, function (t) {
        return 0.082 * (1 - 0.26 * Math.abs(t - 0.6));
    }, function (t) {
        if (t < 0.12) return [0.16, 0.19, 0.25];        // 进气口
        if (t > 0.86) return [0.30, 0.34, 0.42];        // 尾喷口
        return METAL;
    }, 18);

    // 挂架：一小片连接翼面与吊舱
    var pylon = L.box(0.02, sign * 0.52, 0.34, 0.055, 0.075, METAL, METAL, -0.075);
    
    return L.merge([nac, pylon]);
}

// 机头 / 机尾各扣一个球，把放样管的两个开口封住（否则正对镜头时是两个黑洞）
var noseCap = L.transform(L.sphere(18, 26, 0.047, function () { return BODY; }), [1, 1, 1], [1.63, 0, 0]);
var tailCap = L.transform(L.sphere(12, 16, 0.023, function () { return BELLY; }), [1, 1, 1], [-1.74, 0, 0]);

scene.lit(L.merge([body, fin, engine(1), engine(-1), noseCap, tailCap].concat(wings)), { shine: 0.95 });

// ---------- 舷窗：一排排小灯点，远看是飞机最容易被认出来的细节 ----------
var winP = [], winC = [];
for (var w = 0; w < 30; w++) {
    var wx = 0.52 - w * 0.058;
    [1, -1].forEach(function (sign) {
        winP.push(wx, 0.045, sign * 0.096);
        winC.push(1.0, 0.86, 0.52, 0.95);
    });
}
scene.points(winP, winC, 1, 3.4);

// ---------- 尾流：只在机尾留一小截很淡的白线，多了会像画面上的划痕 ----------
var trailP = [], trailC = [];
[-1, 1].forEach(function (sign) {
    for (var ti = 0; ti < 12; ti++) {
        var a = ti / 12, b = (ti + 1) / 12;
        trailP.push(1.44 + a * 0.5, -0.02, sign * 0.06, 1.44 + b * 0.5, -0.02, sign * 0.06);
        trailC.push(1, 1, 1, 0.22 * (1 - a), 1, 1, 1, 0.22 * (1 - b));
    }
});
scene.lines(trailP, trailC, 1);

scene.start();
















