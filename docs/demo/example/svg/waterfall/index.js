import { SVG } from "vislite";

var items = [
    { name: "期初", value: 120, type: "total" },
    { name: "新增", value: 46, type: "up" },
    { name: "流失", value: -28, type: "down" },
    { name: "复购", value: 34, type: "up" },
    { name: "退款", value: -19, type: "down" },
    { name: "活动", value: 22, type: "up" },
    { name: "期末", value: 0, type: "total" }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var box = { left: 64, top: 108, right: 50, bottom: 60 };
var plotW = width - box.left - box.right, plotH = height - box.top - box.bottom;
var step = plotW / items.length, barW = step * 0.46;
var maxV = 220;

var painter = new SVG(content);
var py = function (v) { return box.top + plotH - v / maxV * plotH; };

painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("用户留存瀑布", box.left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("单位：万人 · 从期初到期末", box.left, 60);

for (var g = 0; g <= maxV; g += 55) {
    painter.config({ strokeStyle: "#f0f3f9", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(box.left, py(g)).lineTo(box.left + plotW, py(g)).stroke();
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right" })
        .appendEl("text").fillText(String(g), box.left - 10, py(g) + 4);
}

var running = 0;
for (var i = 0; i < items.length; i++) {
    var x = box.left + step * i + (step - barW) / 2;
    var from = running, to, color, label;

    if (items[i].type === "total") {
        from = 0;
        to = i === 0 ? items[i].value : running;
        color = "#3f6cf6";
        label = String(to);
    } else {
        to = running + items[i].value;
        color = items[i].value > 0 ? "#3fbf8f" : "#e4635c";
        label = (items[i].value > 0 ? "+" : "") + items[i].value;
    }

    var top = Math.max(from, to), bottom = Math.min(from, to);
    painter.config({ fillStyle: color })
        .appendBoard("rect").fillRect(x, py(top), barW, Math.max(2, (top - bottom) / maxV * plotH));

    // 连接线
    if (i < items.length - 1) {
        painter.config({ strokeStyle: "#c8d2df", lineWidth: 1 })
            .appendBoard("path").beginPath().moveTo(x + barW, py(to)).lineTo(x + step, py(to)).stroke();
    }

    painter.config({ fontSize: 10, fillStyle: color, textAlign: "center" })
        .appendEl("text").fillText(label, x + barW / 2, py(top) - 8);
    painter.config({ fontSize: 10, fillStyle: "#8c98a8" })
        .appendEl("text").fillText(items[i].name, x + barW / 2, box.top + plotH + 18);

    running = to;
}

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > box.left + plotW || y < box.top || y > box.top + plotH) return null;

    var i = Math.max(0, Math.min(items.length - 1, Math.floor((x - box.left) / step)));
    var run = 0, from = 0, to = 0, color = "#3f6cf6", delta = "";

    for (var k = 0; k <= i; k++) {
        if (items[k].type === "total") {
            from = 0;
            to = k === 0 ? items[k].value : run;
            color = "#3f6cf6";
        } else {
            from = run;
            to = run + items[k].value;
            color = items[k].value > 0 ? "#3fbf8f" : "#e4635c";
        }
        if (k === i) {
            delta = items[k].type === "total" ? "累计值 " + to + " 万人" : "本期 " + (items[k].value > 0 ? "+" : "") + items[k].value + " 万人";
        }
        run = to;
    }

    return {
        x: box.left + step * i + step / 2,
        y: py(Math.max(from, to)),
        color: color,
        guide: { x: box.left + step * i + step / 2, top: box.top, height: plotH },
        html: "<label>" + items[i].name + "</label>"
            + "<span>" + delta + "</span>"
            + "<span>水位：" + to + " 万人</span>"
    };
});
