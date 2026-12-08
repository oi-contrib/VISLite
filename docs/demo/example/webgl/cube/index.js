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

var S = 0.78;
var faces = [
    { p: [[-S, -S, S], [S, -S, S], [S, S, S], [-S, S, S]], n: [0, 0, 1], c: [0.26, 0.45, 0.94] },
    { p: [[S, -S, -S], [-S, -S, -S], [-S, S, -S], [S, S, -S]], n: [0, 0, -1], c: [0.2, 0.34, 0.72] },
    { p: [[S, -S, S], [S, -S, -S], [S, S, -S], [S, S, S]], n: [1, 0, 0], c: [0.24, 0.7, 0.6] },
    { p: [[-S, -S, -S], [-S, -S, S], [-S, S, S], [-S, S, -S]], n: [-1, 0, 0], c: [0.16, 0.52, 0.46] },
    { p: [[-S, S, S], [S, S, S], [S, S, -S], [-S, S, -S]], n: [0, 1, 0], c: [0.96, 0.66, 0.24] },
    { p: [[-S, -S, -S], [S, -S, -S], [S, -S, S], [-S, -S, S]], n: [0, -1, 0], c: [0.74, 0.45, 0.14] }
];

var vertices = [];
var faceMeshes = [];
var faceNames = ["正面", "背面", "右面", "左面", "顶面", "底面"];

faces.forEach(function (f) {
    var light = 0.58 + 0.42 * Math.abs(f.n[1] * 0.5 + f.n[2] * 0.4 + f.n[0] * 0.2);
    var c = [f.c[0] * light, f.c[1] * light, f.c[2] * light];
    var faceVertices = [];
    [0, 1, 2, 0, 2, 3].forEach(function (k) {
        vertices.push(f.p[k][0], f.p[k][1], f.p[k][2], c[0], c[1], c[2]);
        faceVertices.push(f.p[k][0], f.p[k][1], f.p[k][2]);
    });
    faceMeshes.push(faceVertices);
});

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>立方体</h3><p>六个面 · 法线明暗</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, {
    distance: 5,
    Shader: Shader,
    Buffer: Buffer
});
window.__picker = picker;

faceMeshes.forEach(function (data, index) {
    picker.add({
        id: "cube-face-" + index,
        label: faceNames[index],
        detail: "立方体 · 六个面",
        data: data,
        stride: 3,
        mode: "triangles"
    });
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0.4;

var frame = function () {
    angle += 0.005;

    var matrix = new Matrix4()
        .scale(1.0, 1.0, 1.0)
        .rotate(angle, 0, 1, 0)
        .rotate(0.45, 1, 0, 0);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

    picker.setMatrix(matrix.value());
    picker.render();

    requestAnimationFrame(frame);
};

frame();
