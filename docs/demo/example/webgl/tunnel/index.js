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

var RINGS = 26, SEG = 44;

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>隧道透视</h3><p>26 个渐远圆环 · 视差推进</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
var ringData = [];
picker.add({
    id: "tunnel",
    label: "隧道环",
    detail: "26 个渐远圆环 · 视差推进",
    data: ringData,
    stride: 6,
    mode: "lines",
    instance: true,
    instanceLabel: function (index) {
        var ring = Math.floor(index / (SEG * 2));
        return "圆环 #" + (ring + 1) + " · 共 " + RINGS + " 环";
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");

var buffer = new Buffer(gl).use();
var travel = 0;

var frame = function () {
    travel += 0.004;
    if (travel > 1) travel -= 1;

    var dynamic = ringData;
    dynamic.length = 0;
    for (var i = 0; i < RINGS; i++) {
        var z = 1.35 - i * 0.22 + travel * 0.22;
        if (z > 1.5) z -= RINGS * 0.22;

        var f = (1.35 - z) / (1.35 + RINGS * 0.22);
        var r = 0.15 + f * 1.0;
        var color = [0.2 + 0.25 * f, 0.44 + 0.32 * f, 0.96 - 0.12 * f];
        var ox = Math.sin(z * 1.1) * 0.1, oy = Math.cos(z * 0.9) * 0.08;

        for (var s = 0; s < SEG; s++) {
            var a0 = s / SEG * Math.PI * 2, a1 = (s + 1) / SEG * Math.PI * 2;
            dynamic.push(ox + Math.cos(a0) * r, oy + Math.sin(a0) * r, z, color[0], color[1], color[2]);
            dynamic.push(ox + Math.cos(a1) * r, oy + Math.sin(a1) * r, z, color[0], color[1], color[2]);
        }
    }

    var matrix = new Matrix4()
        .scale(1.15, 1.15, 1.15)
        .rotate(0.12 * Math.sin(travel * 6.28), 0, 1, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(dynamic)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, dynamic.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
