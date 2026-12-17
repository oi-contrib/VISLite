import { Canvas } from "vislite";

var K = window.CanvasKit;
var content = document.getElementById("content");

// 两级数据：省 → 城市
var LEVELS = [
    {
        labels: ["华东", "华南", "华北", "西南", "华中", "东北"],
        values: [92, 78, 66, 54, 46, 34]
    },
    {
        labels: ["上海", "杭州", "南京", "苏州", "宁波", "合肥"],
        values: [36, 28, 24, 18, 14, 10]
    }
];

function draw(ctx) {
    var p = ctx.p, h = ctx.h, state = ctx.state;
    var level = state.level || 0;
    var labels = LEVELS[level].labels;
    var values = LEVELS[level].values;

    var box = { left: 74, right: 40, top: 100, bottom: h - 52 };
    box.width = ctx.w - box.left - box.right;
    box.height = box.bottom - box.top;

    var max = Math.max.apply(null, values) * 1.2;
    K.axis(p, box, labels, 0, max, { ySteps: 4 });

    var cw = box.width / labels.length;
    for (var i = 0; i < labels.length; i++) {
        var bw = cw * 0.58;
        var x = box.left + cw * i + (cw - bw) / 2;
        var bh = box.height * values[i] / max * state.progress;

        ctx.addRegion("bar-" + i, "<label>" + labels[i] + "</label><span>销售额 " + values[i] + " 万元</span><span>点击" + (level === 0 ? "下钻" : "返回") + "</span>");
        p.setRegion("bar-" + i);
        K.barGrad(p, x, box.bottom - bh, bw, bh, state.hover === "bar-" + i ? "#3b6cf6" : "#6f91f2", [5, 5, 0, 0], state.hover === "bar-" + i);
        p.setRegion("");

        K.text(p, values[i], x + bw / 2, box.bottom - bh - 9, 9, "#3b6cf6", 700, "center");
    }

    K.text(p, level === 0 ? "省级销售 · 点击柱子下钻" : "城市销售 · 点击柱子返回", 74, 80, 10, "#8b98aa");
}

window.renderCanvasExample(content, Canvas, {
    title: "柱状图下钻",
    subtitle: "VISLite Canvas · bar",
    badge: "Canvas",
    duration: 1500,
    draw: draw,
    onClick: function (id, state, redraw) {
        if (id.indexOf("bar-") !== 0) return;
        state.level = state.level ? 0 : 1;
        state.progress = 1;
        redraw();
    }
});
