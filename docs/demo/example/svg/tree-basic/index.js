import { SVG } from "vislite";

var content = document.getElementById("content");

function render(kit) {
    kit.title("Flare 层级树", "从左到右的 tidy tree 布局");

    fetch("./data/flare.json").then(function (r) { return r.json(); }).then(function (data) {
        var box = { x: 26, y: 72, w: kit.W - 52, h: kit.H - 96 };
        window.SVGTree.draw(kit, data, box, "LR", { labels: true, radius: 2.8 });
    });
}

window.renderSVGExample(content, SVG, { render: render });