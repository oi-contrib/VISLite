import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec3 a_color;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "uniform float u_round;\n" +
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

var turns = 3;
var steps = 150;
var helixR = 0.86;
var height = 1.25;

var colorA = [0.16, 0.66, 0.96];
var colorB = [0.86, 0.32, 0.72];
var colorRung = [0.74, 0.8, 0.92];

var backbone = [];
var rungs = [];
var nodes = [];

var posOf = function (i, offset) {
    var t = i / steps;
    var angle = t * turns * Math.PI * 2 + offset;
    return [
        Math.cos(angle) * helixR,
        -height + t * height * 2,
        Math.sin(angle) * helixR
    ];
};

for (var i = 0; i < steps; i++) {
    var a0 = posOf(i, 0), a1 = posOf(i + 1, 0);
    var b0 = posOf(i, Math.PI), b1 = posOf(i + 1, Math.PI);

    // 两条主链
    backbone.push(a0[0], a0[1], a0[2], colorA[0], colorA[1], colorA[2]);
    backbone.push(a1[0], a1[1], a1[2], colorA[0], colorA[1], colorA[2]);
    backbone.push(b0[0], b0[1], b0[2], colorB[0], colorB[1], colorB[2]);
    backbone.push(b1[0], b1[1], b1[2], colorB[0], colorB[1], colorB[2]);

    // 横向碱基对
    if (i % 6 === 0) {
        rungs.push(a0[0], a0[1], a0[2], colorRung[0], colorRung[1], colorRung[2]);
        rungs.push(b0[0], b0[1], b0[2], colorRung[0], colorRung[1], colorRung[2]);
    }

    // 节点
    if (i % 6 === 0) {
        nodes.push(a0[0], a0[1], a0[2], colorA[0], colorA[1], colorA[2]);
        nodes.push(b0[0], b0[1], b0[2], colorB[0], colorB[1], colorB[2]);
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>双螺旋结构</h3><p>3 圈 · 25 组碱基对</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "helix-backbone",
    label: "双螺旋主链",
    detail: "3 圈 · 两条磷酸骨架",
    data: backbone,
    stride: 6,
    mode: "lines"
});
picker.add({
    id: "helix-rungs",
    label: "碱基对",
    detail: "25 组横向连接",
    data: rungs,
    stride: 6,
    mode: "lines",
    instance: true,
    instanceLabel: function (index) {
        return "碱基对 #" + (Math.floor(index / 2) + 1);
    }
});
picker.add({
    id: "helix-nodes",
    label: "骨架节点",
    detail: "两条主链上的节点",
    data: nodes,
    stride: 6,
    mode: "points",
    instance: true,
    pointSize: 5,
    hitRadius: 7,
    instanceLabel: function (index) {
        return "节点 #" + (index + 1);
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");
var u_round = gl.getUniformLocation(shader.program, "u_round");

var buffer = new Buffer(gl).use();
var angle = 0.5;

var frame = function () {
    angle += 0.004;

    var matrix = new Matrix4()
        .scale(0.62, 0.62, 0.62)
        .rotate(angle, 0, 1, 0)
        .rotate(0.28, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, 1);
    gl.uniform1f(u_round, 0);

    buffer.write(new Float32Array(backbone)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, backbone.length / 6);

    buffer.write(new Float32Array(rungs)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, rungs.length / 6);

    gl.uniform1f(u_size, 5);
    gl.uniform1f(u_round, 1);
    buffer.write(new Float32Array(nodes)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.POINTS, 0, nodes.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();


