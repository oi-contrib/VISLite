import { SVG } from "vislite";

var seed = 20261127;
var random = function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
var data = [];
for (var i = 0; i < 22; i++) {
    data.push({ x: 0.1 + random() * 0.8, y: 0.15 + random() * 0.7, r: 6 + random() * 20, v: Math.round(20 + random() * 80) });
}

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 72, right = 60, top = 112, bottom = 66;
var plotW = width - left - right, plotH = height - top - bottom;

var painter = new SVG(content);
var px = function (x) { return left + x * plotW; };
var py = function (y) { return top + plotH - y * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("气泡分布", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("位置表示转化与客单价，大小表示订单量", left, 60);

for (var i = 0; i < data.length; i++) {
    painter.config({ fillStyle: "rgba(63, 108, 246, " + (0.35 + data[i].r / 40) + ")" })
        .appendEl("circle").fillCircle(px(data[i].x), py(data[i].y), data[i].r);
    painter.config({ fontSize: 9, fillStyle: "#ffffff", textAlign: "center" })
        .appendEl("text").fillText(String(data[i].v), px(data[i].x), py(data[i].y) + 3);
}

painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "center" })
    .appendEl("text").fillText("客单价 →", left + plotW / 2, top + plotH + 30);

window.createChartHover(content, function (x, y) {
    for (var i = 0; i < data.length; i++) {
        var dist = Math.sqrt(Math.pow(px(data[i].x) - x, 2) + Math.pow(py(data[i].y) - y, 2));

        if (dist <= data[i].r) {
            return {
                x: px(data[i].x),
                y: py(data[i].y),
                html: "<label>商品气泡</label>"
                    + "<span>订单量：" + data[i].v + " 单</span>"
                    + "<span>客单价：" + Math.round(data[i].x * 200 + 40) + " 元</span>"
                    + "<span>转化率：" + (data[i].y * 100).toFixed(1) + "%</span>"
            };
        }
    }

    return null;
});
