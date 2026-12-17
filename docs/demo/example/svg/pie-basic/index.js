import { SVG } from "vislite";

var data = [
    { name: "直营门店", value: 38, color: "#3f6cf6" },
    { name: "加盟门店", value: 25, color: "#3fbf8f" },
    { name: "电商平台", value: 18, color: "#f5a623" },
    { name: "直播带货", value: 12, color: "#e4635c" },
    { name: "其他渠道", value: 7, color: "#8b93a7" }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var cx = width * 0.37;
var cy = height * 0.55;
var radius = Math.min(width * 0.24, height * 0.35);
var total = 0;

data.forEach(function (item) { total += item.value; });

var painter = new SVG(content);

painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("渠道营收构成", 44, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("2026 年第三季度 · 总营收 1.86 亿元", 44, 60);

var start = -90;

for (var i = 0; i < data.length; i++) {
    var sweep = data[i].value / total * 360;

    painter.config({ fillStyle: data[i].color })
        .appendBoard("arc")
        .fillArc(cx, cy, 0, radius, start + 1, sweep - 2);

    // 占比够大的扇形把百分比写在扇面内，不再向外画，避免压到右侧图例和标题
    var ratio = data[i].value / total;
    if (ratio >= 0.08) {
        var mid = (start + sweep / 2) * Math.PI / 180;
        var labelR = radius * 0.68;
        var lx = cx + Math.cos(mid) * labelR;
        var ly = cy + Math.sin(mid) * labelR;

        painter.config({
            fontSize: 12,
            fillStyle: "rgba(255,255,255,0.94)",
            textAlign: "center"
        }).appendEl("text").fillText(Math.round(ratio * 100) + "%", lx, ly);
    }

    start += sweep;
}

// 右侧图例
var legendX = width * 0.66;
var legendTop = cy - (data.length * 44) / 2 + 10;

for (var j = 0; j < data.length; j++) {
    var y = legendTop + j * 44;

    painter.config({ fillStyle: data[j].color })
        .appendBoard("rect").fillRect(legendX, y - 8, 10, 10);

    painter.config({
        fontSize: 13,
        fillStyle: "#5a6a7d",
        textAlign: "left"
    }).appendEl("text").fillText(data[j].name, legendX + 20, y);

    painter.config({
        fontSize: 12,
        fillStyle: "#1f2d3d",
        textAlign: "left"
    }).appendEl("text").fillText(data[j].value + "%", legendX + 92, y);

    // 占比条
    painter.config({ fillStyle: "#f0f3f9" })
        .appendBoard("rect").fillRect(legendX + 132, y - 6, 96, 6);
    painter.config({ fillStyle: data[j].color })
        .appendBoard("rect").fillRect(legendX + 132, y - 6, 96 * data[j].value / 38, 6);
}

window.createChartHover(content, function (x, y) {
    // 图例区域
    if (x >= legendX && x <= legendX + 230) {
        var j = Math.floor((y - legendTop + 22) / 44);
        if (j >= 0 && j < data.length) {
            return {
                x: legendX + 5,
                y: legendTop + j * 44 - 3,
                color: data[j].color,
                html: "<label>" + data[j].name + "</label>"
                    + "<span>占比：" + data[j].value + "%</span>"
                    + "<span>营收：" + (1.86 * data[j].value / 100).toFixed(2) + " 亿元</span>"
            };
        }
    }

    var dx = x - cx, dy = y - cy;
    var dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > radius) return null;

    var rel = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360;
    var acc = 0, item = null, mid = 0;

    for (var i = 0; i < data.length; i++) {
        var sweep = data[i].value / total * 360;
        if (rel >= acc && rel < acc + sweep) {
            item = data[i];
            mid = acc + sweep / 2;
            break;
        }
        acc += sweep;
    }

    if (!item) return null;

    var rad = (mid - 90) * Math.PI / 180;

    return {
        x: cx + Math.cos(rad) * radius * 0.6,
        y: cy + Math.sin(rad) * radius * 0.6,
        color: item.color,
        html: "<label>" + item.name + "</label>"
            + "<span>占比：" + item.value + "%</span>"
            + "<span>营收：" + (1.86 * item.value / 100).toFixed(2) + " 亿元</span>"
    };
});

