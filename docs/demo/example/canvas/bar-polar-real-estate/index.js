
    import { Canvas, rotate, ruler, getLoopColors } from "vislite";

    var i, y, p1, p2;

    var data = [

        // 最低、最高、平均
        ["北京", 5000, 10000, 6785.71],
        ["上海", 4000, 10000, 6825],
        ["深圳", 3000, 6500, 4463.33],
        ["广州", 2500, 5600, 3793.83],
        ["苏州", 2000, 4000, 3060],
        ["杭州", 2000, 4000, 3222.33],
        ["南京", 2500, 4000, 3133.33],
        ["福州", 1800, 4000, 3100],
        ["青岛", 2000, 3500, 2750],
        ["济南", 2000, 3000, 2500],
        ["长春", 1800, 3000, 2433.33],
        ["大连", 2000, 2700, 2375],
        ["温州", 1500, 2800, 2150],
        ["郑州", 1500, 2300, 2100],
        ["武汉", 1600, 3500, 2057.14],
        ["成都", 1500, 2600, 2037.5],
        ["东莞", 1500, 2417.54, 1905.85],
        ["沈阳", 1500, 2000, 1775],
        ["烟台", 1500, 1800, 1650]
    ];

    var colors = getLoopColors(2);

    var mycontent = document.getElementById("content");

    var painter;

    var beginDeg, deg = Math.PI * 2 / data.length, maxValue = 0, cx, cy, radius, distV;

    // 求解最大值
    for (i = 0; i < data.length; i++) {
        if (maxValue < data[i][2]) {
            maxValue = data[i][2];
        }
    }

    // 刻度尺
    var rulerData = ruler(maxValue, 0, 5);

    // 监听画布大小改变
    var doit = function () {
        painter = new Canvas(mycontent);

        // 圆心和半径
        cx = mycontent.clientWidth * 0.5;
        cy = mycontent.clientHeight * 0.5;
        radius = Math.max(Math.min(cx, cy) * 0.75, 0);

        distV = radius / rulerData[rulerData.length - 1];

        if (radius <= 0) return;

        painter.clearRect(0, 0, mycontent.clientWidth, mycontent.clientHeight);

        beginDeg = Math.PI * -0.5;

        // 左上文字
        painter.config({
            "fontSize": 18,
            "fontWeight": 800
        }).fillText("How expensive is it to rent an apartment in China?", 20, 20)
            .config({
                "fontSize": 12,
                "fontWeight": 400,
                "fillStyle": "#70727b"
            }).fillText("Data from https://www.numbeo.com", 20, 45);

        // 绘制垂直刻度尺和圆
        painter.config({
            'textAlign': "right"
        });
        for (i = 0; i < rulerData.length; i++) {
            y = cy - radius / (rulerData.length - 1) * i;

            // 圆
            painter.config({
                "strokeStyle": i == rulerData.length - 1 ? "#70727b" : "#edf1f7"
            }).strokeCircle(cx, cy, radius / (rulerData.length - 1) * i);

            // 刻度
            painter.config({
                "fillStyle": "#6e7079",
                "strokeStyle": "#6e7079"
            }).fillText(rulerData[i], cx - 7, y)
                .beginPath().moveTo(cx, y).lineTo(cx - 5, y).stroke();
        }

        // 垂直线
        painter.beginPath().moveTo(cx, cy).lineTo(cx, cy - radius).stroke();

        // 图例

        painter.config({
            "fillStyle": colors[0]
        }).fillRect(cx - 85, mycontent.clientHeight - 30, 30, 16, 5).fill()
            .config({
                "fillStyle": "black",
                "textAlign": "left"
            }).fillText("Range", cx - 50, mycontent.clientHeight - 22);

        painter.config({
            "fillStyle": colors[1]
        }).fillRect(cx + 5, mycontent.clientHeight - 30, 30, 16, 5).fill()
            .config({
                "fillStyle": "black"
            }).fillText("Average", cx + 40, mycontent.clientHeight - 22);

        // 绘制圆刻度尺和内容
        painter.config({
            "textAlign": "center"
        });
        for (i = 0; i < data.length; i++) {
            painter.setRegion("");

            p1 = rotate(cx, cy, beginDeg + deg * 0.5, cx + radius + 20, cy);

            // 刻度值
            painter.config({
                "fillStyle": "#6e7079"
            }).fillText(data[i][0], p1[0], p1[1]);

            p1 = rotate(cx, cy, beginDeg + deg, cx + radius, cy);
            p2 = rotate(cx, cy, beginDeg + deg, cx + radius + 5, cy);

            // 刻度线
            painter.beginPath().moveTo(p1[0], p1[1]).lineTo(p2[0], p2[1]).stroke();

            // 绘制最高最低
            painter.setRegion("0-" + i).config({
                "fillStyle": colors[0]
            }).fillArc(cx, cy, distV * data[i][1], distV * data[i][2], beginDeg + deg * 0.1, deg * 0.8);

            // 绘制平均
            painter.setRegion("1-" + i).config({
                "fillStyle": colors[1]
            }).fillArc(cx, cy, distV * data[i][3] - 1, distV * data[i][3] + 1, beginDeg + deg * 0.1, deg * 0.8);

            beginDeg += deg;
        }

    };
    window.addEventListener("resize", doit);
    doit();

    window.createChartHover(mycontent, function (x, y) {

        var perDeg = Math.PI * 2 / data.length;
        var dx = x - cx, dy = y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);
        var angle = Math.atan2(dy, dx) + Math.PI / 2;

        if (angle < 0) angle += Math.PI * 2;

        var index = Math.floor(angle / perDeg) % data.length;
        var inner = distV * data[index][1];
        var outer = distV * data[index][2];

        if (dist < inner - 3 || dist > outer + 3) return null;

        var mid = Math.PI * -0.5 + perDeg * (index + 0.5);

        return {
            x: cx + Math.cos(mid) * (inner + outer) * 0.5,
            y: cy + Math.sin(mid) * (inner + outer) * 0.5,
            color: colors[0],
            html: "<label>" + data[index][0] + " 租金</label>"
                + "<span><i style=\"background:" + colors[0] + "\"></i>最低：" + data[index][1] + " 元</span>"
                + "<span><i style=\"background:" + colors[1] + "\"></i>最高：" + data[index][2] + " 元</span>"
                + "<span>平均：" + data[index][3] + " 元</span>"
        };
    });

