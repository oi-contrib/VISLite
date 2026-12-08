
    import { getWebGLContext, Shader, Buffer, rotate, Matrix4 } from "vislite";

    var colors3d = [[0.33, 0.44, 0.78, 1], [0.57, 0.8, 0.46, 1], [0.98, 0.78, 0.35, 1], [0.93, 0.4, 0.4, 1], [0.45, 0.75, 0.87, 1]];

    // 顶点着色器（内联，示例可以整体复制后独立运行）
    var vshaderSource = "attribute vec4 a_position;\n" +
        "uniform mat4 u_matrix;\n" +
        "void main()\n" +
        "{\n" +
        "    vec4 temp = u_matrix * a_position;\n" +
        "    // 把 WebGL 的左手坐标系变成右手坐标系\n" +
        "    temp.z = -1.0 * temp.z;\n" +
        "    // 观察点到 z = 1 平面的距离\n" +
        "    float dist = 4.0;\n" +
        "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));\n" +
        "}";

    // 片段（元）着色器
    var fshaderSource = "precision mediump float;\n" +
        "uniform vec4 u_color;\n" +
        "void main()\n" +
        "{\n" +
        "    gl_FragColor = u_color;\n" +
        "}";
    var colors3d_gray = [[0.33, 0.44, 0.78, 0.9], [0.57, 0.8, 0.46, 0.9], [0.98, 0.78, 0.35, 0.9], [0.93, 0.4, 0.4, 0.9], [0.45, 0.75, 0.87, 0.9]];

    var data = [
        {
            "value": 1048,
            "name": "Search Engine"
        },
        {
            "value": 735,
            "name": "Direct"
        },
        {
            "value": 580,
            "name": "Email"
        },
        {
            "value": 484,
            "name": "Union Ads"
        },
        {
            "value": 300,
            "name": "Video Ads"
        }
    ];

    Promise.all([

        // 顶点着色器
        Promise.resolve(vshaderSource),

        // 片段（元）着色器
        Promise.resolve(fshaderSource)

    ]).then(function (res) {

        var el = document.getElementById("content");
        var painter = getWebGLContext(el, 1, "aspectFill");

        // 开启深度计算
        painter.enable(painter.DEPTH_TEST);

        // 编译着色器程序
        var shader = new Shader(painter).compile(res[0], res[1]).use();

        // 获取世界矩阵、点位置、点颜色变量把柄
        var u_camera = painter.getUniformLocation(shader.program, "u_matrix");
        var a_position = painter.getAttribLocation(shader.program, "a_position");
        var u_color = painter.getUniformLocation(shader.program, "u_color");

        // 创建缓冲区
        var buffer = new Buffer(painter).use();

        // 设置世界矩阵
        var matrix4 = new Matrix4().scale(0.7, 0.7, 0.7).rotate(-1, 1, 0, 0);
        painter.uniformMatrix4fv(u_camera, false, matrix4.value());

        // 求解值总数
        var allValue = 0;
        for (var i = 0; i < data.length; i++) {
            allValue += data[i].value;
        }

        // 每个扇区单独登记，悬浮/点击时只提亮当前扇区
        var sectors = [];
        var triangulate = function (strip, out) {
            for (var t = 0; t + 1 < strip.length / 6; t++) {
                var o0 = t * 6, i0 = o0 + 3, o1 = o0 + 6, i1 = o0 + 9;
                out.push(
                    strip[o0], strip[o0 + 1], strip[o0 + 2],
                    strip[i0], strip[i0 + 1], strip[i0 + 2],
                    strip[o1], strip[o1 + 1], strip[o1 + 2]
                );
                out.push(
                    strip[i0], strip[i0 + 1], strip[i0 + 2],
                    strip[i1], strip[i1 + 1], strip[i1 + 2],
                    strip[o1], strip[o1 + 1], strip[o1 + 2]
                );
            }
        };

        var beginDeg = Math.PI * -0.5;
        for (var i = 0; i < data.length; i++) {
            var deg = data[i].value / allValue * Math.PI * 2;

            var stripTriangles_top = [];
            var stripTriangles_bottom = [];
            var stripTriangles_near = [];
            var stripTriangles_far = [];

            // 计算切割份数
            var splitNum = Math.ceil(deg * el.clientHeight * 0.1);

            var innerRadius = 0.8, outerRadius = 1.7;
            var deepLen = 0.1;

            var perDeg = deg / splitNum;
            for (var j = 0; j <= splitNum; j++) {

                var positionOuter = rotate(0, 0, beginDeg + perDeg * j, outerRadius, 0);
                var positionInner = rotate(0, 0, beginDeg + perDeg * j, innerRadius, 0);

                stripTriangles_top.push(
                    positionOuter[0], positionOuter[1], deepLen,
                    positionInner[0], positionInner[1], deepLen
                );

                stripTriangles_bottom.push(
                    positionOuter[0], positionOuter[1], -deepLen,
                    positionInner[0], positionInner[1], -deepLen
                );

                stripTriangles_near.push(
                    positionInner[0], positionInner[1], deepLen,
                    positionInner[0], positionInner[1], -deepLen
                );

                stripTriangles_far.push(
                    positionOuter[0], positionOuter[1], deepLen,
                    positionOuter[0], positionOuter[1], -deepLen
                );

            }

            var sectorMesh = [];
            triangulate(stripTriangles_top, sectorMesh);
            triangulate(stripTriangles_bottom, sectorMesh);
            triangulate(stripTriangles_near, sectorMesh);
            triangulate(stripTriangles_far, sectorMesh);
            sectors.push({
                name: data[i].name,
                value: data[i].value,
                percent: (data[i].value / allValue * 100).toFixed(1),
                data: sectorMesh,
                top: stripTriangles_top,
                bottom: stripTriangles_bottom,
                near: stripTriangles_near,
                far: stripTriangles_far,
                bright: colors3d[i],
                gray: colors3d_gray[i]
            });

            // 设置明亮颜色
            painter.uniform4f(u_color, ...colors3d[i]);

            // 绘制上
            buffer.write(new Float32Array(stripTriangles_top)).divide(a_position, 3, 3, 0);
            painter.drawArrays(painter.TRIANGLE_STRIP, 0, stripTriangles_top.length / 3);

            // 绘制下
            buffer.write(new Float32Array(stripTriangles_bottom)).divide(a_position, 3, 3, 0);
            painter.drawArrays(painter.TRIANGLE_STRIP, 0, stripTriangles_bottom.length / 3);

            // 设置暗淡颜色
            painter.uniform4f(u_color, ...colors3d_gray[i]);

            // 绘制上
            buffer.write(new Float32Array(stripTriangles_near)).divide(a_position, 3, 3, 0);
            painter.drawArrays(painter.TRIANGLE_STRIP, 0, stripTriangles_near.length / 3);

            // 绘制下
            buffer.write(new Float32Array(stripTriangles_far)).divide(a_position, 3, 3, 0);
            painter.drawArrays(painter.TRIANGLE_STRIP, 0, stripTriangles_far.length / 3);

            beginDeg += deg;
        }

        var picker = window.createWebGLInteraction(painter, { el: el, distance: 4, Shader: Shader, Buffer: Buffer });
        sectors.forEach(function (sector, index) {
            picker.add({
                id: "ring3d-" + index,
                label: sector.name,
                detail: sector.value + " · 占比 " + sector.percent + "%",
                data: sector.data,
                stride: 3,
                mode: "triangles"
            });
        });
        picker.setMatrix(matrix4.value());
        picker.render();

        // 静态场景也要持续重绘，否则 WebGL 默认不保留绘制缓冲，
        // 页面第一次合成后画布可能变空。
        painter.clearColor(1, 1, 1, 1);
        var frame = function () {
            painter.clear(painter.COLOR_BUFFER_BIT | painter.DEPTH_BUFFER_BIT);

            sectors.forEach(function (sector) {
                painter.uniform4f(u_color, ...sector.bright);
                buffer.write(new Float32Array(sector.top)).divide(a_position, 3, 3, 0);
                painter.drawArrays(painter.TRIANGLE_STRIP, 0, sector.top.length / 3);
                buffer.write(new Float32Array(sector.bottom)).divide(a_position, 3, 3, 0);
                painter.drawArrays(painter.TRIANGLE_STRIP, 0, sector.bottom.length / 3);

                painter.uniform4f(u_color, ...sector.gray);
                buffer.write(new Float32Array(sector.near)).divide(a_position, 3, 3, 0);
                painter.drawArrays(painter.TRIANGLE_STRIP, 0, sector.near.length / 3);
                buffer.write(new Float32Array(sector.far)).divide(a_position, 3, 3, 0);
                painter.drawArrays(painter.TRIANGLE_STRIP, 0, sector.far.length / 3);
            });

            picker.render();
            requestAnimationFrame(frame);
        };
        frame();

    });
