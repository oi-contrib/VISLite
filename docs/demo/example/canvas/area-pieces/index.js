import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

// 每月成交量，按高低分三段着色
var labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
var values = [30, 58, 42, 78, 64, 96, 82, 54, 70, 46, 88, 72];

function colorOf(v) {
    if (v > 75) return "#3fbf8f";
    if (v > 55) return "#f5a623";
    return "#5b8cff";
}

function draw(ctx) {
    var p = ctx.p, h = ctx.h;
    var box = { left: 76, right: 42, top: 92, bottom: h - 48 };
    box.width = ctx.w - box.left - box.right;
    box.height = box.bottom - box.top;

    var scale = K.axis(p, box, labels, 0, 110, { ySteps: 4 });

    for (var i = 0; i < values.length - 1; i++) {
        var x1 = box.left + box.width * i / (values.length - 1);
        var x2 = box.left + box.width * (i + 1) / (values.length - 1);
        var col = colorOf(values[i]);

        p.beginPath().moveTo(x1, scale(values[i])).lineTo(x2, scale(values[i + 1]))
            .lineTo(x2, box.bottom).lineTo(x1, box.bottom).closePath();
        p.config({ fillStyle: col + "66", strokeStyle: col, lineWidth: 1.4 }).fill();
        p.config({ fillStyle: col }).fillRect(x1, scale(values[i]) + 12, 2, 10);
    }

    K.text(p, "高值", box.left + 4, 78, 10, "#3fbf8f");
    K.text(p, "中值", box.left + 38, 78, 10, "#f5a623");
    K.text(p, "低值", box.left + 72, 78, 10, "#5b8cff");
}

window.renderCanvasExample(content, Canvas, {
    title: "分段面积图",
    subtitle: "VISLite Canvas · line",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});
