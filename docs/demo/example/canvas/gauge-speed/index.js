import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var MAX_SPEED = 100;

function draw(ctx) {
    var p = ctx.p, w = ctx.w, h = ctx.h, state = ctx.state;
    var cx = w * 0.5, cy = h * 0.58, r = Math.min(w, h) * 0.3;
    var value = 68 * state.progress;
    var start = Math.PI * 0.78, span = Math.PI * 1.44;

    p.config({ strokeStyle: "#edf1f7", lineWidth: 14 }).strokeArc(cx, cy, r - 18, r, start, span);
    p.config({ strokeStyle: "#3b6cf6", lineWidth: 14 }).strokeArc(cx, cy, r - 18, r, start, span * value / MAX_SPEED);

    // 刻度与数字
    for (var t = 0; t <= 10; t++) {
        var aa = start + span * t / 10;
        K.line(p,
            cx + Math.cos(aa) * (r + 4), cy + Math.sin(aa) * (r + 4),
            cx + Math.cos(aa) * (r + 12), cy + Math.sin(aa) * (r + 12), "#c5cfdf", 1);
        K.text(p, t * 10, cx + Math.cos(aa) * (r + 26), cy + Math.sin(aa) * (r + 26), 9, "#9aa7bb", 400, "center");
    }

    var needle = start + span * value / MAX_SPEED;
    p.config({ fillStyle: "#e4635c" })
        .beginPath().moveTo(cx, cy)
        .lineTo(cx + Math.cos(needle - 0.05) * (r - 22), cy + Math.sin(needle - 0.05) * (r - 22))
        .lineTo(cx + Math.cos(needle + 0.05) * (r - 22), cy + Math.sin(needle + 0.05) * (r - 22))
        .closePath().fill();
    p.config({ fillStyle: "#1f2d3d" }).fillCircle(cx, cy, 7);

    K.text(p, Math.round(value) + " km/h", cx, cy + 36, 22, "#1f2d3d", 800, "center");
}

window.renderCanvasExample(content, Canvas, {
    title: "速度仪表盘",
    subtitle: "VISLite Canvas · gauge",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});