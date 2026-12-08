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

var R = 0.62, H = 1.56, seg = 56, rows = 12;
var light = [-0.4, 0.55, 0.73];

var vertices = [];
var point = function (theta, y) { return [Math.cos(theta) * R, y, Math.sin(theta) * R]; };
var push = function (p, nx, nz) {
    var power = Math.max(0, nx * light[0] + nz * light[2] + light[1] * 0.15);
    var shade = 0.55 + 0.45 * power;
    vertices.push(p[0], p[1], p[2], 0.28 * shade, 0.46 * shade, 0.92 * shade);
};

for (var i = 0; i < seg; i++) {
    var t0 = i / seg * Math.PI * 2, t1 = (i + 1) / seg * Math.PI * 2;
    for (var j = 0; j < rows; j++) {
        var y0 = -H / 2 + j / rows * H, y1 = -H / 2 + (j + 1) / rows * H;
        var p00 = point(t0, y0), p01 = point(t0, y1);
        var p10 = point(t1, y0), p11 = point(t1, y1);

        push(p00, Math.cos(t0), Math.sin(t0)); push(p10, Math.cos(t1), Math.sin(t1)); push(p11, Math.cos(t1), Math.sin(t1));
        push(p00, Math.cos(t0), Math.sin(t0)); push(p11, Math.cos(t1), Math.sin(t1)); push(p01, Math.cos(t0), Math.sin(t0));
    }
}

// 顶面与底面：圆心扇形，避免出现“空心”
var capColor = [0.32, 0.52, 0.9];
for (var c = 0; c < seg; c++) {
    var ca0 = c / seg * Math.PI * 2, ca1 = (c + 1) / seg * Math.PI * 2;
    var top = [Math.cos(ca0) * R, H / 2, Math.sin(ca0) * R];
    var top1 = [Math.cos(ca1) * R, H / 2, Math.sin(ca1) * R];
    var bot = [Math.cos(ca0) * R, -H / 2, Math.sin(ca0) * R];
    var bot1 = [Math.cos(ca1) * R, -H / 2, Math.sin(ca1) * R];

    [[0, H / 2, 0], top, top1].forEach(function (p) {
        vertices.push(p[0], p[1], p[2], capColor[0] * 1.08, capColor[1] * 1.08, capColor[2] * 1.08);
    });
    [[0, -H / 2, 0], bot1, bot].forEach(function (p) {
        vertices.push(p[0], p[1], p[2], capColor[0] * 0.72, capColor[1] * 0.72, capColor[2] * 0.72);
    });
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>圆柱曲面</h3><p>56 × 12 网格 · 法线光照</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "cylinder",
    label: "圆柱曲面",
    detail: "56 × 12 网格 · 法线光照",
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
        .scale(0.82, 0.82, 0.82)
        .rotate(angle, 0, 1, 0)
        .rotate(0.4, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();

