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

// 页签切换
var navName = false;
function changeNav(_navName, isInit) {
    currenNavName = _navName;

    var menuEl = document.getElementById('menu');
    var docEl = document.getElementById('content');
    var fixedEl = document.getElementById("fixed");

    clickHidden = false;

    if (isInit) {
        window.__router[0] = _navName;
    } else {
        window.__router = [_navName];
    }

    if (navName) {
        document.getElementById('nav-' + navName).setAttribute('active', 'no');
        var oldMobileEl = document.getElementById('mnav-' + navName);
        if (oldMobileEl) oldMobileEl.setAttribute('active', 'no');
    }
    navName = _navName;
    document.getElementById('nav-' + navName).setAttribute('active', 'yes');
    var mobileEl = document.getElementById('mnav-' + navName);
    if (mobileEl) mobileEl.setAttribute('active', 'yes');

    fetchData("./pages/" + navName + "/index.html").then(function (res) {
        window.location.href = "#/" + _navName;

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

                                fetchData("./pages/" + window.__router[0] + "/" + window.__router[1] + ".html").then(function (res) {
                                    window.location.href = "#/" + window.__router[0] + "/" + window.__router[1];

                                    if (clickHidden) {
                                        menuVisibility = "hidden";
                                        document.body.setAttribute('menu-status', menuVisibility);
                                    } else {
                                        clickHidden = true;
                                    }

                                    docEl.innerHTML = res + getFooterTemplate("docs/pages/" + window.__router[0] + "/" + window.__router[1] + ".html");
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
                                                        var explainEl = document.getElementById('explain-content-id');
                                                        fetchData("./explains/" + pageName + ".html").then(function (data) {
                                                            document.getElementById('explain-root').style.display = "block";
                                                            explainEl.innerHTML = data;

                                                            wrapTables(explainEl);
                                                            pageby.shader(explainEl);

                                                            explainEl.scrollTop = 0;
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

                                            exampleEls[index].replaceWith(exampleEl);

                                            fetchData("./demo/" + examplePath + ".html").then(function (data) {

                                                // 运行区域
                                                var exampleViewEl = document.createElement("iframe");
                                                exampleEl.appendChild(exampleViewEl);

                                                exampleViewEl.style.height = exampleRunHeight;

                                                var exampleCodeEl, exampleCopyEl, exampleRunEl;

                                                // 打开/关闭 按钮
                                                var exampleToggleEl = document.createElement("div");
                                                exampleEl.appendChild(exampleToggleEl);

                                                exampleToggleEl.setAttribute("class", "toggle-btn");

                                                var exampleIsOpen = false;
                                                exampleToggleEl.innerText = "查看源码";
                                                exampleToggleEl.addEventListener("click", function () {
                                                    if (exampleIsOpen) {
                                                        exampleToggleEl.innerText = "查看源码";

                                                        exampleCodeEl.style.display = 'none';
                                                        exampleCopyEl.style.display = 'none';
                                                        exampleRunEl.style.display = 'none';

                                                    } else {
                                                        exampleToggleEl.innerText = "隐藏源码";

                                                        exampleCodeEl.style.display = 'block';
                                                        exampleCopyEl.style.display = 'block';
                                                        exampleRunEl.style.display = 'block';

                                                    }
                                                    exampleIsOpen = !exampleIsOpen;
                                                });

                                                // 代码区域
                                                exampleCodeEl = document.createElement("textarea");
                                                exampleEl.appendChild(exampleCodeEl);

                                                exampleCodeEl.setAttribute("spellcheck", false);
                                                exampleCodeEl.style.resize = "none";
                                                exampleCodeEl.value = data;

                                                // 复制按钮
                                                exampleCopyEl = document.createElement("button");
                                                exampleEl.appendChild(exampleCopyEl);

                                                exampleCopyEl.setAttribute('class', 'copy-btn');
                                                exampleCopyEl.innerText = "复制";

                                                exampleCopyEl.style.top = exampleRunHeight;

                                                exampleCopyEl.addEventListener("click", function () {
                                                    var textareaEl = document.createElement('textarea');
                                                    textareaEl.innerHTML = exampleCodeEl.value;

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
                                                    iframeDocument.write(compilerImport(exampleCodeEl.value, window.needCache));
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
    });

}