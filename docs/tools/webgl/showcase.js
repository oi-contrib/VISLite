/* WebGL showcase kit：基于 VISLite 的 getWebGLContext / Shader / Buffer / Matrix4 */
(function (global) {

    var PALETTE = [
        [0.23, 0.42, 0.96], [0.25, 0.75, 0.56], [0.96, 0.65, 0.14], [0.89, 0.39, 0.36],
        [0.49, 0.42, 0.96], [0.18, 0.66, 0.79], [0.90, 0.55, 0.74], [0.56, 0.75, 0.29]
    ];

    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function mixColor(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
    function ramp(t) {
        t = clamp(t, 0, 1);
        var p = [ [0.10, 0.18, 0.52], [0.20, 0.50, 0.92], [0.25, 0.82, 0.72], [0.98, 0.80, 0.25], [0.86, 0.26, 0.20] ];
        var k = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k));
        return mixColor(p[i], p[i + 1], k - i);
    }

    var MESH_VS = [
        "attribute vec3 a_position;",
        "attribute vec4 a_color;",
        "uniform mat4 u_matrix;",
        "varying vec4 v_color;",
        "void main(){",
        "  vec4 temp = u_matrix * vec4(a_position, 1.0);",
        "  temp.z = -1.0 * temp.z;",
        "  float dist = 5.0;",
        "  gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));",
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
        "  vec4 temp = u_matrix * vec4(a_position, 1.0);",
        "  temp.z = -1.0 * temp.z;",
        "  float dist = 5.0;",
        "  gl_Position = vec4((dist + 1.0) * temp.x, (dist + 1.0) * temp.y, dist * (dist + temp.z) + 1.0 - dist * dist, temp.w * 2.0 * (dist + temp.z));",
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

    function addTri(pos, col, a, b, c, color) {
        pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        col.push(color[0], color[1], color[2], 1, color[0], color[1], color[2], 1, color[0], color[1], color[2], 1);
    }

    function addQuad(pos, col, a, b, c, d, color) {
        addTri(pos, col, a, b, c, color);
        addTri(pos, col, a, c, d, color);
    }

    function addBox(pos, col, x, z, w, d, h, color, topColor) {
        var x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
        var p000 = [x0, 0, z0], p100 = [x1, 0, z0], p110 = [x1, 0, z1], p010 = [x0, 0, z1];
        var q000 = [x0, h, z0], q100 = [x1, h, z0], q110 = [x1, h, z1], q010 = [x0, h, z1];
        addQuad(pos, col, q000, q100, q110, q010, topColor || mixColor(color, [1, 1, 1], 0.16));
        addQuad(pos, col, p000, p100, q100, q000, color);
        addQuad(pos, col, p100, p110, q110, q100, mixColor(color, [0, 0, 0], 0.10));
        addQuad(pos, col, p110, p010, q010, q110, color);
        addQuad(pos, col, p010, p000, q000, q010, mixColor(color, [0, 0, 0], 0.06));
    }

    function sphereGeometry(latN, lonN, radius, colorFn, displace) {
        var pos = [], col = [];
        for (var i = 0; i < latN; i++) {
            var lat0 = -Math.PI / 2 + Math.PI * i / latN;
            var lat1 = -Math.PI / 2 + Math.PI * (i + 1) / latN;
            for (var j = 0; j < lonN; j++) {
                var lon0 = TAU * j / lonN, lon1 = TAU * (j + 1) / lonN;
                var p00 = sph(lat0, lon0, radius, displace), p10 = sph(lat0, lon1, radius, displace);
                var p11 = sph(lat1, lon1, radius, displace), p01 = sph(lat1, lon0, radius, displace);
                var c = colorFn ? colorFn(lat0, lon0, p00) : [0.2, 0.5, 0.9];
                addQuad(pos, col, p00, p10, p11, p01, c);
            }
        }
        return { pos: pos, col: col };
    }

    var TAU = Math.PI * 2;
    function sph(lat, lon, radius, displace) {
        var r = radius;
        if (displace) r = displace(lat, lon);
        return [Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(lon) * r];
    }

    function sphereWire(radius, latN, lonN, color) {
        var pos = [], col = [];
        for (var i = 1; i < latN; i++) {
            var lat = -Math.PI / 2 + Math.PI * i / latN;
            for (var j = 0; j < lonN; j++) {
                var a = sph(lat, TAU * j / lonN, radius), b = sph(lat, TAU * (j + 1) / lonN, radius);
                pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
                col.push(color[0], color[1], color[2], 0.8, color[0], color[1], color[2], 0.8);
            }
        }
        for (var k = 0; k < lonN; k++) {
            var lon = TAU * k / lonN;
            for (var m = 0; m < latN; m++) {
                var la0 = -Math.PI / 2 + Math.PI * m / latN, la1 = -Math.PI / 2 + Math.PI * (m + 1) / latN;
                var p = sph(la0, lon, radius), q = sph(la1, lon, radius);
                pos.push(p[0], p[1], p[2], q[0], q[1], q[2]);
                col.push(color[0], color[1], color[2], 0.55, color[0], color[1], color[2], 0.55);
            }
        }
        return { pos: pos, col: col };
    }

    function latLon(lat, lon, radius) {
        var la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
        return [Math.cos(la) * Math.cos(lo) * radius, Math.sin(la) * radius, Math.cos(la) * Math.sin(lo) * radius];
    }

    function arcCurve(a, b, n, radius, lift) {
        var points = [], i, t;
        var va = [a[0], a[1], a[2]], vb = [b[0], b[1], b[2]];
        for (i = 0; i <= n; i++) {
            t = i / n;
            var x = lerp(va[0], vb[0], t), y = lerp(va[1], vb[1], t), z = lerp(va[2], vb[2], t);
            var len = Math.sqrt(x * x + y * y + z * z) || 1;
            var h = 1 + lift * Math.sin(Math.PI * t);
            points.push([x / len * radius * h, y / len * radius * h, z / len * radius * h]);
        }
        return points;
    }

    function lineStrip(pos, col, points, color, alpha) {
        for (var i = 0; i < points.length - 1; i++) {
            var a = points[i], b = points[i + 1];
            pos.push(a[0], a[1], a[2], b[0], b[1], b[2]);
            col.push(color[0], color[1], color[2], alpha == null ? 1 : alpha, color[0], color[1], color[2], alpha == null ? 1 : alpha);
        }
    }

    function noise2(x, y) {
        return Math.sin(x * 1.8 + Math.cos(y * 2.1) * 1.4) * 0.5 + Math.cos(y * 1.5 + Math.sin(x * 1.9) * 1.2) * 0.35 + Math.sin((x + y) * 0.9) * 0.15;
    }

    function createKit(gl) {
        var kit = { gl: gl };
        kit.mesh = new global.Shader(gl).compile(MESH_VS, MESH_FS);
        kit.point = new global.Shader(gl).compile(POINT_VS, POINT_FS);
        kit.aPosMesh = kit.mesh.attribute("a_position");
        kit.aColMesh = kit.mesh.attribute("a_color");
        kit.aPosPoint = kit.point.attribute("a_position");
        kit.aColPoint = kit.point.attribute("a_color");
        return kit;
    }

    function renderWebGLExample(el, api, cfg) {
        var gl = global.getWebGLContext(el, 1, "aspectFill");
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0.96, 0.97, 0.99, 1);
        gl.disable(gl.DEPTH_TEST);

        var kit = createKit(gl);
        var mode = (cfg && cfg.mode) || "globe";
        var objects = [];
        var camera = { scale: 0.62, rx: -0.36, speed: 0.0026, dist: 0 };
        var pointSize = 3;

        function mesh(pos, col, alpha, sort) { objects.push({ kind: "mesh", pos: pos, col: col, alpha: alpha == null ? 1 : alpha, sort: sort || 0 }); }
        function points(pos, col, alpha, size) { objects.push({ kind: "point", pos: pos, col: col, alpha: alpha == null ? 1 : alpha, size: size || pointSize, sort: 2 }); }
        function lines(pos, col, alpha) { objects.push({ kind: "line", pos: pos, col: col, alpha: alpha == null ? 1 : alpha, sort: 1 }); }

        function baseGlobe(radius, withWire, wireColor, colorTop, colorBottom) {
            var sphere = sphereGeometry(22, 40, radius, function (lat, lon, p) {
                var t = (p[1] / radius + 1) / 2;
                var base = mixColor(colorBottom || [0.16, 0.33, 0.72], colorTop || [0.30, 0.68, 0.98], t);
                var nx = p[0] / radius, ny = p[1] / radius, nz = p[2] / radius;
                var light = 0.62 + 0.38 * Math.max(0, nx * 0.42 + ny * 0.72 + nz * 0.34);
                return [base[0] * light, base[1] * light, base[2] * light];
            });
            mesh(sphere.pos, sphere.col, 0.96, 0);
            if (withWire) {
                var wire = sphereWire(radius * 1.012, 12, 28, wireColor || [1, 1, 1]);
                lines(wire.pos, wire.col, 0.26);
            }
        }

        function addGlobeArcs(radius, count, colorA, colorB, lift) {
            var pos = [], col = [];
            for (var i = 0; i < count; i++) {
                var a = latLon(-35 + (i * 17) % 70, (i * 47) % 360, radius);
                var b = latLon(-35 + (i * 29 + 11) % 70, (i * 83 + 97) % 360, radius);
                var pts = arcCurve(a, b, 26, radius, lift == null ? 0.22 : lift);
                lineStrip(pos, col, pts, mixColor(colorA || [0.96, 0.65, 0.14], colorB || [0.23, 0.42, 0.96], (i % 10) / 10), 0.82);
            }
            lines(pos, col, 0.9);
        }

        function barsGrid(size, n, heightFn, colorFn, opts) {
            opts = opts || {};
            var pos = [], col = [];
            for (var i = 0; i < n; i++) {
                for (var j = 0; j < n; j++) {
                    var x = -size + 2 * size * i / (n - 1);
                    var z = -size + 2 * size * j / (n - 1);
                    var h = heightFn(i / (n - 1), j / (n - 1), i, j);
                    if (opts.skip && opts.skip(i, j, h)) continue;
                    var c = colorFn ? colorFn(i / (n - 1), j / (n - 1), h) : ramp(h);
                    addBox(pos, col, x, z, opts.w || (2 * size / n * 0.72), opts.d || (2 * size / n * 0.72), h, c, opts.topColor ? opts.topColor(h, c) : null);
                }
            }
            mesh(pos, col, opts.alpha == null ? 1 : opts.alpha, 1);
        }

        function barGlobe(radius, n, colorA, colorB) {
            var pos = [], col = [];
            for (var i = 0; i < n; i++) {
                var lat = (-72 + (i * 13) % 144) * Math.PI / 180;
                var lon = (i * 137.5) * Math.PI / 180;
                var dir = sph(lat, lon, 1);
                var c = sph(lat, lon, radius);
                var h = 0.05 + (i % 13) / 13 * 0.24;
                var up = [dir[0], dir[1], dir[2]];
                var tangent = [Math.cos(lon), 0, -Math.sin(lon)];
                var bit = [dir[1] * tangent[2] - dir[2] * tangent[1], dir[2] * tangent[0] - dir[0] * tangent[2], dir[0] * tangent[1] - dir[1] * tangent[0]];
                var w = 0.018;
                var b0 = [c[0] - tangent[0] * w, c[1] - tangent[1] * w, c[2] - tangent[2] * w];
                var b1 = [c[0] + tangent[0] * w, c[1] + tangent[1] * w, c[2] + tangent[2] * w];
                var b2 = [b1[0] + bit[0] * w, b1[1] + bit[1] * w, b1[2] + bit[2] * w];
                var b3 = [b0[0] + bit[0] * w, b0[1] + bit[1] * w, b0[2] + bit[2] * w];
                var tip = [c[0] + up[0] * h, c[1] + up[1] * h, c[2] + up[2] * h];
                var cc = mixColor(colorA || [0.96, 0.65, 0.14], colorB || [0.23, 0.42, 0.96], (i % 17) / 17);
                addTri(pos, col, b0, b1, tip, cc);
                addTri(pos, col, b1, b2, tip, mixColor(cc, [1, 1, 1], 0.12));
                addTri(pos, col, b2, b3, tip, cc);
                addTri(pos, col, b3, b0, tip, mixColor(cc, [0, 0, 0], 0.08));
            }
            mesh(pos, col, 0.95, 1);
        }

        function surfaceMesh(n, size, fn, colorFn) {
            var pos = [], col = [];
            for (var i = 0; i < n; i++) {
                for (var j = 0; j < n; j++) {
                    var u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n;
                    var p00 = fn((u0 - 0.5) * 2 * size, (v0 - 0.5) * 2 * size, u0, v0);
                    var p10 = fn((u1 - 0.5) * 2 * size, (v0 - 0.5) * 2 * size, u1, v0);
                    var p11 = fn((u1 - 0.5) * 2 * size, (v1 - 0.5) * 2 * size, u1, v1);
                    var p01 = fn((u0 - 0.5) * 2 * size, (v1 - 0.5) * 2 * size, u0, v1);
                    var c = colorFn ? colorFn(p00, u0, v0) : ramp((p00[1] + 0.4) / 1.4);
                    addQuad(pos, col, p00, p10, p11, p01, c);
                }
            }
            mesh(pos, col, 1, 0);
        }

        function roseSurface(n, size, petal, colorA, colorB) {
            var pos = [], col = [];
            var fn = function (x, z) {
                var r = Math.sqrt(x * x + z * z) / size;
                var a = Math.atan2(z, x);
                var rr = 0.22 + 0.78 * Math.abs(Math.cos(petal * a)) * (0.55 + 0.45 * Math.sin(r * Math.PI));
                var R = rr * size * 0.9;
                return [Math.cos(a) * R, Math.sin(r * Math.PI * 1.6) * size * 0.34 + 0.2, Math.sin(a) * R];
            };
            for (var i = 0; i < n; i++) {
                for (var j = 0; j < n; j++) {
                    var u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n;
                    var p00 = fn((u0 - 0.5) * 2 * size, (v0 - 0.5) * 2 * size, u0, v0);
                    var p10 = fn((u1 - 0.5) * 2 * size, (v0 - 0.5) * 2 * size, u1, v0);
                    var p11 = fn((u1 - 0.5) * 2 * size, (v1 - 0.5) * 2 * size, u1, v1);
                    var p01 = fn((u0 - 0.5) * 2 * size, (v1 - 0.5) * 2 * size, u0, v1);
                    var c = mixColor(colorA || [0.95, 0.45, 0.35], colorB || [0.98, 0.78, 0.32], (Math.sin(u0 * 8) + 1) / 2 * 0.45 + v0 * 0.35);
                    addQuad(pos, col, p00, p10, p11, p01, c);
                }
            }
            mesh(pos, col, 1, 0);
        }

        function shellSurface(n, size, colorA, colorB) {
            var pos = [], col = [];
            for (var i = 0; i < n; i++) {
                for (var j = 0; j < n; j++) {
                    var u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n;
                    var f = function (u, v) {
                        var a = u * Math.PI * 5.5;
                        var r = 0.12 + u * 0.9;
                        var w = (v - 0.5) * (0.28 + u * 0.32);
                        return [Math.cos(a) * (r + w) * size, (u - 0.35) * size * 1.6 + Math.sin(v * Math.PI) * 0.12, Math.sin(a) * (r + w) * size];
                    };
                    var p00 = f(u0, v0), p10 = f(u1, v0), p11 = f(u1, v1), p01 = f(u0, v1);
                    var c = mixColor(colorA || [0.92, 0.63, 0.48], colorB || [0.98, 0.92, 0.80], u0);
                    addQuad(pos, col, p00, p10, p11, p01, c);
                }
            }
            mesh(pos, col, 1, 0);
        }

        // ---------- 按模式构建 ----------
        if (mode === "globe-bars") {
            baseGlobe(0.84, false, null, [0.20, 0.52, 0.92], [0.10, 0.20, 0.52]);
            barGlobe(0.85, 90, [0.96, 0.68, 0.22], [0.24, 0.72, 0.92]);
            addGlobeArcs(0.88, 8, [0.98, 0.82, 0.32], [0.35, 0.74, 1], 0.18);
        } else if (mode === "bar3d") {
            barsGrid(1.25, 18, function (u, v) { return 0.08 + Math.abs(noise2(u * 6, v * 6)) * 0.55; }, function (u, v, h) { return ramp(h / 0.6); });
        } else if (mode === "bars-radial") {
            var posR = [], colR = [];
            for (var a = 0; a < 24; a++) {
                var ring = a % 4, slot = Math.floor(a / 4);
                var ang = slot / 6 * TAU + ring * 0.2;
                var rad = 0.26 + ring * 0.19;
                var x = Math.cos(ang) * rad;
                var z = Math.sin(ang) * rad;
                var hh = 0.12 + (a % 9) / 9 * 0.58;
                addBox(posR, colR, x, z, 0.1, 0.1, hh, ramp(hh / 0.7));
            }
            mesh(posR, colR, 1, 1);
            var lp = [], lc = [];
            for (var gr = 0; gr < 4; gr++) {
                var ringPts = [];
                for (var ga = 0; ga <= 72; ga++) {
                    var aa = ga / 72 * TAU;
                    ringPts.push([Math.cos(aa) * (0.19 + gr * 0.19), 0.002, Math.sin(aa) * (0.19 + gr * 0.19)]);
                }
                lineStrip(lp, lc, ringPts, [0.72, 0.80, 0.94], 0.5);
            }
            lines(lp, lc, 0.75);
        } else if (mode === "bar3d-punch") {
            barsGrid(1.2, 22, function (u, v) { return 0.06 + Math.abs(Math.sin(u * 20) + Math.cos(v * 18)) * 0.16; }, function (u, v, h) { return ramp(h / 0.4); }, {
                skip: function (i, j) { return (i % 9 === 0) || (j % 9 === 0); },
                w: 0.05, d: 0.05
            });
        } else if (mode === "bar3d-simplex") {
            barsGrid(1.25, 24, function (u, v) { return 0.06 + Math.abs(noise2(u * 9 + 1, v * 9 + 2)) * 0.48; }, function (u, v, h) { return mixColor([0.25, 0.4, 0.95], [0.98, 0.78, 0.25], h / 0.55); }, { w: 0.06, d: 0.06 });
        } else if (mode === "bar3d-voxel") {
            barsGrid(1.1, 16, function (u, v, i, j) { return 0.12 + ((i * 7 + j * 13) % 7) * 0.045; }, function (u, v, h) { return ramp(h / 0.45); }, { w: 0.12, d: 0.12, alpha: 0.96 });
        } else if (mode === "bar3d-image") {
            barsGrid(1.2, 20, function (u, v, i, j) {
                var r = Math.sin(i * 0.8) * Math.cos(j * 0.9);
                return 0.14 + Math.abs(r) * 0.46;
            }, function (u, v, h) {
                var k = Math.floor(h / 0.6 * PALETTE.length);
                return PALETTE[k % PALETTE.length];
            }, { w: 0.06, d: 0.06 });
        } else if (mode === "bar3d-metal") {
            barsGrid(1.2, 20, function (u, v) { return 0.06 + Math.abs(noise2(u * 5, v * 5)) * 0.45; }, function (u, v, h) {
                var t = h / 0.5;
                return mixColor([0.14, 0.17, 0.23], [0.92, 0.96, 1], t);
            });
        } else if (mode === "bar3d-transparent") {
            barsGrid(1.15, 18, function (u, v) { return 0.08 + Math.abs(Math.sin(u * 5.5) * Math.cos(v * 6.5)) * 0.55; }, function (u, v, h) { return ramp(h / 0.6); }, { alpha: 0.44, topColor: function (h, c) { return [c[0], c[1], c[2]]; } });
        } else if (mode === "globe-bars-population") {
            baseGlobe(0.84, true, [0.85, 0.94, 1], [0.20, 0.45, 0.9], [0.08, 0.18, 0.45]);
            barGlobe(0.86, 120, [0.98, 0.68, 0.2], [0.9, 0.32, 0.28]);
        } else if (mode === "scatter3d") {
            var posS = [], colS = [];
            for (var s = 0; s < 900; s++) {
                var theta = s * 2.39996, rr = 0.95 * Math.sqrt(s / 900);
                var x = Math.cos(theta) * rr, z = Math.sin(theta) * rr, y = noise2(x * 2, z * 2) * 0.34;
                posS.push(x, y, z);
                var cc = ramp((y + 0.4) / 0.8);
                colS.push(cc[0], cc[1], cc[2], 1);
            }
            points(posS, colS, 1, 4);
            var base = sphereWire(1.02, 7, 18, [0.7, 0.8, 0.95]);
            lines(base.pos, base.col, 0.22);
        } else if (mode === "scatter3d-ortho") {
            var posO = [], colO = [];
            for (var p = 0; p < 1100; p++) {
                var bx = (Math.floor(p / 100) % 3 - 1) * 0.55;
                var x = bx + ((p * 37) % 100) / 100 * 0.36;
                var z = ((p * 71) % 100) / 100 * 0.9 - 0.45;
                var y = ((p * 53) % 100) / 100 * 0.8 - 0.2;
                posO.push(x, y, z);
                var c = PALETTE[Math.floor(p / 100) % 3];
                colO.push(c[0], c[1], c[2], 1);
            }
            points(posO, colO, 0.95, 6);
        } else if (mode === "scatter3d-simplex") {
            var posN = [], colN = [];
            for (var q = 0; q < 1300; q++) {
                var u = (q * 0.754877666) % 1, v = (q * 0.569840291) % 1;
                var xx = u * 2 - 1, zz = v * 2 - 1;
                var yy = noise2(xx * 4, zz * 4) * 0.5;
                posN.push(xx, yy, zz);
                var cn = ramp((yy + 0.6) / 1.2);
                colN.push(cn[0], cn[1], cn[2], 1);
            }
            points(posN, colN, 1, 3);
        } else if (mode === "surface") {
            surfaceMesh(46, 1.25, function (x, z) { return [x, Math.sin(x * 3) * Math.cos(z * 3) * 0.42 + 0.2, z]; });
        } else if (mode === "surface-metal") {
            surfaceMesh(44, 1.25, function (x, z) { return [x, Math.sin(x * 2.2) * 0.35 + Math.cos(z * 5.2) * 0.18, z]; }, function (p) {
                var t = (p[1] + 0.4) / 0.9;
                return mixColor([0.18, 0.23, 0.34], [0.94, 0.97, 1], t);
            });
        } else if (mode === "surface-image") {
            surfaceMesh(48, 1.2, function (x, z) { return [x, Math.sin(x * 4) * 0.2 + Math.cos(z * 4) * 0.22 + Math.sin((x + z) * 7) * 0.08 + 0.2, z]; }, function (p) { return ramp((p[1] + 0.3) / 0.9); });
        } else if (mode === "surface-rose") {
            roseSurface(56, 1.25, 5, [0.92, 0.28, 0.42], [0.98, 0.72, 0.22]);
        } else if (mode === "surface-golden-rose") {
            roseSurface(58, 1.25, 7, [0.75, 0.42, 0.08], [1.0, 0.88, 0.45]);
        } else if (mode === "surface-theme-roses") {
            roseSurface(54, 1.25, 4, [0.25, 0.45, 0.95], [0.92, 0.35, 0.55]);
        } else if (mode === "surface-breather") {
            surfaceMesh(44, 1.25, function (x, z) {
                var r = Math.sqrt(x * x + z * z);
                return [x, Math.cos(r * 7) * 0.28 * Math.exp(-r * 0.7) + 0.2, z];
            }, function (p) { return ramp((p[1] + 0.15) / 0.55); });
        } else if (mode === "surface-shell") {
            shellSurface(54, 1.2, [0.88, 0.58, 0.42], [0.98, 0.94, 0.84]);
        } else if (mode === "surface-leather") {
            surfaceMesh(46, 1.2, function (x, z) {
                var n = noise2(x * 7, z * 7) * 0.08 + noise2(x * 15, z * 15) * 0.04;
                return [x, n, z];
            }, function (p) { return mixColor([0.34, 0.23, 0.16], [0.74, 0.58, 0.43], (p[1] + 0.12) / 0.24); });
        } else if (mode === "surface-parametric") {
            surfaceMesh(44, 1.2, function (x, z) {
                var r = Math.sqrt(x * x + z * z), a = Math.atan2(z, x);
                return [Math.cos(a) * r * (1 + 0.3 * Math.sin(5 * a)), Math.sin(r * 6) * 0.22 + 0.18, Math.sin(a) * r * (1 + 0.3 * Math.cos(5 * a))];
            }, function (p) { return ramp((p[1] + 0.2) / 0.7); });
        } else if (mode === "map3d-buildings") {
            barsGrid(1.1, 14, function (u, v) { return 0.1 + Math.abs(Math.sin(u * 7) * Math.cos(v * 5)) * 0.7; }, function (u, v, h) {
                return mixColor([0.38, 0.48, 0.62], [0.86, 0.90, 0.96], h / 0.8);
            }, { w: 0.1, d: 0.1 });
        } else if (mode === "map3d-wood") {
            barsGrid(1.1, 13, function (u, v) { return 0.08 + Math.abs(Math.sin(u * 8 + 1) * Math.cos(v * 6)) * 0.6; }, function (u, v, h) {
                return mixColor([0.35, 0.20, 0.10], [0.86, 0.62, 0.34], h / 0.7);
            }, { w: 0.11, d: 0.11 });
            var ground = [], gc = [];
            for (var gg = -7; gg <= 7; gg++) {
                lineStrip(ground, gc, [[-1.15, 0.001, gg / 7 * 1.15], [1.15, 0.001, gg / 7 * 1.15]], [0.55, 0.38, 0.22], 0.35);
                lineStrip(ground, gc, [[gg / 7 * 1.15, 0.001, -1.15], [gg / 7 * 1.15, 0.001, 1.15]], [0.55, 0.38, 0.22], 0.35);
            }
            lines(ground, gc, 0.7);
        } else if (mode === "lines3d") {
            baseGlobe(0.86, true, [0.85, 0.94, 1], [0.14, 0.34, 0.78], [0.06, 0.16, 0.42]);
            addGlobeArcs(0.88, 32, [0.98, 0.72, 0.22], [0.24, 0.68, 1], 0.24);
        } else if (mode === "lines3d-gl") {
            baseGlobe(0.85, false, null, [0.12, 0.28, 0.68], [0.05, 0.12, 0.35]);
            addGlobeArcs(0.88, 55, [0.95, 0.78, 0.22], [0.32, 0.82, 1], 0.3);
        } else if (mode === "lines3d-geo") {
            barsGrid(1.1, 12, function () { return 0.02; }, function () { return [0.14, 0.20, 0.30]; }, { w: 0.18, d: 0.18 });
            var fp = [], fc = [];
            for (var f = 0; f < 22; f++) {
                var x1 = (f * 0.13 % 1.8) - 0.9, z1 = (f * 0.27 % 1.6) - 0.8;
                var x2 = (f * 0.31 % 1.8) - 0.9, z2 = (f * 0.19 % 1.6) - 0.8;
                var arc = [];
                for (var tt = 0; tt <= 28; tt++) {
                    var t = tt / 28;
                    arc.push([lerp(x1, x2, t), 0.18 + Math.sin(Math.PI * t) * (0.42 + (f % 3) * 0.18), lerp(z1, z2, t)]);
                }
                lineStrip(fp, fc, arc, f % 2 ? [0.98, 0.72, 0.25] : [0.25, 0.78, 0.98], 0.9);
            }
            lines(fp, fc, 1);
        } else if (mode === "gps") {
            var gp = [], gpc = [];
            for (var gq = 0; gq < 4200; gq++) {
                var jx = ((gq * 7919) % 101) / 101 - 0.5;
                var jz = ((gq * 3571) % 103) / 103 - 0.5;
                var gx = ((gq * 43) % 1000) / 500 - 1 + jx * 0.03;
                var gz = ((gq * 97) % 1000) / 500 - 1 + jz * 0.03;
                var gy = 0.02 + Math.abs(noise2(gx * 4, gz * 4)) * 0.05;
                gp.push(gx, gy, gz);
                var gcc = mixColor([0.20, 0.52, 0.98], [0.98, 0.62, 0.20], (gx + 1) / 2);
                gpc.push(gcc[0], gcc[1], gcc[2], 0.85);
            }
            points(gp, gpc, 1, 2.6);
            var glines = [], gc2 = [];
            for (var gln = -4; gln <= 4; gln++) {
                lineStrip(glines, gc2, [[-1, 0, gln / 4], [1, 0, gln / 4]], [0.7, 0.8, 0.95], 0.4);
                lineStrip(glines, gc2, [[gln / 4, 0, -1], [gln / 4, 0, 1]], [0.7, 0.8, 0.95], 0.4);
            }
            lines(glines, gc2, 0.6);
        } else if (mode === "ny") {
            // 曼哈顿式街区：建筑块阵列，留出街道
            barsGrid(1.05, 16, function (u, v, i, j) {
                return 0.06 + ((i * 7 + j * 11) % 13) / 13 * 0.38;
            }, function (u, v, h) {
                return mixColor([0.14, 0.18, 0.25], [0.44, 0.52, 0.63], h / 0.44);
            }, {
                w: 0.09, d: 0.09,
                skip: function (i, j) { return (i * 3 + j * 5) % 7 === 0; },
                topColor: function (h, c) { return mixColor(c, [1, 1, 1], 0.2); }
            });
            // 街道与主干道
            var np = [], nc = [];
            for (var ng = 0; ng < 9; ng++) {
                var road = -1.05 + ng * 2.1 / 8;
                lineStrip(np, nc, [[-1.25, 0.004, road], [1.25, 0.004, road]], [0.70, 0.76, 0.86], 0.6);
                lineStrip(np, nc, [[road, 0.004, -1.25], [road, 0.004, 1.25]], [0.70, 0.76, 0.86], 0.6);
            }
            lineStrip(np, nc, [[-1.25, 0.008, 0], [1.25, 0.008, 0]], [1.0, 0.48, 0.30], 1.0);
            lineStrip(np, nc, [[0, 0.008, -1.25], [0, 0.008, 1.25]], [1.0, 0.48, 0.30], 1.0);
            lines(np, nc, 1);
            // 街道车流点
            var ntp = [], ntc = [];
            for (var nt = 0; nt < 220; nt++) {
                var lx = ((nt * 97) % 101) / 101 * 2.5 - 1.25;
                var lz = Math.round(((nt * 37) % 9)) * 2.1 / 8 - 1.05;
                var tc = nt % 2 ? [1.0, 0.62, 0.26] : [0.86, 0.94, 1.0];
                ntp.push(lx, 0.016, lz);
                ntc.push(tc[0], tc[1], tc[2], 0.85);
            }
            points(ntp, ntc, 0.9, 2.6);
        } else if (mode === "flow") {
            gl.clearColor(0.035, 0.06, 0.14, 1);
            var fp = [], fc = [], fpp = [], fpc = [];
            for (var fl = 0; fl < 90; fl++) {
                var sx = ((fl * 73) % 200) / 67 - 1.5;
                var sz = ((fl * 41) % 200) / 67 - 1.5;
                var stream = [];
                var streamColor = mixColor([0.22, 0.55, 0.98], [0.98, 0.72, 0.24], (fl % 9) / 9);
                for (var st = 0; st <= 86; st++) {
                    var px = sx + Math.cos(sz * 3 + st * 0.026) * 0.035;
                    var pz = sz + Math.sin(sx * 3 + st * 0.026) * 0.035;
                    sx = px; sz = pz;
                    stream.push([px, 0.03, pz]);
                    if (st % 2 === 0) {
                        fpp.push(px, 0.03, pz);
                        fpc.push(streamColor[0], streamColor[1], streamColor[2], 0.55);
                    }
                }
                lineStrip(fp, fc, stream, streamColor, 0.72);
            }
            lines(fp, fc, 0.8);
            points(fpp, fpc, 0.9, 2.2);
        } else {
            baseGlobe(0.86, true, [0.85, 0.94, 1], [0.24, 0.62, 0.96], [0.10, 0.28, 0.66]);
        }

        // ---------- 主题与镜头微调 ----------
        var dark = {
            "bar3d-metal": [0.05, 0.07, 0.11],
            "bar3d-transparent": [0.04, 0.06, 0.10],
            "surface-metal": [0.05, 0.07, 0.11],
            "map3d-buildings": [0.05, 0.07, 0.10],
            "gps": [0.02, 0.04, 0.09],
            "ny": [0.055, 0.065, 0.09]
        };
        if (dark[mode]) gl.clearColor(dark[mode][0], dark[mode][1], dark[mode][2], 1);
        if (mode === "bars-radial") { camera.scale = 0.94; camera.rx = -0.52; }
        if (mode === "lines3d-geo") { camera.scale = 0.92; camera.rx = -0.42; }
        if (mode === "map3d-buildings") { camera.scale = 0.76; }

        // ---------- 渲染循环 ----------
        var angle = 0.4;
        var buffer = new global.Buffer(gl);
        var cbuffer = new global.Buffer(gl);

        function drawObject(obj, matrix, shaderKind) {
            if (!obj.pos.length) return;
            if (shaderKind === "point") {
                kit.point.use()
                    .matrix4("u_matrix", matrix.value())
                    .float("u_alpha", obj.alpha)
                    .float("u_size", obj.size);
                buffer.use().write(new Float32Array(obj.pos)).divide(kit.aPosPoint, 3, 3, 0);
                cbuffer.use().write(new Float32Array(obj.col)).divide(kit.aColPoint, 4, 4, 0);
                gl.drawArrays(gl.POINTS, 0, obj.pos.length / 3);
            } else {
                kit.mesh.use()
                    .matrix4("u_matrix", matrix.value())
                    .float("u_alpha", obj.alpha);
                if (obj.kind === "line") gl.disable(gl.DEPTH_TEST);
                buffer.use().write(new Float32Array(obj.pos)).divide(kit.aPosMesh, 3, 3, 0);
                cbuffer.use().write(new Float32Array(obj.col)).divide(kit.aColMesh, 4, 4, 0);
                gl.drawArrays(obj.kind === "line" ? gl.LINES : gl.TRIANGLES, 0, obj.pos.length / 3);
                if (obj.kind === "line") gl.enable(gl.DEPTH_TEST);
            }
        }

        var frame = function () {
            angle += camera.speed;

            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            var matrix = new global.Matrix4()
                .scale(camera.scale, camera.scale, camera.scale)
                .rotate(camera.rx, 1, 0, 0)
                .rotate(angle, 0, 1, 0);
            objects.sort(function (a, b) { return a.sort - b.sort; }).forEach(function (obj) { drawObject(obj, matrix, obj.kind); });
            requestAnimationFrame(frame);
        };
        frame();

        window.__webglChart = { gl: gl, kit: kit, objects: objects, cfg: cfg };
        return window.__webglChart;
    }

    global.renderWebGLExample = renderWebGLExample;
})(window);
