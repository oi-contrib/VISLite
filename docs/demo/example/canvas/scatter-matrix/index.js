import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var groups = [
    { name: "线性", pts: [[8, 9], [10, 12], [12, 13], [14, 16], [16, 17], [18, 20]] },
    { name: "二次", pts: [[8, 9], [10, 14], [12, 12], [14, 17], [16, 22], [18, 26]] },
    { name: "离群", pts: [[8, 9], [10, 12], [12, 13], [14, 16], [16, 17], [18, 8]] },
    { name: "分组", pts: [[8, 9], [10, 11], [12, 10], [14, 14], [16, 20], [18, 23]] }
];

function draw(ctx) {
    var p = ctx.p, w = ctx.w, h = ctx.h;
    var gap = 16;
    var mw = (w - 120 - gap) / 2;
    var mh = (h - 160 - gap) / 2;
    var i, k, x, y;

    for (i = 0; i < groups.length; i++) {
        var ox = 74 + (i % 2) * (mw + gap);
        var oy = 92 + Math.floor(i / 2) * (mh + gap);

        p.config({ fillStyle: "#fbfcff", strokeStyle: "#edf1f7", lineWidth: 1, rectRadius: 8 }).fullRect(ox, oy, mw, mh);
        K.text(p, groups[i].name, ox + 12, oy + 16, 10, "#52627a", 700, "left");

        for (k = 0; k < groups[i].pts.length; k++) {
            x = ox + 24 + mw * 0.62 * groups[i].pts[k][0] / 20;
            y = oy + mh - 24 - mh * 0.58 * groups[i].pts[k][1] / 28;
            p.config({ fillStyle: K.color(i) + "cc" }).fillCircle(x, y, 4);
        }
    }

    K.text(p, "四个微型散点矩阵", 74, 76, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "散点矩阵",
    subtitle: "VISLite Canvas · scatter",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});