import { getWebGLContext, Shader, Buffer, Matrix4 } from "vislite";
import OrbitCamera from "vislite/camera";
import geometry from "vislite/geometry";
import orbitControl from "vislite/orbit";
import pick from "vislite/pick";

// 公共工具（tools/webgl）通过 window 拿这些能力，避免在 classic script 里重复 import：
// Matrix4 / Shader / Buffer 是绘图基础，轨道手势（orbit）与屏幕拾取（pick）直接用 vislite 子模块
window.getWebGLContext = getWebGLContext;
window.Shader = Shader;
window.Buffer = Buffer;
window.Matrix4 = Matrix4;
window.VLOrbit = orbitControl;
window.VLCamera = OrbitCamera;
window.VLGeometry = geometry;
window.VLPick = pick;

var L = window.WGLit;
var G = window.WGGeometry;
var C = window.WGColor;

var SPAN = 2.4, GRID = 60, WIRE = 26;
var THICK = 0.26;       // 地表做成一块有厚度的地块，边缘是一圈岩层

// ---------- 高程函数：三层正弦叠加，起伏自然不呆板 ----------
var heightAt = function (x, z) {
    return 0.42 * Math.sin(x * 2.2) * Math.cos(z * 1.8)
        + 0.20 * Math.sin(x * 4.6 + z * 3.1)
        + 0.09 * Math.cos(x * 7.2 - z * 5.4);
};

// 低处深海蓝 → 高处雪白，像真实地形图的分层设色
var colorOf = function (y) {
    var t = Math.max(0, Math.min(1, (y + 0.55) / 1.05));
    if (t < 0.55) {
        var k = t / 0.55;
        return [0.09 + k * 0.16, 0.34 + k * 0.46, 0.72 + k * 0.24];
    }
    var k2 = (t - 0.55) / 0.45;
    return [0.25 + k2 * 0.72, 0.80 + k2 * 0.18, 0.96 - k2 * 0.06];
};

var rock = [0.30, 0.26, 0.24];
var rockBottom = function (y) { return C.mixColor(colorOf(y), rock, 0.62); };

var scene = window.WGScene.create(document.getElementById("content"), {
    clear: [0.976, 0.982, 0.992],
    camera: { scale: 0.70, rx: 0.66, speed: 0.0016, oy: -0.02 }
});

// ---------- 地表：带法线的实体曲面，光照把山脊和谷地分开 ----------
var HALF = SPAN / 2;

var terrain = L.surface(GRID, HALF,
    function (x, z) { return [x, heightAt(x, z), z]; },
    function (p) { return colorOf(p[1]); });
scene.lit(terrain, { shine: 0.35 });

// ---------- 底面：把整块地表往下拉出一个厚度 ----------
scene.lit(L.surface(GRID, HALF,
    function (x, z) { return [x, heightAt(x, z) - THICK, z]; },
    function (p) { return rockBottom(p[1] + THICK); }), { shine: 0.12 });

// ---------- 四壁：竖直切面，把上下两片接起来（岩层断面） ----------
function wallMesh(fixed, alongX, nx, nz) {
    var geo = { pos: [], nrm: [], col: [] };
    var N = 80;

    function push(p, c) {
        geo.pos.push(p[0], p[1], p[2]);
        geo.nrm.push(nx, 0, nz);
        geo.col.push(c[0], c[1], c[2]);
    }

    for (var i = 0; i < N; i++) {
        var t0 = i / N * SPAN - HALF, t1 = (i + 1) / N * SPAN - HALF;
        var x0 = alongX ? t0 : fixed, z0 = alongX ? fixed : t0;
        var x1 = alongX ? t1 : fixed, z1 = alongX ? fixed : t1;

        var yTop0 = heightAt(x0, z0), yTop1 = heightAt(x1, z1);
        var cTop = C.mixColor(colorOf(yTop0), rock, 0.45);
        var cBot = C.mixColor(colorOf(yTop0 - THICK), rock, 0.78);
        var cTop1 = C.mixColor(colorOf(yTop1), rock, 0.45);
        var cBot1 = C.mixColor(colorOf(yTop1 - THICK), rock, 0.78);

        var a = [x0, yTop0, z0], b = [x1, yTop1, z1];
        var d = [x1, yTop1 - THICK, z1], c = [x0, yTop0 - THICK, z0];

        push(a, cTop); push(b, cTop1); push(d, cBot1);
        push(a, cTop); push(d, cBot1); push(c, cBot);
    }
    return geo;
}

scene.lit(wallMesh(-HALF, true, 0, -1), { shine: 0.18 });
scene.lit(wallMesh(HALF, true, 0, 1), { shine: 0.18 });
scene.lit(wallMesh(-HALF, false, -1, 0), { shine: 0.18 });
scene.lit(wallMesh(HALF, false, 1, 0), { shine: 0.18 });

// ---------- 网格线：贴着地表铺一层细线，保留“线框地图”的味道 ----------
var lp = [], lc = [];
var lineColor = [0.06, 0.16, 0.34];

for (var i = 0; i <= WIRE; i++) {
    var t = i / WIRE;
    var row = [];
    for (var j = 0; j <= WIRE * 3; j++) {
        var s = j / (WIRE * 3);
        var x = (s - 0.5) * SPAN, z = (t - 0.5) * SPAN;
        row.push([x, heightAt(x, z) + 0.006, z]);
    }
    G.lineStrip(lp, lc, row, lineColor, 0.30);

    var row2 = [];
    for (var k = 0; k <= WIRE * 3; k++) {
        var s2 = k / (WIRE * 3);
        var z2 = (s2 - 0.5) * SPAN, x2 = (t - 0.5) * SPAN;
        row2.push([x2, heightAt(x2, z2) + 0.006, z2]);
    }
    G.lineStrip(lp, lc, row2, lineColor, 0.30);
}
scene.lines(lp, lc, 0.9);

// ---------- 悬停说明 ----------
var picker = window.createWebGLInteraction(scene.gl, {
    el: document.getElementById("content"),
    Shader: Shader,
    Buffer: Buffer
});
picker.add({
    id: "terrain-wire",
    label: "线框地形",
    detail: "60 × 60 曲面 · 26 道等高网格",
    data: L.interleave(terrain.pos, terrain.col),
    stride: 6,
    mode: "triangles"
});

scene.onFrame(function (matrix) {
    picker.setMatrix(matrix.value());
    picker.render();
});

scene.start();
