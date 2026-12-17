/* 带法线的几何拼装（业务无关）：球 / 管 / 曲面 / 立方体 / 圆盘
 * 每个函数返回 { pos, nrm, col }：pos、nrm、col 都是逐顶点平铺的 Float 数组，
 * 交给 WGScene.lit(geo) 用真实光照渲染；需要命中检测时用 interleave(pos, col) 转成 stride=6 的数组。
 * 依赖：window.WGColor（配色工具）；形状来自 window.VLGeometry（vislite/geometry），示例里只做
 * 「逐面 / 逐顶点配色 + 平移到场景位置」这部分自己的美术需求。
 */
(function (global) {

    var TAU = global.WGColor.TAU;

    function norm(v) {
        var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
        return [v[0] / l, v[1] / l, v[2] / l];
    }

    // 形状一律来自 vislite/geometry：示例入口把它挂在 window.VLGeometry 上
    function requireGeometry() {
        var g = global.VLGeometry;

        if (!g) {
            throw new Error("[webgl 示例] 缺少 vislite/geometry：请在入口 import geometry from \"vislite/geometry\" 并挂到 window.VLGeometry");
        }

        return g;
    }

    /**
     * vislite/geometry 的几何对象 → 本文件统一的 { pos, nrm, col }
     * geo 是 { position, normal, uv, index }；color 可以是颜色数组，也可以是
     * colorFn(position, normal, uv, vertexIndex) 逐顶点取色。索引会被展开成三角形汤。
     */
    function fromGeometry(geo, color) {
        var out = blank();
        if (!geo || !geo.position) return out;

        var position = geo.position;
        var normal = geo.normal;
        var uv = geo.uv;
        var index = geo.index;
        var total = (index && index.length) ? index.length : position.length / 3;
        var colorFn = typeof color === "function" ? color : null;
        var flat = colorFn ? null : (color || [0.62, 0.72, 0.94]);

        for (var i = 0; i < total; i++) {
            var v = (index && index.length) ? index[i] : i;
            var p = [position[v * 3], position[v * 3 + 1], position[v * 3 + 2]];
            var n = normal && normal.length
                ? [normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]]
                : norm(p);
            var c = colorFn
                ? colorFn(p, n, uv && uv.length ? [uv[v * 2], uv[v * 2 + 1]] : null, v)
                : flat;

            out.pos.push(p[0], p[1], p[2]);
            out.nrm.push(n[0], n[1], n[2]);
            out.col.push(c[0], c[1], c[2]);
        }

        return out;
    }

    function cross(a, b) {
        return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    }

    // 三个顶点 + 各自法线 + 颜色，写成一个三角形
    function tri(out, a, b, c, na, nb, nc, col) {
        out.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        out.nrm.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]);
        for (var i = 0; i < 3; i++) out.col.push(col[0], col[1], col[2]);
    }

    // 四边形（a-b-c-d 逆时针）拆两个三角形
    function quad(out, a, b, c, d, na, nb, nc, nd, col) {
        tri(out, a, b, c, na, nb, nc, col);
        tri(out, a, c, d, na, nc, nd, col);
    }

    // 三个顶点各带自己的颜色，用于渐变过渡
    function triColored(out, ps, ns, cs) {
        for (var i = 0; i < 3; i++) {
            out.pos.push(ps[i][0], ps[i][1], ps[i][2]);
            out.nrm.push(ns[i][0], ns[i][1], ns[i][2]);
            out.col.push(cs[i][0], cs[i][1], cs[i][2]);
        }
    }

    function blank() {
        return { pos: [], nrm: [], col: [] };
    }

    /* ---------------- 球体：经纬网格，法线 = 归一化半径方向 ---------------- */
    function sphere(latN, lonN, radius, colorFn, displace) {
        // 不位移的普通球直接用 vislite/geometry 的 sphere 取顶点与法线（它已经带 uv 和归一化法线），
        // 这里只按网格逐个四边形上色：颜色依然按「面」取值，和以前的观感一致。
        if (!displace) {
            var geo = requireGeometry().sphere(radius, lonN, latN);
            var pos = geo.position, nrm = geo.normal;
            var W = lonN + 1;
            var out = blank();

            var vertex = function (arr, x, y) {
                var k = (y * W + x) * 3;
                return [arr[k], arr[k + 1], arr[k + 2]];
            };

            for (var i = 0; i < latN; i++) {
                // vislite 的球从北极往下排，所以这里纬度递减
                var lat = Math.PI / 2 - Math.PI * i / latN;
                for (var j = 0; j < lonN; j++) {
                    var lon = Math.PI - TAU * j / lonN;
                    var p00 = vertex(pos, j, i), p10 = vertex(pos, (j + 1), i);
                    var p11 = vertex(pos, (j + 1), i + 1), p01 = vertex(pos, j, i + 1);
                    var n00 = vertex(nrm, j, i), n10 = vertex(nrm, (j + 1), i);
                    var n11 = vertex(nrm, (j + 1), i + 1), n01 = vertex(nrm, j, i + 1);
                    var color = colorFn ? colorFn(lat, lon, p00) : [0.32, 0.58, 0.92];
                    quad(out, p00, p10, p11, p01, n00, n10, n11, n01, color);
                }
            }

            return out;
        }

        // 有位移（起伏球壳、地形球）时只能自己算顶点，vislite 的球没有这个参数
        var out2 = blank();
        var point = function (lat, lon) {
            var r = displace ? displace(lat, lon) : radius;
            return [Math.cos(lat) * Math.cos(lon) * r, Math.sin(lat) * r, Math.cos(lat) * Math.sin(lon) * r];
        };
        for (var i2 = 0; i2 < latN; i2++) {
            var lat0 = -Math.PI / 2 + Math.PI * i2 / latN;
            var lat1 = -Math.PI / 2 + Math.PI * (i2 + 1) / latN;
            for (var j2 = 0; j2 < lonN; j2++) {
                var lon0 = TAU * j2 / lonN, lon1 = TAU * (j2 + 1) / lonN;
                var q00 = point(lat0, lon0), q10 = point(lat0, lon1);
                var q11 = point(lat1, lon1), q01 = point(lat1, lon0);
                var m00 = norm(q00), m10 = norm(q10), m11 = norm(q11), m01 = norm(q01);
                var c = colorFn ? colorFn(lat0, lon0, q00) : [0.32, 0.58, 0.92];
                quad(out2, q00, q10, q11, q01, m00, m10, m11, m01, c);
            }
        }
        return out2;
    }

    /* ---------------- 管体：路径 + 半径曲线，截面圆环推进 ---------------- */
    function tube(path, radiusFn, colorFn, sides) {
        var out = blank();
        var SIDES = sides || 14;

        // 沿路径方向取一组稳定的截面基向量
        function basis(dir) {
            var ref = Math.abs(dir[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
            var n1 = norm(cross(dir, ref));
            var n2 = norm(cross(dir, n1));
            return [n1, n2];
        }

        var count = path.length;
        for (var i = 0; i < count - 1; i++) {
            var a = path[i], b = path[i + 1];
            var dir = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
            var bs = basis(dir), n1 = bs[0], n2 = bs[1];
            var t0 = i / (count - 1), t1 = (i + 1) / (count - 1);
            var ra = radiusFn ? radiusFn(t0) : 0.1;
            var rb = radiusFn ? radiusFn(t1) : 0.1;

            var ring = function (p, r, ang) {
                var c = Math.cos(ang), s = Math.sin(ang);
                return {
                    p: [
                        p[0] + n1[0] * c * r + n2[0] * s * r,
                        p[1] + n1[1] * c * r + n2[1] * s * r,
                        p[2] + n1[2] * c * r + n2[2] * s * r
                    ],
                    n: norm([n1[0] * c + n2[0] * s, n1[1] * c + n2[1] * s, n1[2] * c + n2[2] * s])
                };
            };

            for (var s = 0; s < SIDES; s++) {
                var a0 = TAU * s / SIDES, a1 = TAU * (s + 1) / SIDES;
                var va0 = ring(a, ra, a0), va1 = ring(a, ra, a1);
                var vb0 = ring(b, rb, a0), vb1 = ring(b, rb, a1);
                var color = colorFn ? colorFn(t0, (a0 + a1) / 2, va0.n) : [0.86, 0.9, 0.96];
                quad(out, va0.p, va1.p, vb1.p, vb0.p, va0.n, va1.n, vb1.n, vb0.n, color);
            }
        }
        return out;
    }

    /* ---------------- 参数曲面：法线用邻点差分求 ---------------- */
    function surface(n, size, fn, colorFn) {
        var out = blank();
        var last = 2 * size;
        var step = last / n;

        for (var i = 0; i < n; i++) {
            for (var j = 0; j < n; j++) {
                var u0 = i / n, u1 = (i + 1) / n, v0 = j / n, v1 = (j + 1) / n;
                var x0 = (u0 - 0.5) * last, x1 = (u1 - 0.5) * last;
                var z0 = (v0 - 0.5) * last, z1 = (v1 - 0.5) * last;
                var p00 = fn(x0, z0, u0, v0), p10 = fn(x1, z0, u1, v0);
                var p11 = fn(x1, z1, u1, v1), p01 = fn(x0, z1, u0, v1);

                // 中心点的水平方向微分求法线，够平滑也不容易被噪声带偏
                var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
                var cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
                var du = [fn(cx + step, cz, cu, cv)[0] - fn(cx - step, cz, cu, cv)[0],
                    fn(cx + step, cz, cu, cv)[1] - fn(cx - step, cz, cu, cv)[1],
                    fn(cx + step, cz, cu, cv)[2] - fn(cx - step, cz, cu, cv)[2]];
                var dv = [fn(cx, cz + step, cu, cv)[0] - fn(cx, cz - step, cu, cv)[0],
                    fn(cx, cz + step, cu, cv)[1] - fn(cx, cz - step, cu, cv)[1],
                    fn(cx, cz + step, cu, cv)[2] - fn(cx, cz - step, cu, cv)[2]];
                var nn = norm(cross(dv, du));
                if (nn[1] < 0) nn = [-nn[0], -nn[1], -nn[2]];

                var color = colorFn ? colorFn(p00, cu, cv) : [0.46, 0.62, 0.9];
                quad(out, p00, p10, p11, p01, nn, nn, nn, nn, color);
            }
        }
        return out;
    }

    /* ---------------- 参数曲面：fn(u, v) 两张参数网格，法线沿 u/v 微分求 ---------------- */
    function parametric(nu, nv, fn, colorFn) {
        var out = blank();
        var eu = 0.5 / nu, ev = 0.5 / nv;

        for (var i = 0; i < nu; i++) {
            for (var j = 0; j < nv; j++) {
                var u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
                var p00 = fn(u0, v0), p10 = fn(u1, v0), p11 = fn(u1, v1), p01 = fn(u0, v1);

                var du = [fn(u0 + eu, v0)[0] - fn(u0 - eu, v0)[0],
                    fn(u0 + eu, v0)[1] - fn(u0 - eu, v0)[1],
                    fn(u0 + eu, v0)[2] - fn(u0 - eu, v0)[2]];
                var dv = [fn(u0, v0 + ev)[0] - fn(u0, v0 - ev)[0],
                    fn(u0, v0 + ev)[1] - fn(u0, v0 - ev)[1],
                    fn(u0, v0 + ev)[2] - fn(u0, v0 - ev)[2]];
                var nn = norm(cross(dv, du));

                // 用法线跟面法线同向，避免不同函数的 UV 方向差异导致整片翻黑
                var fa = [p10[0] - p00[0], p10[1] - p00[1], p10[2] - p00[2]];
                var fb = [p01[0] - p00[0], p01[1] - p00[1], p01[2] - p00[2]];
                var faceN = cross(fa, fb);
                if (nn[0] * faceN[0] + nn[1] * faceN[1] + nn[2] * faceN[2] < 0) {
                    nn = [-nn[0], -nn[1], -nn[2]];
                }

                var color = colorFn ? colorFn(p00, u0, v0) : [0.5, 0.66, 0.9];
                quad(out, p00, p10, p11, p01, nn, nn, nn, nn, color);
            }
        }
        return out;
    }

    /* ---------------- 网格曲面：外部自己铺好顶点网格，这里只算法线 ---------------- */
    // rows：grid[i][j] = [x, y, z]，行列数一致；colorFn(p, u, v) 返回逐顶点颜色
    function grid(rows, colorFn) {
        var out = blank();
        var ni = rows.length - 1, nj = rows[0].length - 1;

        var at = function (i, j) {
            return rows[Math.max(0, Math.min(ni, i))][Math.max(0, Math.min(nj, j))];
        };
        var normalAt = function (i, j) {
            var a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1);
            var du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
            var dv = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
            return norm(cross(du, dv));
        };
        var colorAt = function (i, j) {
            var p = rows[i][j];
            return colorFn ? colorFn(p, i / ni, j / nj) : [0.9, 0.9, 0.95];
        };

        for (var i = 0; i < ni; i++) {
            for (var j = 0; j < nj; j++) {
                var p00 = at(i, j), p10 = at(i + 1, j), p11 = at(i + 1, j + 1), p01 = at(i, j + 1);
                var n00 = normalAt(i, j), n10 = normalAt(i + 1, j);
                var n11 = normalAt(i + 1, j + 1), n01 = normalAt(i, j + 1);

                // 法线统一朝外：与面法线同向
                var faceN = cross(
                    [p10[0] - p00[0], p10[1] - p00[1], p10[2] - p00[2]],
                    [p01[0] - p00[0], p01[1] - p00[1], p01[2] - p00[2]]
                );
                var flip = (n00[0] * faceN[0] + n00[1] * faceN[1] + n00[2] * faceN[2]) < 0;
                if (flip) {
                    n00 = [-n00[0], -n00[1], -n00[2]];
                    n10 = [-n10[0], -n10[1], -n10[2]];
                    n11 = [-n11[0], -n11[1], -n11[2]];
                    n01 = [-n01[0], -n01[1], -n01[2]];
                }

                var c00 = colorAt(i, j), c10 = colorAt(i + 1, j);
                var c11 = colorAt(i + 1, j + 1), c01 = colorAt(i, j + 1);

                triColored(out, [p00, p10, p11], [n00, n10, n11], [c00, c10, c11]);
                triColored(out, [p00, p11, p01], [n00, n11, n01], [c00, c11, c01]);
            }
        }
        return out;
    }

    /* ---------------- 立方体：形状来自 vislite/geometry，这里只配色与摆放 ---------------- */
    // 顶点与硬边法线全部来自 geometry.box；示例只决定「顶面提亮」和落到 (cx, y0, cz)。
    function box(cx, cz, w, d, h, color, topColor, y0) {
        var b = y0 == null ? 0 : y0;
        var up = topColor || color;
        var geo = requireGeometry().box(w, h, d);
        var out = blank();
        var position = geo.position, normal = geo.normal, index = geo.index;
        var total = index && index.length ? index.length : position.length / 3;

        for (var i = 0; i < total; i++) {
            var v = index && index.length ? index[i] : i;
            var nx = normal[v * 3], ny = normal[v * 3 + 1], nz = normal[v * 3 + 2];
            var c = ny > 0.5 ? up : color;

            out.pos.push(position[v * 3] + cx, position[v * 3 + 1] + b + h / 2, position[v * 3 + 2] + cz);
            out.nrm.push(nx, ny, nz);
            out.col.push(c[0], c[1], c[2]);
        }

        return out;
    }

    /* ---------------- 放样薄板：一串"弦线 + 厚度"截面，loft 成有厚度的板 ---------------- */
    // stations: [{ a: [x,y,z], b: [x,y,z], t: 厚度 }]，a→b 是板的弦线方向
    // 用于机翼、尾翼、叶片、盖板这类不规则薄板（普通 box 只能轴对齐）
    function slab(stations, colorFn, axis) {
        var out = blank();
        // 厚度方向：机翼类薄板朝 y（上下），垂尾类竖直板朝 z（左右）
        var th = axis === "z" ? 2 : 1;
        var off = function (p, h) {
            var q = [p[0], p[1], p[2]];
            q[th] += h;
            return q;
        };
        var corners = function (s) {
            var h = (s.t == null ? 0.02 : s.t) / 2;
            var a = s.a, b = s.b;
            return {
                top: off(a, h), bot: off(a, -h),
                top2: off(b, h), bot2: off(b, -h)
            };
        };
        var up = th === 2 ? [0, 0, 1] : [0, 1, 0];
        var down = [-up[0], -up[1], -up[2]];

        for (var i = 0; i < stations.length - 1; i++) {
            var s0 = stations[i], s1 = stations[i + 1];
            var c0 = corners(s0), c1 = corners(s1);
            var k = i / (stations.length - 1);
            var col = colorFn ? colorFn(k) : [0.9, 0.92, 0.96];

            // 上下两面
            quad(out, c0.top, c0.top2, c1.top2, c1.top, up, up, up, up, col);
            quad(out, c0.bot, c1.bot, c1.bot2, c0.bot2, down, down, down, down, col);

            // 前缘 / 后缘
            var lead = norm(cross([c0.top2[0] - c0.top[0], 0, c0.top2[2] - c0.top[2]], [0, 1, 0]));
            quad(out, c0.top, c1.top, c1.bot, c0.bot, lead, lead, lead, lead, col);
            quad(out, c0.top2, c0.bot2, c1.bot2, c1.top2,
                [-lead[0], -lead[1], -lead[2]], [-lead[0], -lead[1], -lead[2]],
                [-lead[0], -lead[1], -lead[2]], [-lead[0], -lead[1], -lead[2]], col);

            // 首尾封口
            if (i === 0 || i === stations.length - 2) {
                var cap = i === 0 ? s0 : s1;
                var cc = i === 0 ? c0 : c1;
                var capN = norm([cap.b[0] - cap.a[0], 0, cap.b[2] - cap.a[2]]);
                if (i !== 0) capN = [-capN[0], -capN[1], -capN[2]];
                quad(out, cc.top, cc.bot, cc.bot2, cc.top2, capN, capN, capN, capN, col);
            }
        }
        return out;
    }

    /* ---------------- 环扇形块：内半径 → 外半径、有厚度的柱状扇区（3D 环形图用） ---------------- */
    function sector(r0, r1, halfH, a0, a1, topColor, sideColor, seg) {
        var out = blank();
        var N = seg || 12;
        var inner = sideColor || topColor;
        var at = function (a, r, y) { return [Math.cos(a) * r, y, Math.sin(a) * r]; };

        for (var s = 0; s < N; s++) {
            var b0 = a0 + (a1 - a0) * s / N;
            var b1 = a0 + (a1 - a0) * (s + 1) / N;
            var mid = (b0 + b1) / 2;
            var outward = [Math.cos(mid), 0, Math.sin(mid)];
            var inward = [-outward[0], 0, -outward[2]];

            // 顶面 / 底面
            quad(out, at(b0, r0, halfH), at(b0, r1, halfH), at(b1, r1, halfH), at(b1, r0, halfH),
                [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], topColor);
            quad(out, at(b0, r0, -halfH), at(b1, r0, -halfH), at(b1, r1, -halfH), at(b0, r1, -halfH),
                [0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0], inner);

            // 外壁 / 内壁
            quad(out, at(b0, r1, -halfH), at(b1, r1, -halfH), at(b1, r1, halfH), at(b0, r1, halfH),
                outward, outward, outward, outward, inner);
            quad(out, at(b0, r0, halfH), at(b1, r0, halfH), at(b1, r0, -halfH), at(b0, r0, -halfH),
                inward, inward, inward, inward, inner);

            // 起止两个竖向切面（首尾块才需要，但统一画上更省事，法线朝切面外）
            if (s === 0 || s === N - 1) {
                var aa = s === 0 ? b0 : b1;
                var dirA = s === 0 ? -1 : 1;
                var ncut = [-Math.sin(aa) * dirA, 0, Math.cos(aa) * dirA];
                quad(out, at(aa, r0, -halfH), at(aa, r1, -halfH), at(aa, r1, halfH), at(aa, r0, halfH),
                    ncut, ncut, ncut, ncut, inner);
            }
        }
        return out;
    }

    /* ---------------- 水平圆盘（底座 / 光晕） ---------------- */
    function disc(radius, segments, color, y) {
        var out = blank();
        var yy = y == null ? 0 : y;
        var center = [0, yy, 0], n = [0, 1, 0];
        var ring = function (a) { return [Math.cos(a) * radius, yy, Math.sin(a) * radius]; };
        for (var s = 0; s < segments; s++) {
            var a0 = TAU * s / segments, a1 = TAU * (s + 1) / segments;
            tri(out, center, ring(a1), ring(a0), n, n, n, color);
        }
        return out;
    }

    /* ---------------- 拼装：把多块几何并成一块，减少绘制批次 ---------------- */
    function merge(list) {
        var out = blank();
        for (var i = 0; i < list.length; i++) {
            var g = list[i];
            for (var k = 0; k < g.pos.length; k++) out.pos.push(g.pos[k]);
            for (k = 0; k < g.nrm.length; k++) out.nrm.push(g.nrm[k]);
            for (k = 0; k < g.col.length; k++) out.col.push(g.col[k]);
        }
        return out;
    }

    /* ---------------- 平移 / 缩放，便于复用同一份几何 ---------------- */
    function transform(geo, scale, offset) {
        var out = blank();
        var s = scale == null ? 1 : scale;
        var o = offset || [0, 0, 0];
        for (var i = 0; i < geo.pos.length; i += 3) {
            out.pos.push(geo.pos[i] * s + o[0], geo.pos[i + 1] * s + o[1], geo.pos[i + 2] * s + o[2]);
            out.nrm.push(geo.nrm[i], geo.nrm[i + 1], geo.nrm[i + 2]);
        }
        for (i = 0; i < geo.col.length; i++) out.col.push(geo.col[i]);
        return out;
    }

    // stride=6 的 [x,y,z,r,g,b] 数组，给命中检测（WGInteraction）用
    function interleave(pos, col) {
        var data = [];
        for (var i = 0, k = 0; i < pos.length; i += 3, k += 3) {
            data.push(pos[i], pos[i + 1], pos[i + 2], col[k], col[k + 1], col[k + 2]);
        }
        return data;
    }

    global.WGLit = {
        fromGeometry: fromGeometry,
        sphere: sphere,
        tube: tube,
        surface: surface,
        parametric: parametric,
        grid: grid,
        box: box,
        slab: slab,
        sector: sector,
        disc: disc,
        merge: merge,
        transform: transform,
        interleave: interleave
    };
})(window);
