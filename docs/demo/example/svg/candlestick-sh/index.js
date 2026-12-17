import { SVG } from "vislite";

var content = document.getElementById("content");

var DAYS = 46;

// 用固定种子生成一段日 K 数据，保证每次刷新形态一致
function makeKline(n) {
    var arr = [], close = 3120, seed = 7;
    for (var i = 0; i < n; i++) {
        seed = (seed * 9301 + 49297) % 233280;
        var rnd = seed / 233280;
        var open = close;
        close = open + (rnd - 0.48) * 80;
        var high = Math.max(open, close) + rnd * 42;
        var low = Math.min(open, close) - (1 - rnd) * 40;
        arr.push({ open: open, close: close, high: high, low: low, vol: 40 + rnd * 120 });
    }
    return arr;
}

function render(kit) {
    var data = makeKline(DAYS);
    var box = { x: 42, y: 80, w: kit.W - 74, h: kit.H - 130 };

    var min = Infinity, max = -Infinity;
    data.forEach(function (d) { min = Math.min(min, d.low); max = Math.max(max, d.high); });
    var pad = (max - min) * 0.12;
    min -= pad; max += pad;

    var y = function (v) { return box.y + (max - v) / (max - min) * box.h; };
    var x = function (i) { return box.x + (i + 0.5) / data.length * box.w; };

    kit.title("上证指数 · 日 K", "开盘、最高、最低、收盘与成交量");

    for (var g = 0; g <= 4; g++) {
        var gy = box.y + g / 4 * box.h;
        kit.line(box.x, gy, box.x + box.w, gy, "#e8edf4", 1);
        kit.text(box.x - 8, gy, Math.round(max - g / 4 * (max - min)), 9, "#9aa6b8", "right");
    }

    data.forEach(function (d, i) {
        var up = d.close >= d.open;
        var c = up ? "#e4635c" : "#3fbf8f";
        var px = x(i), bw = Math.max(2, box.w / data.length - 2);

        kit.line(px, y(d.high), px, y(d.low), c, 1);

        var top = y(Math.max(d.open, d.close)), bot = y(Math.min(d.open, d.close));
        kit.rect(px - bw / 2, top, bw, Math.max(1, bot - top), c, "none", 0, 1, 0.88);

        // 整根影线做成命中区，柱子细的时候也能悬浮
        var hit = kit.rect(px - bw / 2 - 2, y(d.high), bw + 4, Math.max(6, y(d.low) - y(d.high)), "transparent", "none", 0, 0, 0);
        hit.setAttribute("pointer-events", "all");
        kit.tip(hit, "<label>第 " + (i + 1) + " 日 · " + (up ? "上涨" : "下跌") + "</label>"
            + "<span>开盘：" + d.open.toFixed(1) + " · 收盘：" + d.close.toFixed(1) + "</span>"
            + "<span>最高：" + d.high.toFixed(1) + " · 最低：" + d.low.toFixed(1) + "</span>"
            + "<span>成交量：" + Math.round(d.vol) + " 万手</span>");
    });

    // 5 日均线
    var ma = [], sum = 0;
    data.forEach(function (d, i) {
        sum += d.close;
        if (i >= 5) sum -= data[i - 5].close;
        ma.push(sum / Math.min(5, i + 1));
    });
    var dpath = "";
    ma.forEach(function (v, i) { dpath += (i ? "L" : "M") + x(i) + "," + y(v); });
    kit.path(dpath, "none", "#3b6cf6", 1.6, 0.9);

    // 成交量
    var vmax = Math.max.apply(null, data.map(function (d) { return d.vol; }));
    data.forEach(function (d, i) {
        var vh = d.vol / vmax * 26;
        kit.rect(x(i) - 2, box.y + box.h + 26 - vh, 4, vh, d.close >= d.open ? "rgba(228,99,92,0.55)" : "rgba(63,191,143,0.55)", "none", 0, 1);
    });
    kit.text(box.x, box.y + box.h + 38, "成交量", 9, "#8c98a8");
}

window.renderSVGExample(content, SVG, { render: render });