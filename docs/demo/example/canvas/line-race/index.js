    import { Canvas, Cardinal, ruler, getLoopColors } from "vislite";

    var years = [2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020];

    var brands = [
        { name: "Apple", data: [5, 8, 12, 18, 26, 35, 44, 52, 60, 66, 70, 74, 77, 80, 82, 84] },
        { name: "Samsung", data: [40, 42, 45, 48, 50, 52, 50, 48, 45, 42, 40, 38, 36, 35, 34, 33] },
        { name: "Huawei", data: [2, 3, 4, 6, 9, 13, 18, 24, 31, 38, 45, 50, 48, 42, 36, 30] },
        { name: "Xiaomi", data: [0, 0, 0, 1, 2, 4, 8, 14, 20, 26, 30, 33, 36, 38, 40, 42] },
        { name: "OPPO", data: [3, 4, 5, 7, 9, 11, 14, 17, 20, 22, 24, 25, 24, 22, 20, 18] },
        { name: "vivo", data: [2, 3, 4, 5, 7, 9, 12, 15, 18, 20, 21, 22, 21, 20, 19, 18] }
    ];

    var colors = getLoopColors(brands.length);
    for (var c = 0; c < brands.length; c++) {
        brands[c].color = colors[c];
    }

    var mycontent = document.getElementById("content");

    var painter, box, points = [];

    var rulerData = ruler(100, 0, 5);

    // 时间轴状态
    var t = 0, playing = true, holdTime = 0, lastTime = null;

    var layout = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;

        box = {
            left: 56,
            right: 214,
            top: 96,
            bottom: 48,
            width: width - 56 - 214,
            height: height - 96 - 48
        };

        var baseline = height - box.bottom;
        var step = box.width / years.length;

        points = [];
        for (var j = 0; j < brands.length; j++) {
            points[j] = [];
            for (var i = 0; i < years.length; i++) {
                points[j].push([
                    box.left + step * (i + 0.5),
                    baseline - brands[j].data[i] / rulerData[rulerData.length - 1] * box.height
                ]);
            }
        }
    };

    // 取当前时间点之前的部分（最后一段按比例截断）
    var getPartial = function (seriesPoints, time) {
        var last = Math.floor(time), frac = time - last;
        var result = seriesPoints.slice(0, last + 1);

        if (frac > 0.02 && last < seriesPoints.length - 1) {
            result.push([
                seriesPoints[last][0] + (seriesPoints[last + 1][0] - seriesPoints[last][0]) * frac,
                seriesPoints[last][1] + (seriesPoints[last + 1][1] - seriesPoints[last][1]) * frac
            ]);
        }

        return result;
    };

    var smooth = function (targetPoints) {
        if (targetPoints.length < 2) return targetPoints.slice();

        var cardinal = new Cardinal().setP(targetPoints);
        var samples = [], i, s, x0, x1, x;

        for (i = 0; i < targetPoints.length - 1; i++) {
            x0 = targetPoints[i][0];
            x1 = targetPoints[i + 1][0];

            for (s = 0; s <= 6; s++) {
                if (i > 0 && s === 0) continue;

                x = x0 + (x1 - x0) * s / 6;
                samples.push([x, cardinal.use(x)]);
            }
        }

        return samples;
    };

    var render = function () {
        var width = mycontent.clientWidth, height = mycontent.clientHeight;
        var baseline = height - box.bottom;
        var j, i, partial, samples, endPoint, labels = [], currentYear;

        painter.setRegion("").clearRect(0, 0, width, height);

        // 标题
        painter.config({
            textAlign: "left",
            textBaseline: "middle",
            fillStyle: "#1f2d3d",
            fontSize: 18,
            fontWeight: 700
        }).fillText("全球手机品牌年出货量", box.left, 30)
            .config({ fontSize: 12, fontWeight: 400, fillStyle: "#9aa0ad" })
            .fillText("单位：百万台 · 点击画面暂停 / 继续", box.left, 54);

        // 坐标系
        window.drawAxis(painter, {
            x: box.left,
            y: baseline,
            width: box.width,
            height: box.height,
            xAxis: { type: "category", data: years },
            yAxis: { type: "value", data: rulerData },
            grid: { color: "#f0f3f9" },
            label: {
                formatter: function (value) {
                    return value;
                }
            }
        });

        currentYear = years[Math.min(Math.floor(t), years.length - 1)];

        // 背景年份（水印效果）
        painter.config({
            fillStyle: "#f2f5fa",
            fontSize: 64,
            fontWeight: 700,
            textAlign: "right",
            textBaseline: "bottom"
        }).fillText(currentYear, box.left + box.width - 8, baseline - 4);

        // 曲线
        for (j = 0; j < brands.length; j++) {

            partial = getPartial(points[j], t);
            if (partial.length < 1) continue;

            samples = smooth(partial);

            painter.config({
                strokeStyle: brands[j].color,
                lineWidth: 2.5,
                lineCap: "round"
            }).beginPath().moveTo(samples[0][0], samples[0][1]);

            for (i = 1; i < samples.length; i++) {
                painter.lineTo(samples[i][0], samples[i][1]);
            }

            painter.stroke();

            // 末端光点
            endPoint = partial[partial.length - 1];

            painter.config({
                fillStyle: "#ffffff",
                strokeStyle: brands[j].color,
                lineWidth: 2
            }).strokeCircle(endPoint[0], endPoint[1], 4)
                .config({ fillStyle: brands[j].color, lineWidth: 1 })
                .fillCircle(endPoint[0], endPoint[1], 2);

            // 记录末端标签
            labels.push({
                name: brands[j].name,
                value: brands[j].data[Math.min(Math.floor(t), years.length - 1)],
                color: brands[j].color,
                x: endPoint[0] + 12,
                y: endPoint[1]
            });
        }

        // 末端标签防重叠：按纵坐标排序后依次下压
        labels.sort(function (a, b) {
            return a.y - b.y;
        });

        var lastY = box.top + 8, labelY, overflow, k;

        for (i = 0; i < labels.length; i++) {
            labelY = Math.max(labels[i].y, lastY);
            labels[i].y = labelY;
            lastY = labelY + 20;
        }

        // 超出底部时整体上移，避免压到数轴上
        overflow = labels.length ? labels[labels.length - 1].y - (baseline - 10) : 0;

        if (overflow > 0) {
            for (k = 0; k < labels.length; k++) labels[k].y -= overflow;
        }

        // 上移之后如果顶到了绘图区上边界，再整体压回去
        if (labels.length && labels[0].y < box.top + 8) {
            var shift = box.top + 8 - labels[0].y;
            for (k = 0; k < labels.length; k++) labels[k].y += shift;
        }

        for (i = 0; i < labels.length; i++) {
            painter.config({
                fillStyle: labels[i].color,
                fontSize: 12,
                fontWeight: 600,
                textAlign: "left",
                textBaseline: "middle"
            }).fillText(labels[i].name, labels[i].x, labels[i].y);

            var nameWidth = painter.textWidth(labels[i].name);

            painter.config({
                fillStyle: "#9aa0ad",
                fontWeight: 400
            }).fillText(labels[i].value, labels[i].x + nameWidth + 7, labels[i].y);
        }

        painter.setRegion("");
    };

    var tick = function (time) {
        if (lastTime === null) lastTime = time;

        var dt = (time - lastTime) / 1000;
        lastTime = time;

        if (playing) {
            if (t >= years.length - 1) {
                // 停在结尾，稍作停顿后重新开始
                holdTime += dt;
                if (holdTime > 1) {
                    holdTime = 0;
                    t = 0;
                }
            } else {
                t = Math.min(years.length - 1, t + dt * 0.55);
            }
        }

        render();
        requestAnimationFrame(tick);
    };

    var doit = function () {
        layout();
        painter = new Canvas(mycontent);
        render();
    };

    window.addEventListener("resize", doit);
    doit();

    requestAnimationFrame(tick);

    // 点击暂停 / 继续
    mycontent.addEventListener("click", function () {
        playing = !playing;
        mycontent.style.cursor = playing ? "default" : "pointer";
    });

    window.createChartHover(mycontent, function (x, y) {
        if (!box || x < box.left || x > box.left + box.width || y < box.top || y > box.top + box.height) return null;

        var step = box.width / years.length;
        var i = Math.max(0, Math.min(years.length - 1, Math.floor((x - box.left) / step)));
        var baseline = mycontent.clientHeight - box.bottom;
        var max = rulerData[rulerData.length - 1];
        var rows = "";

        for (var b = 0; b < brands.length; b++) {
            rows += "<span><i style=\"background:" + brands[b].color + "\"></i>"
                + brands[b].name + "：" + brands[b].data[i] + "</span>";
        }

        return {
            x: box.left + step * (i + 0.5),
            y: baseline - brands[0].data[i] / max * box.height,
            guide: { x: box.left + step * (i + 0.5), top: box.top, height: box.height },
            html: "<label>" + years[i] + " 年出货量</label>" + rows
        };
    });
