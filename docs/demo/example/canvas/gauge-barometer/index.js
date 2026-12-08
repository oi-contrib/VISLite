
    import { Canvas, rotate, animation } from "vislite";

    var mycontent = document.getElementById("content");

    var painter = new Canvas(mycontent).config({
        shadowColor: "#555555"
    });

    var beginDeg = Math.PI * 3 / 4, deg = Math.PI * 1.5;

    var currentValue = 58.06, value;

    // 圆心和半径
    var cx = 250;
    var cy = 280;
    var radius = 200;

    var updateView = function (value) {
        painter.clearRect(0, 0, 500, 500);

        var pDeg = beginDeg + Math.PI * 1.5 * value * 0.01;

        // 外刻度尺
        window.drawPolarRuler(painter, rotate, {
            cx: cx,
            cy: cy,
            radius: radius + 10,
            value: [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
            begin: beginDeg,
            deg: deg,
            "font-size": 20,
            color: "#e93f33",
            "font-rotate": false,
            "font-weight": 800,
            "small-mark": true
        });

        // 内圈不再重复标刻度，避免出现与外侧不一致的第二套读数

        var p0 = rotate(cx, cy, pDeg, cx + radius + 20, cy - 1);
        var p1 = rotate(cx, cy, pDeg, cx + radius + 20, cy + 1);
        var p2 = rotate(cx, cy, pDeg, cx - 20, cy + 4);
        var p3 = rotate(cx, cy, pDeg, cx - 30, cy);
        var p4 = rotate(cx, cy, pDeg, cx - 20, cy - 4);

        // 表盘文字
        painter.config({
            "fontSize": 14,
            "fontWeight": 200,
            "fillStyle": "black",
            "textAlign": "center",
            "textBaseline": "middle"
        }).fillText("PLP", cx, cy - radius * 0.6)

            // 指针
            .fillCircle(cx, cy, 7).config({
                "lineWidth": 2
            }).strokeCircle(cx, cy, 11)
            .beginPath()
            .moveTo(p0[0], p0[1])
            .lineTo(p1[0], p1[1])
            .lineTo(p2[0], p2[1])
            .lineTo(p3[0], p3[1])
            .lineTo(p4[0], p4[1])
            .fill()

            // 值文字
            .config({
                "fontSize": 34,
                "fontWeight": 800,
                "fillStyle": "#555555"
            })
            .fillText(value, cx, cy + radius * 0.4);

    };

    updateView(currentValue);

    // 定时模拟修改
    setInterval(function () {

        value = Math.random() * 100;
        animation(function (deep) {

            if (updateView)
                updateView(+((currentValue + (value - currentValue) * deep).toFixed(2)));

        }, 300, function () {
            currentValue = value;
        })

    }, 1000);

    window.createChartHover(mycontent, function (x, y) {
        var dx = x - cx, dy = y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < radius * 0.5 || dist > radius + 18) return null;

        var deg = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
        var offset = deg >= 135 ? deg - 135 : deg + 225;

        if (offset < 0 || offset > 270) return null;

        var read = offset / 270 * 100;
        var rad = (135 + offset) * Math.PI / 180;

        return {
            x: cx + Math.cos(rad) * (radius - 36),
            y: cy + Math.sin(rad) * (radius - 36),
            color: "#e93f33",
            html: "<label>PLP 气压读数</label>"
                + "<span>当前值：" + currentValue.toFixed(2) + "</span>"
                + "<span>指针位置：" + read.toFixed(1) + "</span>"
        };
    });
