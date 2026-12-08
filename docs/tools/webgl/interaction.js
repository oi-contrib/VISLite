/**
 * WebGL 通用交互工具
 * ------------------------------------------------------------
 * 给 docs/demo/example/webgl 下的示例复用：
 *   - CPU 投影 + 屏幕三角形/线段/散点命中
 *   - 悬浮提示（DOM）
 *   - 点击选中，选中对象用叠加层轻微提亮
 *
 * 这套拾取方式参考 vislite-plugin-renderer3d：
 *   1. 渲染和拾取共用同一个 MVP（这里由示例在每帧 setMatrix）；
 *   2. 先投影到屏幕并缓存，再用 AABB 预筛；
 *   3. 三角形用重心坐标、线用屏幕距离、点用圆心半径；
 *   4. 深度取 NDC z，越小越近。
 *
 * 用法（示例里的投影是“自定义 dist”写法，默认 distance=5）：
 *
 *   var picker = createWebGLInteraction(gl, {
 *       distance: 5,
 *       Shader: Shader,   // VISLite.Shader
 *       Buffer: Buffer    // VISLite.Buffer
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
 *   - render() 会临时切换 shader / BLEND / DEPTH 状态，结束后恢复；
 *   - 示例动画每帧改变矩阵时，必须每帧 setMatrix 再 render。
 */
(function () {

    var STYLE_ID = "vislite-webgl-interaction-style";
    var EPSILON = 1e-4;
    var LINE_TOLERANCE = 6;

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
        var distance = options.distance === undefined ? 5 : options.distance;
        var projection = options.projection || "custom"; // custom / standard
        var projectOverride = options.project || null;
        var ShaderCtor = options.Shader;
        var BufferCtor = options.Buffer;
        if (typeof ShaderCtor !== "function" || typeof BufferCtor !== "function") {
            throw new Error("WebGL interaction requires VISLite Shader and Buffer.");
        }
        var targets = [];
        var matrix = null;
        var lastPointer = null;
        var pointerInside = false;
        var hover = null;
        var selected = null;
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
            var vs = projection === "standard" ? [
                "attribute vec3 a_position;",
                "uniform mat4 u_matrix;",
                "uniform float u_pointSize;",
                "void main(){",
                "    gl_Position = u_matrix * vec4(a_position, 1.0);",
                "    gl_PointSize = u_pointSize;",
                "}"
            ].join("\n") : [
                "attribute vec3 a_position;",
                "uniform mat4 u_matrix;",
                "uniform float u_dist;",
                "uniform float u_pointSize;",
                "void main(){",
                "    vec4 temp = u_matrix * vec4(a_position, 1.0);",
                "    temp.z = -1.0 * temp.z;",
                "    float dist = u_dist;",
                "    gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y,",
                "        dist * (dist + temp.z) + 1.0 - dist * dist,",
                "        temp.w * 2.0 * (dist + temp.z));",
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

        // 与示例着色器完全一致的自定义透视：z 轴先翻转，再按 dist 做投影
        function project(x, y, z, viewport) {
            if (projectOverride) {
                return projectOverride(matrix, x, y, z, distance, viewport);
            }

            if (projection === "standard") {
                var sx0 = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
                var sy0 = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
                var sz0 = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
                var sw0 = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];
                if (sw0 === 0) return null;

                var nx0 = sx0 / sw0;
                var ny0 = sy0 / sw0;
                var nz0 = sz0 / sw0;

                var xx = (viewport.x + (nx0 + 1) * 0.5 * viewport.width) / viewport.bw * viewport.cw;
                var yy = 1 - (viewport.y + (ny0 + 1) * 0.5 * viewport.height) / viewport.bh;
                yy *= viewport.ch;
                return [xx, yy, nz0];
            }

            var px = matrix[0] * x + matrix[4] * y + matrix[8] * z + matrix[12];
            var py = matrix[1] * x + matrix[5] * y + matrix[9] * z + matrix[13];
            var pz = matrix[2] * x + matrix[6] * y + matrix[10] * z + matrix[14];
            var pw = matrix[3] * x + matrix[7] * y + matrix[11] * z + matrix[15];

            // 与 GLSL 中 temp.z = -1.0 * temp.z 保持一致
            pz = -pz;

            var cx = (distance + 1) * px;
            var cy = (distance + 1) * py;
            var cz = distance * (distance + pz) + 1 - distance * distance;
            var cw = pw * 2 * (distance + pz);

            if (cw === 0) return null;

            var nx = cx / cw;
            var ny = cy / cw;

            var vp = viewport;
            var sx = (vp.x + (nx + 1) * 0.5 * vp.width) / vp.bw * vp.cw;
            var sy = 1 - (vp.y + (ny + 1) * 0.5 * vp.height) / vp.bh;
            sy *= vp.ch;

            // NDC z 越小越靠近相机（OpenGL 的约定）
            return [sx, sy, cz / cw];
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

        function projectTarget(target, viewport) {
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
            target._world = null;
            target._minX = minX;
            target._maxX = maxX;
            target._minY = minY;
            target._maxY = maxY;
            target._minDepth = minDepth;
        }

        function barycentric(px, py, a, b, c) {
            var denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
            if (Math.abs(denominator) < 1e-9) return null;

            var u = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / denominator;
            var v = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / denominator;
            var w = 1 - u - v;

            if (u < -EPSILON || v < -EPSILON || w < -EPSILON) return null;
            return [u, v, w];
        }

        function hitTriangle(target, indexA, indexB, indexC, x, y) {
            var a = target._screen[indexA];
            var b = target._screen[indexB];
            var c = target._screen[indexC];
            if (!a || !b || !c) return null;

            var weights = barycentric(x, y, a, b, c);
            if (!weights) return null;

            var wa = weights[0], wb = weights[1], wc = weights[2];
            if (wa === undefined) return null;

            var pa = positionAt(target, indexA);
            var pb = positionAt(target, indexB);
            var pc = positionAt(target, indexC);

            return {
                depth: wa * a[2] + wb * b[2] + wc * c[2],
                world: [
                    wa * pa[0] + wb * pb[0] + wc * pc[0],
                    wa * pa[1] + wb * pb[1] + wc * pc[1],
                    wa * pa[2] + wb * pb[2] + wc * pc[2]
                ],
                screen: [x, y]
            };
        }

        function hitLine(target, x, y) {
            var screen = target._screen;
            var best = null;

            for (var i = 0; i + 1 < screen.length; i++) {
                var a = screen[i];
                var b = screen[i + 1];
                if (!a || !b) continue;

                var dx = b[0] - a[0];
                var dy = b[1] - a[1];
                var length2 = dx * dx + dy * dy;
                if (length2 === 0) continue;

                var t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / length2));
                var px = a[0] + dx * t;
                var py = a[1] + dy * t;
                var dist2 = (x - px) * (x - px) + (y - py) * (y - py);
                if (dist2 > LINE_TOLERANCE * LINE_TOLERANCE) continue;

                var wa = positionAt(target, i);
                var wb = positionAt(target, i + 1);
                var depth = a[2] + (b[2] - a[2]) * t;

                if (!best || depth < best.depth) {
                    best = {
                        depth: depth,
                        world: [
                            wa[0] + (wb[0] - wa[0]) * t,
                            wa[1] + (wb[1] - wa[1]) * t,
                            wa[2] + (wb[2] - wa[2]) * t
                        ],
                        screen: [px, py],
                        index: i
                    };
                }
            }

            return best;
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
                .float("u_dist", distance)
                .float("u_pointSize", (target.pointSize || 6) + 2)
                .float("u_isPoint", isPoint);
            gl.uniform4f(shader.uniform("u_color"), 1, 1, 1, alpha);

            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
            gl.depthMask(false);

            if (projection === "standard") {
                // 标准投影示例往往只有薄薄一层几何，深度值和原图完全相等，
                // 浮点误差会让高亮整片被判定为“更深”，所以这一层不做深度测试。
                gl.disable(gl.DEPTH_TEST);
            } else {
                gl.enable(gl.DEPTH_TEST);
                gl.depthFunc(gl.LEQUAL);
            }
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
            for (var i = 0; i < targets.length; i++) {
                projectTarget(targets[i], viewport);
            }

            // 物体自身在动，鼠标不动时也要重新算命中
            if (pointerInside && lastPointer) {
                var freshHover = pick(lastPointer.x, lastPointer.y);
                if (freshHover) {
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
                    hover = null;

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
