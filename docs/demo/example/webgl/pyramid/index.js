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

var S = 0.92, Y = -0.72, H = 1.66;
var base = [
    [-S, Y, S], [S, Y, S], [S, Y, -S], [-S, Y, -S]
];
var apex = [0, Y + H, 0];

var vertices = [];
var faceMeshes = [];
var face = function (a, b, c, color, name) {
    var mesh = [];
    [a, b, c].forEach(function (p) {
        vertices.push(p[0], p[1], p[2], color[0], color[1], color[2]);
        mesh.push(p[0], p[1], p[2]);
    });
    faceMeshes.push({ name: name, data: mesh });
};

for (var i = 0; i < 4; i++) {
    var shade = 0.48 + 0.52 * Math.abs(Math.cos(i * Math.PI / 2 + 0.6));
    face(base[i], base[(i + 1) % 4], apex, [0.5 * shade, 0.36 * shade, 0.9 * shade], "侧面 " + (i + 1));
}
face(base[0], base[2], base[1], [0.24, 0.22, 0.5], "底面 1");
face(base[0], base[3], base[2], [0.24, 0.22, 0.5], "底面 2");

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>四棱锥</h3><p>四个侧面 + 底面</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
faceMeshes.forEach(function (mesh, index) {
    picker.add({
        id: "pyramid-face-" + index,
        label: mesh.name,
        detail: "四棱锥 · 四个侧面 + 底面",
        data: mesh.data,
        stride: 3,
        mode: "triangles"
    });
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0.5;

var frame = function () {
    angle += 0.004;

    var matrix = new Matrix4()
        .scale(0.92, 0.92, 0.92)
        .rotate(angle, 0, 1, 0)
        .rotate(0.35, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
