import { Canvas, TreeLayout } from "vislite";

var mycontent = document.getElementById("content");
var LEVEL = ["#3b6cf6", "#3fbf8f", "#f5a623", "#e4635c", "#7c6cf6"];

var painter, width, height, top, narrow;
var currentTree = null;
var data = null, treeLayout = null;

// 折叠状态自己留一份：这样 resize 重排时不用把树重新展开
var closed = { analytics: true, animate: true, physics: true, scale: true, util: true, vis: true };

function render(tree) {
    currentTree = tree;
    painter.clearRect(0, 0, width, height);

    var key, node;

    // 标题
    painter.setRegion("").config({
        textAlign: "left",
        textBaseline: "middle",
        fillStyle: "#1f2d3d",
        fontSize: narrow ? 15 : 18,
        fontWeight: 700
    }).fillText("组织层级树", 24, 26)
        .config({ fontSize: narrow ? 10.5 : 12, fontWeight: 400, fillStyle: "#9aa0ad" })
        .fillText(narrow ? "以 Flare 模块层级为例 · 点击节点展开" : "以 Flare 可视化库的模块层级为例 · 左右布局 · 点击节点展开或收起", 24, 52);

    // 层级
    var depth = {};
    var depthOf = function (k) {
        if (depth[k] != null) return depth[k];
        var p = tree.node[k].pid;
        depth[k] = (p && tree.node[p]) ? depthOf(p) + 1 : 0;
        return depth[k];
    };

    // 连线
    painter.setRegion("").config({
        strokeStyle: "rgba(148, 162, 182, 0.55)",
        lineWidth: 1
    });
    for (key in tree.node) {
        node = tree.node[key];
        if (node.show && key != tree.root) {
            var parent = tree.node[node.pid];
            var dist = (node.left - parent.left) * 0.5;
            painter.beginPath()
                .moveTo(node.left, node.top)
                .bezierCurveTo(node.left - dist, node.top, parent.left + dist, parent.top, parent.left, parent.top)
                .stroke();
        }
    }

    // 节点
    for (key in tree.node) {
        node = tree.node[key];
        if (!node.show) continue;

        var level = Math.min(LEVEL.length - 1, depthOf(key));
        var hasChildren = node.children && node.children.length > 0;
        var color = LEVEL[level];

        painter.setRegion(key).config({
            fillStyle: hasChildren ? "#ffffff" : color,
            strokeStyle: color,
            lineWidth: 1.4
        }).fullCircle(node.left, node.top, hasChildren ? 3.6 : 3.0);
    }

    // 文字单独一轮：同一个 x 列里如果离上一行太近就跳过，避免窄屏下糊成一片
    var placed = {};
    var labels = [];
    for (key in tree.node) {
        node = tree.node[key];
        if (!node.show) continue;
        var lv = Math.min(LEVEL.length - 1, depthOf(key));
        if ((node.children && node.children.length > 0) || lv <= 1) {
            labels.push({ key: key, node: node, level: lv });
        }
    }
    labels.sort(function (a, b) {
        return a.node.left === b.node.left ? a.node.top - b.node.top : a.node.left - b.node.left;
    });
    labels.forEach(function (item) {
        var column = Math.round(item.node.left / 8);
        var last = placed[column];
        if (last != null && Math.abs(item.node.top - last) < 11) return;
        placed[column] = item.node.top;

        painter.setRegion("").config({
            fillStyle: item.level === 0 ? "#39465a" : "#7d8899",
            fontSize: item.level === 0 ? 10 : 9,
            fontWeight: item.level === 0 ? 700 : 400,
            textAlign: "left",
            textBaseline: "middle"
        }).fillText(item.key.replace(/\-\d+$/, ''), item.node.left + 9, item.node.top);
    });
}

// 按当前容器尺寸重新布局
function applyOption() {
    width = mycontent.clientWidth;
    height = mycontent.clientHeight;
    narrow = width < 680;

    var areaTop = 92;

    treeLayout.setOption({
        type: "rect",
        direction: "LR",
        x: 74,
        y: areaTop + (height - areaTop - 16) * 0.5,
        width: width - (narrow ? 130 : 190),
        height: height - areaTop - 24
    });
}

function mount() {
    // Canvas 尺寸在创建时确定，重排时重建一次并同步出首帧，不会出现白帧
    painter = new Canvas(mycontent).config({ fontSize: 9 });
    treeLayout = new TreeLayout({
        "id": function (treedata) {
            return treedata.name;
        }
    });

    applyOption();
    treeLayout.bind(data, render, closed);
}

window.onCanvasResize(function () {
    if (!data) return;
    mount();
});

mycontent.addEventListener('click', function (event) {
    if (!painter) return;
    painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {
        if (regionName) {
            treeLayout.toggleNode(regionName);
        }
    });
});

window.createChartHover(mycontent, function (x, y) {
    if (!currentTree) return null;

    var best = null, bestDist = 12;

    for (var key in currentTree.node) {
        var node = currentTree.node[key];
        if (!node.show) continue;

        var dist = Math.sqrt(Math.pow(node.left - x, 2) + Math.pow(node.top - y, 2));
        if (dist < bestDist) { bestDist = dist; best = { key: key, node: node }; }
    }

    if (!best) return null;

    var children = best.node.children ? best.node.children.length : 0;
    var label = best.key.replace(/\-\d+$/, '');

    return {
        x: best.node.left,
        y: best.node.top,
        color: best.node.isOpen ? "#3f6cf6" : "#b0c4de",
        html: "<label>" + label + "</label>"
            + "<span>子节点：" + children + " 个</span>"
            + "<span>" + (best.node.isOpen ? "已展开，点击可收起" : "点击可展开") + "</span>"
    };
});

fetch('./data/flare.json').then(function (res) {
    if (res.status === 200) {
        return res.json();
    }
}).then(function (res) {
    data = res;
    mount();
});
