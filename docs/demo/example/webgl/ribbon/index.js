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

var U = 64, V = 8;
var point = function (u, v) {
    var x = (u - 0.5) * 2.3;
    var y = 0.34 * Math.sin(x * 2.1 + 0.4);
    var z = v * 0.62 + 0.2 * Math.sin(x * 1.5);
    return [x, y, z];
};

var vertices = [];
for (var i = 0; i < U; i++) {
    for (var j = 0; j < V; j++) {
        var u0 = i / U, u1 = (i + 1) / U;
        var v0 = j / V - 0.5, v1 = (j + 1) / V - 0.5;
        var p00 = point(u0, v0), p01 = point(u0, v1);
        var p10 = point(u1, v0), p11 = point(u1, v1);

        var f = i / U;
        var color = [0.22 + 0.1 * f, 0.42 + 0.35 * f, 0.95 - 0.3 * f];
        [p00, p10, p11, p00, p11, p01].forEach(function (p) {
            var edge = 0.82 + 0.18 * Math.abs(v0 + v1);
            vertices.push(p[0], p[1], p[2], color[0] * edge, color[1] * edge, color[2] * edge);
        });
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>丝带曲面</h3><p>正弦摆动 + 轻微扭转</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "ribbon",
    label: "丝带曲面",
    detail: "正弦摆动 + 轻微扭转",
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
    angle += 0.003;

    var matrix = new Matrix4()
        .scale(0.92, 0.92, 0.92)
        .rotate(angle, 0, 1, 0)
        .rotate(0.5, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();

