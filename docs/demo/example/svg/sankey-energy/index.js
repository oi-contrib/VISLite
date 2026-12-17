import { SVG } from "vislite";

var content = document.getElementById("content");

// 一次能源 → 转换 → 终端消费
var energy = {
    nodes: [
        { name: "煤炭", layer: 0 }, { name: "石油", layer: 0 }, { name: "天然气", layer: 0 }, { name: "新能源", layer: 0 },
        { name: "发电", layer: 1 }, { name: "工业", layer: 1 }, { name: "交通", layer: 1 }, { name: "居民", layer: 1 },
        { name: "电力", layer: 2 }, { name: "热力", layer: 2 }, { name: "终端", layer: 3 }
    ],
    links: [
        { s: "煤炭", t: "发电", v: 42 }, { s: "煤炭", t: "工业", v: 26 }, { s: "煤炭", t: "居民", v: 8 },
        { s: "石油", t: "交通", v: 34 }, { s: "石油", t: "工业", v: 12 },
        { s: "天然气", t: "发电", v: 18 }, { s: "天然气", t: "居民", v: 16 },
        { s: "新能源", t: "发电", v: 24 },
        { s: "发电", t: "电力", v: 66 }, { s: "发电", t: "热力", v: 18 },
        { s: "工业", t: "终端", v: 38 }, { s: "交通", t: "终端", v: 34 },
        { s: "居民", t: "终端", v: 20 }, { s: "电力", t: "终端", v: 46 }, { s: "热力", t: "终端", v: 14 }
    ]
};

var K = window.SVGKit;

function render(kit) {
    window.SVGSankey.draw(kit, energy, {
        title: "能源流向 · 渐变边",
        subtitle: "从一次能源到终端消费",
        // 相邻色带一蓝一绿交替，末端汇入处更容易区分
        linkColor: function (i) {
            return K.rgba(i % 2 ? "#3fbf8f" : "#3b6cf6", 0.5);
        },
        linkOpacity: 0.5
    });
}

window.renderSVGExample(content, SVG, { render: render });