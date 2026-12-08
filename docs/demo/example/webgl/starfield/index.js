import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec3 a_color;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec4 temp = u_matrix * vec4(a_position, 1.0);\n" +
    "    temp.z = -1.0 * temp.z;\n" +
    "    float dist = 5.0;\n" +
    "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
    "    gl_PointSize = u_size;\n" +
    "    v_color = a_color;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "    if (dot(c, c) > 0.25) discard;\n" +
    "    gl_FragColor = vec4(v_color, 1.0);\n" +
    "}";

var COUNT = 520;
var span = 1.9;
var stars = [];

for (var i = 0; i < COUNT; i++) {
    stars.push({
        x: (Math.random() - 0.5) * span * 2,
        y: (Math.random() - 0.5) * span,
        z: Math.random() * 4,
        speed: 0.008 + Math.random() * 0.022,
        tone: Math.random()
    });
}

var starData = new Float32Array(COUNT * 6);

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>星流场</h3><p>520 颗星 · 纵深推进</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "starfield",
    label: "星流场",
    detail: "520 颗星 · 纵深推进",
    data: starData,
    stride: 6,
    mode: "points",
    instance: true,
    pointSize: 5,
    hitRadius: 8,
    instanceLabel: function (index, world) {
        return "星 #" + (index + 1) + " · 深度 " + (world[2] + 3).toFixed(2);
    }
});
var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");

var buffer = new Buffer(gl).use();
var angle = 0;

var frame = function () {
    angle += 0.002;

    var data = starData;
    for (var i = 0; i < COUNT; i++) {
        var s = stars[i];
        s.z -= s.speed;
        if (s.z < 0.12) {
            s.z = 4;
            s.x = (Math.random() - 0.5) * span * 2;
            s.y = (Math.random() - 0.5) * span;
        }

        var f = Math.min(1, (4 - s.z) / 3.4);
        var c = [0.2 + 0.3 * f, 0.42 + 0.35 * f, 0.92];

        data[i * 6] = s.x;
        data[i * 6 + 1] = s.y;
        data[i * 6 + 2] = s.z - 3.0;
        data[i * 6 + 3] = c[0];
        data[i * 6 + 4] = c[1];
        data[i * 6 + 5] = c[2];
    }

    var matrix = new Matrix4()
        .scale(1.0, 1.0, 1.0)
        .rotate(angle, 0, 1, 0)
        .rotate(0.25, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, Math.max(2.5, el.clientHeight / 220));

    buffer.write(data).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.POINTS, 0, COUNT);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
