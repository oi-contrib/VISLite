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

var sigma = 10, rho = 28, beta = 8 / 3;
var state = [0.1, 0, 0];
var scale = 1;

var step = function (s) {
    var dx = sigma * (s[1] - s[0]);
    var dy = s[0] * (rho - s[2]) - s[1];
    var dz = s[0] * s[1] - beta * s[2];
    return [s[0] + dx * 0.005, s[1] + dy * 0.005, s[2] + dz * 0.005];
};

var trail = [state];
for (var i = 0; i < 6000; i++) {
    state = step(state);
    trail.push(state);
}

var lines = [];
for (var k = 1; k < trail.length; k++) {
    var t0 = trail[k - 1], t1 = trail[k];
    var f = k / trail.length;
    var c = [
        0.16 + 0.3 * f,
        0.42 + 0.45 * Math.sin(f * Math.PI),
        0.95 - 0.25 * f
    ];
    [t0, t1].forEach(function (p) {
        lines.push(
            (p[0]) * scale,
            (p[1] - 26) * scale,
            (p[2] - 25) * scale,
            c[0], c[1], c[2]
        );
    });
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>洛伦兹吸引子</h3><p>混沌轨迹 · 6000 步积分</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "lorenz",
    label: "洛伦兹吸引子",
    detail: "6000 步 · 混沌轨迹",
    data: lines,
    stride: 6,
    mode: "lines",
    instance: true,
    instanceLabel: function (index) {
        return "轨迹段 " + (Math.floor(index / 2) + 1);
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0.12;

var frame = function () {
    angle += 0.002;

    var matrix = new Matrix4()
        .scale(0.035, 0.018, 0.012)
        .rotate(angle, 0, 1, 0)
        .rotate(0.35, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(lines)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, lines.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();


