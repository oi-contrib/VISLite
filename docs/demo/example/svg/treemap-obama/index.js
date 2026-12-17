import { SVG } from "vislite";

var K = window.SVGKit;
var content = document.getElementById("content");

// 联邦预算，单位：亿
var budget = [
    { name: "医疗", value: 1080, c: "#3b6cf6" },
    { name: "社保", value: 920, c: "#3fbf8f" },
    { name: "国防", value: 700, c: "#f5a623" },
    { name: "教育", value: 620, c: "#e4635c" },
    { name: "交通", value: 420, c: "#7c6cf6" },
    { name: "能源", value: 330, c: "#2fa9c9" },
    { name: "农业", value: 260, c: "#e58bbd" },
    { name: "科研", value: 220, c: "#8fbf4a" },
    { name: "住房", value: 180, c: "#c48a5a" },
    { name: "其他", value: 130, c: "#9aa6b8" }
];

var total = budget.reduce(function (s, d) { return s + d.value; }, 0);

function render(kit) {
    kit.title("预算构成", "面积代表预算规模 · 总额 3.7 万亿");

    var box = { x: 28, y: 72, w: kit.W - 56, h: kit.H - 102 };
    window.SVGTreemap.layout(budget, box);

    budget.forEach(function (item) {
        var block = kit.rect(item.x + 1.5, item.y + 1.5, item.w - 3, item.h - 3, item.c, "#fff", 2, 5, 1);

        kit.tip(block, "<label>" + item.name + "</label>"
            + "<span>金额：" + item.value + " 亿</span>"
            + "<span>占比：" + (item.value / total * 100).toFixed(1) + "%</span>");

        // 块太小就不写字，交给悬浮提示
        if (item.w > 52 && item.h > 30) {
            kit.text(item.x + 9, item.y + 16, item.name, Math.min(13, item.w / 5), "#ffffff");
            kit.text(item.x + 9, item.y + 32, item.value + " 亿", 9.5, "rgba(255,255,255,0.76)");
        }
    });
}

window.renderSVGExample(content, SVG, { render: render });