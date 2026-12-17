import { SVG } from "vislite";

var content = document.getElementById("content");

function render(kit) {
    kit.title("径向树图", "从中心向外展开的层级结构");

    fetch("./data/flare.json").then(function (r) { return r.json(); }).then(function (data) {
        var box = { x: 26, y: 72, w: kit.W - 52, h: kit.H - 96 };
        window.SVGTree.draw(kit, data, box, "radial", { labels: false, radius: 2.4 });
        kit.circle(kit.W / 2, kit.H / 2, 3.5, "#1f2d3d");
    });
}

window.renderSVGExample(content, SVG, { render: render });