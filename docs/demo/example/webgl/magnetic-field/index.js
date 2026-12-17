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
    clear: [0.968, 0.974, 0.988],
    camera: { scale: 1.30, rx: -0.24, speed: 0.0018 }
});

// ---------- 偶极磁力线：r = L·sin²θ，两层壳、六个经度方向 ----------
// 层数和经度都不能多：再多就互相穿插，看上去像一团乱麻而不是磁场
var SHELLS = [0.62, 1.10];
var LONGITUDES = 6;
var lines = [];

SHELLS.forEach(function (shell, si) {
    var color = mix([0.20, 0.48, 0.92], [0.42, 0.78, 0.98], si / (SHELLS.length - 1));

    for (var a = 0; a < LONGITUDES; a++) {
        var phi = a / LONGITUDES * Math.PI * 2 + si * 0.16;
        var path = [];

        for (var k = 0; k <= 48; k++) {
            var theta = 0.14 + k / 48 * (Math.PI - 0.28);
            var r = shell * Math.sin(theta) * Math.sin(theta);
            path.push([
                r * Math.sin(theta) * Math.cos(phi),
                r * Math.cos(theta),
                r * Math.sin(theta) * Math.sin(phi)
            ]);
        }

        // 管内径随壳层加粗一点，近处那层更"亮"
        lines.push(L.tube(path, function () { return 0.012 + si * 0.004; },
            function (t) { return mix(color, [0.92, 0.97, 1.0], Math.sin(Math.PI * t) * 0.35); },
            10));
    }
});

scene.lit(L.merge(lines), { shine: 0.9 });

// ---------- 磁体本体：上下两段分色的柱，北极暖红、南极冷蓝 ----------
// 一根管子上两种颜色会被采样错过中点，所以上下各做一段，接缝正好落在 y=0
var NORTH = [0.94, 0.36, 0.32];
var SOUTH = [0.26, 0.46, 0.94];

function halfAxis(from, to) {
    var pts = [];
    for (var ay = 0; ay <= 8; ay++) pts.push([0, from + ay / 8 * (to - from), 0]);
    return pts;
}

var magnet = L.merge([
    L.tube(halfAxis(0, 0.40), function () { return 0.105; }, function () { return NORTH; }, 20),
    L.tube(halfAxis(-0.40, 0), function () { return 0.105; }, function () { return SOUTH; }, 20)
]);

var caps = [
    L.transform(L.sphere(14, 20, 0.135, function () { return [1.0, 0.46, 0.38]; }), [1, 1, 1], [0, 0.40, 0]),
    L.transform(L.sphere(14, 20, 0.135, function () { return [0.34, 0.56, 1.0]; }), [1, 1, 1], [0, -0.40, 0])
];

scene.lit(L.merge([magnet].concat(caps)), { shine: 1.0 });

scene.start();
