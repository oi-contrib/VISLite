import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import geometry from "vislite/geometry";
import orbitControl from "vislite/orbit";
import pick from "vislite/pick";

// 公共工具（tools/webgl）通过 window 拿这四个构造器，避免在 classic script 里重复 import
window.getWebGLContext = getWebGLContext;
window.Shader = Shader;
window.Buffer = Buffer;
window.Matrix4 = Matrix4;
window.VLOrbit = orbitControl;
window.VLCamera = OrbitCamera;
window.VLGeometry = geometry;
window.VLPick = pick;

var L = window.WGLit;
var TAU = window.WGColor.TAU;

// ---------- 参数 ----------
var TURNS = 3;              // 3 圈
var PER_TURN = 84;          // 每圈 84 段，管体足够顺滑，不出现分节感
var RADIUS = 0.92;          // 螺旋半径
var HALF_H = 1.32;          // 半高
var TUBE_R = 0.062;         // 骨架管半径
var RUNG_R = 0.030;         // 碱基棒半径
var NODE_R = 0.082;         // 核苷酸小球半径
var PAIRS = 22;             // 22 组碱基对

var BLUE = [0.16, 0.50, 0.93];
var PINK = [0.87, 0.23, 0.56];
// 一对碱基只用一种颜色（和右上图例一一对应），画面才不花
var AT_A = [0.16, 0.74, 0.55], AT_B = [0.16, 0.74, 0.55];
var GC_A = [0.42, 0.40, 0.90], GC_B = [0.42, 0.40, 0.90];

// 螺旋线上第 i 段的点：phase 用来把第二条链错开半圈
function pointAt(i, phase) {
    var t = i / (TURNS * PER_TURN);
    var a = t * TURNS * TAU + phase;
    return [Math.cos(a) * RADIUS, -HALF_H + t * HALF_H * 2, Math.sin(a) * RADIUS];
}

// ---------- 两条磷酸骨架（两端加小球封口，避免管子看出空腔） ----------
function backbone(phase, color) {
    var path = [];
    for (var i = 0; i <= TURNS * PER_TURN; i++) path.push(pointAt(i, phase));
    var tube = L.tube(path, function () { return TUBE_R; }, function () { return color; }, 24);
    var cap = function (p) {
        return L.transform(L.sphere(8, 12, TUBE_R, function () { return color; }), 1, p);
    };
    return L.merge([tube, cap(path[0]), cap(path[path.length - 1])]);
}

// ---------- 碱基对：两根半棒在轴心相接 ----------
function rungPair(a, b, colA, colB) {
    var mid = [0, (a[1] + b[1]) / 2, 0];
    var r = function () { return RUNG_R; };
    return L.merge([
        L.tube([a, mid], r, function () { return colA; }, 10),
        L.tube([mid, b], r, function () { return colB; }, 10)
    ]);
}

// ---------- 核苷酸节点小球 ----------
function nodeBall(p, color) {
    return L.transform(L.sphere(10, 14, NODE_R, function () { return color; }), 1, [p[0], p[1], p[2]]);
}

var gStrandA = backbone(0, BLUE);
var gStrandB = backbone(Math.PI, PINK);

var gRungs = [], gNodes = [];
for (var k = 0; k < PAIRS; k++) {
    var i = Math.round(k * (TURNS * PER_TURN) / (PAIRS - 1));
    var a = pointAt(i, 0), b = pointAt(i, Math.PI);
    var gc = k % 2 === 1;                                  // A–T / G–C 交替
    gRungs.push(rungPair(a, b, gc ? GC_A : AT_A, gc ? GC_B : AT_B));
    gNodes.push(nodeBall(a, [0.10, 0.38, 0.80]));
    gNodes.push(nodeBall(b, [0.72, 0.16, 0.46]));
}

// ---------- 场景 ----------
var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.985, 0.988, 0.996],
    camera: { scale: 0.82, rx: -0.24, oy: 0.0, speed: 0.0022 }
});

scene.lit(gStrandA, { shine: 0.5 });
scene.lit(gStrandB, { shine: 0.5 });
scene.lit(L.merge(gRungs), { shine: 0.45 });
scene.lit(L.merge(gNodes), { shine: 0.6 });

// ---------- 悬停说明 ----------
var picker = window.createWebGLInteraction(scene.gl, {
    el: document.getElementById("content"),
    Shader: Shader,
    Buffer: Buffer
});
picker.add({
    id: "strand",
    label: "磷酸-脱氧核糖骨架",
    detail: "两条反向平行的主链",
    data: L.interleave(gStrandA.pos.concat(gStrandB.pos), gStrandA.col.concat(gStrandB.col)),
    stride: 6,
    mode: "triangles"
});
picker.add({
    id: "rung",
    label: "碱基对",
    detail: "A–T / G–C 通过氢键配对",
    data: L.interleave(L.merge(gRungs).pos, L.merge(gRungs).col),
    stride: 6,
    mode: "triangles"
});
picker.add({
    id: "node",
    label: "核苷酸节点",
    detail: "每条链上的脱氧核糖位点",
    data: L.interleave(L.merge(gNodes).pos, L.merge(gNodes).col),
    stride: 6,
    mode: "triangles"
});

scene.onFrame(function (matrix) {
    picker.setMatrix(matrix.value());
    picker.render();
});

scene.start();


