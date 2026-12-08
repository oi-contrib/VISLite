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

var R = 0.86, H = 1.62, seg = 56, rows = 10;
var vertices = [];

var at = function (theta, t) {
    var r = R * (1 - t);
    return [Math.cos(theta) * r, -H / 2 + t * H, Math.sin(theta) * r];
};

for (var i = 0; i < seg; i++) {
    var t0 = i / seg * Math.PI * 2, t1 = (i + 1) / seg * Math.PI * 2;
    for (var j = 0; j < rows; j++) {
        var a0 = j / rows, a1 = (j + 1) / rows;
        var p00 = at(t0, a0), p01 = at(t0, a1), p10 = at(t1, a0), p11 = at(t1, a1);

        var power = Math.abs(Math.cos((t0 + t1) / 2 - 0.7)) * 0.55 + 0.18;
        var shade = 0.5 + 0.5 * power;
        var c = [0.96 * shade, 0.55 * shade, 0.2 * shade];

        vertices.push(p00[0], p00[1], p00[2], c[0], c[1], c[2]);
        vertices.push(p10[0], p10[1], p10[2], c[0], c[1], c[2]);
        vertices.push(p11[0], p11[1], p11[2], c[0], c[1], c[2]);
        vertices.push(p00[0], p00[1], p00[2], c[0], c[1], c[2]);
        vertices.push(p11[0], p11[1], p11[2], c[0], c[1], c[2]);
        vertices.push(p01[0], p01[1], p01[2], c[0], c[1], c[2]);
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>圆锥曲面</h3><p>由底到顶收束 · 56 等分</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "cone",
    label: "圆锥曲面",
    detail: "56 等分 · 由底到顶收束",
    data: vertices,
    stride: 6,
    mode: "triangles"
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0;

var frame = function () {
    angle += 0.004;

    var matrix = new Matrix4()
        .scale(0.94, 0.94, 0.94)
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

