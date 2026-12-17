import { Canvas } from "vislite";

var rows = [
    { name: "内容", value: 92 }, { name: "搜索", value: 84 }, { name: "推荐", value: 78 },
    { name: "社交", value: 66 }, { name: "直播", value: 58 }, { name: "邮件", value: 46 },
    { name: "短信", value: 36 }, { name: "地推", value: 28 }
];

var content = document.getElementById("content");

var painter, width, height, left, right, top, bottom, plotW, step;
var maxV = 100;

var px = function (v) { return left + v / maxV * plotW; };
var rowY = function (i) { return top + step * (i + 0.5); };

function draw() {
    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("渠道拉新效率", left, 38)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("单位：转化指数", left, 62);

    for (var g = 0; g <= maxV; g += 25) {
        painter.config({ strokeStyle: g === 0 ? "#d3dbe6" : "#f0f3f9", lineWidth: 1 })
            .beginPath().moveTo(px(g), top - 8).lineTo(px(g), top + step * rows.length).stroke();
        painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "center" })
            .fillText(String(g), px(g), top + step * rows.length + 18);
    }

    for (var i = 0; i < rows.length; i++) {
        var y = rowY(i);
        painter.config({ fontSize: 12, fillStyle: "#5a6a7d", textAlign: "right", textBaseline: "middle" })
            .fillText(rows[i].name, left - 16, y + 4);

        painter.config({ strokeStyle: "#c9d5ea", lineWidth: 2 })
            .beginPath().moveTo(px(0), y).lineTo(px(rows[i].value), y).stroke();

        painter.config({ fillStyle: "#3f6cf6" }).fillCircle(px(rows[i].value), y, 8);
        painter.config({ fillStyle: "#ffffff" }).fillCircle(px(rows[i].value), y, 3);

        painter.config({ fontSize: 11, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
            .fillText(String(rows[i].value), px(rows[i].value) + 14, y);
    }
}

// 按当前容器尺寸重新排版：窗口一变，绘图区宽高和行高都跟着重算
function mount() {
    width = content.clientWidth;
    height = content.clientHeight;

    left = Math.min(132, Math.max(84, width * 0.18));
    right = 60;
    top = 118;
    bottom = 60;
    plotW = width - left - right;
    step = (height - top - bottom) / rows.length;

    painter = new Canvas(content);
    draw();
}

mount();
window.onCanvasResize(mount);

window.createChartHover(content, function (x, y) {
    if (x < left - 24 || x > left + plotW || y < top || y > top + step * rows.length) return null;

    var i = Math.max(0, Math.min(rows.length - 1, Math.floor((y - top) / step)));

    return {
        x: px(rows[i].value),
        y: rowY(i),
        html: "<label>" + rows[i].name + "</label>"
            + "<span><i style=\"background:#3f6cf6\"></i>转化指数：" + rows[i].value + "</span>"
            + "<span>占最高值 " + Math.round(rows[i].value / 92 * 100) + "%</span>"
    };
});
