import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

// 四条业务线按季度累加
var labels = ["Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q8", "Q9", "Q10", "Q11", "Q12"];
var series = [
    [22, 28, 32, 30, 38, 42, 45, 48, 52, 55, 58, 62],
    [16, 20, 24, 26, 28, 32, 36, 38, 40, 44, 46, 50],
    [10, 12, 14, 18, 20, 22, 24, 26, 28, 30, 32, 34],
    [8, 9, 10, 12, 13, 14, 16, 17, 18, 20, 21, 22]
];
var colors = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c"];
var Y_MAX = 180;

function draw(ctx) {
    var p = ctx.p, h = ctx.h;
    var box = { left: 76, right: 42, top: 92, bottom: h - 48 };
    box.width = ctx.w - box.left - box.right;
    box.height = box.bottom - box.top;

    var scale = K.axis(p, box, labels, 0, Y_MAX, { ySteps: 4 });
    var base = new Array(labels.length).fill(0);

    for (var j = 0; j < series.length; j++) {
        var top = [];
        var i, x;
        for (i = 0; i < labels.length; i++) top[i] = base[i] + series[j][i];

        // 上沿画新一层，下沿沿上一层收回来，形成层叠带
        p.beginPath();
        for (i = 0; i < labels.length; i++) {
            x = box.left + box.width * i / (labels.length - 1);
            if (i === 0) p.moveTo(x, scale(top[i])); else p.lineTo(x, scale(top[i]));
        }
        for (i = labels.length - 1; i >= 0; i--) {
            x = box.left + box.width * i / (labels.length - 1);
            p.lineTo(x, scale(base[i]));
        }
        p.closePath();

        var gr = p.createLinearGradient(0, box.top, 0, box.bottom)
            .setColor(0, colors[j] + "d9").setColor(1, colors[j] + "35").value();
        p.config({ fillStyle: gr, strokeStyle: colors[j], lineWidth: 1.2 }).fill().stroke();

        base = top;
    }

    K.text(p, "累计规模", 44, 78, 11, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "渐变堆叠面积",
    subtitle: "VISLite Canvas · line",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});
