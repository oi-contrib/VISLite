    import { Canvas, Cardinal, ruler, animation } from "vislite";

    var data = {
        category: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
        data: [820, 932, 901, 1290, 1330, 1420, 1380, 1560, 1680, 1820, 2050, 2480]
    };

    var mycontent = document.getElementById("content");
    var tooltip = window.createChartTooltip();

    var painter, box, points = [];

    var deepValue = 0, hoverIndex = -1, stopAnimation = null;

    // 求解刻度尺（和 BarLayout 里用的是同一套规则）
    var rulerData = ruler(Math.max.apply(null, data.data), 0, 5);

    var layout = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;

        box = {
            left: 64,
            right: 34,
            top: 108,
            bottom: 52,
            width: width - 64 - 34,
            height: height - 108 - 52
        };

        var baseline = height - box.bottom;
        var step = box.width / data.category.length;

        // 数据点坐标（y 先按完整值计算，动画时再和基线做插值）
        points = [];
        for (var i = 0; i < data.data.length; i++) {
            points.push([
                box.left + step * (i + 0.5),
                baseline - (data.data[i] - rulerData[0]) / (rulerData[rulerData.length - 1] - rulerData[0]) * box.height
            ]);
        }
    };

    // 用 Cardinal 把折线变成平滑曲线
    var smoothPoints = function (targetPoints) {
        var cardinal = new Cardinal().setP(targetPoints);
        var samples = [], i, s, x0, x1, x;

        for (i = 0; i < targetPoints.length - 1; i++) {
            x0 = targetPoints[i][0];
            x1 = targetPoints[i + 1][0];

            for (s = 0; s <= 8; s++) {
                if (i > 0 && s === 0) continue;

                x = x0 + (x1 - x0) * s / 8;
                samples.push([x, cardinal.use(x)]);
            }
        }

        return samples;
    };

    var render = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;
        var baseline = height - box.bottom;
        var i, samples, currentPoints, hoverPoint;

        painter.setRegion("").clearRect(0, 0, width, height);

        // 标题
        painter.config({
            textAlign: "left",
            textBaseline: "middle",
            fillStyle: "#1f2d3d",
            fontSize: 18,
            fontWeight: 700
        }).fillText("全年访问量", box.left, 30)
            .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
            .fillText("2026 年 · 单位：万次", box.left, 54);

        // 坐标系
        window.drawAxis(painter, {
            x: box.left,
            y: baseline,
            width: box.width,
            height: box.height,
            xAxis: { type: "category", data: data.category },
            yAxis: { type: "value", data: rulerData },
            grid: { color: "#f0f3f9" }
        });

        // 动画中间态：所有点从基线往上生长
        currentPoints = [];
        for (i = 0; i < points.length; i++) {
            currentPoints.push([
                points[i][0],
                baseline + (points[i][1] - baseline) * deepValue
            ]);
        }

        samples = smoothPoints(currentPoints);

        // 面积
        var areaGradient = painter.createLinearGradient(0, baseline - box.height, 0, baseline)
            .setColor(0, "rgba(84, 112, 198, 0.34)")
            .setColor(1, "rgba(84, 112, 198, 0.02)")
            .value();

        painter.setRegion("").config({
            fillStyle: areaGradient,
            rectRadius: [],
            shadowBlur: 0
        });

        painter.beginPath().moveTo(samples[0][0], samples[0][1]);
        for (i = 1; i < samples.length; i++) {
            painter.lineTo(samples[i][0], samples[i][1]);
        }
        painter.lineTo(samples[samples.length - 1][0], baseline)
            .lineTo(samples[0][0], baseline)
            .closePath()
            .fill();

        // 折线
        painter.config({
            strokeStyle: "#5470c6",
            lineWidth: 2,
            lineCap: "round"
        }).beginPath().moveTo(samples[0][0], samples[0][1]);

        for (i = 1; i < samples.length; i++) {
            painter.lineTo(samples[i][0], samples[i][1]);
        }
        painter.stroke();

        // 数据点（太小，主图里只保留峰值与悬浮点）
        var maxIndex = 0;
        for (i = 1; i < data.data.length; i++) {
            if (data.data[i] > data.data[maxIndex]) maxIndex = i;
        }

        // 峰值标注
        if (deepValue > 0.98) {
            var peak = currentPoints[maxIndex];

            painter.config({
                fillStyle: "#5470c6"
            }).strokeCircle(peak[0], peak[1], 5)
                .config({
                    strokeStyle: "rgba(84, 112, 198, 0.35)",
                    lineWidth: 6
                }).strokeCircle(peak[0], peak[1], 9)
                .config({
                    fillStyle: "#3357cf",
                    fontSize: 12,
                    fontWeight: 600,
                    textAlign: "center",
                    textBaseline: "bottom",
                    lineWidth: 1,
                    strokeStyle: "#5470c6"
                }).fillText("峰值 " + data.data[maxIndex], peak[0], peak[1] - 16);
        }

        // 悬浮态
        if (hoverIndex >= 0 && deepValue > 0.98) {

            hoverPoint = currentPoints[hoverIndex];

            painter.config({
                strokeStyle: "rgba(84, 112, 198, 0.6)",
                lineWidth: 1,
                lineDash: [4, 4]
            }).beginPath().moveTo(hoverPoint[0], baseline - box.height).lineTo(hoverPoint[0], baseline).stroke()
                .config({ lineDash: [] });

            painter.config({
                fillStyle: "#ffffff",
                strokeStyle: "#3357cf",
                lineWidth: 2
            }).strokeCircle(hoverPoint[0], hoverPoint[1], 5)
                .config({ fillStyle: "#3357cf", lineWidth: 1 })
                .fillCircle(hoverPoint[0], hoverPoint[1], 2.4);
        }

        painter.setRegion("");
    };

    var doit = function () {
        layout();
        painter = new Canvas(mycontent);

        if (stopAnimation) stopAnimation();

        deepValue = 0;
        render();

        stopAnimation = animation(function (deep) {
            deepValue = deep;
            render();
        }, 800, function () {
            deepValue = 1;
            render();
        });
    };

    window.addEventListener("resize", doit);
    doit();

    // 交互：不需要区域，直接用 x 坐标找最近的点
    mycontent.addEventListener("mousemove", function (event) {
        if (!painter || deepValue < 0.98) return;

        var step = box.width / data.category.length;
        var index = Math.round((event.offsetX - box.left) / step - 0.5);

        if (event.offsetX < box.left || event.offsetX > box.left + box.width) index = -1;
        if (index > data.data.length - 1) index = -1;

        if (index !== hoverIndex) {
            hoverIndex = index;
            render();
        }

        if (index < 0) {
            tooltip.hide();
            return;
        }

        tooltip.show(
            "<label>" + data.category[index] + "</label>" +
            "<span><i style='background:#5470c6'></i>访问量：" + data.data[index] + " 万次</span>" +
            "<span>环比：" + (index > 0 ? ((data.data[index] - data.data[index - 1]) / data.data[index - 1] * 100).toFixed(1) + "%" : "—") + "</span>",
            event.offsetX, event.offsetY
        );
    });

    mycontent.addEventListener("mouseleave", function () {
        if (hoverIndex >= 0) {
            hoverIndex = -1;
            render();
        }
        tooltip.hide();
    });
