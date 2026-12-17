import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

// 18 个批次，柱子按索引依次生长
var labels = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R"];
var values = [32, 42, 26, 54, 38, 62, 48, 74, 58, 44, 68, 82, 56, 36, 50, 70, 46, 60];
var MAX = 88;

function draw(ctx) {
    var p = ctx.p, h = ctx.h, state = ctx.state;
    var box = { left: 74, right: 40, top: 100, bottom: h - 52 };
    box.width = ctx.w - box.left - box.right;
    box.height = box.bottom - box.top;

    var scale = K.axis(p, box, labels, 0, MAX, { ySteps: 3 });
    var cw = box.width / labels.length;

    for (var i = 0; i < labels.length; i++) {
        // 每根柱子延后一点起飞，形成波浪式生长
        var delay = i / labels.length * 0.55;
        var local = K.clamp((state.progress - delay) / 0.45, 0, 1);
        var bh = (box.bottom - scale(values[i])) * local;
        var x = box.left + cw * i + cw * 0.18;

        K.barGrad(p, x, box.bottom - bh, cw * 0.64, bh, i % 2 ? "#8fb2ff" : "#5b8cff", [3, 3, 0, 0]);
    }

    K.text(p, "分批生长的柱状动画", 74, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "延迟生长动画",
    subtitle: "VISLite Canvas · bar",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});
