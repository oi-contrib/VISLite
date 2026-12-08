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

var R = 0.46, turns = 7.5, tube = 0.085, steps = 420, radial = 8;

var center = function (t) {
    var a = t * Math.PI * 2 * turns;
    return [Math.cos(a) * R, -1.0 + t * 2.0, Math.sin(a) * R];
};

var vertices = [];

for (var i = 0; i < steps; i++) {
    var t0 = i / steps, t1 = (i + 1) / steps;
    var c0 = center(t0), c1 = center(t1);
    var tan = [c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]];
    var norm = [c0[0], 0, c0[2]];

    var len = Math.sqrt(norm[0] * norm[0] + norm[2] * norm[2]) || 1;
    norm = [norm[0] / len, 0, norm[2] / len];

    var bin = [
        tan[1] * norm[2] - tan[2] * norm[1],
        tan[2] * norm[0] - tan[0] * norm[2],
        tan[0] * norm[1] - tan[1] * norm[0]
    ];
    var bl = Math.sqrt(bin[0] * bin[0] + bin[1] * bin[1] + bin[2] * bin[2]) || 1;
    bin = [bin[0] / bl, bin[1] / bl, bin[2] / bl];

    var ring = function (c, theta) {
        var n = [norm[0], norm[1], norm[2]];
        var co = Math.cos(theta), si = Math.sin(theta);
        return [
            c[0] + (n[0] * co + bin[0] * si) * tube,
            c[1] + (n[1] * co + bin[1] * si) * tube,
            c[2] + (n[2] * co + bin[2] * si) * tube
        ];
    };

    for (var r = 0; r < radial; r++) {
        var a0 = r / radial * Math.PI * 2, a1 = (r + 1) / radial * Math.PI * 2;
        var shade = 0.55 + 0.45 * Math.abs(Math.cos(a0 - 0.8));
        var color = [0.24 * shade, 0.52 * shade, 0.95 * shade];

        var p00 = ring(c0, a0), p01 = ring(c0, a1), p10 = ring(c1, a0), p11 = ring(c1, a1);
        [p00, p10, p11, p00, p11, p01].forEach(function (p) {
            vertices.push(p[0], p[1], p[2], color[0], color[1], color[2]);
        });
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>螺旋弹簧</h3><p>7.5 圈 · 管状螺旋线</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "spring",
    label: "螺旋弹簧",
    detail: "7.5 圈 · 管状螺旋线",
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
        .scale(0.95, 0.95, 0.95)
        .rotate(angle, 0, 1, 0)
        .rotate(0.3, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();

