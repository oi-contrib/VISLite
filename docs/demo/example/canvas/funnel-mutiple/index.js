import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

// 两个渠道的五层转化
var groups = [
    { title: "渠道 A", data: [100, 82, 64, 48, 32], c: "#3b6cf6" },
    { title: "渠道 B", data: [90, 74, 52, 38, 22], c: "#e4635c" }
];

function draw(ctx) {
    var p = ctx.p, w = ctx.w, h = ctx.h;
    var top = 110, layerH = (h - 180) / 5;

    for (var g = 0; g < groups.length; g++) {
        var cx = w * (0.28 + g * 0.44);
        K.text(p, groups[g].title, cx, 88, 11, groups[g].c, 700, "center");

        for (var i = 0; i < groups[g].data.length; i++) {
            var r1 = Math.min(w * 0.16, 100) * groups[g].data[i] / 100;
            var r2 = Math.min(w * 0.16, 100) * (groups[g].data[i + 1] || groups[g].data[i] * 0.78) / 100;

            p.beginPath()
                .moveTo(cx - r1, top + layerH * i).lineTo(cx + r1, top + layerH * i)
                .lineTo(cx + r2, top + layerH * (i + 1) - 4).lineTo(cx - r2, top + layerH * (i + 1) - 4)
                .closePath();
            p.config({ fillStyle: K.color(i) + "d9", strokeStyle: "#ffffff", lineWidth: 1 }).fill();

            K.text(p, groups[g].data[i] + "%", cx, top + layerH * i + layerH / 2, 10, "#ffffff", 700, "center");
        }
    }
}

window.renderCanvasExample(content, Canvas, {
    title: "双漏斗对比",
    subtitle: "VISLite Canvas · funnel",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});