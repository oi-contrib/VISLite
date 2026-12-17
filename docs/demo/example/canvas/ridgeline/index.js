import { Canvas } from "vislite";

var groups = [
    { name: "2000", color: "rgba(63, 108, 246, 0.55)", mu: 0.5 },
    { name: "2005", color: "rgba(63, 191, 143, 0.55)", mu: 0.58 },
    { name: "2010", color: "rgba(245, 166, 35, 0.55)", mu: 0.54 },
    { name: "2015", color: "rgba(228, 99, 92, 0.55)", mu: 0.66 },
    { name: "2020", color: "rgba(139, 147, 167, 0.55)", mu: 0.72 }
];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, plotH, step;

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("年代收入分布", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("五组样本 · 山脊式密度", left, 62);

    for (var i = 0; i < groups.length; i++) {
        var baseline = top + step * (i + 0.8);
        var amp = step * 0.9;

        painter.config({ fillStyle: groups[i].color })
            .beginPath().moveTo(left, baseline);

        for (var k = 0; k <= 60; k++) {
            var t = k / 60;
            var d = Math.exp(-Math.pow((t - groups[i].mu) / 0.18, 2)) + 0.35 * Math.exp(-Math.pow((t - 0.25) / 0.1, 2));
            painter.lineTo(left + t * plotW, baseline - d * amp);
        }

        painter.lineTo(left + plotW, baseline);
        painter.closePath().fill();

        painter.config({ fontSize: 10, fillStyle: "#6b7a8d", textAlign: "right", textBaseline: "middle" })
            .fillText(groups[i].name, left - 10, baseline - amp * 0.35);
    }
}

// 按当前容器尺寸重新排版：每条山脊的高度随容器缩放
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = 64;
    right = 50;
    top = 100;
    bottom = 50;
    plotW = width - left - right;
    plotH = height - top - bottom;
    step = plotH / groups.length;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(groups.length - 1, Math.floor((y - top) / step)));
    var baseline = top + step * (i + 0.8), amp = step * 0.9;
    var t = Math.max(0, Math.min(1, (x - left) / plotW));
    var d = Math.exp(-Math.pow((t - groups[i].mu) / 0.18, 2))
        + 0.35 * Math.exp(-Math.pow((t - 0.25) / 0.1, 2));

    return {
        x: x,
        y: baseline - d * amp,
        color: groups[i].color.replace("0.55", "0.95"),
        guide: { x: x, top: top, height: plotH },
        html: "<label>" + groups[i].name + " 年样本</label>"
            + "<span>收入区间：" + Math.round(t * 100) + "% 分位</span>"
            + "<span>相对密度：" + (d / 1.35).toFixed(2) + "</span>"
    };
});
