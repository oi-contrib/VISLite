import { Canvas } from "vislite";

var data = [
    { name: "曝光", value: 1000, color: "#3f6cf6" },
    { name: "点击", value: 720, color: "#3f8bf6" },
    { name: "加购", value: 480, color: "#3fb3e8" },
    { name: "下单", value: 310, color: "#3fbfbf" },
    { name: "支付", value: 190, color: "#3fbf8f" }
];

var content = document.getElementById("content");

var painter, width, cx, top, maxW, layerH, gap;

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("转化漏斗", cx - maxW / 2, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("从曝光到支付 · 每层转化率", cx - maxW / 2, 62);

    for (var i = 0; i < data.length; i++) {
        var wTop = data[i].value / data[0].value * maxW;
        var wBottom = (i < data.length - 1 ? data[i + 1].value : data[i].value * 0.86) / data[0].value * maxW;
        var y = top + i * (layerH + gap);

        var grad = painter.createLinearGradient(cx - wTop / 2, y, cx + wTop / 2, y)
            .setColor(0, "rgba(255,255,255,0.22)")
            .setColor(0.45, data[i].color)
            .setColor(1, data[i].color).value();

        painter.config({ fillStyle: grad })
            .beginPath()
            .moveTo(cx - wTop / 2, y)
            .lineTo(cx + wTop / 2, y)
            .lineTo(cx + wBottom / 2, y + layerH)
            .lineTo(cx - wBottom / 2, y + layerH)
            .closePath().fill();

        // 窄的那一层放不下"名称 + 数值"时只留名称，避免文字被梯形切掉
        var tight = wTop < 78;
        painter.config({ fontSize: tight ? 10 : 12, fillStyle: "#ffffff", textAlign: "center", textBaseline: "middle" })
            .fillText(tight ? data[i].name : data[i].name + "  " + data[i].value, cx, y + layerH / 2);

        if (i < data.length - 1) {
            painter.config({ fontSize: 10, fillStyle: "#8c98a8", textAlign: "left", textBaseline: "middle" })
                .fillText(Math.round(data[i + 1].value / data[i].value * 100) + "%", cx + maxW / 2 + 16, y + layerH + gap / 2);
        }
    }
}

// 按当前容器尺寸重新排版：漏斗最宽处不超过容器，右侧留给转化率标注
function mount() {
    width = content.clientWidth;
    var h = content.clientHeight;

    maxW = Math.min(520, Math.max(190, width * 0.62));
    cx = Math.min(width * 0.46, width - maxW / 2 - 74);

    var avail = Math.max(220, h - 130);
    var per = avail / data.length;
    layerH = Math.min(84, per * 0.74);
    gap = Math.min(16, per - layerH);

    top = 100 + (avail - (layerH + gap) * data.length) * 0.5;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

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
