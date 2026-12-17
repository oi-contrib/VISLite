import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var points = [[24, 32], [38, 68], [58, 44], [72, 78], [84, 58], [46, 84], [66, 22], [30, 52]];

function draw(ctx) {
    var p = ctx.p, h = ctx.h, state = ctx.state;
    var box = { left: 70, top: 88, width: ctx.w - 112, height: h - 148, bottom: h - 60 };

    var scaleX = function (v) { return box.left + box.width * v / 100; };
    var scaleY = function (v) { return box.bottom - box.height * v / 100; };

    for (var g = 1; g < 5; g++) {
        K.line(p, box.left + box.width * g / 5, box.top, box.left + box.width * g / 5, box.bottom, "#edf1f7", 1);
        K.line(p, box.left, box.top + box.height * g / 5, box.left + box.width, box.top + box.height * g / 5, "#edf1f7", 1);
    }

    for (var i = 0; i < points.length; i++) {
        var x = scaleX(points[i][0]), y = scaleY(points[i][1]);
        var col = K.color(i % K.PALETTE.length);

        // 外圈随时间扩散，内圈是数据点本体
        p.config({ strokeStyle: col + "33", lineWidth: 2 }).strokeCircle(x, y, 8 + 16 * state.progress);
        p.config({ fillStyle: col }).fillCircle(x, y, 4);
    }

    K.text(p, "涟漪散点 · 时间驱动", 70, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "涟漪散点",
    subtitle: "VISLite Canvas · scatter",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});