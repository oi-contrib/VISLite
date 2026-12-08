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
    "uniform float u_round;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    if (u_round > 0.5) {\n" +
    "        vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "        if (dot(c, c) > 0.25) discard;\n" +
    "    }\n" +
    "    gl_FragColor = vec4(v_color, 1.0);\n" +
    "}";

var orbits = [
    { rot: 0, color: [0.25, 0.45, 0.94] },
    { rot: Math.PI / 3, color: [0.24, 0.72, 0.62] },
    { rot: -Math.PI / 3, color: [0.95, 0.62, 0.2] }
];

var rotateZ = function (p, a) {
    var c = Math.cos(a), s = Math.sin(a);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
};

var lines = [], dots = [];
var orbitLines = [[], [], []];
var electronDots = [];
var nucleusDots = [];

orbits.forEach(function (orbit) {
    var raw = [];
    for (var i = 0; i < 120; i++) {
        var t = i / 120 * Math.PI * 2;
        raw.push(rotateZ([Math.cos(t) * 1.24, Math.sin(t) * 0.42, 0], orbit.rot));
    }
    for (var k = 0; k < raw.length; k++) {
        var a = raw[k], b = raw[(k + 1) % raw.length];
        lines.push(a[0], a[1], a[2], orbit.color[0], orbit.color[1], orbit.color[2]);
        lines.push(b[0], b[1], b[2], orbit.color[0], orbit.color[1], orbit.color[2]);
        orbitLines[orbits.indexOf(orbit)].push(a[0], a[1], a[2]);
        orbitLines[orbits.indexOf(orbit)].push(b[0], b[1], b[2]);
    }

    var e = rotateZ([Math.cos(0.8) * 1.24, Math.sin(0.8) * 0.42, 0], orbit.rot);
    dots.push(e[0], e[1], e[2], orbit.color[0], orbit.color[1], orbit.color[2]);
    electronDots.push(e[0], e[1], e[2]);
});

for (var n = 0; n < 46; n++) {
    var u = Math.random() * 2 - 1, v = Math.random() * 2 - 1, w = Math.random() * 2 - 1;
    var len = Math.sqrt(u * u + v * v + w * w) || 1;
    var r = Math.pow(Math.random(), 0.6) * 0.22;
    dots.push(u / len * r, v / len * r, w / len * r, 0.98, 0.62 - 0.2 * r, 0.2);
    nucleusDots.push(u / len * r, v / len * r, w / len * r);
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>原子模型</h3><p>原子核 + 三条椭圆轨道</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
orbitLines.forEach(function (data, index) {
    picker.add({
        id: "atom-orbit-" + index,
        label: "轨道 " + (index + 1),
        detail: "120 段 · 椭圆电子轨道",
        data: data,
        stride: 3,
        mode: "lines"
    });
});
picker.add({
    id: "atom-electrons",
    label: "电子",
    detail: "3 个电子 · 沿轨道运动",
    data: electronDots,
    stride: 3,
    mode: "points",
    instance: true,
    pointSize: 6,
    hitRadius: 8,
    instanceLabel: function (index) {
        return "电子 " + (index + 1);
    }
});
picker.add({
    id: "atom-nucleus",
    label: "原子核",
    detail: "46 个核子 · 中心球状分布",
    data: nucleusDots,
    stride: 3,
    mode: "points",
    instance: true,
    pointSize: 4,
    hitRadius: 6,
    instanceLabel: function (index) {
        return "核子 #" + (index + 1);
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");
var u_round = gl.getUniformLocation(shader.program, "u_round");

var buffer = new Buffer(gl).use();
var angle = 0;

var frame = function () {
    angle += 0.004;

    var matrix = new Matrix4()
        .scale(0.56, 0.56, 0.56)
        .rotate(angle, 0, 1, 0)
        .rotate(0.5, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_round, 0);
    gl.uniform1f(u_size, 1);

    buffer.write(new Float32Array(lines)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, lines.length / 6);

    gl.uniform1f(u_round, 1);
    gl.uniform1f(u_size, Math.max(4, el.clientHeight / 150));
    buffer.write(new Float32Array(dots)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.POINTS, 0, dots.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
