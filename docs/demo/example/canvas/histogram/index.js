import { Canvas } from "vislite";

var bins = [2, 5, 9, 14, 21, 28, 34, 37, 33, 26, 19, 13, 8, 5, 3, 2, 1, 1];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, plotH, step;
var maxV = 40;

var py = function (v) { return top + plotH - v / maxV * plotH; };

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("响应时间分布", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("样本数 / 时间区间 · 共 299 个请求", left, 62);

    // 网格 + 刻度
    for (var g = 0; g <= maxV; g += 10) {
        painter.config({ strokeStyle: g === 0 ? "#dfe5f0" : "#f1f4fa", lineWidth: 1 })
            .beginPath().moveTo(left, py(g)).lineTo(left + plotW, py(g)).stroke();
        painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right", textBaseline: "middle" })
            .fillText(String(g), left - 10, py(g));
    }

    // 柱：竖向渐变 + 顶部圆角
    for (var i = 0; i < bins.length; i++) {
        var x = left + step * i + 2, w = step - 4;
        var y = py(bins[i]), h = top + plotH - y;
        var grad = painter.createLinearGradient(x, y, x, y + h)
            .setColor(0, "#8fb2ff").setColor(1, "rgba(63,108,246,0.55)").value();
        painter.config({ fillStyle: grad, rectRadius: [3, 3, 0, 0] }).fillRect(x, y, w, h);
    }

    // 平均值参考线
    var total = 0, weighted = 0;
    for (var t = 0; t < bins.length; t++) { total += bins[t]; weighted += bins[t] * (t * 50 + 25); }
    var mean = weighted / total;
    var meanX = left + plotW * (mean / (bins.length * 50));
    painter.config({ strokeStyle: "#f0b45f", lineWidth: 1, lineDash: [5, 5] })
        .beginPath().moveTo(meanX, top).lineTo(meanX, top + plotH).stroke()
        .config({ lineDash: [], fillStyle: "#d99330", fontSize: 10, textAlign: "left", textBaseline: "top" })
        .fillText("均值 " + Math.round(mean) + " ms", meanX + 6, top + 4);

    // 坐标说明
    painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "left", textBaseline: "top" })
        .fillText("0 ms", left, top + plotH + 12)
        .fillText("900 ms", Math.min(left + plotW - 40, left + plotW - 4), top + plotH + 12);
}

// 按当前容器尺寸重新排版：柱宽、柱高、均值线位置全部重算
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = Math.min(70, Math.max(48, width * 0.1));
    right = 60;
    top = 116;
    bottom = 66;
    plotW = width - left - right;
    plotH = height - top - bottom;
    step = plotW / bins.length;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    if (x < left || x > left + plotW || y < top || y > top + plotH) return null;

    var i = Math.max(0, Math.min(bins.length - 1, Math.floor((x - left) / step)));
    var from = i * 50, to = (i + 1) * 50;

    return {
        x: left + step * (i + 0.5),
        y: py(bins[i]),
        guide: { x: left + step * (i + 0.5), top: top, height: plotH },
        html: "<label>" + from + "–" + to + " ms</label>"
            + "<span>样本数：" + bins[i] + " 个</span>"
            + "<span>占全部约 " + Math.round(bins[i] / 299 * 100) + "%</span>"
    };
});
