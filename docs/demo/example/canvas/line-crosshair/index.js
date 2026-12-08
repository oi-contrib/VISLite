    import { Canvas, Cardinal, ruler, getLoopColors, animation } from "vislite";

    var category = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

    var series = [
        { name: "2025 年", data: [120, 132, 101, 134, 90, 230, 210, 182, 191, 210, 240, 260] },
        { name: "2026 年", data: [220, 182, 191, 234, 290, 330, 310, 301, 334, 390, 420, 450] }
    ];

    var colors = getLoopColors(series.length);

    var mycontent = document.getElementById("content");
    var tooltip = window.createChartTooltip();

    var painter, box, points = [];

    var deepValue = 0, hoverIndex = -1, stopAnimation = null;

    var rulerData = ruler(450, 0, 5);

    var layout = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;

        box = {
            left: 64,
            right: 34,
            top: 112,
            bottom: 52,
            width: width - 64 - 34,
            height: height - 112 - 52
        };

        var baseline = height - box.bottom;
        var step = box.width / category.length;

        points = [];

        for (var j = 0; j < series.length; j++) {
            points[j] = [];

            for (var i = 0; i < category.length; i++) {
                points[j].push([
                    box.left + step * (i + 0.5),
                    baseline - series[j].data[i] / rulerData[rulerData.length - 1] * box.height
                ]);
            }
        }
    };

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
        var i, j, currentPoints, samples, point;

        painter.setRegion("").clearRect(0, 0, width, height);

        // 标题
        painter.config({
            textAlign: "left",
            textBaseline: "middle",
            fillStyle: "#1f2d3d",
            fontSize: 18,
            fontWeight: 700
        }).fillText("订单量同比对比", box.left, 30)
            .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
            .fillText("单位：笔 · 移动鼠标查看同一个月的数据", box.left, 54);

        // 图例
        window.drawLegend(painter, {
            items: series.map(function (item, index) {
                return { name: item.name, color: colors[index] };
            }),
            x: box.left + 260,
            y: 38,
            gap: 20
        });

        // 坐标系
        window.drawAxis(painter, {
            x: box.left,
            y: baseline,
            width: box.width,
            height: box.height,
            xAxis: { type: "category", data: category },
            yAxis: { type: "value", data: rulerData },
            grid: { color: "#f0f3f9" }
        });

        // 两条平滑曲线
        for (j = 0; j < series.length; j++) {

            currentPoints = [];
            for (i = 0; i < points[j].length; i++) {
                currentPoints.push([
                    points[j][i][0],
                    baseline + (points[j][i][1] - baseline) * deepValue
                ]);
            }

            samples = smoothPoints(currentPoints);

            painter.config({
                strokeStyle: colors[j],
                lineWidth: 2,
                lineCap: "round"
            }).beginPath().moveTo(samples[0][0], samples[0][1]);

            for (i = 1; i < samples.length; i++) {
                painter.lineTo(samples[i][0], samples[i][1]);
            }

            painter.stroke();
        }

        // 十字准星
        if (hoverIndex >= 0 && deepValue > 0.98) {

            point = points[0][hoverIndex];

            painter.config({
                strokeStyle: "rgba(84, 112, 198, 0.55)",
                lineWidth: 1,
                lineDash: [4, 4]
            }).beginPath().moveTo(point[0], baseline - box.height).lineTo(point[0], baseline).stroke()
                .config({ lineDash: [] });

            for (j = 0; j < series.length; j++) {

                point = points[j][hoverIndex];

                painter.config({
                    fillStyle: "#ffffff",
                    strokeStyle: colors[j],
                    lineWidth: 2
                }).strokeCircle(point[0], point[1], 4.5)
                    .config({ fillStyle: colors[j], lineWidth: 1 })
                    .fillCircle(point[0], point[1], 2.2);
            }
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

    // 交互：用 x 坐标找最近的月份
    mycontent.addEventListener("mousemove", function (event) {
        if (!painter || deepValue < 0.98) return;

        var step = box.width / category.length;
        var index = Math.round((event.offsetX - box.left) / step - 0.5);

        if (event.offsetX < box.left - step * 0.5 || event.offsetX > box.left + box.width + step * 0.5) {
            index = -1;
        }

        if (index !== hoverIndex) {
            hoverIndex = index;
            render();
        }

        if (index < 0) {
            tooltip.hide();
            return;
        }

        var html = "<label>" + category[index] + "</label>";
        for (var j = 0; j < series.length; j++) {
            html += "<span><i style='background:" + colors[j] + "'></i>" + series[j].name + "：" + series[j].data[index] + " 笔</span>";
        }

        var diff = series[1].data[index] - series[0].data[index];
        html += "<span style='color:" + (diff >= 0 ? "#3ba272" : "#ee6666") + "'>同比 " + (diff >= 0 ? "+" : "") + (diff / series[0].data[index] * 100).toFixed(1) + "%</span>";

        tooltip.show(html, event.offsetX, event.offsetY);
    });

    mycontent.addEventListener("mouseleave", function () {
        if (hoverIndex >= 0) {
            hoverIndex = -1;
            render();
        }
        tooltip.hide();
    });
