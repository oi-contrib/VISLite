import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec3 a_color;\n" +
    "uniform mat4 u_matrix;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec4 temp = u_matrix * vec4(a_position, 1.0);\n" +
    "    temp.z = -1.0 * temp.z;\n" +
    "    float dist = 5.0;\n" +
    "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
    "    v_color = a_color;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    gl_FragColor = vec4(v_color, 1.0);\n" +
    "}";

var radius = 0.82;
var latStep = 9, lonStep = 9;

var colorAt = function (t) {
    // 蓝 → 青 → 橙 的高程色带
    if (t < 0.5) {
        return [0.12 + t * 0.3, 0.38 + t * 0.5, 0.92 - t * 0.3];
    }
    return [0.27 + (t - 0.5) * 0.9, 0.63 - (t - 0.5) * 0.3, 0.77 - (t - 0.5) * 0.55];
};

var pointOf = function (lat, lon) {
    var phi = lat * Math.PI / 180;
    var theta = lon * Math.PI / 180;
    return [
        Math.cos(phi) * Math.cos(theta) * radius,
        Math.sin(phi) * radius,
        Math.cos(phi) * Math.sin(theta) * radius
    ];
};

var vertices = [];

// 固定方向光，让纯色带球面也能看出起伏和体积
var light = [-0.42, 0.58, 0.7];
var lightLen = Math.sqrt(light[0] * light[0] + light[1] * light[1] + light[2] * light[2]);
light = [light[0] / lightLen, light[1] / lightLen, light[2] / lightLen];

var pushVertex = function (p) {
    var t = (p[1] / radius + 1) / 2;
    var color = colorAt(t);

    var nx = p[0] / radius, ny = p[1] / radius, nz = p[2] / radius;
    var power = Math.max(0, nx * light[0] + ny * light[1] + nz * light[2]);
    var shade = 0.46 + 0.62 * power;

    vertices.push(
        p[0], p[1], p[2],
        Math.min(1, color[0] * shade),
        Math.min(1, color[1] * shade),
        Math.min(1, color[2] * shade)
    );
};

for (var lat = -90; lat < 90; lat += latStep) {
    for (var lon = 0; lon < 360; lon += lonStep) {

        var p00 = pointOf(lat, lon);
        var p01 = pointOf(lat, lon + lonStep);
        var p10 = pointOf(lat + latStep, lon);
        var p11 = pointOf(lat + latStep, lon + lonStep);

        // 两个三角形
        pushVertex(p00); pushVertex(p01); pushVertex(p11);
        pushVertex(p00); pushVertex(p11); pushVertex(p10);
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>球面高程</h3><p>顶点色带 · 自动旋转</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "surface-sphere",
    label: "球面高程",
    detail: "顶点色带 · 自动旋转",
    data: vertices,
    stride: 6,
    mode: "triangles"
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0.6;

var frame = function () {
    angle += 0.003;

    var matrix = new Matrix4()
        .scale(1.02, 1.02, 1.02)
        .rotate(angle, 0, 1, 0)
        .rotate(-0.35, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices))
        .divide(a_position, 3, 6, 0)
        .divide(a_color, 3, 6, 3);

    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();

