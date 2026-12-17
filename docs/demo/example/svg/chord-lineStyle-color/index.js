import { SVG } from "vislite";

var content = document.getElementById("content");

var names = ["A", "B", "C", "D", "E", "F", "G", "H"];
var matrix = [
    [0, 4, 2, 1, 0, 3, 1, 2], [4, 0, 3, 2, 1, 0, 2, 1],
    [2, 3, 0, 4, 2, 1, 0, 1], [1, 2, 4, 0, 3, 2, 1, 0],
    [0, 1, 2, 3, 0, 2, 4, 1], [3, 0, 1, 2, 2, 0, 1, 4],
    [1, 2, 0, 1, 4, 1, 0, 2], [2, 1, 1, 0, 1, 4, 2, 0]
];

function render(kit) {
    window.SVGChord.draw(kit, names, matrix, {
        title: "和弦关系 · 连线样式",
        subtitle: "8 个分组之间的相互流量",
        style: "line"
    });
}

window.renderSVGExample(content, SVG, { render: render });