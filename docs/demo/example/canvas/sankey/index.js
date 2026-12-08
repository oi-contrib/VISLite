import { Canvas } from "vislite";

var nodes = [
    { name: "煤炭", layer: 0, color: "#8ea45a" },
    { name: "石油", layer: 0, color: "#b79a45" },
    { name: "天然气", layer: 0, color: "#d39a45" },
    { name: "水电", layer: 0, color: "#79a9a0" },
    { name: "风电", layer: 0, color: "#6f93b5" },
    { name: "光伏", layer: 0, color: "#9b86ab" },
    { name: "核电", layer: 0, color: "#a8745b" },

    { name: "火力发电", layer: 1, color: "#7fa07d" },
    { name: "炼油", layer: 1, color: "#c4a04a" },
    { name: "工业燃料", layer: 1, color: "#b98a58" },
    { name: "居民燃气", layer: 1, color: "#9d7c6a" },
    { name: "转换损失", layer: 1, color: "#9aa5b1" },

    { name: "电力", layer: 2, color: "#6f93b5" },
    { name: "成品油", layer: 2, color: "#c4a04a" },
    { name: "热力", layer: 2, color: "#c47f52" },
    { name: "燃气", layer: 2, color: "#8b9f6b" },
    { name: "输配损失", layer: 2, color: "#9aa5b1" },

    { name: "工业", layer: 3, color: "#6f8fa8" },
    { name: "交通", layer: 3, color: "#b98a58" },
    { name: "居民", layer: 3, color: "#8b9f6b" },
    { name: "商业", layer: 3, color: "#9b86ab" },
    { name: "农业", layer: 3, color: "#79a9a0" },
    { name: "终端损失", layer: 3, color: "#9aa5b1" }
];

var links = [
    { source: 0, target: 7, value: 26 },
    { source: 0, target: 9, value: 6 },
    { source: 0, target: 10, value: 3 },
    { source: 1, target: 8, value: 22 },
    { source: 1, target: 9, value: 2 },
    { source: 2, target: 7, value: 6 },
    { source: 2, target: 9, value: 6 },
    { source: 2, target: 10, value: 6 },
    { source: 3, target: 11, value: 8 },
    { source: 4, target: 11, value: 6 },
    { source: 5, target: 11, value: 5 },
    { source: 6, target: 11, value: 4 },

    { source: 7, target: 12, value: 32 },
    { source: 8, target: 13, value: 22 },
    { source: 9, target: 14, value: 14 },
    { source: 10, target: 15, value: 9 },
    { source: 11, target: 22, value: 23 },

    { source: 12, target: 17, value: 10 },
    { source: 12, target: 18, value: 2 },
    { source: 12, target: 19, value: 8 },
    { source: 12, target: 20, value: 6 },
    { source: 12, target: 21, value: 4 },
    { source: 12, target: 22, value: 2 },

    { source: 13, target: 17, value: 5 },
    { source: 13, target: 18, value: 14 },
    { source: 13, target: 21, value: 2 },
    { source: 13, target: 22, value: 1 },

    { source: 14, target: 17, value: 5 },
    { source: 14, target: 19, value: 3 },
    { source: 14, target: 20, value: 2 },
    { source: 14, target: 22, value: 4 },

    { source: 15, target: 17, value: 6 },
    { source: 15, target: 19, value: 3 }
];

var layerCount = 4;
var content = document.getElementById("content");
var tooltip = window.createChartTooltip();

var painter, width, height, box, scale = 1;
var nodeWidth = 5, gap = 9;
var hover = -1;

var toRgba = function (hex, alpha) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
};

var layout = function () {

    width = content.clientWidth;
    height = content.clientHeight;

    box = {
        left: Math.max(120, width * 0.14),
        right: Math.max(120, width * 0.14),
        top: 78,
        bottom: 34
    };

    var i, j;
    var totals = [0, 0, 0, 0], counts = [0, 0, 0, 0];

    for (i = 0; i < nodes.length; i++) {
        nodes[i].in = 0;
        nodes[i].out = 0;
        nodes[i].value = 0;
    }
    for (i = 0; i < links.length; i++) {
        nodes[links[i].source].out += links[i].value;
        nodes[links[i].target].in += links[i].value;
    }

    for (i = 0; i < nodes.length; i++) {
        nodes[i].value = Math.max(nodes[i].in, nodes[i].out);
        totals[nodes[i].layer] += nodes[i].value;
        counts[nodes[i].layer] += 1;
    }

    // 取最拥挤的一层计算比例，保证四层都能放下
    var availHeight = height - box.top - box.bottom;
    var best = Infinity;
    for (i = 0; i < layerCount; i++) {
        if (totals[i] > 0) {
            best = Math.min(best, (availHeight - (counts[i] - 1) * gap) / totals[i]);
        }
    }
    scale = best === Infinity ? 1 : best;

    var columnWidth = width - box.left - box.right - nodeWidth;
    var step = layerCount > 1 ? columnWidth / (layerCount - 1) : 0;

    // 每层都从顶部开始排，形成截图里的「左对齐」效果
    for (i = 0; i < layerCount; i++) {

        var cursorY = box.top;

        for (j = 0; j < nodes.length; j++) {
            if (nodes[j].layer !== i) continue;

            nodes[j].x = box.left + i * step;
            nodes[j].y = cursorY;
            nodes[j].w = nodeWidth;
            nodes[j].h = Math.max(2, nodes[j].value * scale);
            nodes[j].outY = cursorY;
            nodes[j].inY = cursorY;

            cursorY += nodes[j].h + gap;
        }
    }
};

// 目标节点从上到下排序，减少交叉线
var sortLinks = function () {
    links.sort(function (a, b) {
        if (a.source !== b.source) return a.source - b.source;
        return nodes[a.target].y - nodes[b.target].y;
    });
};

var render = function () {

    var i, link, s, t, thickness, sy, ty;

    painter.setRegion("").clearRect(0, 0, width, height);

    for (i = 0; i < nodes.length; i++) {
        nodes[i].outY = nodes[i].y;
        nodes[i].inY = nodes[i].y;
    }

    // 标题
    painter.config({
        textAlign: "center",
        textBaseline: "middle",
        fontWeight: 600,
        fontSize: 18,
        fillStyle: "#1f2d3d"
    }).fillText("能源流向图", width / 2, 32)
        .config({ fontWeight: 400, fontSize: 11, fillStyle: "#9aa5b1" })
        .fillText("Node Align Left · 2026", width / 2, 54);

    // 细流带
    for (i = 0; i < links.length; i++) {

        link = links[i];
        s = nodes[link.source];
        t = nodes[link.target];

        thickness = Math.max(1, link.value * scale);
        sy = s.outY;
        ty = t.inY;

        painter.setRegion("link-" + i);

        painter.config({
            fillStyle: toRgba(s.color, hover === -1 || hover === i ? 0.24 : 0.1)
        }).beginPath();

        painter.moveTo(s.x + s.w, sy);
        painter.bezierCurveTo(
            s.x + s.w + (t.x - s.x - s.w) * 0.5, sy,
            s.x + s.w + (t.x - s.x - s.w) * 0.5, ty,
            t.x, ty
        );

        painter.lineTo(t.x, ty + thickness);
        painter.bezierCurveTo(
            s.x + s.w + (t.x - s.x - s.w) * 0.5, ty + thickness,
            s.x + s.w + (t.x - s.x - s.w) * 0.5, sy + thickness,
            s.x + s.w, sy + thickness
        );

        painter.closePath().fill();

        s.outY += thickness;
        t.inY += thickness;
    }

    // 节点与文字
    for (i = 0; i < nodes.length; i++) {

        var node = nodes[i];

        painter.config({
            fillStyle: hover === -1 ? node.color : toRgba(node.color, 0.75)
        }).fillRect(node.x, node.y, node.w, node.h);

        var isLast = node.layer === layerCount - 1;
        var label = node.name;
        var labelWidth = painter.textWidth(label) + 10;
        var labelX = isLast ? node.x - 6 - labelWidth : node.x + node.w + 4;
        var labelY = node.y + node.h / 2 - 8;

        painter.config({
            fillStyle: "rgba(255, 255, 255, 0.82)",
            rectRadius: [3]
        }).fillRect(labelX, labelY, labelWidth, 16);

        painter.config({
            textAlign: isLast ? "right" : "left",
            textBaseline: "middle",
            fillStyle: "#425466",
            fontSize: 11
        }).fillText(label, isLast ? labelX + labelWidth - 5 : labelX + 5, labelY + 8);
    }
};

layout();
sortLinks();
painter = new Canvas(content);
render();

content.addEventListener("mousemove", function (event) {

    if (!painter) return;

    painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

        if (!regionName) {
            if (hover !== -1) {
                hover = -1;
                render();
            }
            tooltip.hide();
            return;
        }

        var index = Number(regionName.replace("link-", ""));

        if (index !== hover) {
            hover = index;
            render();
        }

        var link = links[index];

        tooltip.show(
            "<label>" + nodes[link.source].name + " → " + nodes[link.target].name + "</label>"
            + "<span>" + link.value + " 单位</span>",
            event.offsetX, event.offsetY
        );
    });
});

content.addEventListener("mouseleave", function () {
    if (hover !== -1) {
        hover = -1;
        render();
    }
    tooltip.hide();
});

window.addEventListener("resize", function () {
    layout();
    render();
});
