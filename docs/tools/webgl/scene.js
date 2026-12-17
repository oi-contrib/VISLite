/* 最小 3D 场景渲染器（业务无关）：GL 初始化、轨道相机、渲染循环
 * 用法：var scene = WGScene.create(el, { clear, camera, angle, yaw }); scene.mesh(pos, col); scene.start();
 * 依赖：window.getWebGLContext / Shader / Buffer / Matrix4（vislite）、
 *       window.VLCamera（vislite/camera）、window.VLOrbit（vislite/orbit）
 * 相机和手势都不在这里实现，直接由 vislite 的两个子模块提供。
 */
(function (global) {

    var MESH_VS = [
        "attribute vec3 a_position;",
        "attribute vec4 a_color;",
        "uniform mat4 u_matrix;",
        "varying vec4 v_color;",
        "void main(){",
        "  gl_Position = u_matrix * vec4(a_position, 1.0);",
        "  v_color = a_color;",
        "}"
    ].join("\n");

    var MESH_FS = [
        "precision mediump float;",
        "uniform float u_alpha;",
        "varying vec4 v_color;",
        "void main(){ gl_FragColor = vec4(v_color.rgb, v_color.a * u_alpha); }"
    ].join("\n");

    var POINT_VS = [
        "attribute vec3 a_position;",
        "attribute vec4 a_color;",
        "uniform mat4 u_matrix;",
        "uniform float u_size;",
        "varying vec4 v_color;",
        "void main(){",
        "  gl_Position = u_matrix * vec4(a_position, 1.0);",
        "  gl_PointSize = u_size;",
        "  v_color = a_color;",
        "}"
    ].join("\n");

    var POINT_FS = [
        "precision mediump float;",
        "uniform float u_alpha;",
        "varying vec4 v_color;",
        "void main(){",
        "  vec2 c = gl_PointCoord - vec2(0.5);",
        "  if (dot(c, c) > 0.25) discard;",
        "  gl_FragColor = vec4(v_color.rgb, v_color.a * u_alpha);",
        "}"
    ].join("\n");

    var FOV = Math.PI / 4;
    var CAMERA_DISTANCE = 4.0;

    // 带真实光照的网格：一主光 + 一补光 + 高光 + 边缘光 + 远处雾化（白底场景用雾拉开层次）
    var LIT_VS = [
        "attribute vec3 a_position;",
        "attribute vec3 a_normal;",
        "attribute vec3 a_color;",
        "uniform mat4 u_matrix;",
        "uniform mat4 u_model;",
        "varying vec3 v_color;",
        "varying vec3 v_normal;",
        "varying vec3 v_world;",
        "void main(){",
        "  vec4 wp = u_model * vec4(a_position, 1.0);",
        "  v_world = wp.xyz;",
        "  v_normal = mat3(u_model) * a_normal;",
        "  v_color = a_color;",
        "  gl_Position = u_matrix * vec4(a_position, 1.0);",
        "}"
    ].join("\n");

    var LIT_FS = [
        "precision highp float;",
        "uniform float u_alpha;",
        "uniform float u_shine;",
        "uniform vec3 u_eye;",
        "uniform vec3 u_fog;",
        "uniform vec2 u_fogRange;",
        "varying vec3 v_color;",
        "varying vec3 v_normal;",
        "varying vec3 v_world;",
        "void main(){",
        "  vec3 n = normalize(v_normal);",
        "  vec3 key = normalize(vec3(0.42, 0.78, 0.66));",
        "  vec3 fill = normalize(vec3(-0.62, 0.22, 0.30));",
        "  vec3 eye = normalize(u_eye - v_world);",
        "  if (dot(n, eye) < 0.0) n = -n;",                       // 曲面片可能背面朝人，法线朝相机翻一次
        "  float dk = max(dot(n, key), 0.0);",
        "  float df = max(dot(n, fill), 0.0);",
        "  float dh = max(dot(n, eye), 0.0);",                    // 相机方向的柔和面光
        "  float spec = pow(max(dot(n, normalize(key + eye)), 0.0), 34.0) * u_shine;",
        "  float rim = pow(1.0 - max(dot(n, eye), 0.0), 2.6) * 0.14;",
        "  vec3 sky = vec3(0.84, 0.89, 1.0);",
        "  vec3 ground = vec3(0.26, 0.28, 0.34);",
        "  vec3 ambient = mix(ground, sky, 0.5 + 0.5 * n.y);",
        "  vec3 c = v_color * (ambient * 0.46 + dk * 0.58 + df * 0.14 + dh * 0.24);",
        "  c += vec3(1.0) * spec + vec3(0.58, 0.72, 1.0) * rim;",
        "  c = c / (1.0 + max(c - 0.86, 0.0) * 0.55);",            // 轻微高光压缩，避免死白
        "  float fog = smoothstep(u_fogRange.x, u_fogRange.y, distance(u_eye, v_world));",
        "  c = mix(c, u_fog, fog * 0.35);",
        "  gl_FragColor = vec4(c, u_alpha);",
        "}"
    ].join("\n");

    function create(el, opts) {
        opts = opts || {};

        var gl = global.getWebGLContext(el, 1, "aspectFill");
        var clear = opts.clear || [0.96, 0.97, 0.99];
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(clear[0], clear[1], clear[2], 1);
        gl.disable(gl.DEPTH_TEST);

        var meshShader = new global.Shader(gl).compile(MESH_VS, MESH_FS);
        var pointShader = new global.Shader(gl).compile(POINT_VS, POINT_FS);
        var litShader = new global.Shader(gl).compile(LIT_VS, LIT_FS);
        var aPosMesh = meshShader.attribute("a_position");
        var aColMesh = meshShader.attribute("a_color");
        var aPosPoint = pointShader.attribute("a_position");
        var aColPoint = pointShader.attribute("a_color");
        var aPosLit = litShader.attribute("a_position");
        var aNrmLit = litShader.attribute("a_normal");
        var aColLit = litShader.attribute("a_color");

        // ---------- 相机与交互 ----------
        // 相机是 vislite/camera 的 OrbitCamera，手势是 vislite/orbit 的 orbitControl：
        // 球坐标、俯仰夹紧、滚轮缩放、触摸手势都在子模块里，这里不重复实现。
        // 下面这个 camera 对象只剩示例自己的取景参数（缩放、基础俯仰、视线高度、自转速度）。
        var canvasEl = el && el.querySelector ? el.querySelector("canvas") : null;

        var camera = { scale: 0.62, rx: -0.36, speed: 0.0026, oy: 0 };
        if (opts.camera) {
            for (var key in opts.camera) camera[key] = opts.camera[key];
        }

        var angle = opts.angle == null ? 0.4 : opts.angle;
        var yawFn = opts.yaw || null;

        // 相机和手势只能用子模块，不保留自己的实现：缺了就直接抛错，方便发现引错版本
        if (!global.VLCamera) throw new Error("scene.js 需要 vislite/camera 子模块（window.VLCamera）");
        if (!global.VLOrbit) throw new Error("scene.js 需要 vislite/orbit 子模块（window.VLOrbit）");

        var view = new global.VLCamera({
            target: [0, camera.oy, 0],
            distance: CAMERA_DISTANCE,
            theta: 0,          // 0 = 相机在 +z 正前方
            phi: Math.PI / 2,  // PI/2 = 与目标点等高，和原来的固定机位一致
            fov: FOV,
            near: 0.1,
            far: 100
        });

        // zoom 用相机距离表示：原来的 zoom 区间是 0.5 ~ 2.8（越大越近）
        var control = canvasEl ? global.VLOrbit(canvasEl, view, {
            rotateSpeed: 1,
            zoomSpeed: 1,
            minDistance: CAMERA_DISTANCE / 2.8,
            maxDistance: CAMERA_DISTANCE / 0.5,
            pan: false,
            wheel: true,
            touch: true
        }) : null;

        // 拖拽状态：拾取要区分「拖动后的抬手」和「点一下」。
        // 手势本身由 orbitControl 处理，这里只记录指针状态，不改相机。
        var dragging = false;
        var moved = 0;
        var downX = 0, downY = 0;
        var lastGesture = 0;

        if (canvasEl) {
            canvasEl.addEventListener("pointerdown", function (event) {
                dragging = true;
                moved = 0;
                downX = event.clientX;
                downY = event.clientY;
                lastGesture = Date.now();
                canvasEl.__orbitDragging = true;
            });

            canvasEl.addEventListener("pointermove", function (event) {
                if (!dragging) return;
                moved = Math.max(moved, Math.abs(event.clientX - downX) + Math.abs(event.clientY - downY));
                if (moved > 4) canvasEl.__orbitDragged = true;
                lastGesture = Date.now();
            });

            canvasEl.addEventListener("wheel", function () {
                lastGesture = Date.now();
            }, { passive: true });

            // 双击回到初始机位：orbitControl 不管这件事，属于示例站的取景约定
            canvasEl.addEventListener("dblclick", function () {
                if (!view) return;
                view.theta = 0;
                view.phi = Math.PI / 2;
                view.zoomTo(CAMERA_DISTANCE);
                lastGesture = Date.now();
            });
        }

        // 抬手统一在 window 上收：指针可能在画布外松开
        window.addEventListener("pointerup", function () {
            if (!dragging) return;

            dragging = false;
            lastGesture = Date.now();

            // 60ms 内保持标记，避免「拖动结束那一帧」被当成点击选中
            setTimeout(function () {
                if (!canvasEl) return;
                canvasEl.__orbitDragging = false;
                canvasEl.__orbitDragged = false;
            }, 60);
        });

        // ---------- 图元收集 ----------
        var objects = [];
        // 每帧收尾钩子：示例注册的绘制后回调（命中检测、叠加高亮等）
        var frameHooks = [];

        function mesh(pos, col, alpha, sort) {
            objects.push({ kind: "mesh", pos: pos, col: col, alpha: alpha == null ? 1 : alpha, sort: sort || 0 });
        }

        function points(pos, col, alpha, size, sort) {
            objects.push({ kind: "point", pos: pos, col: col, alpha: alpha == null ? 1 : alpha, size: size || 3, sort: sort == null ? 2 : sort });
        }

        function lines(pos, col, alpha) {
            objects.push({ kind: "line", pos: pos, col: col, alpha: alpha == null ? 1 : alpha, sort: 1 });
        }

        // 带法线的实体：geo = WGLit.sphere/tube/surface/... 的返回值 { pos, nrm, col }
        // opts.dyn = true 时 geo 换成「每帧返回新几何」的函数，用来做会动的实体
        // opts.transparent = true 时不写深度，半透明物体才不会把自己后面的东西挡掉
        function lit(geo, opts) {
            opts = opts || {};
            objects.push({
                kind: "lit",
                geo: geo,
                dyn: !!opts.dyn,
                alpha: opts.alpha == null ? 1 : opts.alpha,
                shine: opts.shine == null ? 0.55 : opts.shine,
                transparent: !!opts.transparent,
                sort: opts.sort == null ? 0 : opts.sort
            });
        }

        // ---------- 绘制 ----------
        var cachedAspect = 1, cachedWidth = 0, cachedHeight = 0;
        // 光照用的相机位置与雾范围，每帧跟着相机刷新（见 render）
        var eyePos = [0, 0, CAMERA_DISTANCE];
        var fogRange = [CAMERA_DISTANCE - 0.55, CAMERA_DISTANCE + 0.75];

        function drawObject(obj, matrix, model) {
            if (obj.kind === "lit") {
                var geo = obj.dyn ? obj.geo() : obj.geo;
                if (!geo || !geo.pos.length) return;
                if (!obj._vbo) {
                    obj._vbo = new global.Buffer(gl);
                    obj._nbo = new global.Buffer(gl);
                    obj._cbo = new global.Buffer(gl);
                    obj._dirty = true;
                }
                if (obj._dirty || obj.dyn) {
                    obj._vbo.use().write(new Float32Array(geo.pos));
                    obj._nbo.use().write(new Float32Array(geo.nrm));
                    obj._cbo.use().write(new Float32Array(geo.col));
                    obj._dirty = false;
                }
                litShader.use()
                    .matrix4("u_matrix", matrix.value())
                    .matrix4("u_model", model.value())
                    .float("u_alpha", obj.alpha)
                    .float("u_shine", obj.shine)
                    .vec3("u_eye", eyePos[0], eyePos[1], eyePos[2])
                    .vec3("u_fog", clear[0], clear[1], clear[2])
                    .vec2("u_fogRange", fogRange[0], fogRange[1]);
                obj._vbo.use().divide(aPosLit, 3, 3, 0);
                obj._nbo.use().divide(aNrmLit, 3, 3, 0);
                obj._cbo.use().divide(aColLit, 3, 3, 0);
                if (obj.transparent) gl.depthMask(false);
                gl.drawArrays(gl.TRIANGLES, 0, geo.pos.length / 3);
                if (obj.transparent) gl.depthMask(true);
                return;
            }

            if (!obj.pos.length) return;

            // 顶点数据是静态的，首帧上传一次，之后只重新绑定
            if (!obj._vbo) {
                obj._vbo = new global.Buffer(gl);
                obj._vbo.use().write(new Float32Array(obj.pos));
                obj._cbo = new global.Buffer(gl);
                obj._cbo.use().write(new Float32Array(obj.col));
            }

            if (obj.kind === "point") {
                pointShader.use()
                    .matrix4("u_matrix", matrix.value())
                    .float("u_alpha", obj.alpha)
                    .float("u_size", obj.size);
                obj._vbo.use().divide(aPosPoint, 3, 3, 0);
                obj._cbo.use().divide(aColPoint, 4, 4, 0);
                gl.drawArrays(gl.POINTS, 0, obj.pos.length / 3);
            } else {
                meshShader.use()
                    .matrix4("u_matrix", matrix.value())
                    .float("u_alpha", obj.alpha);
                obj._vbo.use().divide(aPosMesh, 3, 3, 0);
                obj._cbo.use().divide(aColMesh, 4, 4, 0);
                gl.drawArrays(obj.kind === "line" ? gl.LINES : gl.TRIANGLES, 0, obj.pos.length / 3);
            }
        }

        var started = false;

        // 窗口拉伸时 ResizeObserver 会改 canvas 的宽高，绘制缓冲随之清空。
        // 在观察回调里立刻补画一帧，把「清空 → 下一帧」这段空白吃掉，才不会闪白
        if (canvasEl && typeof ResizeObserver !== "undefined") {
            new ResizeObserver(function () {
                if (started) render();
            }).observe(canvasEl);
        }

        function frame() {
            // 自动缓慢自转；用户拖过之后停一会儿再恢复
            if (!dragging && Date.now() - lastGesture > 1500) angle += camera.speed;

            render();

            requestAnimationFrame(frame);
        }

        // 画一帧（不推进时间、不排下一帧）：
        // 尺寸一变，canvas 的绘制缓冲就被清空，必须在同一帧里立刻补画，
        // 否则就要等到下一个 rAF 才补上，中间会闪一下白
        function render() {
            var yaw = yawFn ? yawFn(angle) : angle;

            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            // aspectFill 下视口会被裁剪，用真实视口宽高比更准确
            var viewport = gl.getParameter(gl.VIEWPORT);
            if (viewport[2] !== cachedWidth || viewport[3] !== cachedHeight) {
                cachedWidth = viewport[2];
                cachedHeight = viewport[3];
                cachedAspect = cachedHeight > 0 ? cachedWidth / cachedHeight : 1;
            }

            // 旋转顺序：先自转（绕物体自身 Y），再俯仰（绕世界 X）。
            // rotate() 是左乘，所以最后调用的写在最外层 —— 俯仰放外层，竖直拖拽才永远是
            // 「压住物体往下拉，正面朝你倒」，不会因为已经转过半圈而变成左右翻滚。
            // 总俯仰限在 ±1.45：再大就越过极点、画面上下颠倒，看着像坏了。
            // 用户拖拽带来的旋转不在这里，它由 orbitControl 改相机 theta / phi 完成。
            var pitch = Math.max(-1.45, Math.min(1.45, camera.rx));
            var model = new global.Matrix4()
                .scale(camera.scale, camera.scale, camera.scale)
                .rotate(yaw, 0, 1, 0)
                .rotate(pitch, 1, 0, 0);

            // 相机矩阵（投影 × 视图）全部由 vislite/camera 给出
            view.aspect = cachedAspect;
            view.target[0] = 0;
            view.target[1] = camera.oy;
            view.target[2] = 0;
            var matrix = view.matrix().multiply(model.value(), true);

            // 光照的相机位置与雾范围跟着相机走
            var eye = view.eye();
            eyePos[0] = eye[0];
            eyePos[1] = eye[1];
            eyePos[2] = eye[2];
            fogRange[0] = view.distance - 0.55;
            fogRange[1] = view.distance + 0.75;

            objects.sort(function (a, b) { return a.sort - b.sort; })
                .forEach(function (obj) { drawObject(obj, matrix, model); });

            // 每帧收尾钩子：示例在自己的回调里做命中检测、叠加高亮等
            for (var h = 0; h < frameHooks.length; h++) frameHooks[h](matrix, model);
        }

        return {
            gl: gl,
            camera: camera,
            view: view,
            control: control,
            objects: objects,
            mesh: mesh,
            points: points,
            lines: lines,
            lit: lit,
            onFrame: function (fn) { frameHooks.push(fn); },
            start: function () { started = true; frame(); }
        };
    }

    global.WGScene = { create: create };
})(window);
