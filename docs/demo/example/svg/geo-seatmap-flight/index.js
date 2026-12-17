import { SVG } from "vislite";

var content = document.getElementById("content");

var ROWS = 10, COLS = 6;

function render(kit) {
    var top = 92, h = kit.H - 128;
    var cx = kit.W / 2;
    var noseY = top + 8, bodyBottom = top + h - 2;

    kit.title("航班选座 · SVG 座位图", "机身轮廓、舱位分区与已售座位");

    kit.path("M" + (cx - 86) + "," + (noseY + 8) +
        " Q" + (cx - 122) + "," + (noseY + 12) + " " + (cx - 104) + "," + (noseY + 38) +
        " L" + (cx - 72) + "," + (bodyBottom - 24) +
        " Q" + (cx - 60) + "," + bodyBottom + " " + (cx) + "," + bodyBottom +
        " Q" + (cx + 60) + "," + bodyBottom + " " + (cx + 72) + "," + (bodyBottom - 24) +
        " L" + (cx + 104) + "," + (noseY + 38) +
        " Q" + (cx + 122) + "," + (noseY + 12) + " " + (cx + 86) + "," + (noseY + 8) +
        " Q" + (cx) + "," + (noseY - 12) + " " + (cx - 86) + "," + (noseY + 8) + " Z", "#f4f7fb", "#cfd9e6", 1.2);

    // 驾驶舱风挡
    for (var wIdx = 0; wIdx < 3; wIdx++) {
        kit.rect(cx - 38 + wIdx * 26, top + 26, 20, 7, "#dcebfa", "#b7cee6", 1, 3, 1);
    }
    kit.text(cx + 132, top + 30, "A320", 14, "#1f2d3d", "middle");

    var seatW = 30, seatH = 15, gap = 7;
    var startY = top + 52, startX = cx - (COLS * (seatW + gap) - gap) / 2;

    for (var r = 0; r < ROWS; r++) {
        var y = startY + r * (seatH + gap);
        for (var c = 0; c < COLS; c++) {
            if (c === 3) continue; // 中间过道

            var x = startX + c * (seatW + gap);
            var occupied = ((r * 7 + c * 5) % 11) < 4;
            var premium = r < 3;

            var seat = kit.rect(x, y, seatW, seatH,
                occupied ? "#dbe2ec" : (premium ? "#ffe9c2" : "#ffffff"),
                occupied ? "#c7d1df" : (premium ? "#f2c76d" : "#b9c6d8"), 1, 5, 1);

            var seatNo = String.fromCharCode(65 + c) + (r + 1);
            kit.tip(seat, "<label>" + seatNo + " 号座</label>"
                + "<span>" + (premium ? "优选舱" : "经济舱") + "</span>"
                + "<span>" + (occupied ? "已售出" : "可选 · " + (premium ? "¥ 1,280" : "¥ 760")) + "</span>");

            kit.text(x + seatW / 2, y + seatH / 2, seatNo, 8.5, occupied ? "#9aa6b8" : "#33445a", "middle");
        }
    }

    // 图例
    var ly = top + h + 16, lx = startX;
    kit.text(lx, ly, "已售", 10, "#8c98a8");
    kit.rect(lx + 26, ly - 6, 12, 9, "#dbe2ec", "#c7d1df", 1, 3);
    kit.text(lx + 64, ly, "优选", 10, "#8c98a8");
    kit.rect(lx + 90, ly - 6, 12, 9, "#ffe9c2", "#f2c76d", 1, 3);
    kit.text(lx + 128, ly, "可选", 10, "#8c98a8");
    kit.rect(lx + 154, ly - 6, 12, 9, "#fff", "#b9c6d8", 1, 3);
}

window.renderSVGExample(content, SVG, { render: render });