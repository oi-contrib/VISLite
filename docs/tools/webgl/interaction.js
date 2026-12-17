/**
 * WebGL 通用交互工具
 * ------------------------------------------------------------
 * 给 docs/demo/example/webgl 下的示例复用：
 *   - 屏幕命中（三角形 / 折线 / 散点）
 *   - 悬浮提示（DOM）
 *   - 点击选中，选中对象用叠加层轻微提亮
 *
 * 其中「世界坐标 → 屏幕坐标 → 命中哪个三角形/线段」这段数学全部来自 vislite/pick，
 * 投影用的 MVP 相乘来自 vislite 的 Matrix4；这个文件只负责示例侧的部分：
 *   1. 每帧从 gl 拿 viewport，把 NDC 换算成元素像素（pick 不碰 DOM）；
 *   2. AABB 预筛与多物体取最近命中；
 *   3. tooltip / marker / 叠加层。
 *
 * 用法（示例统一使用标准透视，MVP 由示例每帧 setMatrix 传入）：
 *
 *   var picker = createWebGLInteraction(gl, {
 *       Shader: Shader,   // VISLite.Shader
 *       Buffer: Buffer,   // VISLite.Buffer
 *       Matrix4: Matrix4, // VISLite.Matrix4
 *       pick: pick        // VISLite.pick（vislite/pick 子模块）
 *   });
 *
 *   picker.add({
 *       id: "cube-top",
 *       label: "顶面",
 *       detail: "立方体 · 六个面",
 *       data: vertices,
 *       stride: 6,              // x,y,z,r,g,b
 *       mode: "triangles"       // triangles / triangle-strip / lines / line-strip / points
 *   });
 *
 *   // 每帧：
 *   picker.setMatrix(matrix.value());
 *   // ...原来的绘制...
 *   picker.render();
 *
 * 点云加 instance:true，可只高亮命中的那一个点：
 *   { data: points, stride: 6, mode: "points", instance: true,
 *     instanceLabel: function (i, p) { return "监测点 #" + (i + 1); } }
 *
 * 说明：
 *   - tooltip 和 marker 由工具自己创建，不依赖其他脚本；
 *   - 叠加层的 shader 与 buffer 使用 VISLite 的 Shader / Buffer，必须通过 options 传入；
 *   - Matrix4 / pick 不传时退回 window.Matrix4 / window.VLPick（示例入口统一挂好）；
 *   - render() 会临时切换 shader / BLEND / DEPTH 状态，结束后恢复；
 *   - 示例动画每帧改变矩阵时，必须每帧 setMatrix 再 render。
 */
(function () {

    var STYLE_ID = "vislite-webgl-interaction-style";
    var LINE_TOLERANCE = 6;   // 折线命中容差（像素），传给 vislite/pick 的 screenPolyline

    function injectStyle() {
        if (document.getElementById(STYLE_ID)) return;
        var style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = [
            ".vislite-webgl-tooltip{",
            "    position:fixed;left:0;top:0;display:none;z-index:40;",
            "    padding:8px 11px;border:1px solid #e3e8f2;border-radius:7px;",
            "    background:rgba(255,255,255,.96);color:#4a4a4a;",
            "    font:13px/20px -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;",
            "    box-shadow:0 5px 18px rgba(31,45,61,.14);pointer-events:none;",
            "    white-space:nowrap;",
            "}",
            ".vislite-webgl-tooltip label{",
            "    display:block;margin-bottom:1px;font-size:13px;font-weight:600;color:#1f2d3d;",
            "}",
            ".vislite-webgl-tooltip span{display:block;font-size:12px;color:#6b7688;}",
            ".vislite-webgl-tooltip em{",
            "    display:block;margin-top:3px;font-style:normal;font-size:11px;color:#3f6cf6;",
            "}",
            ".vislite-webgl-marker{",
            "    position:fixed;display:none;width:13px;height:13px;margin:-7px 0 0 -7px;",
            "    border:2px solid #fff;border-radius:50%;background:rgba(63,108,246,.55);",
            "    box-shadow:0 0 0 2px rgba(63,108,246,.22);pointer-events:none;z-index:39;",
            "    box-sizing:border-box;",
            "}"
        ].join("\n");
        document.head.appendChild(style);
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function create(gl, options) {
        options = options || {};
        injectStyle();

        var canvas = gl.canvas;
        var projectOverride = options.project || null;
        var ShaderCtor = options.Shader;
        var BufferCtor = options.Buffer;
        if (typeof ShaderCtor !== "function" || typeof BufferCtor !== "function") {
            throw new Error("WebGL interaction requires VISLite Shader and Buffer.");
        }
        var targets = [];
        var matrix = null;

        // MVP 作用到顶点用 vislite 的 Matrix4，屏幕命中用 vislite/pick，
        // 这里只保留「NDC → 元素像素」这段和 DOM 相关的换算
        var Matrix4Ctor = options.Matrix4 || window.Matrix4;
        var pickCtor = options.pick || window.VLPick || null;
        var matrixInst = typeof Matrix4Ctor === "function" ? new Matrix4Ctor() : null;

        var lastPointer = null;
        var pointerInside = false;
        var hover = null;
        var selected = null;
        // 命中丢失的起始时间：物体一直在缓慢自转/粒子一直在动，
        // 指针停在边缘处会一帧命中、一帧丢失，直接隐藏会让提示框和高亮疯狂闪烁
        var hoverMissSince = 0;
        var renderPending = false;
        var destroyed = false;

        // tooltip / marker 放到 body，避免被示例的 overflow 裁掉
        var tooltip = document.createElement("div");
        tooltip.className = "vislite-webgl-tooltip";
        document.body.appendChild(tooltip);

        var marker = document.createElement("div");
        marker.className = "vislite-webgl-marker";
        document.body.appendChild(marker);

        var shader = initOverlayShader();
        var overlayBuffer = new BufferCtor(gl);
        var aPosition = shader.attribute("a_position");

        function initOverlayShader() {
            var vs = [
                "attribute vec3 a_position;",
                "uniform mat4 u_matrix;",
                "uniform float u_pointSize;",
                "void main(){",
                "    gl_Position = u_matrix * vec4(a_position, 1.0);",
                "    gl_PointSize = u_pointSize;",
                "}"
            ].join("\n");

            var fs = [
                "precision mediump float;",
                "uniform vec4 u_color;",
                "uniform float u_isPoint;",
                "void main(){",
                "    if (u_isPoint > 0.5) {",
                "        vec2 c = gl_PointCoord - vec2(0.5);",
                "        if (dot(c, c) > 0.25) discard;",
                "    }",
                "    gl_FragColor = u_color;",
                "}"
            ].join("\n");

            return new ShaderCtor(gl).compile(vs, fs);
        }

        function readViewport() {
            var vp = gl.getParameter(gl.VIEWPORT);
            var bw = gl.drawingBufferWidth || canvas.width || 1;
            var bh = gl.drawingBufferHeight || canvas.height || 1;
            var cw = canvas.clientWidth || bw;
            var ch = canvas.clientHeight || bh;
            return {
                x: vp[0], y: vp[1], width: vp[2], height: vp[3],
                bw: bw, bh: bh, cw: cw, ch: ch
            };
        }

        // 把 MVP 作用到顶点，再换算到画布像素坐标（矩阵乘法交给 vislite 的 Matrix4）
        function project(x, y, z, viewport) {
            if (projectOverride) {
                return projectOverride(matrix, x, y, z, viewport);
            }
            if (!matrix) return null;

            if (!matrixInst) matrixInst = new Matrix4Ctor().setValue(matrix);

            var q = matrixInst.use(x, y, z, 1);
            var sw0 = q[3];
            if (sw0 === 0) return null;

            var xx = (viewport.x + (q[0] / sw0 + 1) * 0.5 * viewport.width) / viewport.bw * viewport.cw;
            var yy = 1 - (viewport.y + (q[1] / sw0 + 1) * 0.5 * viewport.height) / viewport.bh;
            yy *= viewport.ch;
            return [xx, yy, q[2] / sw0];
        }

        /**
         * 给 vislite/pick 用的投影函数：世界坐标 → [屏幕 x, 屏幕 y, NDC 深度]
         * pick 的每个命中函数都接收它，所以投影只写这一份
         */
        function makeProjector(viewport) {
            if (!pickCtor) return null;

            if (projectOverride) {
                return pickCtor.projector({
                    project: function (point) {
                        return projectOverride(matrix, point[0], point[1], point[2], viewport) || null;
                    }
                });
            }

            return pickCtor.projector({
                project: function (point) {
                    return project(point[0], point[1], point[2], viewport);
                }
            });
        }

        function countOf(target) {
            if (target.count !== undefined) return target.count;
            var stride = target.stride || 3;
            return Math.floor(((target.data.length - (target.offset || 0)) / stride));
        }

        function positionAt(target, index) {
            var base = (target.offset || 0) + index * (target.stride || 3);
            return [target.data[base], target.data[base + 1], target.data[base + 2]];
        }

        function projectTarget(target, viewport, projector) {
            var count = countOf(target);
            var screen = new Array(count);
            var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
            var minDepth = Infinity;

            for (var i = 0; i < count; i++) {
                var p = positionAt(target, i);
                var q = project(p[0], p[1], p[2], viewport);
                if (!q) {
                    screen[i] = null;
                    continue;
                }
                screen[i] = q;
                if (q[0] < minX) minX = q[0];
                if (q[0] > maxX) maxX = q[0];
                if (q[1] < minY) minY = q[1];
                if (q[1] > maxY) maxY = q[1];
                if (q[2] < minDepth) minDepth = q[2];
            }

            target._screen = screen;
            target._project = projector;
            target._world = null;
            target._minX = minX;
            target._maxX = maxX;
            target._minY = minY;
            target._maxY = maxY;
            target._minDepth = minDepth;
        }

        function hitTriangle(target, indexA, indexB, indexC, x, y) {
            if (!pickCtor) return null;

            var hit = pickCtor.screenTriangle(
                target._project,
                positionAt(target, indexA),
                positionAt(target, indexB),
                positionAt(target, indexC),
                x, y
            );
            if (!hit) return null;

            return {
                depth: hit.depth,
                world: hit.point,
                screen: [x, y]
            };
        }

        function hitLine(target, x, y) {
            if (!pickCtor) return null;

            var screen = target._screen;
            var count = screen.length;
            if (count < 2) return null;

            // vislite/pick 的折线命中要求屏幕点、世界点、深度三组一一对应
            var screenPoints = new Array(count);
            var worldPoints = new Array(count);
            var depths = new Array(count);

            for (var i = 0; i < count; i++) {
                if (!screen[i]) return null;
                screenPoints[i] = screen[i];
                worldPoints[i] = positionAt(target, i);
                depths[i] = screen[i][2];
            }

            var hit = pickCtor.screenPolyline(screenPoints, worldPoints, depths, x, y, LINE_TOLERANCE);
            if (!hit) return null;

            return {
                depth: hit.depth,
                world: hit.point,
                screen: [x, y],
                index: hit.segmentIndex
            };
        }

        function hitPoint(target, x, y) {
            var screen = target._screen;
            var radius = target.hitRadius || Math.max(6, (target.pointSize || 6) / 2 + 2);
            var radius2 = radius * radius;
            var best = null;

            for (var i = 0; i < screen.length; i++) {
                var p = screen[i];
                if (!p) continue;
                var dx = x - p[0];
                var dy = y - p[1];
                if (dx * dx + dy * dy > radius2) continue;
                if (!best || p[2] < best.depth) {
                    best = {
                        depth: p[2],
                        world: positionAt(target, i),
                        screen: [p[0], p[1]],
                        index: i
                    };
                }
            }

            return best;
        }

        function hitTarget(target, x, y) {
            if (x < target._minX - LINE_TOLERANCE ||
                x > target._maxX + LINE_TOLERANCE ||
                y < target._minY - LINE_TOLERANCE ||
                y > target._maxY + LINE_TOLERANCE) return null;

            if (target.mode === "points") {
                return hitPoint(target, x, y);
            }

            if (target.mode === "lines" || target.mode === "line-strip") {
                return hitLine(target, x, y);
            }

            var best = null;
            var count = target._screen.length;

            if (target.mode === "triangle-strip") {
                for (var i = 0; i + 2 < count; i++) {
                    var hit = hitTriangle(target, i, i + 1, i + 2, x, y);
                    if (hit && (!best || hit.depth < best.depth)) {
                        hit.index = i;
                        best = hit;
                    }
                }
            } else {
                for (var j = 0; j + 2 < count; j += 3) {
                    var hitT = hitTriangle(target, j, j + 1, j + 2, x, y);
                    if (hitT && (!best || hitT.depth < best.depth)) {
                        hitT.index = j / 3;
                        best = hitT;
                    }
                }
            }

            return best;
        }

        function pick(x, y) {
            if (!matrix) return null;

            var best = null;
            for (var i = 0; i < targets.length; i++) {
                var target = targets[i];
                var hit = hitTarget(target, x, y);
                if (!hit) continue;
                if (!best || hit.depth < best.depth) {
                    best = {
                        target: target,
                        index: hit.index,
                        world: hit.world,
                        screen: hit.screen,
                        depth: hit.depth
                    };
                }
            }

            return best;
        }

        function labelOf(hit) {
            var target = hit.target;
            if (target.instanceLabel) {
                return target.instanceLabel(hit.index, hit.world, hit);
            }
            if (target.instance) {
                return target.label + " #" + ((hit.index || 0) + 1);
            }
            return target.label;
        }

        function htmlOf(hit, isSelected) {
            var target = hit.target;
            var label = labelOf(hit);
            var detail = target.detail;

            if (typeof detail === "function") {
                detail = detail(hit);
            }

            if (target.tooltip) {
                return target.tooltip(hit, isSelected);
            }

            var html = "<label>" + escapeHtml(label) + "</label>";
            if (detail) html += "<span>" + escapeHtml(detail) + "</span>";
            if (isSelected) html += "<em>已选中</em>";
            return html;
        }

        function positionTooltip(clientX, clientY) {
            tooltip.style.left = "0px";
            tooltip.style.top = "0px";

            var offset = 14;
            var left = clientX + offset;
            var top = clientY + offset;
            if (left + tooltip.offsetWidth > document.documentElement.clientWidth) {
                left = clientX - offset - tooltip.offsetWidth;
            }
            if (top + tooltip.offsetHeight > document.documentElement.clientHeight) {
                top = clientY - offset - tooltip.offsetHeight;
            }
            tooltip.style.left = Math.max(left, 6) + "px";
            tooltip.style.top = Math.max(top, 6) + "px";
        }

        function showTooltip(hit, clientX, clientY, isSelected) {
            if (!hit) {
                tooltip.style.display = "none";
                return;
            }

            tooltip.innerHTML = htmlOf(hit, isSelected);
            tooltip.style.display = "block";
            positionTooltip(clientX, clientY);
        }

        function showMarker(hit) {
            if (!hit) {
                marker.style.display = "none";
                return;
            }
            var rect = canvas.getBoundingClientRect();
            marker.style.display = "block";
            marker.style.left = (rect.left + hit.screen[0]) + "px";
            marker.style.top = (rect.top + hit.screen[1]) + "px";
        }

        function updatePointer(event) {
            var rect = canvas.getBoundingClientRect();
            return {
                x: event.clientX - rect.left,
                y: event.clientY - rect.top,
                clientX: event.clientX,
                clientY: event.clientY
            };
        }

        function onPointerMove(event) {
            if (!matrix) return;
            lastPointer = updatePointer(event);
            pointerInside = true;
            hover = pick(lastPointer.x, lastPointer.y);
            if (hover) {
                showTooltip(hover, lastPointer.clientX, lastPointer.clientY, false);
                showMarker(hover);
                canvas.style.cursor = "pointer";
            } else {
                tooltip.style.display = "none";
                marker.style.display = "none";
                canvas.style.cursor = "default";
            }
            requestRender();
        }

        function onPointerLeave() {
            pointerInside = false;
            lastPointer = null;
            hover = null;
            tooltip.style.display = "none";
            marker.style.display = "none";
            canvas.style.cursor = "default";
            requestRender();
        }

        function onPointerUp(event) {
            if (!matrix) return;
            // 刚拖拽旋转过，这次抬手不算“点选”
            if (canvas.__orbitDragged) return;
            var p = updatePointer(event);

            // 动画场景里，按下瞬间可能又转了一帧；优先用当前 hover 的结果，
            // 保证“点到的是谁”和提示框里看到的是同一个对象。
            var hit = (hover && lastPointer &&
                Math.abs(lastPointer.x - p.x) < 2 &&
                Math.abs(lastPointer.y - p.y) < 2) ? hover : pick(p.x, p.y);

            if (hit) {
                if (selected && selected.target === hit.target &&
                    selected.target.instance === true &&
                    selected.index === hit.index) {
                    selected = null;   // 再点一次取消选中
                } else {
                    selected = {
                        target: hit.target,
                        index: hit.index,
                        world: hit.world,
                        screen: hit.screen,
                        depth: hit.depth,
                        clientX: event.clientX,
                        clientY: event.clientY
                    };
                }

                if (selected) {
                    showTooltip(selected, event.clientX, event.clientY, true);
                    showMarker(selected);
                } else {
                    tooltip.style.display = "none";
                    marker.style.display = "none";
                }
            } else {
                selected = null;
                tooltip.style.display = "none";
                marker.style.display = "none";
            }
            requestRender();
        }

        function overlayPositions(target, onlyIndex) {
            var count = countOf(target);
            var stride = target.stride || 3;
            var offset = target.offset || 0;

            if (onlyIndex !== undefined) {
                var p = positionAt(target, onlyIndex);
                return new Float32Array([p[0], p[1], p[2]]);
            }

            var positions = new Float32Array(count * 3);
            for (var i = 0; i < count; i++) {
                var base = offset + i * stride;
                positions[i * 3] = target.data[base];
                positions[i * 3 + 1] = target.data[base + 1];
                positions[i * 3 + 2] = target.data[base + 2];
            }
            return positions;
        }

        function drawTarget(hit, alpha) {
            if (!hit) return;

            var target = hit.target;
            var onlyIndex = target.instance ? hit.index : undefined;
            var positions = overlayPositions(target, onlyIndex);
            var mode = gl.TRIANGLES;
            var count = positions.length / 3;
            var isPoint = 0;

            if (target.mode === "points") {
                mode = gl.POINTS;
                isPoint = 1;
                if (onlyIndex !== undefined) count = 1;
            } else if (target.mode === "lines") {
                mode = gl.LINES;
            } else if (target.mode === "line-strip") {
                mode = gl.LINE_STRIP;
            } else if (target.mode === "triangle-strip") {
                mode = gl.TRIANGLE_STRIP;
            }

            overlayBuffer.use().write(positions).divide(aPosition, 3, 3);
            shader.use()
                .matrix4("u_matrix", matrix)
                .float("u_pointSize", (target.pointSize || 6) + 2)
                .float("u_isPoint", isPoint);
            gl.uniform4f(shader.uniform("u_color"), 1, 1, 1, alpha);

            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
            gl.depthMask(false);

            // 标准投影示例往往只有薄薄一层几何，深度值和原图完全相等，
            // 浮点误差会让高亮整片被判定为“更深”，所以这一层不做深度测试。
            gl.disable(gl.DEPTH_TEST);

            gl.drawArrays(mode, 0, count);
        }

        function saveState() {
            var attribs = [];
            var maxAttribs = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);
            for (var i = 0; i < maxAttribs; i++) {
                attribs.push({
                    index: i,
                    enabled: gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_ENABLED),
                    buffer: gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING),
                    size: gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_SIZE),
                    type: gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_TYPE),
                    stride: gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_STRIDE),
                    offset: gl.getVertexAttribOffset(i, gl.VERTEX_ATTRIB_ARRAY_POINTER),
                    normalized: gl.getVertexAttrib(i, gl.VERTEX_ATTRIB_ARRAY_NORMALIZED)
                });
            }

            return {
                program: gl.getParameter(gl.CURRENT_PROGRAM),
                arrayBuffer: gl.getParameter(gl.ARRAY_BUFFER_BINDING),
                attribs: attribs,
                blend: gl.isEnabled(gl.BLEND),
                depth: gl.isEnabled(gl.DEPTH_TEST),
                depthMask: gl.getParameter(gl.DEPTH_WRITEMASK),
                depthFunc: gl.getParameter(gl.DEPTH_FUNC),
                blendSrcRgb: gl.getParameter(gl.BLEND_SRC_RGB),
                blendDstRgb: gl.getParameter(gl.BLEND_DST_RGB)
            };
        }

        function restoreState(state) {
            gl.useProgram(state.program);
            gl.bindBuffer(gl.ARRAY_BUFFER, state.arrayBuffer);

            // 叠加层也会改 a_position 的 vertexAttribPointer，
            // 只还原 buffer 绑定不够，必须把每个 attribute 的指针状态放回去。
            for (var i = 0; i < state.attribs.length; i++) {
                var a = state.attribs[i];
                if (a.buffer && a.enabled) {
                    gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer);
                    gl.vertexAttribPointer(a.index, a.size, a.type, a.normalized, a.stride, a.offset);
                    gl.enableVertexAttribArray(a.index);
                } else {
                    gl.disableVertexAttribArray(a.index);
                }
            }

            gl.bindBuffer(gl.ARRAY_BUFFER, state.arrayBuffer);
            if (state.blend) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
            if (state.depth) gl.enable(gl.DEPTH_TEST); else gl.disable(gl.DEPTH_TEST);
            gl.depthMask(state.depthMask);
            gl.depthFunc(state.depthFunc);
            gl.blendFunc(state.blendSrcRgb, state.blendDstRgb);
        }

        function render() {
            if (destroyed || !matrix) return;

            var viewport = readViewport();
            var projector = makeProjector(viewport);
            for (var i = 0; i < targets.length; i++) {
                projectTarget(targets[i], viewport, projector);
            }

            // 拖拽旋转期间一律不做命中：否则提示框会跟着手势满屏跳，看着像在闪。
            // scene.js 在 pointerdown / pointerup 里维护 canvas.__orbitDragging。
            if (canvas.__orbitDragging) {
                hover = null;
                hoverMissSince = 0;
                tooltip.style.display = "none";
                marker.style.display = "none";
            } else if (pointerInside && lastPointer) {
                var freshHover = pick(lastPointer.x, lastPointer.y);
                if (freshHover) {
                    hoverMissSince = 0;
                    var atSelectedAnchor = selected && lastPointer &&
                        Math.abs(lastPointer.clientX - selected.clientX) < 2 &&
                        Math.abs(lastPointer.clientY - selected.clientY) < 2;

                    if (atSelectedAnchor) {
                        hover = freshHover;

                        // 同一个对象还在指针下：把选中记录更新到最新一帧，
                        // 星云、粒子这类深度/坐标会变化的提示才不会显示旧值。
                        if (selected && freshHover.target === selected.target &&
                            freshHover.index === selected.index) {
                            selected.world = freshHover.world;
                            selected.screen = freshHover.screen;
                            selected.depth = freshHover.depth;
                            showTooltip(selected, lastPointer.clientX, lastPointer.clientY, true);
                            showMarker(selected);
                        } else {
                            positionTooltip(lastPointer.clientX, lastPointer.clientY);
                        }
                    } else if (!hover || hover.target !== freshHover.target ||
                        hover.index !== freshHover.index) {
                        hover = freshHover;
                        showTooltip(hover, lastPointer.clientX, lastPointer.clientY, false);
                    } else {
                        hover = freshHover;
                        positionTooltip(lastPointer.clientX, lastPointer.clientY);
                    }
                    showMarker(freshHover);
                } else {
                    // 指针没动但物体在动：命中会一帧有一帧无。给 140ms 容差，
                    // 期间保持上一帧的提示与高亮，避免边缘处疯狂闪
                    var now = Date.now();
                    if (!hoverMissSince) hoverMissSince = now;
                    if (now - hoverMissSince < 140) {
                        if (hover) {
                            positionTooltip(lastPointer.clientX, lastPointer.clientY);
                            showMarker(hover);
                        }
                    } else {
                        hover = null;
                        hoverMissSince = 0;

                        // 物体在动时，点击后下一帧可能已经不在指针下面。
                        // 选中状态仍然保留，提示框固定在点击位置，避免“刚选中就消失”。
                        if (selected) {
                            showTooltip(selected, selected.clientX, selected.clientY, true);
                            showMarker(selected);
                        } else {
                            tooltip.style.display = "none";
                            marker.style.display = "none";
                        }
                    }
                }
            }

            if (!hover && !selected) return;

            var state = saveState();
            shader.use();

            if (selected) {
                drawTarget(selected, 0.22);
            }
            if (hover && (!selected || hover.target !== selected.target ||
                hover.index !== selected.index)) {
                drawTarget(hover, 0.10);
            }

            restoreState(state);
        }

        function requestRender() {
            if (renderPending || destroyed) return;
            renderPending = true;
            requestAnimationFrame(function () {
                renderPending = false;
                render();
            });
        }

        function add(target) {
            if (!target || !target.data) throw new Error("WebGL interaction target requires data");
            target.mode = target.mode || "triangles";
            target.stride = target.stride || 3;
            target.offset = target.offset || 0;
            targets.push(target);
            return api;
        }

        function setMatrix(value) {
            matrix = value;
            // 矩阵每帧都在变，Matrix4 实例跟着更新，投影时就不用每顶点重建
            if (matrixInst && value) matrixInst.setValue(value);
            return api;
        }

        function destroy() {
            destroyed = true;
            canvas.removeEventListener("pointermove", onPointerMove);
            canvas.removeEventListener("pointerleave", onPointerLeave);
            canvas.removeEventListener("pointerup", onPointerUp);
            tooltip.remove();
            marker.remove();
            overlayBuffer.dispose();
            shader.destroy();
        }

        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("pointerleave", onPointerLeave);
        canvas.addEventListener("pointerup", onPointerUp);

        var api = {
            add: add,
            setMatrix: setMatrix,
            render: render,
            pick: pick,
            destroy: destroy,
            hitTest: function (x, y) { return pick(x, y); },
            getTargets: function () { return targets; },
            clear: function () {
                selected = null;
                hover = null;
                tooltip.style.display = "none";
                marker.style.display = "none";
                return api;
            }
        };

        return api;
    }

    window.createWebGLInteraction = create;
})();
