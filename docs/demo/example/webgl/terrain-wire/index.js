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

var N = 34;
var span = 2.4;
var heightAt = function (x, z) {
    return 0.45 * Math.sin(x * 2.2) * Math.cos(z * 1.8)
        + 0.22 * Math.sin(x * 4.6 + z * 3.1)
        + 0.1 * Math.cos(x * 7.2 - z * 5.4);
};

var colorOf = function (y) {
    var t = Math.max(0, Math.min(1, (y + 0.6) / 1.2));
    if (t < 0.5) {
        var k = t / 0.5;
        return [0.1 + k * 0.15, 0.45 + k * 0.35, 0.95 - k * 0.1];
    }
    var k2 = (t - 0.5) / 0.5;
    return [0.25 + k2 * 0.7, 0.8 - k2 * 0.25, 0.85 - k2 * 0.55];
};

var vertices = [];
var push = function (x, y, z) {
    var c = colorOf(y);
    vertices.push(x, y, z, c[0], c[1], c[2]);
};

for (var r = 0; r < N; r++) {
    for (var c = 0; c < N - 1; c++) {
        var x0 = (c / (N - 1) - 0.5) * span, x1 = ((c + 1) / (N - 1) - 0.5) * span;
        var z0 = (r / (N - 1) - 0.5) * span;
        push(x0, heightAt(x0, z0), z0);
        push(x1, heightAt(x1, z0), z0);
    }
}

for (var cc = 0; cc < N; cc++) {
    for (var rr = 0; rr < N - 1; rr++) {
        var zz0 = (rr / (N - 1) - 0.5) * span, zz1 = ((rr + 1) / (N - 1) - 0.5) * span;
        var xx = (cc / (N - 1) - 0.5) * span;
        push(xx, heightAt(xx, zz0), zz0);
        push(xx, heightAt(xx, zz1), zz1);
    }
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>线框地形</h3><p>34 × 34 网格 · 高程着色</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "terrain-wire",
    label: "线框地形",
    detail: "34 × 34 网格 · 高程着色",
    data: vertices,
    stride: 6,
    mode: "lines"
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var angle = 0.6;

var frame = function () {
    angle += 0.0025;

    var matrix = new Matrix4()
        .scale(0.66, 0.66, 0.66)
        .rotate(angle, 0, 1, 0)
        .rotate(0.72, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(vertices)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, vertices.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();


