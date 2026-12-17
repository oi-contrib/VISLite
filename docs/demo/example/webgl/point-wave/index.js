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
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    gl_Position = u_matrix * vec4(a_position, 1.0);\n" +
    "    gl_PointSize = u_size;\n" +
    "    v_color = a_color;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "uniform float u_alpha;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "    if (dot(c, c) > 0.25) discard;\n" +
    "    gl_FragColor = vec4(v_color, u_alpha);\n" +
    "}";

var N = 48;
var span = 2.3;
var points = new Float32Array(N * N * 6);

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>粒子波面</h3><p>48 × 48 点阵 · 实时起伏</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");

// 相机与手势都用 vislite：OrbitCamera 管球坐标，orbitControl 管拖拽与滚轮
var camera = new OrbitCamera({
    target: [0, 0, 0],
    distance: 4.8,
    theta: 0,
    phi: Math.PI / 2,
    fov: Math.PI / 4,
    near: 0.1,
    far: 100
});
orbitControl(gl.canvas, camera, {
    minDistance: 4.8 / 2.8,
    maxDistance: 4.8 / 0.5
});
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(0.020, 0.035, 0.070, 1);
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

var picker = window.createWebGLInteraction(gl, { el: el, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "point-wave",
    label: "粒子波面",
    detail: "48 × 48 点阵 · 实时起伏",
    data: points,
    stride: 6,
    count: N * N,
    mode: "points",
    instance: true,
    pointSize: 5,
    hitRadius: 7,
    instanceLabel: function (index) {
        var row = Math.floor(index / N);
        var col = index % N;
        return "粒子 [" + row + ", " + col + "]";
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");
var u_alpha = gl.getUniformLocation(shader.program, "u_alpha");

var buffer = new Buffer(gl).use();
var angle = 0, time = 0;

// 波谷深蓝 → 波峰暖琥珀，中间过一层青，暗底上才有通透的发光感
var colorOf = function (y) {
    var t = Math.max(0, Math.min(1, (y + 0.55) / 1.1));
    var a = [0.10, 0.34, 0.95], b = [0.16, 0.82, 0.98], c = [1.00, 0.66, 0.28];
    if (t < 0.55) {
        var k = t / 0.55;
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }
    var k2 = (t - 0.55) / 0.45;
    return [b[0] + (c[0] - b[0]) * k2, b[1] + (c[1] - b[1]) * k2, b[2] + (c[2] - b[2]) * k2];
};

var frame = function () {
    var viewport = gl.getParameter(gl.VIEWPORT);
    var aspect = viewport[3] > 0 ? viewport[2] / viewport[3] : 1;

    angle += 0.002;
    time += 0.035;

    var i = 0;
    for (var r = 0; r < N; r++) {
        for (var c = 0; c < N; c++) {
            var x = (c / (N - 1) - 0.5) * span;
            var z = (r / (N - 1) - 0.5) * span;
            var dist = Math.sqrt(x * x + z * z);
            var y = 0.34 * Math.sin(dist * 5.2 - time) + 0.14 * Math.cos(x * 3.2 + time * 0.7);
            var color = colorOf(y);

            points[i++] = x; points[i++] = y; points[i++] = z;
            points[i++] = color[0]; points[i++] = color[1]; points[i++] = color[2];
        }
    }

    var model = new Matrix4()
        .scale(1.06, 1.06, 1.06)
        .rotate(angle, 0, 1, 0)
        .rotate(0.50, 1, 0, 0);

    // 视图矩阵来自 vislite/camera：拖拽改的是 theta / phi，模型只负责自转与基础俯仰
    camera.aspect = aspect;
    var matrix = camera.matrix().multiply(model.value(), true);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    var size = Math.max(3.2, el.clientHeight / 190);

    buffer.write(points).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);

    // 第一遍：放大的柔光晕（叠加混合，密集处才会发亮）；第二遍：实心点
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.uniform1f(u_size, size * 3.4);
    gl.uniform1f(u_alpha, 0.22);
    gl.drawArrays(gl.POINTS, 0, N * N);

    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1f(u_size, size);
    gl.uniform1f(u_alpha, 0.95);
    gl.drawArrays(gl.POINTS, 0, N * N);

    picker.render();

    requestAnimationFrame(frame);
};

frame();


