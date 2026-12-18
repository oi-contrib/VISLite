// 只作为子路径入口发布、不进入主包聚合对象的模块
// 通过 `import geometry from "vislite/geometry"` 这样的形式单独引入
module.exports = [
    "geometry",
    "camera",
    "orbit",
    "pick",
    "color",
    "CoordTransform"
]