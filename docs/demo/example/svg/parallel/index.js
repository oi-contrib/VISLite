import { SVG, animation } from "vislite";

var dimensions = ["价格", "性能", "续航", "重量", "评分"];
var items = [
    { name: "A", color: "#3b6cf6", values: [0.85, 0.62, 0.55, 0.72, 0.68] },
    { name: "B", color: "#e4635c", values: [0.45, 0.88, 0.72, 0.40, 0.82] },
    { name: "C", color: "#3fbf8f", values: [0.62, 0.55, 0.90, 0.58, 0.60] },
    { name: "D", color: "#f5a623", values: [0.28, 0.75, 0.48, 0.86, 0.74] },
    { name: "E", color: "#7c6cf6", values: [0.72, 0.42, 0.64, 0.30, 0.50] },
    { name: "F", color: "#2fa9c9", values: [0.38, 0.68, 0.58, 0.66, 0.90] }
];

var content = document.getElementById("content");
var width = content.clientWidth;
var height = content.clientHeight;

var box = {
    left: 96,
    right: 76,
    top: 118,
    bottom: 64
};
box.plotWidth = width - box.left - box.right;
box.plotHeight = height - box.top - box.bottom;

var painter = new SVG(content);

painter.config({
    fontSize: 18,
    fillStyle: "#1f2d3d",
    textAlign: "left"
}).appendEl("text").fillText("平行坐标", box.left, 40)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("六个方案在五个维度上的取舍", box.left, 62);

var xOf = function (index) {
    return box.left + box.plotWidth * index / (dimensions.length - 1);
};

var yOf = function (value) {
    return box.top + box.plotHeight * (1 - value);
};

// 轴与标签
for (var d = 0; d < dimensions.length; d++) {
    painter.appendBoard("path").config({
        strokeStyle: "#dbe3ee",
        lineWidth: 1
    }).beginPath()
        .moveTo(xOf(d), box.top)
        .lineTo(xOf(d), box.top + box.plotHeight)
        .stroke();

    painter.config({
        fontSize: 12,
        fillStyle: "#5a6a7d",
        textAlign: "center"
    }).appendEl("text").fillText(dimensions[d], xOf(d), box.top - 18);

    painter.config({
        fontSize: 9,
        fillStyle: "#a8b3c2",
        textAlign: "center"
    }).appendEl("text").fillText("低", xOf(d), box.top + box.plotHeight + 16)
        .fillText("高", xOf(d), box.top - 2);
}

// 折线
var lineEls = [];

items.forEach(function (item) {
    painter.appendBoard("path").config({
        strokeStyle: item.color,
        lineWidth: 2,
        lineJoin: "round"
    }).beginPath()
        .moveTo(xOf(0), yOf(item.values[0]));

    for (var v = 1; v < item.values.length; v++) {
        painter.lineTo(xOf(v), yOf(item.values[v]));
    }
    painter.stroke();

    var pathEl = painter.getEl();
    pathEl.setAttribute("stroke-opacity", "0.82");
    pathEl.setAttribute("opacity", "0");
    lineEls.push(pathEl);

    // 节点
    item.values.forEach(function (value, index) {
        var dot = painter.config({ fillStyle: item.color })
            .appendBoard("circle").fillCircle(xOf(index), yOf(value), 2.4);

        dot.getEl().setAttribute("opacity", "0");
        lineEls.push(dot.getEl());
    });
});

// 顶部图例
items.forEach(function (item, index) {
    var lx = width - 420 + index * 66, ly = 38;

    painter.config({ fillStyle: item.color })
        .appendEl("circle").fillCircle(lx, ly, 4);

    painter.config({
        fontSize: 11,
        fillStyle: "#7a8797",
        textAlign: "left"
    }).appendEl("text").fillText(item.name, lx + 10, ly + 4);
});

animation(function (deep) {
    for (var k = 0; k < lineEls.length; k++) {
        lineEls[k].setAttribute("opacity", deep);
    }
}, 800);

window.createChartHover(content, function (x, y) {
    if (x < box.left || x > box.left + box.plotWidth || y < box.top || y > box.top + box.plotHeight) return null;

    var d = Math.max(0, Math.min(dimensions.length - 1, Math.round((x - box.left) / (box.plotWidth / (dimensions.length - 1)))));
    if (Math.abs(x - xOf(d)) > box.plotWidth / (dimensions.length - 1) * 0.45) return null;

    var rows = "";

    for (var i = 0; i < items.length; i++) {
        rows += "<span><i style=\"background:" + items[i].color + "\"></i>"
            + items[i].name + "：" + (items[i].values[d] * 100).toFixed(0) + "</span>";
    }

    return {
        x: xOf(d),
        y: yOf(0.5),
        guide: { x: xOf(d), top: box.top, height: box.plotHeight },
        html: "<label>" + dimensions[d] + " 维度</label>" + rows
    };
});
