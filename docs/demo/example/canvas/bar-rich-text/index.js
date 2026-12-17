import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

// 天气统计：横排胶囊 + 圆点图标 + 占比条
var rows = [
    { name: "晴", days: 28, color: "#f5a623" },
    { name: "多云", days: 22, color: "#7c6cf6" },
    { name: "小雨", days: 18, color: "#3b6cf6" },
    { name: "雷阵雨", days: 14, color: "#e4635c" },
    { name: "阴", days: 10, color: "#8b98aa" },
    { name: "大风", days: 6, color: "#3fbf8f" }
];

var MAX_DAYS = 30;

function draw(ctx) {
    var p = ctx.p, h = ctx.h;
    var box = { left: 74, right: 40, top: 100, bottom: h - 52 };
    box.width = ctx.w - box.left - box.right;
    var rowH = (box.bottom - box.top) / rows.length;

    for (var i = 0; i < rows.length; i++) {
        var y = box.top + rowH * i + rowH * 0.18;

        p.config({ fillStyle: rows[i].color + "22", strokeStyle: rows[i].color }).fullCircle(box.left + 20, y + rowH * 0.28, 9);
        K.text(p, rows[i].name, box.left + 38, y + rowH * 0.18, 11, "#1f2d3d", 700, "left");
        K.text(p, rows[i].days + " 天", box.left + 38, y + rowH * 0.42, 9, "#8b98aa", 400, "left");

        p.config({ fillStyle: "#edf1f7", rectRadius: 4 }).fillRect(box.left + 112, y + rowH * 0.24, box.width - 112, 8);
        p.config({ fillStyle: rows[i].color, rectRadius: 4 }).fillRect(box.left + 112, y + rowH * 0.24, (box.width - 112) * rows[i].days / MAX_DAYS, 8);
    }

    K.text(p, "天气统计 · 富文本标签", 74, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "天气统计",
    subtitle: "VISLite Canvas · bar",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});
