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
function fetchData(url) {
    return new Promise(function (resolve, reject) {
        var cacheData = sessionStorage.getItem("cache://" + url);
        if (window.needCache && cacheData) {
            resolve(cacheData);
        } else {
            fetch(url, {
                method: "GET"
            }).then(function (res) {
                if (res.status === 200) {
                    return res.text();
                } else {
                    return Promise.reject(res.json());
                }
            }).then(function (res) {

                if (window.needCache) {
                    sessionStorage.setItem("cache://" + url, res);
                }

                resolve(res);
            }).catch(function (err) {
                reject(err);
            });
        }
    });
}

function compilerImport(source, isOnline) {
    var execResult = /import *\{([^}]+)\} *from *(["'])vislite\2;?/.exec(source);
    if (!execResult) {
        return source;
    }

    // 根据开发环境和生产环境区别lib地址
    var libSrc = isOnline ? "https://cdn.jsdelivr.net/npm/vislite@" + window.VISLite_system.version + "/lib/" : "../lib/";

    // var items = execResult[1].trim().split(","), item, index, importCode = "import '" + libSrc + "index.umd.min.js';";
    // for (index = 0; index < items.length; index++) {
    //     item = items[index].trim();

    //     importCode += "var " + item + " = window.VISLite." + item + ";\n"
    // }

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

            // 只处理工程内的公共工具脚本（./tools/ 开头），外链脚本保持原样
            if (!/^\.\/tools\//.test(item.src)) return;

            tasks.push(fetchData(item.src).then(function (code) {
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
function loadExampleSource(examplePath) {
    var baseDir = "./demo/" + examplePath + "/";
    var entryUrl = baseDir + "index.html";

    var loadLegacy = function () {
        return fetchData("./demo/" + examplePath + ".html").then(function (html) {
            return inlineToolScripts(html).then(function (data) {
                return {
                    legacy: true,
                    baseDir: baseDir,
                    html: data,
                    replacements: [],
                    files: [{
                        name: getFileName(examplePath) + ".html",
                        path: "./demo/" + examplePath + ".html",
                        lang: "html",
                        role: "entry",
                        code: data
                    }]
                };
            });
        });
    };

    return fetch(entryUrl).then(function (res) {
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

            return {
                legacy: false,
                baseDir: baseDir,
                html: html,
                files: files,
                replacements: replacements
            };
        });

    }).catch(loadLegacy);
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

    if (asDocument) {
        html = "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n"
            + "<meta charset=\"utf-8\">\n"
            + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
            + "<title>VISLite 示例</title>\n"
            + "</head>\n<body>\n" + html + "\n</body>\n</html>";
    }

    return html;
}

// 生成底部统一内容
function getFooterTemplate(path) {    path = "https://github.com/oi-contrib/VISLite/edit/master/" + path.replace('pages/example', 'examples');
    return '<br /><a class="to-editor-btn" href="' + path + '" target="_blank"><svg fill="currentColor" height="20" width="20" viewBox="0 0 40 40" class="iconEdit_Z9Sw" aria-hidden="true"><g><path d="m34.5 11.7l-3 3.1-6.3-6.3 3.1-3q0.5-0.5 1.2-0.5t1.1 0.5l3.9 3.9q0.5 0.4 0.5 1.1t-0.5 1.2z m-29.5 17.1l18.4-18.5 6.3 6.3-18.4 18.4h-6.3v-6.2z"></path></g></svg>在 GitHub 上编辑此页</a>';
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