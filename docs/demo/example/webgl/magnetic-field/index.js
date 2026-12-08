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

var lines = [];
var shellLines = [[], [], []];
var shells = [0.55, 0.85, 1.15];

for (var s = 0; s < shells.length; s++) {
    var L = shells[s];
    var color = [0.2 + s * 0.06, 0.5 + s * 0.05, 0.92 - s * 0.1];

    for (var a = 0; a < 8; a++) {
        var phi = a / 8 * Math.PI * 2;
        var prev = null;

        for (var k = 0; k <= 70; k++) {
            var theta = 0.16 + k / 70 * (Math.PI - 0.32);
            var r = L * Math.sin(theta) * Math.sin(theta);
            var p = [
                r * Math.sin(theta) * Math.cos(phi),
                r * Math.cos(theta),
                r * Math.sin(theta) * Math.sin(phi)
            ];

            if (prev) {
                lines.push(prev[0], prev[1], prev[2], color[0], color[1], color[2]);
                lines.push(p[0], p[1], p[2], color[0], color[1], color[2]);
                shellLines[s].push(prev[0], prev[1], prev[2]);
                shellLines[s].push(p[0], p[1], p[2]);
            }
            prev = p;
        }
    }
}

// 磁轴
for (var y = -0.5; y <= 0.5; y += 0.02) {
    lines.push(0, y, 0, 0.95, 0.55, 0.2);
    lines.push(0, y + 0.02, 0, 0.95, 0.55, 0.2);
}

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>偶极磁场</h3><p>三层磁力线 · 八个经度方向</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
["内层", "中层", "外层"].forEach(function (name, index) {
    picker.add({
        id: "magnetic-field-" + index,
        label: name + "磁力线",
        detail: "8 条经度方向 · 球面磁力线",
        data: shellLines[index],
        stride: 3,
        mode: "lines"
    });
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
        .scale(0.98, 0.98, 0.98)
        .rotate(angle, 0, 1, 0)
        .rotate(0.4, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());

    buffer.write(new Float32Array(lines)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, lines.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
