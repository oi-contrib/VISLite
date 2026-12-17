
    import { Canvas, animation, ruler } from "vislite";

    var i, j, k, x, y, radius, gradient, scale, color;

    var data = [
        [
            // GDP、寿命、人口、国家、年
            [28604, 77, 17096869, 'Australia', 1990],
            [31163, 77.4, 27662440, 'Canada', 1990],
            [1516, 68, 1154605773, 'China', 1990],
            [13670, 74.7, 10582082, 'Cuba', 1990],
            [28599, 75, 4986705, 'Finland', 1990],
            [29476, 77.1, 56943299, 'France', 1990],
            [31476, 75.4, 78958237, 'Germany', 1990],
            [28666, 78.1, 254830, 'Iceland', 1990],
            [1777, 57.7, 870601776, 'India', 1990],
            [29550, 79.1, 122249285, 'Japan', 1990],
            [2076, 67.9, 20194354, 'North Korea', 1990],
            [12087, 72, 42972254, 'South Korea', 1990],
            [24021, 75.4, 3397534, 'New Zealand', 1990],
            [43296, 76.8, 4240375, 'Norway', 1990],
            [10088, 70.8, 38195258, 'Poland', 1990],
            [19349, 69.6, 147568552, 'Russia', 1990],
            [10670, 67.3, 53994605, 'Turkey', 1990],
            [26424, 75.7, 57110117, 'United Kingdom', 1990],
            [37062, 75.4, 252847810, 'United States', 1990]
        ],
        [
            [44056, 81.8, 23968973, 'Australia', 2015],
            [43294, 81.7, 35939927, 'Canada', 2015],
            [13334, 76.9, 1376048943, 'China', 2015],
            [21291, 78.5, 11389562, 'Cuba', 2015],
            [38923, 80.8, 5503457, 'Finland', 2015],
            [37599, 81.9, 64395345, 'France', 2015],
            [44053, 81.1, 80688545, 'Germany', 2015],
            [42182, 82.8, 329425, 'Iceland', 2015],
            [5903, 66.8, 1311050527, 'India', 2015],
            [36162, 83.5, 126573481, 'Japan', 2015],
            [1390, 71.4, 25155317, 'North Korea', 2015],
            [34644, 80.7, 50293439, 'South Korea', 2015],
            [34186, 80.6, 4528526, 'New Zealand', 2015],
            [64304, 81.6, 5210967, 'Norway', 2015],
            [24787, 77.3, 38611794, 'Poland', 2015],
            [23038, 73.13, 143456918, 'Russia', 2015],
            [19360, 76.5, 78665830, 'Turkey', 2015],
            [38225, 81.4, 64715810, 'United Kingdom', 2015],
            [53354, 79.1, 321773631, 'United States', 2015]
        ]
    ];

    var el = document.getElementById('content');

    var painter, updateView, width, height, maxValue = 0, minValue = 100, maxPop = 0;

    // 求解寿命最大最小值
    for (i = 0; i < data.length; i++) {
        for (j = 0; j < data[i].length; j++) {
            if (maxValue < data[i][j][1]) maxValue = data[i][j][1];
            if (minValue > data[i][j][1]) minValue = data[i][j][1];
            if (maxPop < data[i][j][2]) maxPop = data[i][j][2];
        }
    }

    // 人口映射到半径：面积正比于人口，限制在 5 ~ 29 像素之间，小的国家也看得见
    var bubbleRadius = function (pop) {
        return 5 + 24 * Math.sqrt(pop / maxPop);
    };

    // 求解垂直刻度尺
    var yRulerData = ruler(maxValue, minValue, 6);

    // 水平刻度尺
    var xRulerData = [0, 10000, 20000, 30000, 40000, 50000, 60000, 70000];

    // 留白大小
    var grid = {
        left: 70,
        top: 80,
        right: 90,
        bottom: 70
    };

    // 小球的颜色
    var colors = [{
        shadowColor: "rgba(120, 36, 50, 0.5)",
        gradient: ["rgb(251, 118, 123)", "rgb(204, 46, 72)"]
    }, {
        shadowColor: "rgba(25, 100, 150, 0.5)",
        gradient: ["rgb(129, 227, 238)", "rgb(25, 183, 207)"]
    }];

    var doit = function () {
        width = el.clientWidth;
        height = el.clientHeight;

        painter = new Canvas(el);

        // 计算球数据
        var bubbles = [], legends = [];
        for (i = 0; i < data.length; i++) {
            var bubble = [];
            for (j = 0; j < data[i].length; j++) {

                // 位置
                x = data[i][j][0] / 70000 * (width - grid.left - grid.right) + grid.left;
                y = (1 - (data[i][j][1] - yRulerData[0]) / (yRulerData[yRulerData.length - 1] - yRulerData[0])) * (height - grid.bottom - grid.top) + grid.top;

                // 大小
                radius = bubbleRadius(data[i][j][2]);

                bubble.push({
                    x: x,
                    y: y,
                    radius: radius,
                    color: painter.createRadialGradient(x, y, radius).setColor(0, colors[i].gradient[0]).setColor(1, colors[i].gradient[1]).value()
                });
            }

            bubbles.push(bubble);

            x = width - 150 + 70 * i, y = 50, radius = 7;
            legends.push({
                text: data[i][0][4],
                x: x,
                y: y,
                radius: radius,
                color: painter.createRadialGradient(x, y, radius).setColor(0, colors[i].gradient[0]).setColor(1, colors[i].gradient[1]).value()
            });
        }

        /**
         * hover可能是如下值：
         * normal 所有数据有效，但都不特殊标记
         * [i] 第i组数据有效且全部特殊标记
         * [i,j] 第i组j条数据有效，但第i组数据特色标记
         */
        updateView = function (deep, hover) {
            painter.clearRect(0, 0, width, height);

            painter.setRegion("");

            // 白底，和示例库其它图保持一致
            painter.config({
                fillStyle: "#ffffff"
            }).fillRect(0, 0, width, height);

            // 绘制标题
            painter.config({
                "fillStyle": "#1f2d3d",
                "fontSize": 18,
                "fontWeight": 700,
                "textAlign": "left"
            }).fillText("预期寿命 × 人均 GDP", 40, 34);

            painter.config({
                "fillStyle": "#8c98a8",
                "fontSize": 12,
                "fontWeight": 400
            }).fillText("气泡面积表示人口 · 1990 与 2015 两组对照", 40, 56);

            // 垂直刻度尺
            painter.config({
                fillStyle: "#6e7079",
                strokeStyle: "#dbe1ea",
                lineWidth: 1,
                fontSize: 12,
                textAlign: "right",
                "fontWeight": 400,
            }).beginPath().moveTo(grid.left, height - grid.bottom)
                .lineTo(grid.left, grid.top).stroke();

            x = grid.left - 10;
            for (i = 0; i < yRulerData.length; i++) {
                y = height - ((height - grid.top - grid.bottom) / (yRulerData.length - 1) * i + grid.bottom);
                painter.fillText(yRulerData[i], x, y);

                painter.beginPath().moveTo(x + 5, y).lineTo(grid.left, y).stroke();
            }

            // 水平刻度尺
            painter.config({
                fillStyle: "#6e7079",
                strokeStyle: "#dbe1ea",
                textAlign: "center",
                textBaseline: "top"
            }).beginPath().moveTo(grid.left, height - grid.bottom)
                .lineTo(width - grid.right, height - grid.bottom).stroke();

            y = height - grid.bottom + 10;
            for (i = 0; i < xRulerData.length; i++) {
                x = grid.left + (width - grid.left - grid.right) / (xRulerData.length - 1) * i;
                painter.fillText(xRulerData[i], x, y);

                painter.beginPath().moveTo(x, y - 5).lineTo(x, height - grid.bottom).stroke();
            }

            var _i = [1, 0];
            if (hover && Array.isArray(hover) && hover[0] == 1) {
                _i = [0, 1];
            }

            // 绘制球
            for (k = 0; k < data.length; k++) {
                i = _i[k];

                for (j = 0; j < data[i].length; j++) {

                    scale = 1, color = bubbles[i][j].color;
                    if (hover && hover !== 'normal') {
                        if (hover[0] == i) {
                            if ((hover.length < 2 || hover[1] == j)) {
                                scale = 1 + deep * 0.2;
                            }
                        } else {
                            color = "rgba(" + ["251, 118, 123", "129, 227, 238"][i] + "," + (0.8 - deep * 0.2) + ")";
                        }
                    } else if (hover == 'normal') {
                        scale = deep;
                    }

                    painter.setRegion(i + "-" + j).config({
                        fillStyle: color,
                        shadowBlur: 10,
                        shadowColor: colors[i].shadowColor
                    }).fillCircle(bubbles[i][j].x, bubbles[i][j].y, bubbles[i][j].radius * scale);

                }
            }

            // 文字
            painter.config({
                "textAlign": "center",
                "fillStyle": "black",
                textBaseline: "middle",
                shadowBlur: 0,
                "fontWeight": 200,
                fontSize: 10
            });
            if (hover && Array.isArray(hover)) {

                if (hover.length == 1) {
                    for (j = 0; j < data[0].length; j++) {
                        painter.fillText(data[hover[0]][j][3], bubbles[hover[0]][j].x, bubbles[hover[0]][j].y - bubbles[hover[0]][j].radius * (1 + deep * 0.2) - 10);
                    }
                } else {
                    painter.fillText(data[hover[0]][hover[1]][3], bubbles[hover[0]][hover[1]].x, bubbles[hover[0]][hover[1]].y - bubbles[hover[0]][hover[1]].radius * (1 + deep * 0.2) - 10);
                }

            }

            // 绘制图例
            for (i = 0; i < legends.length; i++) {

                painter.setRegion(i + "").config({
                    "textAlign": "left",
                    "fontWeight": 600,
                    "fontSize": 13,
                    "fillStyle": "#3d4859"
                })

                    // 文字
                    .fillText(legends[i].text, legends[i].x, legends[i].y)

                    .config({
                        "fillStyle": legends[i].color
                    })

                    // 球
                    .fillCircle(legends[i].x - 10, legends[i].y, legends[i].radius);

            }

        }

        // 直接画最终状态：这张图有 38 个带阴影的气泡，逐帧重绘成本高，入场缩放得不偿失
        updateView(1, "normal");
    };
    doit();

    // 监听画布大小改变
    window.addEventListener("resize", doit);

    // 当前被悬浮的区域
    var currentRegion;

    // 注册鼠标悬浮事件
    var stop = function () { };
    el.addEventListener('mousemove', function (event) {
        if (painter) {
            painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {

                if (regionName) {
                    el.style.cursor = 'pointer';

                    // 如果悬浮区域改变了
                    if (regionName != currentRegion) {
                        stop();

                        currentRegion = regionName;
                        var _currentRegion = currentRegion.split("-");

                        stop = animation(function (deep) {
                            updateView((deep * 0.3) + 0.7, _currentRegion);
                        }, 400);
                    }

                } else {
                    el.style.cursor = 'default';

                    // 如果离开悬浮区域
                    if (currentRegion) {
                        stop();

                        var _currentRegion = currentRegion.split("-");
                        currentRegion = "";

                        stop = animation(function (deep) {
                            updateView(1 - (deep * 0.3), _currentRegion);
                        }, 400, function () {
                            updateView(1, "normal");
                        });
                    }

                }
            });

        }
    });

    window.createChartHover(el, function (x, y) {
        var best = null, bestDist = 0;

        for (var g = 0; g < data.length; g++) {
            for (var p = 0; p < data[g].length; p++) {
                var d = data[g][p];
                var bx = d[0] / 70000 * (width - grid.left - grid.right) + grid.left;
                var by = (1 - (d[1] - yRulerData[0]) / (yRulerData[yRulerData.length - 1] - yRulerData[0])) * (height - grid.bottom - grid.top) + grid.top;
                var br = bubbleRadius(d[2]);
                var dist = Math.sqrt(Math.pow(bx - x, 2) + Math.pow(by - y, 2));

                if (dist <= br && (best === null || dist < bestDist)) {
                    best = { d: d, x: bx, y: by, g: g };
                    bestDist = dist;
                }
            }
        }

        if (!best) return null;

        return {
            x: best.x,
            y: best.y,
            color: best.g === 0 ? "#fb767b" : "#81e3ee",
            html: "<label>" + best.d[3] + " · " + best.d[4] + "</label>"
                + "<span>人均 GDP：" + best.d[0] + " 美元</span>"
                + "<span>预期寿命：" + best.d[1] + " 岁</span>"
                + "<span>人口：" + (best.d[2] / 1000000).toFixed(1) + " 百万</span>"
        };
    });
