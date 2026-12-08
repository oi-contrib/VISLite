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

var R = 0.72;
var uSteps = 72, vSteps = 10;
var vertices = [];

var pointOf = function (u, v) {
    return [
        (R + v * Math.cos(u / 2)) * Math.cos(u),
        v * Math.sin(u / 2),
        (R + v * Math.cos(u / 2)) * Math.sin(u)
    ];
};

var pushVertex = function (p, u, v) {
    var shade = 0.55 + 0.45 * Math.abs(v) / 0.26;

    var r = (0.34 + 0.24 * Math.sin(u)) * shade;
    var g = (0.5 + 0.2 * Math.sin(u + 2.1)) * shade;
    var b = (0.9 + 0.1 * Math.sin(u + 4.2)) * shade;

    vertices.push(p[0], p[1], p[2],
        Math.min(1, r + 0.08),
        Math.min(1, g + 0.1),
        Math.min(1, b + 0.06));
};

for (var iu = 0; iu < uSteps; iu++) {
    for (var iv = 0; iv < vSteps; iv++) {
        var u0 = iu / uSteps * Math.PI * 2, u1 = (iu + 1) / uSteps * Math.PI * 2;
        var v0 = -0.26 + iv / vSteps * 0.52, v1 = -0.26 + (iv + 1) / vSteps * 0.52;

        var p00 = pointOf(u0, v0), p01 = pointOf(u0, v1);
        var p10 = pointOf(u1, v0), p11 = pointOf(u1, v1);

        pushVertex(p00, u0, v0); pushVertex(p10, u1, v0); pushVertex(p11, u1, v1);
        pushVertex(p00, u0, v0); pushVertex(p11, u1, v1); pushVertex(p01, u0, v1);
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>莫比乌斯环</h3><p>单侧曲面 · 72 × 10 网格</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "mobius",
    label: "莫比乌斯环",
    detail: "单侧曲面 · 72 × 10 网格",
    data: vertices,
    stride: 6,
    mode: "triangles"
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0.3;

var frame = function () {
    angle += 0.0035;

    var matrix = new Matrix4()
        .scale(1.0, 1.0, 1.0)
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

