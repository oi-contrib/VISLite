import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var COUNT = 2200;

function draw(ctx) {
    var p = ctx.p, h = ctx.h;
    var box = { left: 70, top: 88, width: ctx.w - 112, height: h - 148, bottom: h - 60 };

    for (var i = 0; i < COUNT; i++) {
        // 低差异序列铺满画布，再叠两层正弦让点带出流动感
        var u = (i * 0.754877666) % 1;
        var v = (i * 0.569840291) % 1;
        var wave = Math.sin(u * K.TAU * 2.2 + v * 1.5) * 0.13 + Math.sin(u * K.TAU * 5.3 + 0.8) * 0.045;

        var x = box.left + box.width * u;
        var y = box.top + box.height * (0.5 + wave);
        var hue = 210 - 170 * u;

        p.config({ fillStyle: "hsla(" + hue + ",78%,58%,0.62)" }).fillCircle(x, y, 1.3 + v * 1.3);
    }

    K.text(p, "流式散点 · 按 x 渐变", 70, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "流式散点",
    subtitle: "VISLite Canvas · scatter",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});