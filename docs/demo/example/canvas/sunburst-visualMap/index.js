
    import { Canvas, animation, rotate } from "vislite";

    var data = {
        value: 39,
        children: [
            {
                name: '祖父',
                value: 29,
                children: [
                    {
                        name: '里奥叔叔',
                        value: 15,
                        children: [
                            {
                                name: '玛丽表姐',
                                value: 5,
                                children: [
                                    {
                                        name: '杰克森',
                                        value: 2
                                    }
                                ]
                            },
                            {
                                name: '本表哥',
                                value: 4
                            },
                            {
                                name: '杰克表哥',
                                value: 2
                            }
                        ]
                    },
                    {
                        name: '父亲',
                        value: 10,
                        children: [
                            {
                                name: '我',
                                value: 5
                            },
                            {
                                name: '彼得弟弟',
                                value: 1
                            }
                        ]
                    },
                    {
                        name: '简姑妈',
                        value: 4,
                        children: [
                            {
                                name: '凯特表姐',
                                value: 4
                            }
                        ]
                    }
                ]
            },
            {
                name: '迈克',
                value: 7,
                children: [
                    {
                        name: '丹叔叔',
                        value: 7,
                        children: [
                            {
                                name: '拉克表哥',
                                value: 4,
                                children: [
                                    {
                                        name: '小侄子',
                                        value: 2
                                    }
                                ]
                            },
                            {
                                name: '露西表姐',
                                value: 3
                            }
                        ]
                    }
                ]
            },
            {
                name: '南希',
                value: 3,
                children: [
                    {
                        name: '尼克叔叔',
                        value: 3,
                        children: [
                            {
                                name: '珍妮表妹',
                                value: 2
                            },
                            {
                                name: '贝蒂表妹',
                                value: 1
                            }
                        ]
                    }
                ]
            }
        ]
    };

    var el = document.getElementById('content');
    var painter, cx, cy, radius, updateView, legendColor, x, y, w, h, beginDeg = -Math.PI * 0.5;

    // 色彩
    var colors = ['#2F93C8', '#AEC48F', '#FFDB5C', '#F98862'];

    var doit = function () {
        painter = new Canvas(el);

        x = 46, y = el.clientHeight - 230, w = 12, h = 168;
        legendColor = painter.createLinearGradient(x, y + h, x, y)
            .setColor(0, colors[0])
            .setColor(0.33, colors[1])
            .setColor(0.66, colors[2])
            .setColor(1, colors[3])
            .value();

        // 圆心和半径
        cx = el.clientWidth * 0.54;
        cy = el.clientHeight * 0.54;
        radius = Math.max(Math.min(cx, cy) - 40, 0) * 0.185;

        if (radius <= 0) return;

        updateView = function (deep, hover) {
            painter.clearRect(0, 0, el.clientWidth, el.clientHeight).setRegion("");

            // 标题
            painter.config({
                textAlign: "left", textBaseline: "middle", fontWeight: 700,
                fontSize: 18, fillStyle: "#1f2d3d"
            }).fillText("家族结构旭日图", 44, 34)
                .config({ fontWeight: 400, fontSize: 12, fillStyle: "#9aa6b5" })
                .fillText("自圆心向外逐层展开 · 扇形面积对应人数", 44, 58);

            // 颜色矩形
            painter.config({
                "fillStyle": legendColor
            }).fillRect(x, y, w, h);

            painter.config({
                fillStyle: "#9aa6b5", fontSize: 10, textAlign: "left", textBaseline: "middle"
            }).fillText("1", x + w + 6, y + h - 4)
                .fillText("10", x + w + 6, y + 4)
                .fillText("人数", x - 2, y - 14);

            painter.config({
                "strokeStyle": "white",
                "textAlign": "center",
                "fontWeight": 200,
                "fontSize": 12
            });
            (function doit(data, beginDeg, deg, radiusNum, isSelect) {
                if (data.children) {
                    for (var i = 0; i < data.children.length; i++) {
                        var curDeg = deg * data.children[i].value / data.value;
                        var colorVal = data.children[i].value >= 10 ? 9.9 : data.children[i].value;
                        var colorX = x + w * 0.5, colorY = y + (10 - colorVal) * 0.1 * h;

                        var _isSelect = isSelect;
                        var curColor = painter.getColor(colorX, colorY);

                        if (hover == data.children[i].name) {
                            _isSelect = true;

                            // 绘制吸管圈
                            painter.config({
                                "fillStyle": curColor,
                                "strokeStyle": "white"
                            }).fullCircle(colorX, colorY, 5)

                                .config({
                                    "fillStyle": "black"
                                })

                                // 值文字
                                .fillText(data.children[i].value, colorX + 20, colorY);

                        }

                        painter.config({

                            // 吸取指定数据的颜色
                            "fillStyle": curColor
                        }).setRegion(data.children[i].name).fullArc(cx, cy, radiusNum * radius, (radiusNum + deep) * radius, beginDeg, curDeg);

                        if (hover && !_isSelect) {
                            painter.config({
                                "fillStyle": "rgba(255,255,255,0.5)"
                            }).fullArc(cx, cy, radiusNum * radius, (radiusNum + deep) * radius, beginDeg, curDeg);
                        }

                        var textP = rotate(cx, cy, beginDeg + curDeg * 0.5, cx + (radiusNum + 0.5) * radius, cy);

                        // 绘制文字
                        painter.config({
                            "fillStyle": "rgba(0,0,0," + deep + ")"
                        }).fillText(data.children[i].name, textP[0], textP[1], (beginDeg + curDeg * 0.5 > Math.PI * 0.5 && beginDeg + curDeg * 0.5 < Math.PI * 1.5) ? Math.PI + beginDeg + curDeg * 0.5 : beginDeg + curDeg * 0.5);

                        doit(data.children[i], beginDeg, curDeg, radiusNum + 1, _isSelect);
                        beginDeg += curDeg;
                    }
                }
            })(data, beginDeg, Math.PI * 2, 0);

        };

        animation(function (deep) {
            updateView(deep);
        }, 300);
    };
    doit();

    // 监听画布大小改变
    window.addEventListener("resize", doit);

    el.addEventListener('mousemove', function (event) {
        if (painter) {
            painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {
                updateView(1, regionName)
                el.style.cursor = regionName ? 'pointer' : 'default';
            });

        }
    });

    var pickNode = function (node, level, rel, begin, deg) {
        if (!node.children || level > 4) return null;

        var acc = begin;

        for (var i = 0; i < node.children.length; i++) {
            var child = node.children[i];
            var span = deg * child.value / node.value;

            if (level === 0 && rel >= acc && rel < acc + span) {
                return { node: child, start: acc, span: span, level: 0 };
            }

            if (level > 0) {
                var found = pickNode(child, level - 1, rel, acc, span);
                if (found) return found;
            }

            acc += span;
        }

        return null;
    };

    window.createChartHover(el, function (x, y) {
        var dx = x - cx, dy = y - cy;
        var dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > radius * 5) return null;

        var level = Math.min(4, Math.floor(dist / radius));
        var rel = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
        var found = pickNode(data, level, rel, -Math.PI / 2, Math.PI * 2);

        if (!found) return null;

        var mid = found.start + found.span / 2;
        var r = (level + 0.5) * radius;

        return {
            x: cx + Math.cos(mid) * r,
            y: cy + Math.sin(mid) * r,
            color: colors[Math.min(colors.length - 1, level)],
            html: "<label>" + found.node.name + "</label>"
                + "<span>数值：" + found.node.value + "</span>"
                + "<span>第 " + (level + 1) + " 层节点</span>"
        };
    });
