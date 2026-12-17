import { SVG } from "vislite";

var content = document.getElementById("content");

var panelColors = ["#3b6cf6", "#3fbf8f", "#f5a623"];

function render(kit) {
    kit.title("多树图例", "从左到右的 tidy tree 布局");

    fetch("./data/flare.json").then(function (r) { return r.json(); }).then(function (data) {
        // 三大业务分支各占一栏，分开布局并用主色标识
        var parts = data.children.slice(0, 3);

        parts.forEach(function (part, i) {
            var b = { x: 22 + i * (kit.W - 44) / 3, y: 74, w: (kit.W - 60) / 3, h: kit.H - 126 };

            kit.rect(b.x, b.y, b.w, b.h, "#f8fafd", "#e5ebf3", 1, 10);
            kit.text(b.x + 12, b.y + 18, part.name, 13, panelColors[i]);
            window.SVGTree.draw(kit, part, { x: b.x + 10, y: b.y + 28, w: b.w - 20, h: b.h - 40 }, "LR", { labels: false, radius: 2.2, mono: true });
        });

        kit.text(24, kit.H - 22, "三大业务分支 · 分别布局", 11, "#8c98a8");
    });
}

window.renderSVGExample(content, SVG, { render: render });