import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

// 统一着色器：u_round = 1 时把方形点裁成圆，画线时传 0
var vertexSource = "attribute vec3 a_position;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform float u_size;\n" +
    "void main()\n" +
    "{\n" +
    "    vec4 temp = u_matrix * vec4(a_position, 1.0);\n" +
    "    temp.z = -1.0 * temp.z;\n" +
    "    float dist = 5.0;\n" +
    "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
    "    gl_PointSize = u_size;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "uniform vec4 u_color;\n" +
    "uniform float u_round;\n" +
    "void main()\n" +
    "{\n" +
    "    if (u_round > 0.5) {\n" +
    "        vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "        if (dot(c, c) > 0.25) discard;\n" +
    "    }\n" +
    "    gl_FragColor = u_color;\n" +
    "}";

// 固定随机种子，保证每次打开形态一致
var seed = 20261127;
var random = function () {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
};
var gaussian = function () {
    var u = Math.max(random(), 0.0001), v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

var groups = [
    { center: [-0.7, -0.45, -0.5], color: [0.23, 0.42, 0.96], count: 420 },
    { center: [0.7, -0.2, 0.55], color: [0.25, 0.75, 0.56], count: 420 },
    { center: [0.0, 0.85, 0.0], color: [0.96, 0.62, 0.2], count: 420 }
];

groups.forEach(function (group) {
    group.positions = [];
    for (var i = 0; i < group.count; i++) {
        group.positions.push(
            group.center[0] + gaussian() * 0.28,
            group.center[1] + gaussian() * 0.26,
            group.center[2] + gaussian() * 0.28
        );
    }
});

// 坐标盒与底面网格
var axisPositions = [], edge = 1.15;

[-edge, edge].forEach(function (a) {
    [-edge, edge].forEach(function (b) {
        axisPositions.push(-edge, a, b, edge, a, b);
        axisPositions.push(a, -edge, b, a, edge, b);
        axisPositions.push(a, b, -edge, a, b, edge);
    });
});

for (var g = -1; g <= 1.01; g += 0.46) {
    axisPositions.push(-edge, -edge, g, edge, -edge, g);
    axisPositions.push(g, -edge, -edge, g, -edge, edge);
}

Promise.all([Promise.resolve(vertexSource), Promise.resolve(fragmentSource)]).then(function (res) {

    var el = document.getElementById("content");

    var gl = getWebGLContext(el, 1, "aspectFill");

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(1, 1, 1, 1);

    var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
    groups.forEach(function (group, index) {
        picker.add({
            id: "scatter3d-" + index,
            label: ["蓝色簇", "绿色簇", "橙色簇"][index],
            detail: "420 个点 · 正态分布",
            data: group.positions,
            stride: 3,
            mode: "points",
            instance: true,
            pointSize: 6,
            hitRadius: 7
        });
    });

    var shader = new Shader(gl).compile(res[0], res[1]).use();

    var a_position = gl.getAttribLocation(shader.program, "a_position");
    var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
    var u_color = gl.getUniformLocation(shader.program, "u_color");
    var u_size = gl.getUniformLocation(shader.program, "u_size");
    var u_round = gl.getUniformLocation(shader.program, "u_round");

    var buffer = new Buffer(gl).use();
    var angle = 0.6;

    var frame = function () {

        angle += 0.004;

        var matrix = new Matrix4()
            .scale(0.5, 0.5, 0.5)
            .rotate(angle, 0, 1, 0)
            .rotate(-0.32, 1, 0, 0);

        picker.setMatrix(matrix.value());
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.uniformMatrix4fv(u_matrix, false, matrix.value());
        gl.uniform1f(u_size, 1);
        gl.uniform1f(u_round, 0);
        gl.uniform4f(u_color, 0.86, 0.9, 0.96, 1);
        buffer.write(new Float32Array(axisPositions)).divide(a_position, 3, 3, 0);
        gl.drawArrays(gl.LINES, 0, axisPositions.length / 3);

        gl.uniform1f(u_size, 6);
        gl.uniform1f(u_round, 1);

        for (var i = 0; i < groups.length; i++) {
            gl.uniform4f(u_color, groups[i].color[0], groups[i].color[1], groups[i].color[2], 1);
            buffer.write(new Float32Array(groups[i].positions)).divide(a_position, 3, 3, 0);
            gl.drawArrays(gl.POINTS, 0, groups[i].positions.length / 3);
        }

        picker.render();

        requestAnimationFrame(frame);
    };

    frame();
}).catch(function (e) {
    document.querySelector(".head p").textContent = "ERR: " + e.message;
});

