import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import orbitControl from "vislite/orbit";
import geometry from "vislite/geometry";

var box = geometry.box;
var sphere = geometry.sphere;
var cylinder = geometry.cylinder;
var torus = geometry.torus;
var plane = geometry.plane;

// 顶点：位置 + 法线交错存放（stride = 6），索引单独一份
function pack(geo) {
    var n = geo.position.length / 3;
    var data = new Float32Array(n * 6);
    for (var i = 0; i < n; i++) {
        data[i * 6] = geo.position[i * 3];
        data[i * 6 + 1] = geo.position[i * 3 + 1];
        data[i * 6 + 2] = geo.position[i * 3 + 2];
        data[i * 6 + 3] = geo.normal[i * 3];
        data[i * 6 + 4] = geo.normal[i * 3 + 1];
        data[i * 6 + 5] = geo.normal[i * 3 + 2];
    }
    return { data: data, index: geo.index };
}

// plane 生成的是 xoy 平面（朝向 +z），这里转成 xoz 地面：y 置 0、法线朝上。
// 返回结构和 box / sphere 等保持一致，好统一交给 pack
function ground(size, segments) {
    var geo = plane(size, size, segments, segments);
    var count = geo.position.length / 3;
    var position = new Float32Array(count * 3);
    var normal = new Float32Array(count * 3);
    for (var i = 0; i < count; i++) {
        position[i * 3] = geo.position[i * 3];
        position[i * 3 + 1] = 0;
        position[i * 3 + 2] = geo.position[i * 3 + 1];
        normal[i * 3] = 0;
        normal[i * 3 + 1] = 1;
        normal[i * 3 + 2] = 0;
    }
    return { position: position, normal: normal, index: geo.index };
}

// 绕 y 轴把几何体本身转一个角度（位置和法线一起转），
// 这样圆环的环面能正对镜头，而不用在渲染时给某个物体单独套一层矩阵
function turnY(geo, deg) {
    var c = Math.cos(deg), s = Math.sin(deg);
    var p = new Float32Array(geo.position), n = new Float32Array(geo.normal);
    for (var i = 0; i < p.length; i += 3) {
        var x = p[i], z = p[i + 2];
        p[i] = x * c + z * s;
        p[i + 2] = -x * s + z * c;
    }
    for (var j = 0; j < n.length; j += 3) {
        var nx = n[j], nz = n[j + 2];
        n[j] = nx * c + nz * s;
        n[j + 2] = -nx * s + nz * c;
    }
    return { position: p, normal: n, index: geo.index };
}

var BG = [0.965, 0.975, 0.99];

var items = [
    { geo: box(0.54, 0.54, 0.54), x: -1.45, y: -0.23, color: [0.26, 0.48, 0.95] },
    // 圆锥 = 顶部半径为 0 的圆柱，geometry 里不用单独再写一份
    { geo: cylinder(0, 0.28, 0.66, 40), x: -0.72, y: -0.17, color: [0.94, 0.42, 0.42] },
    { geo: sphere(0.31, 44, 26), x: 0, y: -0.19, color: [0.20, 0.72, 0.56] },
    { geo: cylinder(0.25, 0.25, 0.68, 40), x: 0.72, y: -0.16, color: [0.96, 0.66, 0.20] },
    // 圆环默认的轴朝向是侧对镜头的，转 90° 才能看见中间的孔
    { geo: turnY(torus(0.30, 0.11, 22, 52), Math.PI * 0.5), x: 1.45, y: -0.09, color: [0.56, 0.42, 0.94] },
    // 地面固定不动（不参与旋转），边缘在着色器里淡出到背景，避免出现一条硬边
    { geo: ground(12, 12), x: 0, y: -0.5, color: [0.87, 0.90, 0.96], fixed: true }
];

items.forEach(function (it) { it.packed = pack(it.geo); });

var vertexSource = "attribute vec3 a_position;\n" +
    "attribute vec3 a_normal;\n" +
    "uniform mat4 u_matrix;\n" +
    "uniform mat4 u_model;\n" +
    "uniform mat3 u_normal;\n" +
    "varying vec3 v_normal;\n" +
    "varying vec3 v_world;\n" +
    "void main()\n" +
    "{\n" +
    "    gl_Position = u_matrix * vec4(a_position, 1.0);\n" +
    "    v_normal = u_normal * a_normal;\n" +
    "    v_world = (u_model * vec4(a_position, 1.0)).xyz;\n" +
    "}";

// 五个几何体各自的接地阴影：中心 xz + 半径，交给地面着色器算法线软化
var SHADOWS = [
    [-1.60, 0.0, 0.50],
    [-0.80, 0.0, 0.40],
    [0.0, 0.0, 0.40],
    [0.80, 0.0, 0.36],
    [1.60, 0.0, 0.46]
];

var fragmentSource = "precision mediump float;\n" +
    "varying vec3 v_normal;\n" +
    "varying vec3 v_world;\n" +
    "uniform vec3 u_color;\n" +
    "uniform vec3 u_bg;\n" +
    "uniform float u_fade;\n" +
    "uniform vec3 u_shadow[5];\n" +
    "void main()\n" +
    "{\n" +
    "    vec3 n = normalize(v_normal);\n" +
    "    vec3 V = vec3(0.0, 0.0, 1.0);\n" +
    "    vec3 L1 = normalize(vec3(0.45, 0.72, 0.72));\n" +
    "    vec3 L2 = normalize(vec3(-0.62, 0.38, 0.48));\n" +
    "    float diff = max(dot(n, L1), 0.0);\n" +
    "    float fill = max(dot(n, L2), 0.0);\n" +
    "    vec3 amb = mix(vec3(0.34, 0.35, 0.40), vec3(0.80, 0.84, 0.90), 0.5 + 0.5 * n.y);\n" +
    "    vec3 H = normalize(L1 + V);\n" +
    "    float spec = pow(max(dot(n, H), 0.0), 46.0) * 0.40;\n" +
    "    float fres = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0) * 0.16;\n" +
    "    vec3 c = u_color * (amb * 0.62 + diff * 0.74 + fill * 0.16) + vec3(spec + fres);\n" +
    "    if (u_fade > 0.0) {\n" +
    "        float d = length(v_world.xz);\n" +
    "        float shade = 0.0;\n" +
    "        for (int i = 0; i < 5; i++) {\n" +
    "            float dd = length(v_world.xz - u_shadow[i].xy);\n" +
    "            shade = max(shade, 1.0 - smoothstep(u_shadow[i].z * 0.18, u_shadow[i].z, dd));\n" +
    "        }\n" +
    "        c *= 1.0 - shade * 0.44;\n" +
    "        c = mix(c, u_bg, smoothstep(u_fade * 0.22, u_fade, d));\n" +
    "    }\n" +
    "    gl_FragColor = vec4(min(c, vec3(1.0)), 1.0);\n" +
    "}";

var el = document.getElementById("content");
// 标题只由 index.html 里的 .overlay 提供，这里再插一份会和它叠成双影
el.insertAdjacentHTML("beforeend",
    "<div class=\"hint\">拖拽旋转 · 滚轮缩放 · 双击复位</div>");

var gl = getWebGLContext(el, 1, "aspectFill");
gl.enable(gl.DEPTH_TEST);
gl.depthFunc(gl.LEQUAL);
gl.clearColor(BG[0], BG[1], BG[2], 1);

var shader = new Shader(gl).compile(vertexSource, fragmentSource).use();
var a_position = gl.getAttribLocation(shader.program, "a_position");
var a_normal = gl.getAttribLocation(shader.program, "a_normal");
var u_matrix = gl.getUniformLocation(shader.program, "u_matrix");
var u_model = gl.getUniformLocation(shader.program, "u_model");
var u_normal = gl.getUniformLocation(shader.program, "u_normal");
var u_color = gl.getUniformLocation(shader.program, "u_color");
var u_bg = gl.getUniformLocation(shader.program, "u_bg");
var u_fade = gl.getUniformLocation(shader.program, "u_fade");
var u_shadow = gl.getUniformLocation(shader.program, "u_shadow");
gl.uniform3fv(u_shadow, new Float32Array([].concat.apply([], SHADOWS)));

items.forEach(function (it) {
    it.vbo = new Buffer(gl).use().write(it.packed.data);
    it.ibo = new Buffer(gl, true).use().write(it.packed.index);
});

var angle = 0.42;
var BASE_DISTANCE = 6.25;

// 相机和手势都来自 vislite：相机是 OrbitCamera，拖拽 / 滚轮 / 触摸交给 orbitControl，
// 这里只留「多久没人操作」这一笔记账，用来决定自转要不要继续
var camera = new OrbitCamera({
    target: [0, -0.06, 0],
    distance: BASE_DISTANCE,
    theta: 0,
    phi: 1.32,
    fov: Math.PI * 0.2,
    near: 0.1,
    far: 200
});

var canvas = el.querySelector("canvas");
if (canvas) {
    canvas.style.cursor = "grab";
    var lastGesture = 0;

    orbitControl(canvas, camera, {
        rotateSpeed: 1,
        zoomSpeed: 1,
        minDistance: BASE_DISTANCE / 2.4,
        maxDistance: BASE_DISTANCE / 0.6,
        pan: false
    });

    canvas.addEventListener("pointerdown", function () {
        lastGesture = Date.now();
    });
    canvas.addEventListener("wheel", function () {
        lastGesture = Date.now();
    }, { passive: true });
    canvas.addEventListener("dblclick", function () {
        camera.theta = 0;
        camera.phi = 1.32;
        camera.zoomTo(BASE_DISTANCE);
        lastGesture = Date.now();
    });
}

var frame = function () {
    if (Date.now() - lastGesture > 1500) angle += 0.0032;

    // aspectFill 会把视口撑成正方形（左右或上下多出、再居中等比裁切），
    // 所以比例必须跟着 VIEWPORT 走：用显示尺寸算反而会把几何体拉成竖条
    var viewport = gl.getParameter(gl.VIEWPORT);
    var aspect = viewport[3] > 0 ? viewport[2] / viewport[3] : 1;

    camera.aspect = aspect;
    // 这个示例铺了一块很大的地面，把俯仰夹在「略微俯视到略微仰视」之间，
    // 免得相机钻到地面下面被地板挡住
    camera.phi = Math.min(1.86, Math.max(0.7, camera.phi));
    var base = camera.matrix(); // P × V

    // 自转只作用在物体本身，平移写在旋转外层，
    // 五个物体才会排成一排，而不是被旋转带着一起绕原点转圈
    var model = new Matrix4().rotate(angle, 0, 1, 0);

    var m = model.value();
    var normalMatrix = new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]);
    var flatNormal = new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    shader.use();
    gl.uniform3fv(u_bg, BG);

    items.forEach(function (it) {
        // 平移矩阵直接写：move() 会把方向归一化，只适合「沿方向走多远」，不适合精确平移
        var offset = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, it.x, it.y, 0, 1];
        var world = new Matrix4().multiply(offset, true);

        if (!it.fixed) world.multiply(model.value(), true);

        gl.uniformMatrix4fv(u_matrix, false, base.clone().multiply(world.value(), true).value());
        gl.uniformMatrix4fv(u_model, false, world.value());
        gl.uniformMatrix3fv(u_normal, false, it.fixed ? flatNormal : normalMatrix);
        gl.uniform1f(u_fade, it.fixed ? 2.9 : 0);
        gl.uniform3fv(u_color, it.color);

        it.vbo.use().divide(a_position, 3, 6, 0).divide(a_normal, 3, 6, 3);
        it.ibo.use();
        gl.drawElements(gl.TRIANGLES, it.packed.index.length, gl.UNSIGNED_SHORT, 0);
    });

    requestAnimationFrame(frame);
};

frame();








