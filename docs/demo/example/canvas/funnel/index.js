import { Canvas } from "vislite";

var data = [
    { name: "曝光", value: 1000, color: "#3f6cf6" },
    { name: "点击", value: 720, color: "#3f8bf6" },
    { name: "加购", value: 480, color: "#3fb3e8" },
    { name: "下单", value: 310, color: "#3fbfbf" },
    { name: "支付", value: 190, color: "#3fbf8f" }
];

var content = document.getElementById("content");
var painter = new Canvas(content);
var width = content.clientWidth;
var cx = width * 0.46, top = 112, maxW = 460, layerH = 58, gap = 8;

painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
    .fillText("转化漏斗", cx - maxW / 2, 38)
    .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
    .fillText("从曝光到支付 · 每层转化率", cx - maxW / 2, 62);

for (var i = 0; i < data.length; i++) {
    var wTop = data[i].value / data[0].value * maxW;
    var wBottom = (i < data.length - 1 ? data[i + 1].value : data[i].value * 0.86) / data[0].value * maxW;
    var y = top + i * (layerH + gap);

    painter.config({ fillStyle: data[i].color })
        .beginPath()
        .moveTo(cx - wTop / 2, y)
        .lineTo(cx + wTop / 2, y)
        .lineTo(cx + wBottom / 2, y + layerH)
        .lineTo(cx - wBottom / 2, y + layerH)
        .closePath().fill();

    painter.config({ fontSize: 12, fillStyle: "#ffffff", textAlign: "center", textBaseline: "middle" })
        .fillText(data[i].name + "  " + data[i].value, cx, y + layerH / 2);

    if (i < data.length - 1) {
        painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "left", textBaseline: "middle" })
            .fillText(Math.round(data[i + 1].value / data[i].value * 100) + "%", cx + maxW / 2 + 16, y + layerH + gap / 2);
    }
}

window.createChartHover(content, function (x, y) {
    var i = Math.floor((y - top) / (layerH + gap));

    if (i < 0 || i >= data.length) return null;
    if (y > top + i * (layerH + gap) + layerH) return null;
    if (Math.abs(x - cx) > maxW / 2) return null;

    var d = data[i];
    var rate = i === 0 ? 100 : Math.round(d.value / data[i - 1].value * 100);

    return {
        x: cx,
        y: top + i * (layerH + gap) + layerH / 2,
        color: d.color,
        html: "<label>" + d.name + "</label>"
            + "<span>人数：" + d.value + " 人</span>"
            + "<span>较上一层：" + rate + "%</span>"
    };
});
