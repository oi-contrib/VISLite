import { Canvas, animation } from "vislite";

var regions = ["华东", "华南", "华北", "华中", "西南", "西北", "海外"];
var positive = [
    [34, 22], [30, 18], [26, 20], [22, 16], [18, 14], [14, 10], [12, 8]
];
var negative = [
    [10, 6], [12, 8], [8, 5], [14, 7], [16, 9], [12, 8], [18, 10]
];

var content = document.getElementById("content");
var tooltip = window.createChartTooltip();
var painter, box, step, hover = -1, deep = 0, stop = null;
var unitMax = 64;

var layout = function () {
    var width = content.clientWidth, height = content.clientHeight;
    box = { left: 64, right: 44, top: 112, bottom: 62 };
    box.width = width - box.left - box.right;
    box.height = height - box.top - box.bottom;
    step = box.width / regions.length;
};

var px = function (i) { return box.left + step * (i + 0.5); };
var py = function (v) { return box.top + box.height / 2 - v / unitMax * box.height / 2; };

var render = function () {
    var width = content.clientWidth, height = content.clientHeight;
    var zeroY = box.top + box.height / 2;
    var barW = step * 0.5;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({ fontSize: 18, fontWeight: 700, fillStyle: "#1f2d3d", textAlign: "left", textBaseline: "middle" })
        .fillText("收支双向堆叠", box.left, 36)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("各地区收入与支出构成 · 单位：百万元", box.left, 60);

    for (var g = -60; g <= 60; g += 20) {
        var gy = zeroY - g / unitMax * box.height / 2;
        painter.config({ strokeStyle: g === 0 ? "#c8d2df" : "#f0f3f9", lineWidth: 1 })
            .beginPath().moveTo(box.left, gy).lineTo(box.left + box.width, gy).stroke();
        painter.config({ fontSize: 10, fillStyle: "#9aa0ad", textAlign: "right", textBaseline: "middle" })
            .fillText(String(g), box.left - 10, gy);
    }

    for (var i = 0; i < regions.length; i++) {
        var x = px(i) - barW / 2;
        var posSum = 0, negSum = 0;

        for (var p = 0; p < positive[i].length; p++) {
            var pv = positive[i][p] * deep;
            painter.config({ fillStyle: p === 0 ? "#3f6cf6" : "#8fb0ff", rectRadius: p === 0 ? [3, 3, 0, 0] : [] })
                .fillRect(x, py(posSum + pv), barW, Math.max(0.5, pv / unitMax * box.height / 2));
            posSum += pv;
        }
        for (var n = 0; n < negative[i].length; n++) {
            var nv = negative[i][n] * deep;
            painter.config({ fillStyle: n === 0 ? "#e4635c" : "#f3a29b", rectRadius: n === 0 ? [0, 0, 3, 3] : [] })
                .fillRect(x, zeroY + negSum / unitMax * box.height / 2, barW, Math.max(0.5, nv / unitMax * box.height / 2));
            negSum += nv;
        }

        if (deep > 0.96) {
            painter.config({ fontSize: 10, fillStyle: "#2f8f6b", textAlign: "center", textBaseline: "bottom" })
                .fillText("+" + (positive[i][0] + positive[i][1]), px(i), py(posSum) - 8);
            painter.config({ fillStyle: "#c5463f", textBaseline: "top" })
                .fillText("-" + (negative[i][0] + negative[i][1]), px(i), zeroY + negSum / unitMax * box.height / 2 + 8);
        }

        painter.config({ fontSize: 11, fillStyle: "#6b7a8d", textAlign: "center", textBaseline: "middle" })
            .fillText(regions[i], px(i), box.top + box.height + 20);
    }

    // 图例
    var lx = width - 340;
    painter.config({ fillStyle: "#3f6cf6" }).fillRect(lx, 56, 10, 10);
    painter.config({ fontSize: 11, fillStyle: "#6b7a8d", textAlign: "left", textBaseline: "middle" })
        .fillText("收入", lx + 16, 61);
    painter.config({ fillStyle: "#8fb0ff" }).fillRect(lx + 62, 56, 10, 10);
    painter.config({ fillStyle: "#6b7a8d" }).fillText("其他收入", lx + 78, 61);
    painter.config({ fillStyle: "#e4635c" }).fillRect(lx + 154, 56, 10, 10);
    painter.config({ fillStyle: "#6b7a8d" }).fillText("支出", lx + 170, 61);
    painter.config({ fillStyle: "#f3a29b" }).fillRect(lx + 216, 56, 10, 10);
    painter.config({ fillStyle: "#6b7a8d" }).fillText("其他支出", lx + 232, 61);

    painter.setRegion("");
};

var doit = function () {
    layout();
    painter = new Canvas(content);
    if (stop) stop();
    deep = 0;
    render();
    stop = animation(function (d) { deep = d; render(); }, 900, function () { deep = 1; render(); });
};

window.addEventListener("resize", doit);
doit();

content.addEventListener("mousemove", function (event) {
    if (!painter || deep < 0.9) return;
    var index = -1;
    if (event.offsetY > box.top && event.offsetY < box.top + box.height) {
        index = Math.floor((event.offsetX - box.left) / step);
    }
    if (index < 0 || index > regions.length - 1) index = -1;

    if (index !== hover) { hover = index; render(); }
    if (index < 0) { tooltip.hide(); return; }

    var pos = positive[index][0] + positive[index][1];
    var neg = negative[index][0] + negative[index][1];
    tooltip.show(
        "<label>" + regions[index] + "</label>" +
        "<span>收入：" + pos + " 百万元</span>" +
        "<span>支出：" + neg + " 百万元</span>",
        event.offsetX, event.offsetY
    );
});

content.addEventListener("mouseleave", function () {
    if (hover >= 0) { hover = -1; render(); }
    tooltip.hide();
});
