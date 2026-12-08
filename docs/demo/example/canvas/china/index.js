
    import { Canvas, Mercator } from "vislite";

    fetch('./data/china.json').then(function (res) {
        if (res.status === 200) {
            return res.json();
        }
    }).then(function (res) {
        var mycontent = document.getElementById("content");

        var width = mycontent.clientWidth;
        var height = mycontent.clientHeight;

        var mercator = new Mercator(Math.min(width,height)*0.015), cx = width * 0.5, cy = height * 0.5;

        var painter = new Canvas(mycontent);
        var t, p, i, j, k;

        var drawPolygon = function (data) {
            for (t = 0; t < data.length; t++) {
                painter.beginPath();
                for (p = 0; p < data[t].length; p++) {
                    var point = mercator.use(data[t][p][0], data[t][p][1]);
                    painter.lineTo(point[0] + cx, point[1] + cy);
                }
                painter.closePath().full();
            }
        };

        var drawRegion = function (feature) {
            painter.setRegion(feature.properties.name);

            for (j = 0; j < feature.geometry.coordinates.length; j++) {
                if (feature.geometry.type == "Polygon") {
                    drawPolygon(feature.geometry.coordinates);
                } else {
                    for (k = 0; k < feature.geometry.coordinates.length; k++) {
                        drawPolygon(feature.geometry.coordinates[k]);
                    }
                }
            }
        };

        var updateView = function (regionName) {
            painter.config({
                fillStyle: '#dedccf',
                strokeStyle: '#fff'
            }).clearRect(0, 0, width, height);

            var currentIndex = -1;
            for (i = 0; i < res.features.length; i++) {
                if (res.features[i].properties.name == regionName) {
                    currentIndex = i;
                } else {
                    drawRegion(res.features[i]);
                }
            }

            if (currentIndex != -1) {
                painter.config({
                    strokeStyle: "#f00",
                    fillStyle: '#fff'
                });
                drawRegion(res.features[currentIndex]);
            }

        };

        updateView();

        var preRegionName;
        var tooltip = window.createChartTooltip();
        mycontent.addEventListener("mousemove", function (event) {
            painter.getRegion(event.offsetX, event.offsetY).then((regionName) => {
                if (preRegionName != regionName) {
                    preRegionName = regionName;

                    if (regionName) {
                        tooltip.show("<label>" + regionName + "</label><span>中国省级行政区</span>", event.clientX, event.clientY);
                    } else {
                        tooltip.hide();
                    }
                    updateView(regionName);
                } else if (regionName) {
                    tooltip.show("<label>" + regionName + "</label><span>中国省级行政区</span>", event.clientX, event.clientY);
                }
            });
        });

        mycontent.addEventListener("mouseleave", function () {
            tooltip.hide();
        });

    });
