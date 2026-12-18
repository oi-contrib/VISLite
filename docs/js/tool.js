//当前正在运动的动画的tick函数堆栈
var $timers = [];
//唯一定时器的定时间隔
var $interval = 13;
//指定了动画时长duration默认值
var $speeds = 400;
//定时器ID
var $timerId = null;

// 动画轮播
function animation(doback, duration, callback) {

    // 如果没有传递时间，使用内置默认值
    if (arguments.length < 2) duration = $speeds;

    var clock = {
        //把tick函数推入堆栈
        "timer": function (tick, duration, callback) {
            if (!tick) {
                throw new Error('Tick is required!');
            }
            var id = new Date().valueOf() + "_" + (Math.random() * 1000).toFixed(0);
            $timers.push({
                "id": id,
                "createTime": new Date(),
                "tick": tick,
                "duration": duration,
                "callback": callback
            });
            clock.start();
            return id;
        },

        //开启唯一的定时器timerId
        "start": function () {
            if (!$timerId) {
                $timerId = setInterval(clock.tick, $interval);
            }
        },

        //被定时器调用，遍历timers堆栈
        "tick": function () {
            var createTime, flag, tick, callback, timer, duration, passTime, needStop,
                timers = $timers;
            $timers = [];
            $timers.length = 0;
            for (flag = 0; flag < timers.length; flag++) {
                //初始化数据
                timer = timers[flag];
                createTime = timer.createTime;
                tick = timer.tick;
                duration = timer.duration;
                callback = timer.callback;
                needStop = false;

                //执行
                passTime = (+new Date() - createTime) / duration;
                if (passTime >= 1) {
                    needStop = true;
                }
                passTime = passTime > 1 ? 1 : passTime;
                tick(passTime);
                if (passTime < 1 && timer.id) {
                    //动画没有结束再添加
                    $timers.push(timer);
                } else if (callback) {
                    callback(passTime);
                }
            }
            if ($timers.length <= 0) {
                clock.stop();
            }
        },

        //停止定时器，重置timerId=null
        "stop": function () {
            if ($timerId) {
                clearInterval($timerId);
                $timerId = null;
            }
        }
    };

    var id = clock.timer(function (deep) {
        //其中deep为0-1，表示改变的程度
        doback(deep);
    }, duration, callback);

    // 返回一个函数
    // 用于在动画结束前结束动画
    return function () {
        var i;
        for (i in $timers) {
            if ($timers[i].id == id) {
                $timers[i].id = undefined;
                return;
            }
        }
    };

}

// 在新页签打开
function openBlankPage(url) {
    var el = document.createElement('a');
    el.setAttribute("target", "_blank");
    el.setAttribute("href", url);
    el.click();
}

// 给表格套一层横向滚动容器，避免窄屏下撑破页面
function wrapTables(root) {
    if (!root || !root.querySelectorAll) return;

    var tables = root.querySelectorAll("table"), i, tableEl, parentEl, wrapEl, scrollEl;
    for (i = 0; i < tables.length; i++) {
        tableEl = tables[i];
        parentEl = tableEl.parentNode;

        if (!parentEl) continue;
        if ((" " + (parentEl.className || "") + " ").indexOf(" table-scroll-inner ") > -1) continue;

        // 外层负责圆角与右侧渐隐，内层负责横向滚动
        wrapEl = document.createElement("div");
        wrapEl.setAttribute("class", "table-scroll");

        scrollEl = document.createElement("div");
        scrollEl.setAttribute("class", "table-scroll-inner");

        parentEl.insertBefore(wrapEl, tableEl);
        wrapEl.appendChild(scrollEl);
        scrollEl.appendChild(tableEl);

        updateTableOverflow(wrapEl);
    }

    // 字体/图片加载完后宽度可能会变，再算一次
    setTimeout(function () {
        refreshTableOverflow(root);
    }, 200);
}

// 表格是否可以横向滚动：能滚时在右侧显示渐隐提示
function updateTableOverflow(wrapEl) {
    if (!wrapEl) return;

    var inner = wrapEl.querySelector(".table-scroll-inner");
    if (!inner) return;

    if (inner.scrollWidth - inner.clientWidth > 2) {
        wrapEl.classList.add("is-scrollable");
    } else {
        wrapEl.classList.remove("is-scrollable");
    }
}

function refreshTableOverflow(root) {
    if (!root || !root.querySelectorAll) return;

    var wraps = root.querySelectorAll(".table-scroll"), i;
    for (i = 0; i < wraps.length; i++) {
        updateTableOverflow(wraps[i]);
    }
}

// 视口变化后重新判断表格是否可横向滚动
window.addEventListener("resize", function () {
    refreshTableOverflow(document.getElementById("content"));
    refreshTableOverflow(document.getElementById("explain-content-id"));
});

// 请求数据
// 缓存键带版本号：示例源码结构大改（例如工具文件改名/拆分）时改这个数字，旧缓存自动失效
var SOURCE_CACHE_VERSION = "v2";

function fetchData(url) {
    var cacheKey = "cache://" + SOURCE_CACHE_VERSION + "/" + url;
    return new Promise(function (resolve, reject) {
        var cacheData = sessionStorage.getItem(cacheKey);
        if (window.needCache && cacheData) {
            resolve(cacheData);
        } else {
            // 示例源码改成"改了就要看到"：带 no-store，避免浏览器把旧 HTML 当成新鲜缓存，
            // 出现「页面引用的公共脚本已不存在」之类的空白示例
            fetch(url, {
                method: "GET",
                cache: "no-store"
            }).then(function (res) {
                if (res.status === 200) {
                    return res.text();
                } else {
                    // 非 200 时先把响应体读完再拒绝：直接 reject(res.json()) 会在响应是 HTML 时
                    // 产生一个没人处理的 JSON 解析异常（控制台里的 Uncaught SyntaxError）
                    return res.text().then(function () {
                        return Promise.reject(new Error("HTTP " + res.status + ": " + url));
                    });
                }
            }).then(function (res) {

                if (window.needCache) {
                    sessionStorage.setItem(cacheKey, res);
                }

                resolve(res);
            }).catch(function (err) {
                reject(err);
            });
        }
    });
}

function compilerImport(source, isOnline) {
    // 根据开发环境和生产环境区别lib地址
    var libSrc = isOnline ? "https://cdn.jsdelivr.net/npm/vislite@" + window.VISLite_system.version + "/lib/" : "../lib/";

    // 子路径模块（vislite/geometry、vislite/camera 等），产物是默认导出的一个对象/类
    //   import { torus } from "vislite/geometry"
    //   import OrbitCamera from "vislite/camera"
    source = source.replace(/import\s*\{([^}]+)\}\s*from\s*(["'])vislite\/([A-Za-z0-9_-]+)\2;?/g, function (match, names, quote, sub) {
        var alias = "__vislite_" + sub.replace(/[^A-Za-z0-9_]/g, "_");
        var code = "import " + alias + " from '" + libSrc + sub + "/index.es.js';\n";
        names.split(",").forEach(function (name) {
            name = name.trim();
            if (name) code += "var " + name + " = " + alias + "." + name + ";\n";
        });
        return code;
    });

    source = source.replace(/import\s+([A-Za-z0-9_$]+)\s*from\s*(["'])vislite\/([A-Za-z0-9_-]+)\2;?/g, function (match, name, quote, sub) {
        return "import " + name + " from '" + libSrc + sub + "/index.es.js';";
    });

    // 主包：把 import { A, B } from "vislite" 拆成逐个子模块
    var execResult = /import *\{([^}]+)\} *from *(["'])vislite\2;?/.exec(source);
    if (!execResult) {
        return source;
    }

    var items = execResult[1].trim().split(","), item, index, importCode = "";
    for (index = 0; index < items.length; index++) {
        item = items[index].trim();

        importCode += "import "+item+" from '" + libSrc + item + "/index.es.js';\n"
    }

    return source.replace(execResult[0], importCode);
}

// 示例源码里通过 <script src="./tools/xxx.js"></script> 引用的公共工具脚本，
// 在“查看源码 / 复制 / 运行”时一并内联，保证复制出去的单文件可以独立运行
function inlineToolScripts(source) {
    var scriptReg = /<script[^>]*\ssrc=["']([^"']+)["'][^>]*>\s*<\/script>/gi;
    var tags = [], match, tasks = [], index, item;

    while ((match = scriptReg.exec(source)) !== null) {
        tags.push({
            tag: match[0],
            src: match[1]
        });
    }

    if (tags.length <= 0) return Promise.resolve(source);

    for (index = 0; index < tags.length; index++) {
        item = tags[index];

        (function (item) {

            // 只处理工程内的公共工具脚本，外链脚本保持原样。
            // 示例可能位于 ./demo/course/ 这类子目录，引用会写成 ../../tools/xxx.js，
            // 先去掉开头的 ./ 与 ../ 再判断，并统一用相对 docs 根的路径读取
            var clean = item.src.replace(/^(?:\.\.?\/)+/, "");
            if (!/^tools\//.test(clean)) return;

            tasks.push(fetchData("./" + clean).then(function (code) {
                return {
                    tag: item.tag,
                    code: "<script>\n" + code.replace(/<\/script>/gi, "<\\/script>") + "\n</script>"
                };
            }).catch(function () {
                return null;
            }));

        })(item);
    }

    return Promise.all(tasks).then(function (results) {
        for (var i = 0; i < results.length; i++) {
            if (results[i]) {
                (function (result) {
                    source = source.replace(result.tag, function () {
                        return result.code;
                    });
                })(results[i]);
            }
        }
        return source;
    });
}

// 收集示例 HTML 中引用的本地 <img>，预取为 dataURL。
// 预览 iframe 以 about:blank + document.write 注入，相对图片路径会按父页面
// （docs/index.html）解析而失效；这里在“运行/复制”打包阶段把图片内联，
// 源码面板展示的仍是原始相对路径，保持代码简洁、复制出去也能直接运行。
// 解析示例中本地图片的实际路径。
// 单文件教程示例（legacy）的资源按 docs 根组织：./images 与 ../../images
// 都规范化为 images/...（与 inlineToolScripts 处理 ../../tools 的约定一致）；
// 多文件示例则相对其入口所在目录解析。
function resolveLocalAsset(src, baseDir, legacy) {
    if (legacy) return normalizePath(src.replace(/^(?:\.\.?\/)+/, ""));
    return normalizePath((baseDir || "") + src);
}

function collectLocalImages(html, baseDir, legacy) {
    var imgReg = /<img[^>]*\ssrc=["']([^"']+)["'][^>]*>/gi;
    var srcs = [], seen = {}, match;

    while ((match = imgReg.exec(html)) !== null) {
        var src = match[1];
        if (!src || /^(https?:)?\/\/|^data:|^blob:/.test(src)) continue;
        var resolved = resolveLocalAsset(src, baseDir, legacy);
        if (!seen[resolved]) {
            seen[resolved] = true;
            srcs.push(resolved);
        }
    }

    if (srcs.length <= 0) return Promise.resolve({});

    return Promise.all(srcs.map(function (resolved) {
        return fetch("./" + resolved, { cache: "no-store" })
            .then(function (res) {
                if (!res.ok) throw new Error("image not found: " + resolved);
                return res.blob();
            })
            .then(function (blob) {
                return new Promise(function (resolve) {
                    var reader = new FileReader();
                    reader.onload = function () { resolve(reader.result); };
                    reader.onerror = function () { resolve(null); };
                    reader.readAsDataURL(blob);
                });
            })
            .then(function (dataUrl) {
                return dataUrl ? [resolved, dataUrl] : null;
            })
            .catch(function () {
                return null;
            });
    })).then(function (pairs) {
        var map = {};
        pairs.forEach(function (pair) {
            if (pair) map[pair[0]] = pair[1];
        });
        return map;
    });
}

// ============================================================
// 示例源码：多文件读取 + 单文件合成
// ============================================================

// 规整相对路径（支持 ./ 与 ../）
function normalizePath(path) {
    var parts = path.split("/"), out = [], i, part;

    for (i = 0; i < parts.length; i++) {
        part = parts[i];
        if (part === "" || part === ".") continue;
        if (part === "..") out.pop();
        else out.push(part);
    }

    return out.join("/");
}

function getFileName(path) {
    return path.split("/").pop();
}

// 读取示例：优先「目录 + 多文件」，找不到再退回旧的单文件 .html
// entryPath 可选：examples.json 里记录的准确入口（相对 docs），传了就不再试探，避免无谓的 404
function loadExampleSource(examplePath, entryPath) {
    var baseDir = "./demo/" + examplePath + "/";
    var entryUrl = entryPath ? "./" + entryPath : baseDir + "index.html";
    var legacyUrl = entryPath ? "./" + entryPath : "./demo/" + examplePath + ".html";

    var loadLegacy = function () {
        return fetchData(legacyUrl).then(function (html) {
            return inlineToolScripts(html).then(function (data) {
                return collectLocalImages(data, baseDir, true).then(function (imageMap) {
                    return {
                        legacy: true,
                        baseDir: baseDir,
                        html: data,
                        imageMap: imageMap,
                        replacements: [],
                        files: [{
                            name: getFileName(examplePath) + ".html",
                            path: legacyUrl,
                            lang: "html",
                            role: "entry",
                            code: data
                        }]
                    };
                });
            });
        });
    };

    // 指定的入口本身就是单文件示例时，直接走旧的处理方式（整页编译 import）
    if (entryPath && !/\/index\.html$/.test(entryPath)) return loadLegacy();

    // 入口 HTML 也带 no-store：否则浏览器会按「启发式缓存」返回旧的示例页，
    // 出现示例引用已删除脚本、页面空白这类问题
    return fetch(entryUrl, { cache: "no-store" }).then(function (res) {
        if (res.status !== 200) throw new Error("example not found");
        return res.text();
    }).then(function (html) {

        var files = [{
            name: "index.html",
            path: entryUrl,
            lang: "html",
            role: "entry",
            code: html
        }];

        var replacements = [], tasks = [], seen = {};

        var addFile = function (tag, rel, isModule) {
            // 外链、data 协议等保持原样
            if (!rel || /^(https?:)?\/\/|^data:/.test(rel)) return;

            var resolved = normalizePath(baseDir + rel);
            if (seen[resolved]) return;
            seen[resolved] = true;

            var file = {
                name: getFileName(resolved),
                path: "./" + resolved,
                dir: resolved.replace(/\/[^/]+$/, ""),
                lang: /\.css$/i.test(resolved) ? "css" : "js",
                role: resolved.indexOf("tools/") === 0 ? "tool" : "module",
                code: ""
            };

            files.push(file);
            replacements.push({ tag: tag, file: file, isModule: !!isModule });

            tasks.push(fetchData(file.path).then(function (code) {
                file.code = code;
            }).catch(function () {
                file.code = "/* 读取失败：" + file.path + " */";
            }));
        };

        var match;

        // 本地样式
        var linkReg = /<link[^>]*href=["']([^"']+)["'][^>]*>/gi;
        while ((match = linkReg.exec(html)) !== null) addFile(match[0], match[1], false);

        // 本地脚本
        var scriptReg = /<script([^>]*)><\/script>/gi;
        while ((match = scriptReg.exec(html)) !== null) {
            if (!/src=/i.test(match[1])) continue;

            var srcMatch = /src=["']([^"']+)["']/i.exec(match[1]);
            if (!srcMatch) continue;

            addFile(match[0], srcMatch[1], /type=["']module["']/i.test(match[1]));
        }

        return Promise.all(tasks).then(function () {

            // 面板顺序：入口 → index.js → index.css → 公共工具
            var weight = function (file) {
                if (file.role === "entry") return 0;
                if (file.name === "index.js") return 1;
                if (file.name === "index.css") return 2;
                return 3;
            };
            files.sort(function (a, b) { return weight(a) - weight(b); });

            return collectLocalImages(html, baseDir, false).then(function (imageMap) {
                return {
                    legacy: false,
                    baseDir: baseDir,
                    html: html,
                    imageMap: imageMap,
                    files: files,
                    replacements: replacements
                };
            });
        });

    }).catch(entryPath ? function (error) { throw error; } : loadLegacy);
}

// 把多文件合成为「一份可以直接运行的 HTML」
// isOnline = true 时 vislite 指向 CDN，复制出去的文件可以脱离文档站运行
function buildExampleBundle(source, isOnline, asDocument) {
    var html = source.html, i, rep, file, code, replacement;

    for (i = 0; i < source.replacements.length; i++) {
        rep = source.replacements[i];
        file = rep.file;
        code = file.code || "";

        if (file.lang === "css") {
            replacement = "<style>\n" + code + "\n</style>";
        } else {
            code = compilerImport(code, isOnline);
            code = code.replace(/<\/script>/gi, "<\\/script>");

            replacement = rep.isModule
                ? "<script type=\"module\">\n" + code + "\n</script>"
                : "<script>\n" + code + "\n</script>";
        }

        html = html.replace(rep.tag, function () { return replacement; });
    }

    // 兼容旧的单文件示例：import 直接写在 HTML 里
    if (source.legacy) html = compilerImport(html, isOnline);

    // 本地 <img> 已在加载阶段预取为 dataURL，这里注入到运行/复制产物中
    if (source.imageMap) {
        html = html.replace(/(<img[^>]*\ssrc=["'])([^"']+)(["'][^>]*>)/gi, function (whole, pre, src, post) {
            if (/^(https?:)?\/\/|^data:|^blob:/.test(src)) return whole;
            var resolved = resolveLocalAsset(src, source.baseDir, source.legacy);
            var dataUrl = source.imageMap[resolved];
            return dataUrl ? pre + dataUrl + post : whole;
        });
    }

    // 无头截图（&bare=1）时浏览器不会跑 requestAnimationFrame，动画会停在首帧，
    // 这里换成 setTimeout 驱动，让动画在虚拟时间里快进到结束帧，截图才是成图
    if (!asDocument && window.__bareShotMode) {
        html = "<script>(function(){window.__bareShotMode=true;var t0=Date.now();window.requestAnimationFrame=function(cb){return setTimeout(function(){cb(Date.now()-t0);},16);};window.cancelAnimationFrame=function(id){clearTimeout(id);};})();<\/script>"
            + html;
    }

    if (asDocument) {
        html = "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n"
            + "<meta charset=\"utf-8\">\n"
            + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
            + "<title>VISLite 示例</title>\n"
            + "</head>\n<body>\n" + html + "\n</body>\n</html>";
    }

    return html;
}

// 正文里的链接统一在新标签页打开
// 覆盖两类：站内路由（以 "#/" 开头，例如 #/course/webgl-globe）和外部链接；
// 页内锚点（#chapter）、按钮、已经声明 target 的元素都保持原样。
function openLinksInNewTab(root) {
    var links = root.getElementsByTagName('a'), i;
    for (i = 0; i < links.length; i++) {
        var href = links[i].getAttribute('href') || '';
        if (!href) continue;

        var isRoute = href.indexOf('#/') === 0;
        var isExternal = /^(https?:)?\/\//.test(href);
        if (!isRoute && !isExternal) continue;

        if (!links[i].getAttribute('target')) {
            links[i].setAttribute('target', '_blank');
            links[i].setAttribute('rel', 'noopener');
        }
    }
}

// 获取样式
function getStyle(el, name) {
    var allStyle = document.defaultView && document.defaultView.getComputedStyle ? document.defaultView.getComputedStyle(el, null) : el.currentStyle;
    return allStyle.getPropertyValue(name);
};

// 使得一个结点可以拖拽
function bindDragMove(el) {
    var isDown = false;

    var lf, tp, left, top;
    el.addEventListener("mousedown", function (event) {
        isDown = true;

        lf = event.clientX;
        tp = event.clientY;

        left = getStyle(el, 'left').replace('px', '');
        top = getStyle(el, 'top').replace('px', '');

    });

    document.body.addEventListener("mousemove", function (event) {
        if (!isDown) return;

        var newLeft = left - - event.clientX - lf;
        var newTop = top - -  event.clientY - tp;

        el.style.left = newLeft + 'px';
        el.style.top = newTop + 'px';
    });

    document.body.addEventListener("mouseup", function () {
        isDown = false;
    });

}

// ============================================================
// 加载态：骨架屏
// 点击菜单的瞬间先放骨架屏，等 fetch 回来再换成真正的内容
// ============================================================

// 骨架屏最短展示时长（毫秒）：命中 sessionStorage 缓存时请求几乎瞬时返回，
// 直接换内容会「闪一下」，这里补足到这个时长再渲染，速度感更自然
var LOADING_MIN_TIME = 180;

// 正文骨架：贴合文档版式（标题、摘要、段落、代码块、二级标题）
function createContentSkeleton() {
    var el = document.createElement("div");
    el.className = "page-skeleton sk-content";
    el.innerHTML =
        '<div class="sk-bar sk-title"></div>' +
        '<div class="sk-bar sk-sub"></div>' +
        '<div class="sk-bar sk-line w-100"></div>' +
        '<div class="sk-bar sk-line w-92"></div>' +
        '<div class="sk-bar sk-line w-84"></div>' +
        '<div class="sk-bar sk-block"></div>' +
        '<div class="sk-bar sk-h2"></div>' +
        '<div class="sk-bar sk-line w-100"></div>' +
        '<div class="sk-bar sk-line w-92"></div>' +
        '<div class="sk-bar sk-line w-70"></div>' +
        '<div class="sk-bar sk-line w-58"></div>';
    return el;
}

// 一级菜单骨架：分组标题 + 深浅不一的条目，看起来像一个正在展开的目录
function createMenuSkeleton() {
    var el = document.createElement("div");
    el.className = "page-skeleton sk-menu";

    // group: 分组标题；indent: 二级条目（缩进）
    var spec = [
        { group: true, w: 34 },
        { w: 58 }, { w: 74 }, { w: 46 }, { w: 66 },
        { group: true, w: 28 },
        { w: 62 }, { w: 80 }, { w: 52 }, { w: 68 }, { w: 44 },
        { group: true, w: 32 },
        { w: 56 }, { w: 72 }, { w: 48 }
    ], i, item, bar;

    for (i = 0; i < spec.length; i++) {
        item = spec[i];
        bar = document.createElement("div");
        bar.style.width = item.w + "%";

        if (item.group) {
            bar.className = "sk-bar sk-group";
        } else {
            bar.className = "sk-bar sk-row";
            if (item.indent) bar.style.marginLeft = "16px";
        }

        el.appendChild(bar);
    }

    return el;
}

// 解释说明弹窗骨架：面板窄，用更小的一套
function createTextSkeleton() {
    var el = document.createElement("div");
    el.className = "page-skeleton sk-text";
    el.innerHTML =
        '<div class="sk-bar sk-title"></div>' +
        '<div class="sk-bar sk-line w-100"></div>' +
        '<div class="sk-bar sk-line w-92"></div>' +
        '<div class="sk-bar sk-line w-70"></div>' +
        '<div class="sk-bar sk-block"></div>' +
        '<div class="sk-bar sk-line w-100"></div>' +
        '<div class="sk-bar sk-line w-84"></div>' +
        '<div class="sk-bar sk-line w-58"></div>';
    return el;
}

function createSkeleton(type) {
    if (type === "menu") return createMenuSkeleton();
    if (type === "text") return createTextSkeleton();
    return createContentSkeleton();
}

// 在容器里放骨架屏，并记录开始时间（用于最短展示时长）
// type: content（正文，默认）/ menu（一级菜单）/ text（弹窗）
function showLoading(el, type) {
    if (!el) return;

    el.innerHTML = "";
    el.appendChild(createSkeleton(type || "content"));
    el.setAttribute("aria-busy", "true");
    el.setAttribute("aria-live", "polite");
    el.__loadingStart = +new Date();
}

// 内容已经渲染进容器，撤掉加载态标记
function clearLoading(el) {
    if (!el) return;

    el.removeAttribute("aria-busy");
    el.__loadingStart = 0;
}

// 把「请求完成」和「骨架屏最短展示」绑在一起：
// 返回的 Promise 在两者都满足后才 resolve，值为请求结果本身。
// 请求慢时不额外等待，请求快时也不会闪一下。
function afterLoading(el, promise) {
    var start = el && el.__loadingStart ? el.__loadingStart : 0;
    var rest = start ? LOADING_MIN_TIME - (+new Date() - start) : 0;

    if (rest <= 0) return promise;

    return Promise.all([
        promise,
        new Promise(function (resolve) {
            setTimeout(resolve, rest);
        })
    ]).then(function (results) {
        return results[0];
    });
}

// 加载失败：就地换成错误提示，别把骨架屏永远留在页面上
// onRetry 可选：传了就在提示下面放一个「重试」按钮
function showLoadError(el, text, onRetry) {
    if (!el) return;

    clearLoading(el);

    var boxEl = document.createElement("div");
    boxEl.className = "page-load-error";

    var textEl = document.createElement("div");
    textEl.className = "page-load-error-text";
    textEl.textContent = text;
    boxEl.appendChild(textEl);

    if (typeof onRetry === "function") {
        var btnEl = document.createElement("button");
        btnEl.setAttribute("type", "button");
        btnEl.className = "page-retry";
        btnEl.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"></path>' +
            '<path d="M21 3v5h-5"></path>' +
            '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"></path>' +
            '<path d="M3 21v-5h5"></path>' +
            '</svg>' +
            '<span class="zh-content">重试</span>' +
            '<span class="en-content">Retry</span>';

        btnEl.addEventListener("click", function () {
            onRetry();
        });

        boxEl.appendChild(btnEl);
    }

    el.innerHTML = "";
    el.appendChild(boxEl);
}