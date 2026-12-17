import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var ROWS = 7, COLS = 14;
var WEEK = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
var HOURS = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22", "", ""];

function draw(ctx) {
    var p = ctx.p, w = ctx.w, h = ctx.h;
    var box = { left: 96, top: 104, width: w - 196, height: h - 190 };
    var i, j, x, y, v;

    for (j = 0; j < COLS; j++) K.text(p, HOURS[j], box.left + box.width * (j + 0.5) / COLS, box.top - 12, 8, "#98a4b5", 400, "center");
    for (i = 0; i < ROWS; i++) K.text(p, WEEK[i], box.left - 14, box.top + box.height * (i + 0.5) / ROWS, 9, "#52627a", 400, "right");

    for (i = 0; i < ROWS; i++) {
        for (j = 0; j < COLS; j++) {
            v = K.clamp(0.5 + 0.5 * Math.sin(i * 0.9 + j * 0.7) * Math.cos(j * 0.2), 0, 1);
            x = box.left + box.width * j / COLS;
            y = box.top + box.height * i / ROWS;
            p.config({ fillStyle: "rgba(59,108,246," + (0.06 + v * 0.88).toFixed(3) + ")", rectRadius: 3 })
                .fillRect(x + 2, y + 2, box.width / COLS - 4, box.height / ROWS - 4);
        }
    }

    // 色阶图例
    var lx = box.left + box.width - 118, ly = box.top + box.height + 22;
    for (var s = 0; s < 60; s++) {
        p.config({ fillStyle: "rgba(59,108,246," + (0.06 + s / 59 * 0.88).toFixed(3) + ")" })
            .fillRect(lx + s * 1.4, ly, 1.6, 7);
    }
    K.text(p, "低", lx - 12, ly + 4, 9, "#98a4b5", 400, "right");
    K.text(p, "高", lx + 88, ly + 4, 9, "#98a4b5", 400, "left");

    K.text(p, "热力密度 · 14 × 7 时段", 44, 80, 10, "#98a4b5");
}

window.renderCanvasExample(content, Canvas, {
    title: "笛卡尔热力图",
    subtitle: "VISLite Canvas · heatmap",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});
