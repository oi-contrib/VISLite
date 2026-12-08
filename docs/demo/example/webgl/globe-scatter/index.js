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

var radius = 0.78;
var points = [];

// Fibonacci 球面均匀取点，颜色随纬度从冷到暖
var count = 620;
for (var i = 0; i < count; i++) {
    var y = 1 - (i / (count - 1)) * 2;
    var r = Math.sqrt(1 - y * y);
    var theta = i * 2.399963229728653;

    var x = Math.cos(theta) * r;
    var z = Math.sin(theta) * r;

    var t = (y + 1) / 2;
    var red = 0.18 + t * 0.78;
    var green = 0.45 + Math.sin(t * Math.PI) * 0.28;
    var blue = 0.9 - t * 0.62;

    points.push(x * radius, y * radius, z * radius, red, green, blue);
}

// 经纬线
var lines = [];
var lineColor = [0.66, 0.74, 0.88];

var pushLine = function (a, b) {
    lines.push(a[0], a[1], a[2], lineColor[0], lineColor[1], lineColor[2]);
    lines.push(b[0], b[1], b[2], lineColor[0], lineColor[1], lineColor[2]);
};

for (var lat = -60; lat <= 60; lat += 30) {
    var phi = lat * Math.PI / 180;
    var ringRadius = Math.cos(phi) * radius;
    var ringY = Math.sin(phi) * radius;

    for (var lon = 0; lon < 360; lon += 12) {
        var a0 = lon * Math.PI / 180, a1 = (lon + 12) * Math.PI / 180;
        pushLine(
            [Math.cos(a0) * ringRadius, ringY, Math.sin(a0) * ringRadius],
            [Math.cos(a1) * ringRadius, ringY, Math.sin(a1) * ringRadius]
        );
    }
}

for (var meridian = 0; meridian < 360; meridian += 30) {
    var m0 = meridian * Math.PI / 180;

    for (var step = -90; step < 90; step += 10) {
        var p0 = step * Math.PI / 180, p1 = (step + 10) * Math.PI / 180;
        pushLine(
            [Math.cos(p0) * Math.cos(m0) * radius, Math.sin(p0) * radius, Math.cos(p0) * Math.sin(m0) * radius],
            [Math.cos(p1) * Math.cos(m0) * radius, Math.sin(p1) * radius, Math.cos(p1) * Math.sin(m0) * radius]
        );
    }
}

var el = document.getElementById("content");
var gl = getWebGLContext(el, 1, "aspectFill");

el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>全球站点分布</h3><p>按纬度着色 · 620 个监测点</p></div>");

gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "globe-scatter",
    label: "监测点",
    detail: "620 个站点 · 按纬度着色",
    data: points,
    stride: 6,
    mode: "points",
    instance: true,
    pointSize: 5,
    hitRadius: 7,
    instanceLabel: function (index, world) {
        var lat = Math.asin(Math.max(-1, Math.min(1, world[1] / radius))) * 180 / Math.PI;
        return "站点 #" + (index + 1) + " · 纬度 " + lat.toFixed(1) + "°";
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();

var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");
var u_round = gl.getUniformLocation(shader.program, "u_round");

var buffer = new Buffer(gl).use();
var angle = 0.8;

var frame = function () {
    angle += 0.0035;

    var matrix = new Matrix4()
        .scale(0.94, 0.94, 0.94)
        .rotate(angle, 0, 1, 0)
        .rotate(-0.42, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, 1);
    gl.uniform1f(u_round, 0);

    // 经纬线
    buffer.write(new Float32Array(lines)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, lines.length / 6);

    // 点云：大小随屏幕高度微调
    gl.uniform1f(u_size, Math.max(2.5, el.clientHeight / 240));
    gl.uniform1f(u_round, 1);
    buffer.write(new Float32Array(points)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.POINTS, 0, points.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();


