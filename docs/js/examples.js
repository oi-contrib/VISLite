(function () {
    "use strict";

    var STORAGE_KEY = "vislite_example_filter";
    var DATA_CACHE = null;

    var GROUPS = [
        { key: "all", zh: "全部", en: "All" },
        { key: "canvas", zh: "Canvas", en: "Canvas" },
        { key: "svg", zh: "SVG", en: "SVG" },
        { key: "webgl", zh: "WebGL", en: "WebGL" }
    ];

    var TYPES = [
        { key: "all", zh: "全部", en: "All" },
        { key: "bar", zh: "柱状 / 条形", en: "Bars" },
        { key: "line", zh: "折线 / 面积", en: "Lines" },
        { key: "pie", zh: "饼图 / 层级", en: "Pie & Hierarchy" },
        { key: "scatter", zh: "散点 / 地图", en: "Scatter & Map" },
        { key: "distribution", zh: "分布 / 热力", en: "Distribution" },
        { key: "dashboard", zh: "雷达 / 仪表", en: "Dashboards" },
        { key: "flow", zh: "关系 / 流程", en: "Flows" },
        { key: "three", zh: "三维 / 曲面", en: "3D" },
        { key: "other", zh: "其他", en: "Other" }
    ];

    var state = { group: "all", type: "all" };

    function label(zh, en) {
        return '<span class="zh-content">' + zh + '</span><span class="en-content">' + en + '</span>';
    }

    function groupLabel(key) {
        for (var i = 0; i < GROUPS.length; i++) {
            if (GROUPS[i].key === key) return GROUPS[i];
        }
        return GROUPS[0];
    }

    function typeLabel(key) {
        for (var i = 0; i < TYPES.length; i++) {
            if (TYPES[i].key === key) return TYPES[i];
        }
        return TYPES[0];
    }

    function readState() {
        try {
            var saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
            if (saved && typeof saved === "object") {
                if (GROUPS.some(function (item) { return item.key === saved.group; })) state.group = saved.group;
                if (TYPES.some(function (item) { return item.key === saved.type; })) state.type = saved.type;
            }
        } catch (e) { }
    }

    function saveState() {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) { }
    }

    function matchesGroup(item) {
        return state.group === "all" || item.group === state.group;
    }

    function matchesType(item) {
        return state.type === "all" || item.type === state.type;
    }

    function filtered(data) {
        return data.filter(function (item) {
            return matchesGroup(item) && matchesType(item);
        });
    }

    function countGroup(data, key) {
        return data.filter(function (item) {
            return (key === "all" || item.group === key) && matchesType(item);
        }).length;
    }

    function countType(data, key) {
        return data.filter(function (item) {
            return (key === "all" || item.type === key) && matchesGroup(item);
        }).length;
    }

    function makeFilterButton(kind, item, count) {
        var pressed = state[kind] === item.key;
        return '<button type="button" class="ex-filter-btn' + (pressed ? " active" : "") +
            '" data-kind="' + kind + '" data-key="' + item.key + '" aria-pressed="' + (pressed ? "true" : "false") + '">' +
            '<span class="ex-filter-name">' + label(item.zh, item.en) + '</span>' +
            '<em class="ex-filter-count">' + count + '</em>' +
            '</button>';
    }

    function renderFilters(root, data) {
        var groupEl = root.querySelector("#ex-group-filters");
        var typeEl = root.querySelector("#ex-type-filters");
        if (!groupEl || !typeEl) return;

        var html = '<h3 class="ex-filter-title">' + label("按渲染方式", "Renderer") + '</h3>';
        for (var i = 0; i < GROUPS.length; i++) {
            html += makeFilterButton("group", GROUPS[i], countGroup(data, GROUPS[i].key));
        }
        groupEl.innerHTML = html;

        html = '<h3 class="ex-filter-title">' + label("按图表类型", "Chart type") + '</h3>';
        for (var j = 0; j < TYPES.length; j++) {
            html += makeFilterButton("type", TYPES[j], countType(data, TYPES[j].key));
        }
        typeEl.innerHTML = html;

        var buttons = root.querySelectorAll(".ex-filter-btn");
        for (var k = 0; k < buttons.length; k++) {
            (function (button) {
                button.addEventListener("click", function () {
                    state[button.getAttribute("data-kind")] = button.getAttribute("data-key");
                    saveState();
                    update(root, data);
                });
            })(buttons[k]);
        }
    }

    function updateResultTitle(root) {
        var titleEl = root.querySelector("#ex-result-title");
        var countEl = root.querySelector("#ex-result-count");
        if (!titleEl) return;

        var group = groupLabel(state.group);
        var type = typeLabel(state.type);
        var zh, en;

        if (state.group === "all" && state.type === "all") {
            zh = "全部示例";
            en = "All examples";
        } else if (state.group !== "all" && state.type === "all") {
            zh = group.zh + " 示例";
            en = group.en + " examples";
        } else if (state.group === "all") {
            zh = type.zh;
            en = type.en;
        } else {
            zh = group.zh + " · " + type.zh;
            en = group.en + " · " + type.en;
        }

        titleEl.innerHTML = label(zh, en);
        if (countEl) countEl.innerText = filtered(window.EXAMPLE_LIBRARY_DATA || []).length;
    }

    function makeCard(item, index) {
        var title = item.titleZh;
        var thumb = "./" + item.thumb;
        var href = "./run.html?tag=" + encodeURIComponent(item.tag);
        var eager = index < 6 ? ' loading="eager"' : ' loading="lazy"';
        var groupName = item.group === "canvas" ? "Canvas" : (item.group === "svg" ? "SVG" : "WebGL");
        var type = typeLabel(item.type);

        return '<a class="ex-card" href="' + href + '" target="_blank" rel="noopener" data-tag="' + item.tag + '" aria-label="' + title + '">' +
            '<div class="ex-thumb">' +
            '<img src="' + thumb + '" alt="' + title + ' 缩略图" width="480" height="270"' + eager + ' decoding="async">' +
            '<span class="ex-thumb-fallback">' + groupName + '</span>' +
            '<span class="ex-thumb-open">' + label("在新标签打开", "Open in new tab") + ' <i>↗</i></span>' +
            '</div>' +
            '<div class="ex-card-body">' +
            '<h3 class="ex-card-title">' + label(item.titleZh, item.titleEn) + '</h3>' +
            '<p class="ex-card-desc">' + label(item.descZh, item.descEn) + '</p>' +
            '<div class="ex-card-foot">' +
            '<span class="ex-renderer ex-renderer-' + item.group + '">' + groupName + '</span>' +
            '<span class="ex-card-type">' + label(type.zh, type.en) + '</span>' +
            '<span class="ex-card-arrow" aria-hidden="true">→</span>' +
            '</div>' +
            '</div>' +
            '</a>';
    }

    function bindImages(root) {
        var imgs = root.querySelectorAll(".ex-thumb img");
        for (var i = 0; i < imgs.length; i++) {
            (function (img) {
                img.addEventListener("error", function () {
                    img.style.display = "none";
                    var card = img.parentElement;
                    if (card) card.className += " ex-thumb-missing";
                });
            })(imgs[i]);
        }
    }

    function update(root, data) {
        var gridEl = root.querySelector("#ex-grid");
        var emptyEl = root.querySelector("#ex-empty");
        var items = filtered(data);

        updateResultTitle(root);

        // 筛选按钮上的计数随当前另一维筛选实时变化
        var buttons = root.querySelectorAll(".ex-filter-btn");
        for (var i = 0; i < buttons.length; i++) {
            var kind = buttons[i].getAttribute("data-kind");
            var key = buttons[i].getAttribute("data-key");
            var count = kind === "group" ? countGroup(data, key) : countType(data, key);
            buttons[i].querySelector(".ex-filter-count").innerText = count;
            var isActive = state[kind] === key;
            buttons[i].className = "ex-filter-btn" + (isActive ? " active" : "");
            buttons[i].setAttribute("aria-pressed", isActive ? "true" : "false");
        }

        gridEl.innerHTML = items.map(makeCard).join("");
        gridEl.hidden = items.length === 0;
        if (emptyEl) emptyEl.hidden = items.length !== 0;

        bindImages(root);

        // 筛选切换后回到列表顶部
        var contentEl = document.getElementById("content");
        if (contentEl) {
            var gridTop = gridEl.getBoundingClientRect().top;
            if (gridTop < 0) contentEl.scrollTop += gridTop - 24;
        }
    }

    window.resetExampleFilter = function () {
        state.group = "all";
        state.type = "all";
        saveState();
        var root = document.querySelector(".example-home");
        if (root && window.EXAMPLE_LIBRARY_DATA) update(root, window.EXAMPLE_LIBRARY_DATA);
    };

    window.renderExampleGallery = function (root) {
        if (!root) root = document.querySelector(".example-home");
        if (!root) return;

        readState();

        if (DATA_CACHE) {
            window.EXAMPLE_LIBRARY_DATA = DATA_CACHE;
            renderFilters(root, DATA_CACHE);
            update(root, DATA_CACHE);
            return;
        }

        fetchData("./data/examples.json").then(function (res) {
            var data = JSON.parse(res);
            if (!Array.isArray(data) || !data.length) throw new Error("empty example library");

            DATA_CACHE = data;
            window.EXAMPLE_LIBRARY_DATA = data;

            renderFilters(root, data);
            update(root, data);
        }).catch(function (err) {
            console.error("示例库读取失败", err);
            var gridEl = root.querySelector("#ex-grid");
            var emptyEl = root.querySelector("#ex-empty");
            if (gridEl) gridEl.hidden = true;
            if (emptyEl) emptyEl.hidden = false;
        });
    };
})();
