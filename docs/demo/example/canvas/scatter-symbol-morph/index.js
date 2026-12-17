import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var shapes = ["Square", "Circle", "Triangle"];

function draw(ctx) {
    var p = ctx.p, w = ctx.w, h = ctx.h;
    var size = Math.min(w, h) * 0.15;

    for (var i = 0; i < shapes.length; i++) {
        var cx = w * (0.32 + i * 0.18);
        var cy = h * 0.56;
        var col = K.color(i);

        p.config({ fillStyle: col + "33", strokeStyle: col, lineWidth: 2 });
        if (i === 0) {
            p.beginPath()
                .moveTo(cx - size / 2, cy - size / 2).lineTo(cx + size / 2, cy - size / 2)
                .lineTo(cx + size / 2, cy + size / 2).lineTo(cx - size / 2, cy + size / 2)
                .closePath().full();
        } else if (i === 1) {
            p.fullCircle(cx, cy, size / 2);
        } else {
            p.beginPath()
                .moveTo(cx, cy - size / 2).lineTo(cx + size / 2, cy + size / 2)
                .lineTo(cx - size / 2, cy + size / 2).closePath().full();
        }

        K.text(p, shapes[i], cx, cy + size * 0.85, 10, col, 700, "center");
    }

    K.text(p, "几何形状之间的 morph", 54, 78, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "符号形变",
    subtitle: "VISLite Canvas · scatter",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});
