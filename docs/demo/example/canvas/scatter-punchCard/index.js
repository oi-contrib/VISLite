import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

var ROWS = 7, COLS = 18;

// 固定种子，保证每次刷新分布一致
function makeRandom() {
    var seed = 1234567;
    return function () {
        seed = (seed * 9301 + 49297) % 233280;
        return seed / 233280;
    };
}

function draw(ctx) {
    var p = ctx.p, h = ctx.h;
    var box = { left: 70, top: 96, width: ctx.w - 112, height: h - 156, bottom: h - 60 };
    var rh = box.height / ROWS, cw = box.width / COLS;
    var random = makeRandom();
    var i, j, x, y, count;

    for (i = 0; i < ROWS; i++) {
        for (j = 0; j < COLS; j++) {
            count = Math.round((Math.sin(i * 2.1 + j * 0.8) + 1.4) * 7 * random());
            x = box.left + cw * j + cw / 2;
            y = box.top + rh * i + rh / 2;
            p.config({ fillStyle: "rgba(59,108,246," + (0.12 + (count / 24) * 0.8) + ")" })
                .fillCircle(x, y, Math.max(2, count * 0.28 + 2));
        }
    }

    K.text(p, "提交时段 · 点面积代表次数", 70, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "打卡散点",
    subtitle: "VISLite Canvas · scatter",
    badge: "Canvas",
    duration: 1500,
    draw: draw
});