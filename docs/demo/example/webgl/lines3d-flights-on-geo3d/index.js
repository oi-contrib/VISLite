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
var TAU = C.TAU;
var mix = C.mixColor;

var RADIUS = 0.86;

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.035, 0.048, 0.082],
    camera: { scale: 0.98, rx: -0.46, speed: 0.0013 }
});

// ---------- 经纬度 → 球面坐标 ----------
function onSphere(lon, lat, r) {
    var a = lon * Math.PI / 180, b = lat * Math.PI / 180;
    var rr = r == null ? RADIUS : r;
    return [rr * Math.cos(b) * Math.cos(a), rr * Math.sin(b), rr * Math.cos(b) * Math.sin(a)];
}

// ---------- 球体：夜间的海陆底色，飞线才压得住画面 ----------
function smoothstep(a, b, x) {
    var t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
}

var globe = L.sphere(200, 400, RADIUS, function (lat, lon) {
    var latD = lat * 180 / Math.PI, lonD = lon * 180 / Math.PI;
    var cover = window.WGLand.sample(latD, lonD);
    var land = smoothstep(0.28, 0.52, cover);

    // 海：赤道浅、两极深，整体压到夜色里
    var sea = mix([0.055, 0.150, 0.320], [0.020, 0.055, 0.150], Math.pow(Math.abs(latD) / 90, 0.75));

    // 陆：雨林 → 荒漠 → 冻土，再统一往夜色压一档，别抢飞线
    var dry = Math.exp(-Math.pow((Math.abs(latD) - 24) / 10, 2));
    var ground = mix([0.16, 0.34, 0.22], [0.52, 0.48, 0.28], dry * 0.75);
    ground = mix(ground, [0.34, 0.36, 0.32], smoothstep(50, 70, Math.abs(latD)) * 0.9);
    ground = mix(ground, [0.12, 0.20, 0.26], 0.18);

    return mix(sea, ground, land);
});
scene.lit(globe, { shine: 0.32 });

// ---------- 经纬网 ----------
var gp = [], gc = [];
for (var lat = -60; lat <= 60; lat += 30) {
    var ring = [];
    for (var lo = 0; lo <= 96; lo++) ring.push(onSphere(lo / 96 * 360, lat, RADIUS * 1.002));
    G.lineStrip(gp, gc, ring, [0.55, 0.75, 0.95], lat === 0 ? 0.5 : 0.26);
}
for (var lon = 0; lon < 360; lon += 30) {
    var mer = [];
    for (var la = -88; la <= 88; la += 4) mer.push(onSphere(lon, la, RADIUS * 1.002));
    G.lineStrip(gp, gc, mer, [0.55, 0.75, 0.95], 0.24);
}
scene.lines(gp, gc, 0.9);

// ---------- 航线：三个枢纽各飞四个城市，弧线分散在整个球面上 ----------
// 单枢纽会把所有弧挤在同一片区域，画面上大半是空的；三个枢纽刚好铺满东西半球
var ROUTES = [
    { hub: [116.4, 39.9], cities: [[139.7, 35.7], [37.6, 55.8], [103.8, 1.35], [151.2, -33.9]] },   // 北京
    { hub: [55.3, 25.2], cities: [[-0.13, 51.5], [36.8, -1.3], [72.9, 19.1], [2.35, 48.9]] },        // 迪拜
    { hub: [-118.4, 34.0], cities: [[-74.0, 40.7], [-46.6, -23.5], [-123.1, 49.3], [-157.9, 21.3]] } // 洛杉矶
];

var arcs = [], endpoints = [], hubs = [], index = 0;

function normalize(p) {
    var len = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]) || 1;
    return [p[0] / len, p[1] / len, p[2] / len];
}

ROUTES.forEach(function (route, ri) {
    var hubVec = onSphere(route.hub[0], route.hub[1], 1);
    var hubColor = [[1.0, 0.90, 0.58], [0.66, 0.92, 1.0], [1.0, 0.96, 0.82]][ri];

    hubs.push(L.transform(L.sphere(16, 24, 0.062, function () { return hubColor; }),
        [1, 1, 1], onSphere(route.hub[0], route.hub[1], RADIUS * 1.03)));

    route.cities.forEach(function (city) {
        var to = onSphere(city[0], city[1], 1);
        var lift = 0.10 + (index % 3) * 0.04;
        var path = [];

        for (var s = 0; s <= 60; s++) {
            var t = s / 60;
            // 球面方向插值 + 中段抬升，飞出国境线之外的那段弧才好看
            var p = [0, 0, 0];
            for (var k = 0; k < 3; k++) p[k] = hubVec[k] + (to[k] - hubVec[k]) * t;
            var dir = normalize(p);
            // 抬起量要大于管半径，否则管身有一半埋进球面，渲染出来是一串虚线
            var r = RADIUS * 1.022 + Math.sin(Math.PI * t) * lift;
            path.push([dir[0] * r, dir[1] * r, dir[2] * r]);
        }

        var base = index % 2 === 0 ? [0.32, 0.86, 0.94] : [1.0, 0.66, 0.30];
        arcs.push(L.tube(path, function () { return 0.018; }, function (t) {
            return mix([0.98, 0.84, 0.44], base, t);
        }, 8));

        // 端点：城市一个亮球
        var ep = onSphere(city[0], city[1], RADIUS * 1.024);
        endpoints.push(L.transform(L.sphere(10, 16, 0.042, function () { return base; }), [1, 1, 1], ep));

        index++;
    });
});

scene.lit(L.merge(arcs), { shine: 0.95 });
scene.lit(L.merge(endpoints.concat(hubs)), { shine: 1.25 });

scene.start();
