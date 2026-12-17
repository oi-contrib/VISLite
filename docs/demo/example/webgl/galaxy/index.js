import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import geometry from "vislite/geometry";
import orbitControl from "vislite/orbit";
import pick from "vislite/pick";

// 公共工具（tools/webgl）通过 window 拿这些能力，避免在 classic script 里重复 import
window.getWebGLContext = getWebGLContext;
window.Shader = Shader;
window.Buffer = Buffer;
window.Matrix4 = Matrix4;
window.VLOrbit = orbitControl;
window.VLCamera = OrbitCamera;
window.VLGeometry = geometry;
window.VLPick = pick;

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec3 a_color;\n" +
    "attribute float a_size;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    gl_Position = u_matrix * vec4(a_position, 1.0);\n" +
    "    gl_PointSize = u_size * a_size;\n" +
    "    v_color = a_color;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "    float d = length(c);\n" +
    "    if (d > 0.5) discard;\n" +
    "    float alpha = pow(max(0.0, 1.0 - d * 2.0), 1.8);\n" +
    "    gl_FragColor = vec4(v_color, alpha);\n" +
    "}";

var seed = 20261127;
var random = function () {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
};

var points = [];
var arms = 4;
var count = 6200;

var colorOf = function (t) {
    // 核心暖白 → 中段橙红 → 外缘蓝紫
    var r, g, b;
    if (t < 0.45) {
        var k = t / 0.45;
        r = 1.0 - k * 0.0;
        g = 0.94 - k * 0.22;
        b = 0.8 - k * 0.36;
    } else {
        var k2 = (t - 0.45) / 0.55;
        r = 1.0 - k2 * 0.45;
        g = 0.72 - k2 * 0.0;
        b = 0.44 + k2 * 0.58;
    }
    return [r, g, b];
};

var pushStar = function (x, y, z, color, size) {
    points.push(x, y, z, color[0], color[1], color[2], size);
};

for (var i = 0; i < count; i++) {
    var arm = i % arms;
    var t = Math.pow(random(), 1.75);
    var radius = 0.045 + t * 0.96;
    var angle = radius * 7.6 + arm * Math.PI * 2 / arms + (random() + random() - 1) * 0.22;
    var spread = 0.012 + t * 0.040;

    var x = Math.cos(angle) * radius + (random() - 0.5) * spread;
    var z = Math.sin(angle) * radius + (random() - 0.5) * spread;
    var y = (random() + random() - 1) * (0.07 - t * 0.055);

    pushStar(x, y, z, colorOf(t), 2.0 + random() * 1.4 - t * 0.7);
}

// 星系核心：几层柔光叠加
pushStar(0, 0, 0, [1.0, 0.92, 0.7], 10);
pushStar(0, 0, 0, [1.0, 0.8, 0.5], 26);
pushStar(0, 0.01, 0, [1.0, 0.86, 0.6], 60);

var el = document.getElementById("content");

var gl = getWebGLContext(el, 1, "aspectFill");

// 相机与手势都用 vislite：OrbitCamera 管球坐标，orbitControl 管拖拽与滚轮
var camera = new OrbitCamera({
    target: [0, 0, 0],
    distance: 4.0,
    theta: 0,
    phi: Math.PI / 2,
    fov: Math.PI / 4,
    near: 0.1,
    far: 100
});
orbitControl(gl.canvas, camera, {
    minDistance: 4.0 / 2.8,
    maxDistance: 4.0 / 0.5
});
gl.disable(gl.DEPTH_TEST);
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
gl.clearColor(0.028, 0.042, 0.1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "galaxy",
    label: "旋涡星系",
    detail: "6200 个粒子 · 四条旋臂",
    data: points,
    stride: 7,
    mode: "points",
    instance: true,
    pointSize: 6,
    hitRadius: 7,
    instanceLabel: function (index, world) {
        if (index >= count) return "星系核心";
        var arm = index % arms + 1;
        var radius = Math.sqrt(world[0] * world[0] + world[2] * world[2]);
        return "旋臂 " + arm + " · 半径 " + radius.toFixed(2);
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var a_size = gl.getAttribLocation(shader.program, "a_size");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");

var buffer = new Buffer(gl).use();
var angle = 0.0;

var frame = function () {
    var viewport = gl.getParameter(gl.VIEWPORT);
    var aspect = viewport[3] > 0 ? viewport[2] / viewport[3] : 1;

    angle += 0.0022;

    // 星系偏小的话整屏都是空的，放大到差不多铺满画幅
    var model = new Matrix4()
        .scale(1.24, 1.24, 1.24)
        .rotate(angle, 0, 1, 0)
        .rotate(-0.58, 1, 0, 0);

    // 视图矩阵来自 vislite/camera：拖拽改的是 theta / phi，模型只负责自转
    camera.aspect = aspect;
    var matrix = camera.matrix().multiply(model.value(), true);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, Math.max(1.6, el.clientHeight / 360));

    buffer.write(new Float32Array(points))
        .divide(a_position, 3, 7, 0)
        .divide(a_color, 3, 7, 3)
        .divide(a_size, 1, 7, 6);

    gl.drawArrays(gl.POINTS, 0, points.length / 7);

    picker.render();

    requestAnimationFrame(frame);
};

frame();


