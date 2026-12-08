import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec3 a_color;\n" +
    "attribute float a_size;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec4 temp = u_matrix * vec4(a_position, 1.0);\n" +
    "    temp.z = -1.0 * temp.z;\n" +
    "    float dist = 5.0;\n" +
    "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
    "    gl_PointSize = u_size * a_size;\n" +
    "    v_color = a_color;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "    float d = length(c);\n" +
    "    if (d > 0.5) discard;\n" +
    "    float alpha = pow(max(0.0, 1.0 - d * 2.0), 1.8);\n" +
    "    gl_FragColor = vec4(v_color, alpha);\n" +
    "}";

var seed = 20261127;
var random = function () {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
};

var points = [];
var arms = 4;
var count = 3400;

var colorOf = function (t) {
    // 核心暖白 → 中段橙红 → 外缘蓝紫
    var r, g, b;
    if (t < 0.45) {
        var k = t / 0.45;
        r = 1.0 - k * 0.0;
        g = 0.94 - k * 0.22;
        b = 0.8 - k * 0.36;
    } else {
        var k2 = (t - 0.45) / 0.55;
        r = 1.0 - k2 * 0.45;
        g = 0.72 - k2 * 0.0;
        b = 0.44 + k2 * 0.58;
    }
    return [r, g, b];
};

var pushStar = function (x, y, z, color, size) {
    points.push(x, y, z, color[0], color[1], color[2], size);
};

for (var i = 0; i < count; i++) {
    var arm = i % arms;
    var t = Math.pow(random(), 1.75);
    var radius = 0.045 + t * 0.96;
    var angle = radius * 7.6 + arm * Math.PI * 2 / arms + (random() + random() - 1) * 0.5;
    var spread = 0.018 + t * 0.055;

    var x = Math.cos(angle) * radius + (random() - 0.5) * spread;
    var z = Math.sin(angle) * radius + (random() - 0.5) * spread;
    var y = (random() + random() - 1) * (0.07 - t * 0.055);

    pushStar(x, y, z, colorOf(t), 1.9 + random() * 1.7);
}

// 星系核心：几层柔光叠加
pushStar(0, 0, 0, [1.0, 0.92, 0.7], 10);
pushStar(0, 0, 0, [1.0, 0.8, 0.5], 26);
pushStar(0, 0.01, 0, [1.0, 0.86, 0.6], 60);

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\" style=\"color:#eef4ff\"><h3 style=\"color:#ffffff\">旋涡星系</h3><p style=\"color:rgba(226,236,255,0.66)\">3400 个粒子 · 四条旋臂</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.disable(gl.DEPTH_TEST);
gl.enable(gl.BLEND);
gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
gl.clearColor(0.028, 0.042, 0.1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "galaxy",
    label: "旋涡星系",
    detail: "3400 个粒子 · 四条旋臂",
    data: points,
    stride: 7,
    mode: "points",
    instance: true,
    pointSize: 6,
    hitRadius: 7,
    instanceLabel: function (index, world) {
        if (index >= count) return "星系核心";
        var arm = index % arms + 1;
        var radius = Math.sqrt(world[0] * world[0] + world[2] * world[2]);
        return "旋臂 " + arm + " · 半径 " + radius.toFixed(2);
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var a_size = gl.getAttribLocation(shader.program, "a_size");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");

var buffer = new Buffer(gl).use();
var angle = 0.0;

var frame = function () {
    angle += 0.0022;

    var matrix = new Matrix4()
        .scale(0.9, 0.9, 0.9)
        .rotate(angle, 0, 1, 0)
        .rotate(-0.58, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, Math.max(1.6, el.clientHeight / 360));

    buffer.write(new Float32Array(points))
        .divide(a_position, 3, 7, 0)
        .divide(a_color, 3, 7, 3)
        .divide(a_size, 1, 7, 6);

    gl.drawArrays(gl.POINTS, 0, points.length / 7);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
