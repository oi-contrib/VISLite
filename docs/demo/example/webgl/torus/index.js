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

var majorR = 0.58, tubeR = 0.23;
var majorStep = 60, tubeStep = 24;
var vertices = [];

var pointOf = function (u, v) {
    var cu = Math.cos(u), su = Math.sin(u);
    var cv = Math.cos(v), sv = Math.sin(v);
    return [
        (majorR + tubeR * cv) * cu,
        tubeR * sv,
        (majorR + tubeR * cv) * su
    ];
};

// 环面顶点色：环向蓝紫渐变 + 管向明暗，旋转时像有高光
var pushVertex = function (p, u, v) {
    // 用三个相位错开的余弦做环向渐变，首尾自然衔接
    var shade = 0.52 + 0.48 * Math.pow(Math.max(0, Math.cos(v + 0.9)), 1.4);

    var r = 0.36 + 0.24 * Math.sin(u);
    var g = 0.56 + 0.2 * Math.sin(u + 2.1);
    var b = 0.86 + 0.14 * Math.sin(u + 4.2);

    vertices.push(p[0], p[1], p[2],
        Math.min(1, r * shade + 0.05),
        Math.min(1, g * shade + 0.07),
        Math.min(1, b * shade + 0.1));
};

for (var iu = 0; iu < majorStep; iu++) {
    for (var iv = 0; iv < tubeStep; iv++) {
        var u0 = iu / majorStep * Math.PI * 2, u1 = (iu + 1) / majorStep * Math.PI * 2;
        var v0 = iv / tubeStep * Math.PI * 2, v1 = (iv + 1) / tubeStep * Math.PI * 2;

        var p00 = pointOf(u0, v0), p01 = pointOf(u0, v1);
        var p10 = pointOf(u1, v0), p11 = pointOf(u1, v1);

        pushVertex(p00, u0, v0); pushVertex(p10, u1, v0); pushVertex(p11, u1, v1);
        pushVertex(p00, u0, v0); pushVertex(p11, u1, v1); pushVertex(p01, u0, v1);
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>环面曲面</h3><p>60 × 24 网格 · 顶点渐变</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "torus",
    label: "环面曲面",
    detail: "60 × 24 网格 · 顶点渐变",
    data: vertices,
    stride: 6,
    mode: "triangles"
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0.4;

var frame = function () {
    angle += 0.0035;

    var matrix = new Matrix4()
        .scale(0.92, 0.92, 0.92)
        .rotate(angle, 0, 1, 0)
        .rotate(0.62, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices))
        .divide(a_position, 3, 6, 0)
        .divide(a_color, 3, 6, 3);

    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();

