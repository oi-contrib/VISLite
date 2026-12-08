import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec4 a_color;\n" +
    "uniform mat4 u_matrix;\n" +
    "varying vec4 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    vec4 temp = u_matrix * vec4(a_position, 1.0);\n" +
    "    temp.z = -1.0 * temp.z;\n" +
    "    float dist = 5.0;\n" +
    "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
    "    v_color = a_color;\n" +
    "}";

var fragmentSource = "precision mediump float;\n" +
    "uniform float u_alpha;\n" +
    "varying vec4 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    gl_FragColor = vec4(v_color.rgb, v_color.a * u_alpha);\n" +
    "}";

// 三个高斯峰叠加出的地形
var peaks = [
    { x: -0.35, y: -0.2, h: 1.15, s: 0.42 },
    { x: 0.5, y: 0.35, h: 0.85, s: 0.3 },
    { x: 0.2, y: -0.6, h: 0.55, s: 0.24 }
];

var rawHeight = function (x, y) {
    var value = 0.32;
    peaks.forEach(function (peak) {
        var dx = x - peak.x, dy = y - peak.y;
        value += peak.h * Math.exp(-(dx * dx + dy * dy) / (peak.s * peak.s * 2));
    });
    return value;
};

// 高程色带：深蓝 → 青 → 米黄 → 砖红
var palette = [
    [0.2, 0.3, 0.66],
    [0.32, 0.58, 0.86],
    [0.45, 0.79, 0.78],
    [0.96, 0.78, 0.36],
    [0.83, 0.33, 0.24]
];

var colorByRate = function (rate) {
    var t = Math.min(Math.max(rate, 0), 0.999) * (palette.length - 1);
    var index = Math.floor(t), k = t - index;
    var a = palette[index], b = palette[Math.min(index + 1, palette.length - 1)];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

var N = 48, size = 1.3, zBase = -0.5, zScale = 0.95;
var minH = Infinity, maxH = -Infinity;

var grid = [], i, j, x, y, h;
for (i = 0; i <= N; i++) {
    grid[i] = [];
    for (j = 0; j <= N; j++) {
        x = -size + (2 * size) * i / N;
        y = -size + (2 * size) * j / N;
        h = rawHeight(x / size, y / size);
        minH = Math.min(minH, h);
        maxH = Math.max(maxH, h);
        grid[i][j] = { x: x, y: y, rate: 0, raw: h };
    }
}

for (i = 0; i <= N; i++) {
    for (j = 0; j <= N; j++) {
        grid[i][j].rate = (grid[i][j].raw - minH) / (maxH - minH);
        grid[i][j].hy = zBase + grid[i][j].rate * zScale;
    }
}

var trianglePositions = [], triangleColors = [];
var pushVertex = function (point) {
    var color = colorByRate(point.rate);
    trianglePositions.push(point.x, point.hy, point.y);
    triangleColors.push(color[0], color[1], color[2], 1);
};

for (i = 0; i < N; i++) {
    for (j = 0; j < N; j++) {
        var p00 = grid[i][j], p10 = grid[i + 1][j], p01 = grid[i][j + 1], p11 = grid[i + 1][j + 1];
        pushVertex(p00); pushVertex(p10); pushVertex(p11);
        pushVertex(p00); pushVertex(p11); pushVertex(p01);
    }
}

// 每隔 4 格抽一根网格线，像等高线一样勾出骨架
var linePositions = [], lineColors = [];
var pushLine = function (a, b) {
    linePositions.push(a.x, a.hy + 0.01, a.y, b.x, b.hy + 0.01, b.y);
    lineColors.push(1, 1, 1, 0.85, 1, 1, 1, 0.85);
};
for (i = 0; i <= N; i += 4) {
    for (j = 0; j < N; j += 4) {
        pushLine(grid[i][j], grid[i][Math.min(j + 4, N)]);
        pushLine(grid[j][i], grid[Math.min(j + 4, N)][i]);
    }
}

// 底部参考平面
var floorPositions = [], floorColors = [], edge = size + 0.06;
for (var k = -4; k <= 4; k++) {
    var t = edge * k / 4;
    floorPositions.push(-edge, zBase, t, edge, zBase, t);
    floorPositions.push(t, zBase, -edge, t, zBase, edge);
    floorColors.push(0.78, 0.84, 0.93, 1, 0.78, 0.84, 0.93, 1);
}

Promise.all([Promise.resolve(vertexSource), Promise.resolve(fragmentSource)]).then(function (res) {

    var el = document.getElementById("content");
    var gl = getWebGLContext(el, 1, "aspectFill");

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(1, 1, 1, 1);

    var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
    picker.add({
        id: "surface3d-surface",
        label: "三维曲面",
        detail: function (hit) {
            return "高程 " + ((hit.world[1] - zBase) / zScale * 100).toFixed(0) + "%";
        },
        data: trianglePositions,
        stride: 3,
        mode: "triangles"
    });
    picker.add({
        id: "surface3d-lines",
        label: "等高线",
        detail: "每隔 4 格抽取的白色网格",
        data: linePositions,
        stride: 3,
        mode: "lines"
    });
    picker.add({
        id: "surface3d-floor",
        label: "参考平面",
        detail: "坐标底面的浅色网格",
        data: floorPositions,
        stride: 3,
        mode: "lines"
    });

    var shader = new Shader(gl).compile(res[0], res[1]).use();

    var a_position = gl.getAttribLocation(shader.program, "a_position");
    var a_color = gl.getAttribLocation(shader.program, "a_color");
    var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
    var u_alpha = gl.getUniformLocation(shader.program, "u_alpha");

    var buffer = new Buffer(gl).use();
    var colorBuffer = new Buffer(gl).use();

    var angle = 0.7;

    var draw = function (positions, colors, mode) {
        buffer.use().write(new Float32Array(positions)).divide(a_position, 3, 3, 0);
        colorBuffer.use().write(new Float32Array(colors)).divide(a_color, 4, 4, 0);
        gl.drawArrays(mode, 0, positions.length / 3);
    };

    var frame = function () {

        angle += 0.0032;

        var matrix = new Matrix4()
            .scale(0.56, 0.56, 0.56)
            .rotate(-0.3, 1, 0, 0)
            .rotate(angle, 0, 1, 0);

        picker.setMatrix(matrix.value());
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(u_matrix, false, matrix.value());

        gl.uniform1f(u_alpha, 1);
        draw(trianglePositions, triangleColors, gl.TRIANGLES);

        gl.uniform1f(u_alpha, 0.42);
        draw(linePositions, lineColors, gl.LINES);

        gl.uniform1f(u_alpha, 0.85);
        draw(floorPositions, floorColors, gl.LINES);

        picker.render();

        requestAnimationFrame(frame);
    };

    frame();
}).catch(function (e) {
    document.querySelector(".head p").textContent = "ERR: " + e.message;
});


