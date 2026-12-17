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
        title: "和弦图 · 渐变填充",
        subtitle: "8 个分组之间的相互流量",
        style: "fill",
        fillOpacity: 0.54
    });
}

window.renderSVGExample(content, SVG, { render: render });