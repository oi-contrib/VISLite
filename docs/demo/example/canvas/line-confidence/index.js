import { Canvas, animation } from "vislite";

var years = ["2016", "2017", "2018", "2019", "2020", "2021", "2022", "2023", "2024", "2025"];
var value = [118, 146, 172, 198, 214, 246, 268, 291, 316, 344];
var upper = [126, 158, 188, 216, 238, 268, 294, 320, 348, 380];
var lower = [106, 132, 154, 178, 188, 216, 236, 258, 280, 302];

var content = document.getElementById("content");
var painter, box, hoverIndex = -1, deepValue = 0, stopAnimation = null;
var minV = 90, maxV = 400;

var layout = function () {
    var width = content.clientWidth, height = content.clientHeight;
    box = {
        left: 68,
        right: 44,
        top: 112,
        bottom: 58,
        width: width - 112,
        height: height - 170
    };
};

var px = function (i) {
    return box.left + box.width / (years.length - 1) * i;
};
var py = function (v) {
    return box.top + box.height - (v - minV) / (maxV - minV) * box.height;
};

var render = function () {
    var width = content.clientWidth, height = content.clientHeight;
    var i;

    painter.setRegion("").clearRect(0, 0, width, height);

    painter.config({
        fillStyle: "#1f2d3d",
        fontSize: 18,
        fontWeight: 700,
        textAlign: "left",
        textBaseline: "middle"
    }).fillText("营收与置信区间", box.left, 36)
        .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText("近十年营收 · 90% 预测区间", box.left, 60);

    // 横向网格
    for (i = 100; i <= 400; i += 50) {
        painter.config({ strokeStyle: "#f0f3f9", lineWidth: 1 })
            .beginPath().moveTo(box.left, py(i)).lineTo(box.left + box.width, py(i)).stroke();

        painter.config({
            fillStyle: "#9aa0ad",
            fontSize: 10,
            textAlign: "right",
            textBaseline: "middle"
        }).fillText(String(i), box.left - 10, py(i));
    }

    // 置信区间带
    painter.config({ fillStyle: "rgba(63, 108, 246, 0.12)" });
    painter.beginPath().moveTo(px(0), py(upper[0] * deepValue));
    for (i = 1; i < years.length; i++) painter.lineTo(px(i), py(upper[i] * deepValue));
    for (i = years.length - 1; i >= 0; i--) painter.lineTo(px(i), py(lower[i] * deepValue));
    painter.closePath().fill();

    // 区间边界
    painter.config({ strokeStyle: "rgba(63, 108, 246, 0.32)", lineWidth: 1 });
    painter.beginPath().moveTo(px(0), py(upper[0] * deepValue));
    for (i = 1; i < years.length; i++) painter.lineTo(px(i), py(upper[i] * deepValue));
    painter.stroke();

    painter.beginPath().moveTo(px(0), py(lower[0] * deepValue));
    for (i = 1; i < years.length; i++) painter.lineTo(px(i), py(lower[i] * deepValue));
    painter.stroke();

    // 主线
    painter.config({
        strokeStyle: "#3f6cf6",
        lineWidth: 2.6,
        shadowBlur: 8,
        shadowColor: "rgba(63, 108, 246, 0.22)"
    }).beginPath().moveTo(px(0), py(value[0] * deepValue));
    for (i = 1; i < years.length; i++) painter.lineTo(px(i), py(value[i] * deepValue));
    painter.stroke();
    painter.config({ shadowBlur: 0 });

    // 节点与年份
    for (i = 0; i < years.length; i++) {
        painter.setRegion("pt-" + i).config({
            fillStyle: i === hoverIndex ? "#1f4fd8" : "#3f6cf6",
            shadowBlur: i === hoverIndex ? 10 : 0,
            shadowColor: "rgba(63, 108, 246, 0.3)"
        }).fillCircle(px(i), py(value[i] * deepValue), i === hoverIndex ? 6 : 4);
        painter.config({ shadowBlur: 0 });
        painter.config({
            fillStyle: i === hoverIndex ? "#1f2d3d" : "#8c98a8",
            fontSize: 10,
            textAlign: "center",
            textBaseline: "top"
        }).fillText(years[i].slice(2) + "年", px(i), box.top + box.height + 12);
    }

    // 悬浮提示
    if (hoverIndex >= 0 && deepValue > 0.96) {
        painter.config({ strokeStyle: "rgba(63, 108, 246, 0.20)", lineWidth: 1 })
            .beginPath().moveTo(px(hoverIndex), box.top).lineTo(px(hoverIndex), box.top + box.height).stroke();

        painter.config({
            fillStyle: "#1f2d3d",
            fontSize: 11,
            fontWeight: 600,
            textAlign: "center",
            textBaseline: "bottom"
        }).fillText(String(value[hoverIndex]), px(hoverIndex), py(value[hoverIndex]) - 12);
    }

    // 图例
    var lx = box.left + box.width - 170, ly = 62;
    painter.config({ fillStyle: "rgba(63, 108, 246, 0.12)" }).fillRect(lx, ly - 6, 18, 12);
    painter.config({ fillStyle: "#8c98a8", fontSize: 11, textAlign: "left", textBaseline: "middle" })
        .fillText("90% 置信区间", lx + 26, ly);

    painter.setRegion("");
};

var doit = function () {
    layout();
    painter = new Canvas(content);
    if (stopAnimation) stopAnimation();

    deepValue = 0;
    render();

    stopAnimation = animation(function (deep) {
        deepValue = deep;
        render();
    }, 900, function () {
        deepValue = 1;
        render();
    });
};

window.addEventListener("resize", doit);
doit();

content.addEventListener("mousemove", function (event) {
    if (!painter || deepValue < 0.9) return;

    var index = -1;
    if (event.offsetX >= box.left - 12 && event.offsetX <= box.left + box.width + 12 &&
        event.offsetY >= box.top - 20 && event.offsetY <= box.top + box.height + 20) {
        index = Math.round((event.offsetX - box.left) / (box.width / (years.length - 1)));
        if (index < 0) index = 0;
        if (index > years.length - 1) index = years.length - 1;
    }

    if (index !== hoverIndex) {
        hoverIndex = index;
        render();
    }
});

content.addEventListener("mouseleave", function () {
    if (hoverIndex >= 0) {
        hoverIndex = -1;
        render();
    }
});

window.createChartHover(content, function (x, y) {
    if (x < box.left - 12 || x > box.left + box.width + 12) return null;
    if (y < box.top - 20 || y > box.top + box.height + 20) return null;

    var i = Math.max(0, Math.min(years.length - 1, Math.round((x - box.left) / (box.width / (years.length - 1)))));
    var v = value[i];

    return {
        x: px(i),
        y: py(v),
        html: "<label>" + years[i] + " 年</label>"
            + "<span>营收：" + v + " 百万元</span>"
            + "<span>区间：" + lower[i] + " – " + upper[i] + "</span>"
    };
});
