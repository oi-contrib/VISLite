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

var R = 0.6, ORB = 1.22;
var light = [-0.5, 0.5, 0.7];

var sphere = [];
for (var lat = -90; lat < 90; lat += 15) {
    for (var lon = 0; lon < 360; lon += 15) {
        var phi0 = lat * Math.PI / 180, phi1 = (lat + 15) * Math.PI / 180;
        var th0 = lon * Math.PI / 180, th1 = (lon + 15) * Math.PI / 180;

        var v = [
            [Math.cos(phi0) * Math.cos(th0), Math.sin(phi0), Math.cos(phi0) * Math.sin(th0)],
            [Math.cos(phi0) * Math.cos(th1), Math.sin(phi0), Math.cos(phi0) * Math.sin(th1)],
            [Math.cos(phi1) * Math.cos(th1), Math.sin(phi1), Math.cos(phi1) * Math.sin(th1)],
            [Math.cos(phi1) * Math.cos(th0), Math.sin(phi1), Math.cos(phi1) * Math.sin(th0)]
        ];

        [v[0], v[2], v[1], v[0], v[3], v[2]].forEach(function (p) {
            var nx = p[0], ny = p[1], nz = p[2];
            var shade = 0.5 + 0.5 * Math.max(0, nx * light[0] + ny * light[1] + nz * light[2]);
            sphere.push(p[0] * R, p[1] * R, p[2] * R, 0.2 * shade, 0.42 * shade, 0.9 * shade);
        });
    }
}

var orbit = [];
for (var i = 0; i < 90; i++) {
    var a0 = i / 90 * Math.PI * 2, a1 = (i + 1) / 90 * Math.PI * 2;
    var p0 = [Math.cos(a0) * ORB, 0, Math.sin(a0) * ORB * 0.5];
    var p1 = [Math.cos(a1) * ORB, 0, Math.sin(a1) * ORB * 0.5];
    orbit.push(p0[0], p0[1], p0[2], 0.62, 0.7, 0.82);
    orbit.push(p1[0], p1[1], p1[2], 0.62, 0.7, 0.82);
}

var moonDot = new Float32Array(6);

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>行星轨道</h3><p>球体自转 · 卫星沿椭圆运行</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "orbit-planet",
    label: "行星",
    detail: "球体 · 自转",
    data: sphere,
    stride: 6,
    mode: "triangles"
});
picker.add({
    id: "orbit-ring",
    label: "卫星轨道",
    detail: "椭圆轨道 · 90 段",
    data: orbit,
    stride: 6,
    mode: "lines"
});
picker.add({
    id: "orbit-moon",
    label: "卫星",
    detail: "每帧沿椭圆轨道移动",
    data: moonDot,
    stride: 6,
    count: 1,
    mode: "points",
    pointSize: 8,
    hitRadius: 10
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");
var u_round = gl.getUniformLocation(shader.program, "u_round");

var buffer = new Buffer(gl).use();
var spin = 0;

var frame = function () {
    spin += 0.004;

    var matrix = new Matrix4()
        .scale(0.78, 0.78, 0.78)
        .rotate(spin, 0, 1, 0)
        .rotate(0.48, 1, 0, 0);

    var moon = [Math.cos(spin * 3) * ORB, 0, Math.sin(spin * 3) * ORB * 0.5];
    moonDot[0] = moon[0]; moonDot[1] = moon[1]; moonDot[2] = moon[2];
    moonDot[3] = 0.96; moonDot[4] = 0.6; moonDot[5] = 0.18;

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    gl.uniform1f(u_round, 0);
    gl.uniform1f(u_size, 1);
    buffer.write(new Float32Array(sphere)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.TRIANGLES, 0, sphere.length / 6);

    buffer.write(new Float32Array(orbit)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, orbit.length / 6);

    gl.uniform1f(u_round, 1);
    gl.uniform1f(u_size, Math.max(6, el.clientHeight / 100));
    buffer.write(moonDot).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.POINTS, 0, 1);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
