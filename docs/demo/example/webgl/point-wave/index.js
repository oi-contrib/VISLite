import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec3 a_color;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec4 temp = u_matrix * vec4(a_position, 1.0);\n" +
    "    temp.z = -1.0 * temp.z;\n" +
    "    float dist = 5.0;\n" +
    "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
    "    gl_PointSize = u_size;\n" +
    "    v_color = a_color;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "    if (dot(c, c) > 0.25) discard;\n" +
    "    gl_FragColor = vec4(v_color, 1.0);\n" +
    "}";

var N = 42;
var span = 2.1;
var points = new Float32Array(N * N * 6);

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>粒子波面</h3><p>42 × 42 点阵 · 实时起伏</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "point-wave",
    label: "粒子波面",
    detail: "42 × 42 点阵 · 实时起伏",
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

var buffer = new Buffer(gl).use();
var angle = 0, time = 0;

var colorOf = function (y) {
    var t = Math.max(0, Math.min(1, (y + 0.55) / 1.1));
    if (t < 0.5) {
        var k = t / 0.5;
        return [0.16 + k * 0.1, 0.42 + k * 0.4, 0.94 - k * 0.2];
    }
    var k2 = (t - 0.5) / 0.5;
    return [0.28 + k2 * 0.72, 0.8 - k2 * 0.3, 0.74 - k2 * 0.5];
};

var frame = function () {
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

    var matrix = new Matrix4()
        .scale(1.08, 1.08, 1.08)
        .rotate(angle, 0, 1, 0)
        .rotate(0.42, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, Math.max(3.4, el.clientHeight / 175));

    buffer.write(points).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.POINTS, 0, N * N);

    picker.render();

    requestAnimationFrame(frame);
};

frame();


