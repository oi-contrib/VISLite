
    import { Canvas, TreeLayout } from "vislite";

    fetch('./data/flare.json').then(function (res) {
        if (res.status === 200) {
            return res.json();
        }
    }).then(function (data) {
        var mycontent = document.getElementById("content");

        var width = mycontent.clientWidth;
        var height = mycontent.clientHeight;

        var painter = new Canvas(mycontent).config({
            fontSize: 9
        }), pid, dist, currentTree;

        var treeLayout = new TreeLayout({
            "id": function (treedata) {
                return treedata.name
            }
        }).setOption({
            type: "rect",
            direction: "LR",
            x: 10,
            y: height * 0.5,
            width: width - 140,
            height: height - 20
        }).bind(data, function (tree) {
            currentTree = tree;
            painter.clearRect(0, 0, width, height);

            // 绘制连线
            painter.setRegion("").config({
                strokeStyle: '#cccccc'
            });
            for (var key in tree.node) {
                if (tree.node[key].show && key != tree.root) {
                    pid = tree.node[key].pid;

                    dist = (tree.node[key].left - tree.node[pid].left) * 0.5;

                    painter
                        .beginPath()
                        .moveTo(tree.node[key].left, tree.node[key].top)
                        .bezierCurveTo(
                            tree.node[key].left - dist, tree.node[key].top,
                            tree.node[pid].left + dist, tree.node[pid].top,
                            tree.node[pid].left, tree.node[pid].top
                        ).stroke();
                }
            }

            // 绘制节点和文字
            painter.config({
                strokeStyle: '#b0c4de'
            });
            for (var key in tree.node) {
                if (tree.node[key].show) {
                    if (!tree.node[key].isOpen && tree.node[key].children.length > 0) {
                        painter.config({
                            fillStyle: "#b0c4de"
                        });
                    } else {
                        painter.config({
                            fillStyle: "#ffffff"
                        });
                    }
                    painter.setRegion(key).fullCircle(tree.node[key].left, tree.node[key].top, 4)

                    painter.setRegion("").config({
                        fillStyle: "black"
                    }).fillText(key.replace(/\-\d+$/, ''), tree.node[key].left + 10, tree.node[key].top)
                }
            }

        }, {
            analytics: true,
            animate: true,
            physics: true,
            scale: true,
            util: true,
            vis: true
        });

        mycontent.addEventListener('click', function (event) {
            painter.getRegion(event.offsetX, event.offsetY).then(function (regionName) {
                if (regionName) {
                    treeLayout.toggleNode(regionName);
                }
            });

        });

        window.createChartHover(mycontent, function (x, y) {
            if (!currentTree) return null;

            var best = null, bestDist = 12;

            for (var key in currentTree.node) {
                var node = currentTree.node[key];
                if (!node.show) continue;

                var dist = Math.sqrt(Math.pow(node.left - x, 2) + Math.pow(node.top - y, 2));
                if (dist < bestDist) { bestDist = dist; best = { key: key, node: node }; }
            }

            if (!best) return null;

            var children = best.node.children ? best.node.children.length : 0;
            var label = best.key.replace(/\-\d+$/, '');

            return {
                x: best.node.left,
                y: best.node.top,
                color: best.node.isOpen ? "#3f6cf6" : "#b0c4de",
                html: "<label>" + label + "</label>"
                    + "<span>子节点：" + children + " 个</span>"
                    + "<span>" + (best.node.isOpen ? "已展开，点击可收起" : "点击可展开") + "</span>"
            };
        });

    });
