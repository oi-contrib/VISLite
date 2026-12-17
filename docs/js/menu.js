var currenNavName = "";

// 需要无菜单显示的模块
var FullViews = [];

// 英文显示状态
var englishVisible = false;

// 主题：亮 / 暗，默认跟随系统
function getSystemDark() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function applyTheme(theme) {
    var root = document.documentElement;
    var dark = theme === 'dark';
    if (dark) {
        root.setAttribute('data-theme', 'dark');
    } else {
        root.setAttribute('data-theme', 'light');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#1e2430' : '#ffffff');
}

// 切换亮 / 暗主题，并持久化
function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var next = current === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('vislite_theme', next); } catch (e) { }
    applyTheme(next);
}

// 初始化主题：优先本地缓存，其次系统偏好
function initThemeStatus() {
    var saved = null;
    try { saved = localStorage.getItem('vislite_theme'); } catch (e) { }
    applyTheme(saved === 'dark' || saved === 'light' ? saved : (getSystemDark() ? 'dark' : 'light'));
}

// 切换英文显示/隐藏
function toggleEnglish() {
    englishVisible = !englishVisible;

    var langToggleEl = document.getElementById('lang-toggle');
    var bodyEl = document.body;

    if (englishVisible) {
        bodyEl.classList.add('show-en');
        langToggleEl.title = '显示中文';
    } else {
        bodyEl.classList.remove('show-en');
        langToggleEl.title = '显示英文';
    }

    // 保存到localStorage以便下次访问保持状态
    localStorage.setItem('vislite_english', englishVisible);
}

// 初始化英文状态
function initEnglishStatus() {
    var saved = localStorage.getItem('vislite_english');
    if (saved === 'true') {
        englishVisible = true;
        document.body.classList.add('show-en');
        document.getElementById('lang-toggle').innerHTML = '显示中文';
        document.getElementById('lang-toggle').title = '隐藏英文';
    }
}

// 需要无导航显示的模块
var NoFixedViews = ['example'];

// 更新地址栏 hash：菜单级切换写入历史，页内条目与 hash 回放只替换当前记录
// （否则每点一次菜单都会多压一条历史，后退键会「原地打转」）
function setHash(hash, replace) {
    if (window.location.hash === hash) return;

    if (replace && window.history && window.history.replaceState) {
        window.history.replaceState(null, '', hash);
    } else {
        window.location.href = hash;
    }
}

// 导航项点亮：先清除全部高亮再点亮当前项
// （只依赖当前菜单名，不会因为上一次的状态没清干净而出现两个同时高亮）
function setNavActive(_navName) {
    var items = document.querySelectorAll('#nav > span[id^="nav-"], #menu-nav > span[id^="mnav-"]');
    if (!items.length) {
        items = document.querySelectorAll('span[id^="nav-"], span[id^="mnav-"]');
    }
    for (var i = 0; i < items.length; i++) {
        var name = items[i].id.replace(/^m?nav-/, '');
        items[i].setAttribute('active', name === _navName ? 'yes' : 'no');
    }
}

// 渲染「用例」首页：隐藏文档目录树，展示示例库卡片墙
function showExampleHome(token, replaceHash) {
    var docEl = document.getElementById('content');
    var menuEl = document.getElementById('menu');
    var fixedEl = document.getElementById('fixed');

    document.body.setAttribute('example-home', 'yes');
    document.body.setAttribute('menu-status', 'hidden');
    menuVisibility = 'hidden';

    document.getElementById('menu-inner').innerHTML = '';
    menuEl.setAttribute('fullview', 'no');

    fixedEl.style.display = 'none';
    fixedEl.innerHTML = '';

    docEl.style.display = '';
    docEl.scrollTop = 0;

    // 点击瞬间先出现骨架屏，别让人对着空白等首页
    showLoading(docEl, 'content');

    setHash('#/example', replaceHash);

    afterLoading(docEl, fetchData('./pages/example/home.html')).then(function (res) {
        // 期间用户已切到别的菜单，丢弃这次结果，避免旧内容覆盖新页面
        if (token && token !== navToken) return;

        clearLoading(docEl);
        docEl.innerHTML = res;
        if (typeof window.renderExampleGallery === 'function') {
            window.renderExampleGallery(docEl);
        }
    }).catch(function (err) {
        if (token && token !== navToken) return;
        console.error('用例首页读取失败', err);
        showLoadError(docEl, '用例首页加载失败，请刷新重试。', function () {
            showExampleHome(navToken, true);
        });
    });
}


// 控制菜单显示隐藏
var menuVisibility = "hidden";
function toggleMenu() {
    menuVisibility = menuVisibility == 'hidden' ? 'visible' : 'hidden';
    document.body.setAttribute('menu-status', menuVisibility);
}

// 收起菜单（移动端点击遮罩时使用）
function hideMenu() {
    if (menuVisibility == 'visible') {
        menuVisibility = 'hidden';
        document.body.setAttribute('menu-status', 'hidden');
    }
}

var clickHidden = true;

// 标记当前打开的页内条目，并把它滚到菜单可视区内
// （刷新后按 hash 回放时也走这里，保证「我当前在哪」一眼可见）
var markMenuCurrent = function (spanEl) {
    var menuEl = document.getElementById('menu-inner');
    if (!menuEl) return;

    var all = menuEl.querySelectorAll('span[tag]'), i;
    for (i = 0; i < all.length; i++) all[i].removeAttribute('is-current');

    if (!spanEl) return;

    spanEl.setAttribute('is-current', 'yes');

    // 展开所有祖先分组，否则当前项可能还折叠着
    var parent = spanEl.parentElement;
    while (parent && parent !== menuEl) {
        if (parent.getAttribute && parent.getAttribute('is-open') !== null) {
            parent.setAttribute('is-open', 'yes');
        }
        parent = parent.parentElement;
    }

    // 滚动到可视区中部；抽屉收起（宽度为 0）时不滚，避免影响移动端
    var scrollMenu = function () {
        var box = document.getElementById('menu');
        if (!box || !box.clientWidth || !box.clientHeight) return;
        var menuRect = box.getBoundingClientRect();
        var itemRect = spanEl.getBoundingClientRect();
        var delta = (itemRect.top - menuRect.top) - (box.clientHeight - itemRect.height) / 2;
        if (Math.abs(delta) < 2) return;
        box.scrollTop += delta;
    };

    // 目录刚写入 DOM，字号/图标还没撑开高度，布局稳定后再校一次
    scrollMenu();
    setTimeout(scrollMenu, 60);
};

// 页签切换
var navName = false;

// 切换令牌：每次切换菜单自增，异步回调只在令牌未过期时写入页面
// （避免「先用例再教程」时，先发出的请求回来后覆盖后一次点击的结果）
var navToken = 0;

function changeNav(_navName, isInit, fromHash) {
    var myToken = ++navToken;

    currenNavName = _navName;

    var menuEl = document.getElementById('menu');
    var docEl = document.getElementById('content');
    var fixedEl = document.getElementById("fixed");

    clickHidden = false;

    // 初次加载与 hash 回放沿用已有地址，不额外压历史记录
    var replaceHash = fromHash || isInit;

    // 离开「用例首页」时恢复文档目录树布局
    document.body.removeAttribute('example-home');

    if (isInit) {
        window.__router[0] = _navName;
    } else {
        window.__router = [_navName];
    }

    navName = _navName;
    setNavActive(_navName);

    // 「用例」统一走独立示例库：首页是卡片墙，单个示例直接进运行页
    if (_navName === 'example') {
        if (!window.__router[1]) {
            showExampleHome(myToken, replaceHash);
            return;
        }

        // 旧的 /example/<tag> 详情视图已下线，老链接与书签直接转到运行页
        window.location.replace("./run.html?tag=" + encodeURIComponent(window.__router[1]));
        return;
    }

    // 点击瞬间就进入加载态：目录和正文各用一套骨架屏，不等 index.html 回来
    var menuInnerEl = document.getElementById('menu-inner');
    showLoading(menuInnerEl, "menu");

    if (FullViews.indexOf(_navName) > -1) {
        docEl.style.display = "none";
        docEl.innerHTML = "";
        fixedEl.style.display = "none";
        fixedEl.innerHTML = "";
    } else {
        docEl.style.display = "";
        fixedEl.innerHTML = "";
        showLoading(docEl, "content");
        docEl.scrollTop = 0;

        // 移动端：点了一级导航立即收起抽屉，不用等目录加载完
        if (!isInit && menuVisibility === 'visible' && document.documentElement.clientWidth <= 860) {
            toggleMenu();
        }
    }

    afterLoading(menuInnerEl, fetchData("./pages/" + navName + "/index.html")).then(function (res) {
        if (myToken !== navToken) return;

        clearLoading(menuInnerEl);

        setHash("#/" + _navName, replaceHash);

        // 更新内容（目录写入抽屉内层容器，保留顶部一级导航）
        document.getElementById('menu-inner').innerHTML = res;

        if (FullViews.indexOf(_navName) > -1) {
            menuEl.setAttribute('fullview', 'yes');

            docEl.style.display = "none";
            docEl.innerHTML = "";

            fixedEl.style.display = "none";
            fixedEl.innerHTML = "";

            if (!isInit && document.documentElement.clientWidth <= 860) {
                toggleMenu();
            }

            if (typeof $$initBigview === "function") $$initBigview();
        } else {
            menuEl.setAttribute('fullview', 'no');
            docEl.style.display = "";
            fixedEl.style.display = "";

            var spans = menuEl.getElementsByTagName('span'), i;

            var autoClickBtn;
            for (i = 0; i < spans.length; i++) {
                (function (i) {

                    // 如果有孩子，只需要控制菜单打开关闭即可
                    if (spans[i].parentElement.getElementsByTagName('li').length > 0) {

                        if (!spans[i].parentElement.getAttribute('is-open'))
                            spans[i].parentElement.setAttribute('is-open', 'no');

                        spans[i].addEventListener('click', function () {
                            spans[i].parentElement.setAttribute('is-open', spans[i].parentElement.getAttribute('is-open') == 'no' ? 'yes' : 'no');
                        });
                    }

                    // 否则就要控制打开关闭页面了
                    else {

                        if (spans[i].getAttribute('tag')) {
                            spans[i].addEventListener('click', function () {

                                var isOpenEl = spans[i];
                                while (isOpenEl) {
                                    if (isOpenEl.getAttribute('is-open')) {
                                        isOpenEl.setAttribute('is-open', 'yes');
                                    }
                                    isOpenEl = isOpenEl.parentElement;
                                }

                                // 打开页面
                                var tag = spans[i].getAttribute('tag');
                                window.__router[1] = tag;

                                // 记录当前切换令牌，菜单已经切走时丢弃这次加载结果
                                var itemToken = navToken;

                                // 点击瞬间先给反馈：选中态、滚动位置、正文骨架屏都不等请求
                                markMenuCurrent(spans[i]);

                                if (clickHidden) {
                                    menuVisibility = "hidden";
                                    document.body.setAttribute('menu-status', menuVisibility);
                                } else {
                                    clickHidden = true;
                                }

                                docEl.scrollTop = 0;
                                fixedEl.innerHTML = "";
                                showLoading(docEl, "content");

                                afterLoading(docEl, fetchData("./pages/" + window.__router[0] + "/" + window.__router[1] + ".html")).then(function (res) {
                                    if (itemToken !== navToken) return;

                                    clearLoading(docEl);

                                    // 页内条目切换只替换当前历史记录，避免历史里堆满子页
                                    setHash("#/" + window.__router[0] + "/" + window.__router[1], true);

                                    docEl.innerHTML = res;
                                    openLinksInNewTab(docEl);
                                    wrapTables(docEl);
                                    pageby.shader(docEl);

                                    docEl.scrollTop = 0;

                                    // 弹框
                                    var buttons = document.getElementsByTagName('button'), index;
                                    for (index = 0; index < buttons.length; index++) {
                                        (function (index) {
                                            var pageName = buttons[index].getAttribute('tag');
                                            var pageType = buttons[index].getAttribute('type');
                                            if (pageName) {

                                                buttons[index].addEventListener('click', function () {

                                                    // 解释说明
                                                    if (pageType == "explain") {
                                                        var explainRootEl = document.getElementById('explain-root');
                                                        var explainEl = document.getElementById('explain-content-id');
                                                        var explainToken = navToken;

                                                        // 先把弹窗打开并放上骨架屏，别让人对着没反应的按钮
                                                        explainRootEl.style.display = "block";
                                                        showLoading(explainEl, "text");
                                                        explainEl.scrollTop = 0;

                                                        var isExplainValid = function () {
                                                            // 加载期间已经切到别的菜单，直接收起弹窗
                                                            if (explainToken !== navToken) {
                                                                explainRootEl.style.display = "none";
                                                                explainEl.innerHTML = "";
                                                                return false;
                                                            }
                                                            return true;
                                                        };

                                                        afterLoading(explainEl, fetchData("./explains/" + pageName + ".html")).then(function (data) {
                                                            if (!isExplainValid()) return;

                                                            clearLoading(explainEl);
                                                            explainEl.innerHTML = data;

                                                            wrapTables(explainEl);
                                                            pageby.shader(explainEl);

                                                            explainEl.scrollTop = 0;
                                                        }).catch(function (err) {
                                                            if (!isExplainValid()) return;

                                                            console.error('解释说明读取失败', err);
                                                            showLoadError(explainEl, '加载失败，请重试。', function () {
                                                                // 重新触发这个按钮，弹窗会先回到骨架屏再加载
                                                                if (document.contains(buttons[index])) buttons[index].click();
                                                            });
                                                        });
                                                    }

                                                });
                                            }

                                        })(index);
                                    }

                                    // 例子
                                    var exampleEls = document.getElementsByTagName('example'), index;
                                    for (index = exampleEls.length - 1; index >= 0; index--) {
                                        (function (index) {
                                            var exampleEl = document.createElement("div");
                                            exampleEl.setAttribute("class", "example-view");

                                            var exampleRunHeight = exampleEls[index].getAttribute("height");
                                            var examplePath = exampleEls[index].getAttribute("tag");
                                            // 可选：直接指定入口文件，避免先探测目录导致的 404
                                            var exampleEntry = exampleEls[index].getAttribute("entry");

                                            exampleEls[index].replaceWith(exampleEl);

                                            loadExampleSource(examplePath, exampleEntry).then(function (source) {

                                                // 运行用单文件：开发环境引用本地 lib，线上引用 CDN
                                                // 复制用单文件：固定引用 CDN，脱离文档站也能独立运行
                                                var runBundle = buildExampleBundle(source, window.needCache, false);
                                                var copyBundle = buildExampleBundle(source, true, true);

                                                // 运行区域
                                                var exampleViewEl = document.createElement("iframe");
                                                exampleEl.appendChild(exampleViewEl);

                                                exampleViewEl.style.height = exampleRunHeight;

                                                var exampleFilesEl, exampleCopyEl, exampleRunEl;

                                                // 打开/关闭 按钮
                                                var exampleToggleEl = document.createElement("div");
                                                exampleEl.appendChild(exampleToggleEl);

                                                exampleToggleEl.setAttribute("class", "toggle-btn");

                                                var exampleIsOpen = false;
                                                exampleToggleEl.innerText = "查看源码";
                                                exampleToggleEl.addEventListener("click", function () {
                                                    if (exampleIsOpen) {
                                                        exampleToggleEl.innerText = "查看源码";

                                                        exampleFilesEl.style.display = 'none';
                                                        exampleCopyEl.style.display = 'none';
                                                        exampleRunEl.style.display = 'none';

                                                    } else {
                                                        exampleToggleEl.innerText = "隐藏源码";

                                                        exampleFilesEl.style.display = 'flex';
                                                        exampleCopyEl.style.display = 'block';
                                                        exampleRunEl.style.display = 'block';

                                                    }
                                                    exampleIsOpen = !exampleIsOpen;
                                                });

                                                // 源码面板：左侧文件目录 + 右侧代码
                                                exampleFilesEl = document.createElement("div");
                                                exampleFilesEl.setAttribute("class", "example-files");
                                                exampleEl.appendChild(exampleFilesEl);

                                                var fileListEl = document.createElement("div");
                                                fileListEl.setAttribute("class", "example-file-list");
                                                exampleFilesEl.appendChild(fileListEl);

                                                var codeWrapEl = document.createElement("div");
                                                codeWrapEl.setAttribute("class", "example-code");
                                                exampleFilesEl.appendChild(codeWrapEl);

                                                var codeHeadEl = document.createElement("div");
                                                codeHeadEl.setAttribute("class", "example-code-head");
                                                codeWrapEl.appendChild(codeHeadEl);

                                                var codeNameEl = document.createElement("span");
                                                codeNameEl.setAttribute("class", "example-code-name");
                                                codeHeadEl.appendChild(codeNameEl);

                                                var codeHintEl = document.createElement("span");
                                                codeHintEl.setAttribute("class", "example-code-hint");
                                                codeHeadEl.appendChild(codeHintEl);

                                                var codeScrollEl = document.createElement("div");
                                                codeScrollEl.setAttribute("class", "example-code-scroll");
                                                codeWrapEl.appendChild(codeScrollEl);

                                                var gutterEl = document.createElement("div");
                                                gutterEl.setAttribute("class", "example-code-gutter");
                                                codeScrollEl.appendChild(gutterEl);

                                                var codeBodyEl = document.createElement("div");
                                                codeBodyEl.setAttribute("class", "example-code-holder");
                                                codeScrollEl.appendChild(codeBodyEl);

                                                var fileItemEls = [];

                                                var langName = function (lang) {
                                                    return { html: "HTML", css: "CSS" }[lang] || "JavaScript";
                                                };

                                                var showFile = function (fileIndex) {
                                                    var file = source.files[fileIndex], i, numbers = [];

                                                    for (i = 0; i < fileItemEls.length; i++) {
                                                        fileItemEls[i].className = i === fileIndex ? "example-file-item active" : "example-file-item";
                                                    }

                                                    var lines = file.code.split("\n").length;

                                                    codeNameEl.innerText = file.name;
                                                    codeHintEl.innerText = langName(file.lang) + " · " + lines + " 行" +
                                                        (file.role === "tool" ? " · 公共工具（" + file.dir + "）" : "");

                                                    for (i = 1; i <= lines; i++) numbers.push(i);
                                                    gutterEl.innerText = numbers.join("\n");

                                                    // 用文档站已有的着色器上色
                                                    codeBodyEl.innerHTML = "";

                                                    var preEl = document.createElement("pre");
                                                    preEl.setAttribute("tag", file.lang === "css" ? "css" : (file.lang === "html" ? "html" : "javascript"));
                                                    preEl.textContent = file.code;
                                                    codeBodyEl.appendChild(preEl);

                                                    if (window.pageby && typeof pageby.shader === "function") {
                                                        pageby.shader(codeBodyEl);
                                                    }

                                                    // 着色结果自带一个复制按钮，这里去掉（外层已有“复制”）
                                                    var coloredEl = codeBodyEl.querySelector(".pageby-pre");
                                                    if (coloredEl) {
                                                        var shaderCopyEl = coloredEl.querySelector(".copy-icon");
                                                        if (shaderCopyEl && shaderCopyEl.parentNode) {
                                                            shaderCopyEl.parentNode.removeChild(shaderCopyEl);
                                                        }

                                                        coloredEl.style.padding = "12px 16px";
                                                        coloredEl.style.fontSize = "12.5px";
                                                        coloredEl.style.lineHeight = "20px";
                                                        coloredEl.style.fontFamily = "var(--font-mono)";
                                                        coloredEl.style.overflow = "visible";
                                                        coloredEl.style.background = "transparent";
                                                    }

                                                    codeScrollEl.scrollTop = 0;
                                                    codeScrollEl.scrollLeft = 0;
                                                };

                                                source.files.forEach(function (file, fileIndex) {
                                                    var itemEl = document.createElement("div");
                                                    itemEl.setAttribute("class", "example-file-item");

                                                    var nameEl = document.createElement("span");
                                                    nameEl.setAttribute("class", "example-file-name");
                                                    nameEl.innerText = file.name;
                                                    itemEl.appendChild(nameEl);

                                                    var badgeEl = document.createElement("span");
                                                    badgeEl.setAttribute("class", "example-file-badge");
                                                    badgeEl.innerText = file.role === "tool" ? "公共" : langName(file.lang);
                                                    itemEl.appendChild(badgeEl);

                                                    itemEl.addEventListener("click", function () {
                                                        showFile(fileIndex);
                                                    });

                                                    fileListEl.appendChild(itemEl);
                                                    fileItemEls.push(itemEl);
                                                });

                                                // 只有一个文件时，左侧目录没有意义，隐藏它把宽度让给代码
                                                if (source.files.length === 1) {
                                                    exampleFilesEl.className = "example-files single";
                                                    fileListEl.style.display = "none";
                                                }

                                                // 默认打开 index.js
                                                var defaultIndex = 0;
                                                for (var fi = 0; fi < source.files.length; fi++) {
                                                    if (source.files[fi].name === "index.js") defaultIndex = fi;
                                                }
                                                showFile(defaultIndex);

                                                // 复制按钮：整份示例复制为可独立运行的单文件 HTML
                                                exampleCopyEl = document.createElement("button");
                                                exampleEl.appendChild(exampleCopyEl);

                                                exampleCopyEl.setAttribute('class', 'copy-btn');
                                                exampleCopyEl.innerText = "复制";
                                                exampleCopyEl.title = "复制整份示例：合成一个可直接打开的 HTML，vislite 走 CDN";

                                                exampleCopyEl.style.top = exampleRunHeight;

                                                exampleCopyEl.addEventListener("click", function () {
                                                    var textareaEl = document.createElement('textarea');
                                                    textareaEl.value = copyBundle;

                                                    document.body.appendChild(textareaEl);
                                                    textareaEl.select();

                                                    let prompt = function (isOk) {
                                                        exampleCopyEl.innerText = isOk ? "复制成功" : "复制失败";
                                                        setTimeout(function () {
                                                            exampleCopyEl.innerText = "复制";
                                                        }, 700);
                                                    }

                                                    try {
                                                        var result = window.document.execCommand("copy", false, null);

                                                        if (result) {
                                                            prompt(true);
                                                        } else {
                                                            prompt(false);
                                                        }
                                                    } catch (e) {
                                                        prompt(false);
                                                        console.error(e);
                                                    }

                                                    document.body.removeChild(textareaEl);
                                                });

                                                // 运行按钮
                                                exampleRunEl = document.createElement("button");
                                                exampleEl.appendChild(exampleRunEl);

                                                exampleRunEl.setAttribute('class', 'run-btn');
                                                exampleRunEl.innerText = "运行";

                                                exampleRunEl.style.top = exampleRunHeight;

                                                exampleRunEl.addEventListener("click", function () {
                                                    var iframeDocument = exampleViewEl.contentWindow.document;
                                                    iframeDocument.open();
                                                    iframeDocument.write(runBundle);
                                                    iframeDocument.close();
                                                });

                                                exampleRunEl.click();

                                            });

                                        })(index);
                                    }

                                    if (NoFixedViews.indexOf(_navName) > -1) {
                                        fixedEl.style.display = "none"
                                        fixedEl.innerHTML = "";

                                        docEl.setAttribute('fullview', 'yes');
                                    } else {
                                        fixedEl.style.display = ""
                                        fixedEl.innerHTML = "<h1><span class='zh-menu'>导航</span><span class='en-menu'>Navigation</span></h1>";

                                        docEl.setAttribute('fullview', 'no');

                                        // 分析fixed
                                        var els = docEl.children;
                                        for (index = 0; index < els.length; index++) {
                                            (function (index) {

                                                if (["H2", "H3", "H4", "H5"].indexOf(els[index].nodeName) > -1) {

                                                    var fixedItemEl = document.createElement(els[index].nodeName);
                                                    fixedEl.appendChild(fixedItemEl);
                                                    fixedItemEl.innerHTML = els[index].innerHTML;
                                                    fixedItemEl.addEventListener('click', function () {

                                                        var offsetTop = els[index].offsetTop;
                                                        var currentScrollTop = docEl.scrollTop || 0;

                                                        animation(function (deep) {
                                                            docEl.scrollTop = (offsetTop - currentScrollTop) * deep + currentScrollTop;
                                                        }, 500, function () {
                                                            docEl.scrollTop = offsetTop;
                                                        });

                                                    });

                                                }
                                            })(index);
                                        }
                                    }
                                }).catch(function (err) {
                                    if (itemToken !== navToken) return;

                                    console.error('页面读取失败', err);
                                    showLoadError(docEl, '页面加载失败，请刷新重试。', function () {
                                        // 重新走一遍这个菜单项自己的点击流程（骨架屏也会一起重来）
                                        if (document.contains(spans[i])) spans[i].click();
                                    });
                                });

                            });

                            // 如果是第一个或者路由记录的
                            if (!autoClickBtn || window.__router[1] == spans[i].getAttribute('tag')) {
                                autoClickBtn = spans[i];
                            }
                        }
                    }

                })(i);
            }

            // 初始化主动点击
            if (autoClickBtn) autoClickBtn.click();
        }
    }).catch(function (err) {
        if (myToken !== navToken) return;

        console.error('页面读取失败', err);
        clearLoading(menuInnerEl);
        showLoadError(docEl, '页面加载失败，请刷新重试。', function () {
            changeNav(_navName);
        });
    });

}

// 地址栏 hash 变化时同步渲染（前进 / 后退、手改地址、外部链接跳转）
// changeNav 内部写 hash 时 __router 已经更新，这里会直接跳过，不会重复渲染
window.addEventListener('hashchange', function () {
    var temp = window.location.hash.replace('#/', '').split('?');
    var routerArray = temp[0].split('/');

    var navItem = routerArray[0] || 'begin';
    var subItem = routerArray[1] || '';
    for (var j = 2; j < routerArray.length; j++) {
        subItem += '/' + routerArray[j];
    }

    if (window.__router && navItem === window.__router[0] && subItem === window.__router[1]) return;

    window.__router = [navItem, subItem];
    changeNav(navItem, true, true);
});
