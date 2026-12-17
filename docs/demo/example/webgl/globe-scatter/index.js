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
var G = window.WGGeometry;
var C = window.WGColor;
var mix = C.mixColor;
var TAU = C.TAU;

var RADIUS = 0.78;

// ---------- 场景 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.973, 0.980, 0.992],
    camera: { scale: 1.30, rx: -0.28, oy: -0.02, speed: 0.0022 }
});

// ---------- 球体：按真实海岸线上海陆色，海按纬度分层，陆按干燥度分植被与荒漠 ----------
function smoothstep(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
}

var globe = L.sphere(240, 480, RADIUS, function (lat, lon) {
    var latD = lat * 180 / Math.PI, lonD = lon * 180 / Math.PI;
    var cover = window.WGLand.sample(latD, lonD);
    var land = smoothstep(0.28, 0.52, cover);            // 海岸线收一点，避免糊成一片

    // 海：赤道浅、两极深
    var sea = mix([0.16, 0.42, 0.66], [0.03, 0.13, 0.32], Math.pow(Math.abs(latD) / 90, 0.75));
    sea = mix(sea, [0.08, 0.27, 0.52], 0.40);

    // 陆：赤道雨林 → 中纬草原 → 副热带荒漠 → 高纬冻土
    var dry = Math.exp(-Math.pow((Math.abs(latD) - 24) / 10, 2));
    var ground = mix([0.20, 0.44, 0.24], [0.44, 0.54, 0.30], dry * 0.7);
    ground = mix(ground, [0.80, 0.71, 0.48], dry * 0.80);
    ground = mix(ground, [0.42, 0.46, 0.40], smoothstep(50, 70, Math.abs(latD)) * 0.9);

    // 海岸线一圈浅滩，海外缘才不会像剪贴画
    var shelf = (1 - land) * smoothstep(0.10, 0.30, cover);
    var color = mix(sea, [0.28, 0.60, 0.66], shelf * 0.55);
    color = mix(color, ground, land);

    // 冰盖：南极整片、北极只压岛缘
    var ice = latD < -62 ? 1 : smoothstep(74, 84, Math.abs(latD)) * land;
    color = mix(color, [0.94, 0.965, 1.0], Math.min(1, ice));

    return color;
});
scene.lit(globe, { shine: 0.10 });


// ---------- 经纬网：贴在球面外侧一点，避免与球面打架 ----------
var gridPos = [], gridCol = [];
var gridR = RADIUS * 1.004;
for (var lat = -75; lat <= 75; lat += 15) {
    var phi = lat * Math.PI / 180;
    var ring = Math.cos(phi) * gridR, ry = Math.sin(phi) * gridR;
    var pts = [];
    for (var a = 0; a <= 120; a++) {
        var th = a / 120 * TAU;
        pts.push([Math.cos(th) * ring, ry, Math.sin(th) * ring]);
    }
    G.lineStrip(gridPos, gridCol, pts, [0.74, 0.88, 1], lat % 30 === 0 ? 0.30 : 0.15);
}
for (var mer = 0; mer < 360; mer += 15) {
    var m0 = mer * Math.PI / 180, mp = [];
    for (var s = -90; s <= 90; s += 5) {
        var p0 = s * Math.PI / 180;
        mp.push([Math.cos(p0) * Math.cos(m0) * gridR, Math.sin(p0) * gridR, Math.cos(p0) * Math.sin(m0) * gridR]);
    }
    G.lineStrip(gridPos, gridCol, mp, [0.74, 0.88, 1], mer % 45 === 0 ? 0.30 : 0.13);
}
scene.lines(gridPos, gridCol, 1);

// ---------- 监测站点：Fibonacci 球面均匀取点，按纬度着色 ----------
var COUNT = 620;
var dotPos = [], dotCol = [];        // 逐顶点 RGB，给命中检测用
var dotRGBA = [];                    // 带 alpha，给绘制用

for (var i = 0; i < COUNT; i++) {
    var y = 1 - (i / (COUNT - 1)) * 2;
    var r = Math.sqrt(1 - y * y);
    var theta = i * 2.399963229728653;
    var x = Math.cos(theta) * r, z = Math.sin(theta) * r;

    var t = (y + 1) / 2;
    // 高纬冷蓝 → 中纬青绿 → 低纬暖橙 → 赤道附近玫红，四段过渡不出现脏色
    var color;
    if (t < 0.34) color = mix([0.22, 0.60, 0.96], [0.30, 0.86, 0.80], t / 0.34);
    else if (t < 0.68) color = mix([0.30, 0.86, 0.80], [1.0, 0.74, 0.24], (t - 0.34) / 0.34);
    else color = mix([1.0, 0.74, 0.24], [0.96, 0.34, 0.42], (t - 0.68) / 0.32);

    var rr = RADIUS * 1.012;
    dotPos.push(x * rr, y * rr, z * rr);
    dotCol.push(color[0], color[1], color[2]);
    dotRGBA.push(color[0], color[1], color[2], 1);
}

// 外层先铺一层放大的淡光点，再画实心点，站点看起来有光晕
var halo = [];
for (var h = 0; h < dotRGBA.length; h += 4) {
    halo.push(dotRGBA[h], dotRGBA[h + 1], dotRGBA[h + 2], 0.20);
}
scene.points(dotPos.concat([]), halo, 1, 9, 2);
scene.points(dotPos.concat([]), dotRGBA, 1, 4, 2);

// ---------- 悬停说明 ----------
var picker = window.createWebGLInteraction(scene.gl, {
    el: document.getElementById("content"),
    Shader: Shader,
    Buffer: Buffer
});
picker.add({
    id: "globe-scatter",
    label: "监测站点",
    detail: "620 个站点 · 按纬度着色",
    data: L.interleave(dotPos, dotCol),
    stride: 6,
    mode: "points",
    instance: true,
    pointSize: 5.5,
    hitRadius: 8,
    instanceLabel: function (index, world) {
        var lat = Math.asin(Math.max(-1, Math.min(1, world[1] / (RADIUS * 1.012)))) * 180 / Math.PI;
        var lon = Math.atan2(world[2], world[0]) * 180 / Math.PI;
        return "站点 #" + (index + 1) + " · " + lat.toFixed(1) + "° / " + lon.toFixed(1) + "°";
    }
});

scene.onFrame(function (matrix) {
    picker.setMatrix(matrix.value());
    picker.render();
});

scene.start();




