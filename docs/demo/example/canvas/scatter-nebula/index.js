import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var COUNT = 1600;

// 固定种子，保证每次刷新星云形状一致
function makeRandom() {
    var seed = 20260416;
    return function () {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };
}

function draw(ctx) {
    var p = ctx.p, h = ctx.h;
    var box = { left: 70, top: 88, width: ctx.w - 112, height: h - 148, bottom: h - 60 };
    var random = makeRandom();
    var minSide = Math.min(box.width, box.height);

    for (var i = 0; i < COUNT; i++) {
        var angle = random() * K.TAU;
        // 指数压低半径，点向中心聚集，外围再拉成扁椭圆
        var radius = Math.pow(random(), 0.55) * minSide * 0.52;
        var gx = Math.cos(angle) * radius * 1.35;
        var gy = Math.sin(angle) * radius * 0.72;

        var x = box.left + box.width * 0.52 + gx;
        var y = box.top + box.height * 0.5 + gy;

        p.config({
            fillStyle: "rgba(" + (70 + random() * 170) + "," + (100 + random() * 120) + ",255," + (0.15 + random() * 0.55) + ")"
        }).fillCircle(x, y, 0.7 + random() * 1.8);
    }

    K.text(p, "散点星云 · 1600 点", 70, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "星云散点",
    subtitle: "VISLite Canvas · scatter",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});