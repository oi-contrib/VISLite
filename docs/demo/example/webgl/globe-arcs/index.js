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
    "uniform float u_round;\n" +
    "varying vec3 v_color;\n" +
    "void main()\n" +
    "{\n" +
    "    if (u_round > 0.5) {\n" +
    "        vec2 c = gl_PointCoord - vec2(0.5);\n" +
    "        if (dot(c, c) > 0.25) discard;\n" +
    "    }\n" +
    "    gl_FragColor = vec4(v_color, 1.0);\n" +
    "}";

var radius = 0.8;

var toVector = function (lat, lon) {
    var phi = lat * Math.PI / 180, theta = lon * Math.PI / 180;
    return [Math.cos(phi) * Math.cos(theta), Math.sin(phi), Math.cos(phi) * Math.sin(theta)];
};

var cities = [
    { name: "北京", lat: 39.9, lon: 116.4 },
    { name: "纽约", lat: 40.7, lon: -74.0 },
    { name: "伦敦", lat: 51.5, lon: 0.0 },
    { name: "悉尼", lat: -33.9, lon: 151.2 },
    { name: "迪拜", lat: 25.2, lon: 55.3 },
    { name: "新加坡", lat: 1.35, lon: 103.8 }
];

var hub = { lat: 32.0, lon: 118.8 };

var lineColor = [0.96, 0.62, 0.2];
var hubColor = [0.95, 0.42, 0.2];
var cityColor = [0.25, 0.45, 0.92];

var arcs = [];
var routeArcs = [];
var points = [];
var pointNames = [];
var grid = [];
var sphere = [];

// 不透明球体：按法线做简单光照，让球面有体积感并遮住背面的经纬线
var light = [-0.45, 0.62, 0.64];
var lightLen = Math.sqrt(light[0] * light[0] + light[1] * light[1] + light[2] * light[2]);
light = [light[0] / lightLen, light[1] / lightLen, light[2] / lightLen];

var sphereR = radius * 0.982;
var latStep = 8, lonStep = 8;

var pushSphere = function (v) {
    var nx = v[0], ny = v[1], nz = v[2];
    var power = Math.max(0, nx * light[0] + ny * light[1] + nz * light[2]);
    var shade = 0.58 + 0.42 * power;

    sphere.push(
        v[0] * sphereR, v[1] * sphereR, v[2] * sphereR,
        0.94 * shade, 0.965 * shade, 1.0 * shade
    );
};

for (var latA = -88; latA < 88; latA += latStep) {
    for (var lonA = 0; lonA < 360; lonA += lonStep) {
        var p00 = toVector(latA, lonA);
        var p01 = toVector(latA, lonA + lonStep);
        var p10 = toVector(latA + latStep, lonA);
        var p11 = toVector(latA + latStep, lonA + lonStep);

        pushSphere(p00); pushSphere(p10); pushSphere(p11);
        pushSphere(p00); pushSphere(p11); pushSphere(p01);
    }
}

// 经线 / 纬线
var gridColor = [0.76, 0.82, 0.92];
var pushGrid = function (a, b) {
    grid.push(a[0], a[1], a[2], gridColor[0], gridColor[1], gridColor[2]);
    grid.push(b[0], b[1], b[2], gridColor[0], gridColor[1], gridColor[2]);
};

for (var lat = -60; lat <= 60; lat += 30) {
    var ringR = Math.cos(lat * Math.PI / 180) * radius;
    var ringY = Math.sin(lat * Math.PI / 180) * radius;

    for (var lon = 0; lon < 360; lon += 15) {
        var a0 = lon * Math.PI / 180, a1 = (lon + 15) * Math.PI / 180;
        pushGrid(
            [Math.cos(a0) * ringR, ringY, Math.sin(a0) * ringR],
            [Math.cos(a1) * ringR, ringY, Math.sin(a1) * ringR]
        );
    }
}

for (var meridian = 0; meridian < 360; meridian += 30) {
    var m = meridian * Math.PI / 180;
    for (var step = -90; step < 90; step += 10) {
        var s0 = step * Math.PI / 180, s1 = (step + 10) * Math.PI / 180;
        pushGrid(
            [Math.cos(s0) * Math.cos(m) * radius, Math.sin(s0) * radius, Math.cos(s0) * Math.sin(m) * radius],
            [Math.cos(s1) * Math.cos(m) * radius, Math.sin(s1) * radius, Math.cos(s1) * Math.sin(m) * radius]
        );
    }
}

// 南京枢纽点
var hubVector = toVector(hub.lat, hub.lon);
points.push(hubVector[0] * radius, hubVector[1] * radius, hubVector[2] * radius, hubColor[0], hubColor[1], hubColor[2]);
pointNames.push("南京");

// 每条航线：球面插值 + 抬升
cities.forEach(function (city) {
    var from = hubVector;
    var to = toVector(city.lat, city.lon);
    var routeLine = [];
    var dot = Math.max(-1, Math.min(1, from[0] * to[0] + from[1] * to[1] + from[2] * to[2]));
    var omega = Math.acos(dot);
    var arc = [];
    var steps = 26;

    for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        var s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
        var s1 = Math.sin(t * omega) / Math.sin(omega);
        var v = [
            from[0] * s0 + to[0] * s1,
            from[1] * s0 + to[1] * s1,
            from[2] * s0 + to[2] * s1
        ];
        var lift = radius * (1 + 0.24 * Math.sin(Math.PI * t));

        arc.push([v[0] * lift, v[1] * lift, v[2] * lift]);
    }

    for (var k = 0; k < arc.length - 1; k++) {
        arcs.push(arc[k][0], arc[k][1], arc[k][2], lineColor[0], lineColor[1], lineColor[2]);
        arcs.push(arc[k + 1][0], arc[k + 1][1], arc[k + 1][2], lineColor[0], lineColor[1], lineColor[2]);
        routeLine.push(arc[k][0], arc[k][1], arc[k][2]);
        routeLine.push(arc[k + 1][0], arc[k + 1][1], arc[k + 1][2]);
    }
    routeArcs.push({ name: city.name, data: routeLine });

    var toScaled = [to[0] * radius * 1.01, to[1] * radius * 1.01, to[2] * radius * 1.01];
    points.push(toScaled[0], toScaled[1], toScaled[2], cityColor[0], cityColor[1], cityColor[2]);
    pointNames.push(city.name);
});

var el = document.getElementById("content");
el.insertAdjacentHTML("beforeend",
    "<div class=\"overlay\"><h3>全球航线</h3><p>以南京为枢纽 · 6 条洲际航线</p></div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(1, 1, 1, 1);

var picker = window.createWebGLInteraction(gl, { el: el, distance: 5, Shader: Shader, Buffer: Buffer });
picker.add({
    id: "globe-arcs-earth",
    label: "地球",
    detail: "不透明球体 · 经纬线",
    data: sphere,
    stride: 6,
    mode: "triangles"
});
routeArcs.forEach(function (route, index) {
    picker.add({
        id: "globe-arcs-route-" + index,
        label: "南京 → " + route.name,
        detail: "球面大圆航线 · 26 段",
        data: route.data,
        stride: 3,
        mode: "lines"
    });
});
picker.add({
    id: "globe-arcs-points",
    label: "城市点",
    detail: "南京枢纽 + 6 个目的地",
    data: points,
    stride: 6,
    mode: "points",
    instance: true,
    pointSize: 6,
    hitRadius: 8,
    instanceLabel: function (index) {
        return pointNames[index] || "城市点";
    }
});

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_color = gl.getAttribLocation(shader.program, "a_color");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_size = gl.getUniformLocation(shader.program, "u_size");
var u_round = gl.getUniformLocation(shader.program, "u_round");

var buffer = new Buffer(gl).use();
var angle = 0.9;

var frame = function () {
    angle += 0.003;

    var matrix = new Matrix4()
        .scale(0.92, 0.92, 0.92)
        .rotate(angle, 0, 1, 0)
        .rotate(-0.4, 1, 0, 0);

    picker.setMatrix(matrix.value());
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u_matrix, false, matrix.value());
    gl.uniform1f(u_size, 1);
    gl.uniform1f(u_round, 0);

    buffer.write(new Float32Array(sphere)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.TRIANGLES, 0, sphere.length / 6);

    buffer.write(new Float32Array(grid)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, grid.length / 6);

    buffer.write(new Float32Array(arcs)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.LINES, 0, arcs.length / 6);

    gl.uniform1f(u_size, 5.5);
    gl.uniform1f(u_round, 1);
    buffer.write(new Float32Array(points)).divide(a_position, 3, 6, 0).divide(a_color, 3, 6, 3);
    gl.drawArrays(gl.POINTS, 0, points.length / 6);

    picker.render();

    requestAnimationFrame(frame);
};

frame();
