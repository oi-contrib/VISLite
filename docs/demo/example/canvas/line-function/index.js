import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var X_MIN = -4, X_MAX = 4, Y_MIN = -3, Y_MAX = 3;

var funcs = [
    { name: "sin(x) * 2", fn: function (x) { return Math.sin(x) * 2; }, c: "#3b6cf6" },
    { name: "cos(x) + 1", fn: function (x) { return Math.cos(x) + 1; }, c: "#e4635c" },
    { name: "sin(2x) / 2", fn: function (x) { return Math.sin(2 * x) / 2; }, c: "#3fbf8f" }
];

function draw(ctx) {
    var p = ctx.p, w = ctx.w, h = ctx.h;
    var box = { left: 54, top: 82, width: w - 108, height: h - 130, bottom: h - 48 };
    var i, j, x, y;

    for (i = 0; i <= 8; i++) {
        x = box.left + box.width * i / 8;
        K.line(p, x, box.top, x, box.bottom, "#edf1f7", 1);
    }
    for (i = 0; i <= 6; i++) {
        y = box.top + box.height * i / 6;
        K.line(p, box.left, y, box.left + box.width, y, "#edf1f7", 1);
    }

    for (j = 0; j < funcs.length; j++) {
        p.config({ strokeStyle: funcs[j].c, lineWidth: 2 }).beginPath();
        for (i = 0; i <= 120; i++) {
            x = X_MIN + (X_MAX - X_MIN) * i / 120;
            y = funcs[j].fn(x);
            var px = box.left + box.width * (x - X_MIN) / (X_MAX - X_MIN);
            var py = box.top + box.height * (1 - (y - Y_MIN) / (Y_MAX - Y_MIN));
            if (i === 0) p.moveTo(px, py); else p.lineTo(px, py);
        }
        p.stroke();

        K.text(p, funcs[j].name, box.left + 12 + j * 94, 70, 10, funcs[j].c);
    }
}

window.renderCanvasExample(content, Canvas, {
    title: "函数曲线",
    subtitle: "VISLite Canvas · line",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});