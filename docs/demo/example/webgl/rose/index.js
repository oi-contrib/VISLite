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
var TAU = C.TAU;
var mix = C.mixColor;

// ---------- 场景 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.978, 0.973, 0.982],
    camera: { scale: 1.46, rx: -0.26, speed: 0.0018, oy: 0.10 }
});

// ---------- 玫瑰：八层花瓣螺旋错开，内层近直立包成花苞，外层外翻下垂 ----------
var WHORLS = [
    { n: 4, phase: 0.00, len: 0.13, open: 0.06, width: 0.92, y0: 0.42 },
    { n: 5, phase: 0.52, len: 0.18, open: 0.12, width: 1.02, y0: 0.40 },
    { n: 6, phase: 0.18, len: 0.24, open: 0.20, width: 1.10, y0: 0.37 },
    { n: 7, phase: 0.70, len: 0.30, open: 0.28, width: 1.14, y0: 0.33 },
    { n: 8, phase: 0.34, len: 0.36, open: 0.36, width: 1.16, y0: 0.28 },
    { n: 9, phase: 0.86, len: 0.42, open: 0.44, width: 1.18, y0: 0.22 },
    { n: 10, phase: 0.50, len: 0.47, open: 0.50, width: 1.16, y0: 0.15 },
    { n: 11, phase: 0.12, len: 0.50, open: 0.56, width: 1.10, y0: 0.08 }
];

// 单片花瓣：先铺 26 × 16 的顶点网格，再交给 WGLit.grid 算法线与渐变
// 关键在截面：横向不是平板，而是绕自身轴"扣"成杯状，瓣缘再带一点起伏，才有真花瓣的软
function petalGrid(th, w, wi, last, seed) {
    var cx = Math.cos(th), cz = Math.sin(th);
    var uN = 34, vN = 26, rows = [];

    for (var i = 0; i <= uN; i++) {
        var u = i / uN, row = [];
        for (var j = 0; j <= vN; j++) {
            var v = j / vN - 0.5;
            var av = Math.abs(v) * 2;

            var ang = Math.pow(u, 1.85) * (0.50 + w.open * 1.20);
            var len = w.len * u;
            var r = 0.040 + len * Math.sin(ang);
            var y = w.y0 + len * Math.cos(ang) * 0.96;

            var halfW = w.len * w.width * 0.92 * Math.pow(u, 0.24)
                * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.7)));
            var lat = v * 2 * halfW;

            // 杯状截面：越靠瓣缘，越往花心方向扣、并略微抬起
            var cup = av * av * halfW * 0.62;
            r -= cup;
            y += cup * 0.30;
            // 瓣缘起伏：两片相邻花瓣不会一模一样（幅度压小，避免轮廓出现锯齿）
            y += Math.sin(u * 6.2 + seed * 2.1) * 0.006 * av * u;

            row.push([cx * r - cz * lat, y, cz * r + cx * lat]);
        }
        rows.push(row);
    }

    var deep = mix([0.84, 0.10, 0.22], [0.94, 0.24, 0.36], wi / last);
    return L.grid(rows, function (p, u, v) {
        var av = Math.abs(v - 0.5) * 2;
        var tone = mix(deep, [1.0, 0.58, 0.56], Math.pow(u, 1.3) * 0.62);
        tone = mix(tone, [1.0, 0.84, 0.66], Math.max(0, u - 0.88) * 8.0 * 0.34);   // 瓣缘暖光（只在最外缘一点）
        tone = mix(tone, [1.0, 0.44, 0.42], Math.pow(av, 3) * 0.18);
        return mix(tone, [0.40, 0.02, 0.08], (1 - u) * 0.34);                     // 瓣根压暗
    });
}

// 叶片：中脉下凹、两侧微翘
function leaf(baseX, baseY, baseZ, angle, scale, color) {
    var uN = 16, vN = 10, rows = [];
    for (var i = 0; i <= uN; i++) {
        var u = i / uN, row = [];
        for (var j = 0; j <= vN; j++) {
            var v = j / vN - 0.5;
            var len = scale * u;
            var width = scale * 0.34 * Math.sin(Math.PI * Math.pow(u, 0.75));
            var px = baseX + Math.cos(angle) * len - Math.sin(angle) * v * 2 * width;
            var pz = baseZ + Math.sin(angle) * len + Math.cos(angle) * v * 2 * width;
            var py = baseY - u * u * scale * 0.22 + Math.abs(v) * 2 * width * 0.45 + len * 0.10;
            row.push([px, py, pz]);
        }
        rows.push(row);
    }
    return L.grid(rows, function (p, u, v) {
        var av = Math.abs(v - 0.5) * 2;
        var tone = mix(color, [0.70, 0.88, 0.58], av * 0.85);
        tone = mix(tone, [0.10, 0.24, 0.12], Math.max(0, 0.30 - av) * 1.5);       // 中脉
        return mix(tone, [0.03, 0.10, 0.05], u * 0.22);                          // 叶尖略深
    });
}

// ---------- 花瓣：所有层合并成一块几何 ----------
var petalParts = [];
for (var wi = 0; wi < WHORLS.length; wi++) {
    var w = WHORLS[wi];
    // 外几层再翻下去一点：真花外层花瓣是往下垂的，否则瓣尖会横向支出来，轮廓变锯齿
    var outer = Math.max(0, (wi - 4) / 3);
    for (var p = 0; p < w.n; p++) {
        petalParts.push(petalGrid(p / w.n * TAU + w.phase, {
            n: w.n, phase: w.phase, len: w.len, width: w.width, y0: w.y0,
            open: w.open * (1 + outer * 0.55)
        }, wi, WHORLS.length - 1, p + wi * 0.37));
    }
}
scene.lit(L.merge(petalParts), { shine: 0.42 });

// ---------- 花心 ----------
var core = L.sphere(10, 18, 0.135, function (lat) {
    return mix([0.18, 0.00, 0.04], [0.46, 0.04, 0.09], (Math.sin(lat) + 1) / 2);
});
core = L.transform(core, 1, [0, 0.30, 0]);
scene.lit(core, { shine: 0.5 });

// ---------- 花茎：微微弯曲，末端渐细（长度收短，整朵花才在画面里站得住） ----------
var stemPath = [];
for (var sp = 0; sp <= 24; sp++) {
    var st = sp / 24;
    stemPath.push([Math.sin(st * 1.7) * 0.07, 0.15 - st * 0.78, Math.cos(st * 2.4) * 0.05 - 0.02]);
}
scene.lit(L.tube(stemPath, function (t) { return 0.032 - t * 0.016; }, function (t) {
    return mix([0.18, 0.42, 0.20], [0.34, 0.56, 0.28], t);
}, 14), { shine: 0.3 });

// ---------- 两片叶子 ----------
scene.lit(leaf(0.05, -0.20, 0.02, 0.50, 0.42, [0.17, 0.42, 0.19]), { shine: 0.35 });
scene.lit(leaf(-0.04, -0.42, -0.03, 3.35, 0.34, [0.14, 0.36, 0.16]), { shine: 0.35 });

scene.start();



