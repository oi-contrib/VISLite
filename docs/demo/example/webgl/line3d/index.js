import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

var vertexSource = "attribute vec3 a_position;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "void main()\n" +
    "{\n" +
    "    vec4 temp = u_matrix * vec4(a_position, 1.0);\n" +
    "    temp.z = -1.0 * temp.z;\n" +
    "    float dist = 5.0;\n" +
    "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
    "    gl_PointSize = u_size;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "uniform vec4 u_color;\n" +
    "uniform float u_round;\n" +
    "void main()\n" +
    "{\n" +
    "    if (u_round > 0.5) {\n" +
    "        vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "        if (dot(c, c) > 0.25) discard;\n" +
    "    }\n" +
    "    gl_FragColor = u_color;\n" +
    "}";

var series = [
    { name: "华东", color: [0.23, 0.42, 0.96], offset: -0.38, phase: 0.0 },
    { name: "华南", color: [0.25, 0.75, 0.56], offset: 0.0, phase: 1.1 },
    { name: "华北", color: [0.96, 0.62, 0.2], offset: 0.38, phase: 2.2 }
];

var pointsPerLine = 26;

series.forEach(function (item) {
    item.positions = [];
    item.markers = [];

    for (var i = 0; i < pointsPerLine; i++) {
        var x = -1 + i * 2 / (pointsPerLine - 1);
        var y = -0.35 + Math.sin(i * 0.52 + item.phase) * 0.28 + 0.1 * Math.cos(i * 0.9);

        item.positions.push(x, y, item.offset);
        item.markers.push(x, y, item.offset);
    }
});

// 底面网格
var grid = [];
var gridColor = [0.86, 0.9, 0.96];

var pushLine = function (a, b) {
    grid.push(a[0], a[1], a[2], gridColor[0], gridColor[1], gridColor[2]);
    grid.push(b[0], b[1], b[2], gridColor[0], gridColor[1], gridColor[2]);
};

for (var z = -0.5; z <= 0.51; z += 0.25) {
    for (var x = -1; x < 1; x += 0.25) {
        pushLine([x, -0.8, z], [x + 0.25, -0.8, z]);
    }
}

for (var gx = -1; gx <= 1.01; gx += 0.5) {
    for (var gz = -0.5; gz < 0.5; gz += 0.25) {
        pushLine([gx, -0.8, gz], [gx, -0.8, gz + 0.25]);
    }
}

// 三条竖向基准线
for (var s = -1; s <= 1; s++) {
    pushLine([s, -0.8, -0.5], [s, -0.8, 0.5]);
}

var el = document.getElementById("content");
var gl = getWebGLContext(el, 1, "aspectFill");

el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>三地月度趋势</h3><p>3D 折线 · 单位：万元</p></div>" +
    "<div class=\"legend\">" +
    "<span><i style=\"background:#3b6cf6\"></i>华东</span>" +
    "<span><i style=\"background:#3fbf8f\"></i>华南</span>" +
    "<span><i style=\"background:#f59e33\"></i>华北</span>" +
    "</div>");

gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
series.forEach(function (item) {
    picker.add({
        id: "line3d-" + item.name,
        label: item.name,
        detail: "26 个数据点 · 单位：万元",
        data: item.positions,
        stride: 3,
        mode: "line-strip"
    });
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();

var a_position = gl.getAttribLocation(shader.program, "a_position");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_color = gl.getUniformLocation(shader.program, "u_color");
var u_size = gl.getUniformLocation(shader.program, "u_size");
var u_round = gl.getUniformLocation(shader.program, "u_round");

var buffer = new Buffer(gl).use();
var angle = -0.5;

var frame = function () {
    angle += 0.002;

    var matrix = new Matrix4()
        .scale(0.94, 0.94, 0.94)
        .rotate(angle, 0, 1, 0)
        .rotate(-0.5, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, 1);
    gl.uniform1f(u_round, 0);
    gl.uniform4f(u_color, gridColor[0], gridColor[1], gridColor[2], 1);
    buffer.write(new Float32Array(grid)).divide(a_position, 3, 6, 0);
    gl.drawArrays(gl.LINES, 0, grid.length / 6);

    for (var i = 0; i < series.length; i++) {
        var item = series[i];

        gl.uniform4f(u_color, item.color[0], item.color[1], item.color[2], 1);
        buffer.write(new Float32Array(item.positions)).divide(a_position, 3, 3, 0);
        gl.drawArrays(gl.LINE_STRIP, 0, item.positions.length / 3);

        gl.uniform1f(u_size, 6);
        gl.uniform1f(u_round, 1);
        buffer.write(new Float32Array(item.markers)).divide(a_position, 3, 3, 0);
        gl.drawArrays(gl.POINTS, 0, item.markers.length / 3);
        gl.uniform1f(u_size, 1);
        gl.uniform1f(u_round, 0);
    }

    picker.render();

    requestAnimationFrame(frame);
};

frame();

