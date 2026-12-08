import { SVG } from "vislite";

var events = [
    { time: "2019", title: "项目立项", desc: "完成可行性评估", color: "#3f6cf6" },
    { time: "2020", title: "首个版本", desc: "核心功能上线", color: "#3fbf8f" },
    { time: "2021", title: "用户破百万", desc: "完成 A 轮融资", color: "#f5a623" },
    { time: "2023", title: "架构升级", desc: "迁移到微服务", color: "#e4635c" },
    { time: "2024", title: "海外发布", desc: "进入三个新市场", color: "#8b93a7" },
    { time: "2026", title: "智能版本", desc: "接入大模型能力", color: "#3f6cf6" }
];

var content = document.getElementById("content");
var width = content.clientWidth, height = content.clientHeight;
var left = 90, right = 90, cy = height * 0.55;
var step = (width - left - right) / (events.length - 1);

var painter = new SVG(content);
painter.config({ fontSize: 18, fillStyle: "#1f2d3d", textAlign: "left" })
    .appendEl("text").fillText("产品里程碑", left, 38)
    .config({ fontSize: 12, fillStyle: "#8c98a8" })
    .appendEl("text").fillText("从立项到智能版本", left, 60);

painter.config({ strokeStyle: "#dbe3ef", lineWidth: 2 })
    .appendBoard("path").beginPath().moveTo(left, cy).lineTo(left + step * (events.length - 1), cy).stroke();

for (var i = 0; i < events.length; i++) {
    var x = left + step * i, up = i % 2 === 0;
    var y = up ? cy - 70 : cy + 70;

    painter.config({ strokeStyle: "#dbe3ef", lineWidth: 1 })
        .appendBoard("path").beginPath().moveTo(x, cy).lineTo(x, y).stroke();

    painter.config({ fillStyle: "#ffffff", strokeStyle: events[i].color, lineWidth: 2 })
        .appendEl("circle").fillCircle(x, cy, 7);
    painter.config({ fillStyle: events[i].color })
        .appendEl("circle").fillCircle(x, cy, 4);

    painter.config({ fontSize: 11, fillStyle: "#8c98a8", textAlign: "center" })
        .appendEl("text").fillText(events[i].time, x, up ? y - 44 : y + 52);
    painter.config({ fontSize: 13, fillStyle: "#1f2d3d" })
        .appendEl("text").fillText(events[i].title, x, up ? y - 24 : y + 72);
    painter.config({ fontSize: 10, fillStyle: "#8c98a8" })
        .appendEl("text").fillText(events[i].desc, x, up ? y - 8 : y + 88);
}

window.createChartHover(content, function (x, y) {
    if (y < 80 || y > height - 40) return null;

    var i = Math.max(0, Math.min(events.length - 1, Math.round((x - left) / step)));
    var ex = left + step * i;

    if (Math.abs(x - ex) > step * 0.55) return null;

    return {
        x: ex,
        y: cy,
        color: events[i].color,
        html: "<label>" + events[i].time + " · " + events[i].title + "</label>"
            + "<span>" + events[i].desc + "</span>"
    };
});
