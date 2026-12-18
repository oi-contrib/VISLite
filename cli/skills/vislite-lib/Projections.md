# 地图投影与坐标转换

VISLite 2.1.0 提供 5 种面向数据可视化的地图投影、自动 fit 的 `MapCoordinate`，以及独立的 GCJ-02/BD-09 坐标加密模块。本文自包含，覆盖选型、引入、用法与精度说明。

> 概念区分：**地图投影**把球面经纬度展开为平面坐标（改变 x/y 表示）；**坐标加密**（GCJ-02/BD-09）是对经纬度数值本身做非线性偏移（坐标基准转换）。两者可叠加：先加密转换，再投影。

---

## 1. 快速开始：MapCoordinate

`MapCoordinate` 负责按数据包围盒自动缩放居中（fit）、投影、屏幕反算，并可挂坐标转换钩子。

```js
import { MapCoordinate } from "vislite"

const map = new MapCoordinate({
    api: "equirectangular",      // 投影类型名，默认 "equirectangular"
    width: 800,
    height: 600,
    left: 0,
    top: 0
})

map.setGeos(geoJson)            // 传入 GeoJSON / 坐标数组，自动 fit

// 经纬度 -> 画布像素 [x, y]
const [x, y] = map.use(116.4, 39.9)

// 画布像素 -> 经纬度（投影支持逆变换时）
const [lon, lat] = map.screenToLonlat(x, y)
```

配置项：

| 字段 | 说明 |
| --- | --- |
| `api` | 投影类型名（见下表），默认 `"equirectangular"` |
| `projection` | 投影详细配置，优先级高于 `api`，如 `{ type: "albersEqualArea", standardParallels: [25, 47] }` |
| `width` / `height` | 画布宽高，默认 400 / 300 |
| `left` / `top` | 地图左上角偏移，默认 0 |
| `coordTransform` | 投影前对经纬度预处理，如 `wgs84ToGcj02` |
| `inverseCoordTransform` | 屏幕反算后还原，如 `gcj02ToWgs84` |
| `fit` | 是否自动适配，默认 `true`；可传 `false` 或 `{ padding }` |

> 2.1.0 起，`setConfig` 早于 `setGeos` 不再报错；但自动 fit 与 `use` 仍需要数据。已有数据时修改配置会立即重新 fit。单点、直线等退化包围盒使用参考跨度，避免除零。

也可以直接使用投影类（返回 `[x, y, z]`，二维绘制取前两项）：

```js
import { Mercator } from "vislite"

const projection = new Mercator({ earthRadius: 1, center: [107, 36] })
const [x, y] = projection.use(116.4, 39.9)
```

---

## 2. 五种投影

名称即算法：`Eoap` 就是等角斜方位（球极）投影，`Mercator` 就是墨卡托投影，不再有同义别名类。

| 投影 | 类型名 | 适用场景 |
| --- | --- | --- |
| Eoap 等角斜方位（球极） | `eoap` | 以中国为中心的世界/半球图、需要保持局部角度的展示 |
| Mercator 墨卡托 | `mercator` | 对接 Web 瓦片/在线底图，城市级与中低纬地图；高纬面积放大 |
| Orthographic 正射 | `orthographic` | 地球仪、半球视觉；只显示中心半球，`use` 的 z 是朝向观察者的深度 |
| Equirectangular 等距圆柱 | `equirectangular` | 经纬度线性数据快速绘制、全球概览；`xCompression` 可设置横向压缩 |
| AlbersEqualArea 阿尔伯斯等积圆锥 | `albersEqualArea` | 中国等中纬度东西向区域、行政区划/人口/资源等面积专题 |

常用构造参数：

```js
import { Eoap, Mercator, Orthographic, Equirectangular, AlbersEqualArea } from "vislite"

new Eoap(7, [107, 36])                                   // 位置参数：scale 倍率、中心
new Mercator({ scale: 7, center: [107, 36], maxLatitude: 85.05112878 })
new Orthographic({ earthRadius: 100 * 7, center: [107, 36] })
new Equirectangular({ center: [107, 36], xCompression: 0.8 })
new AlbersEqualArea({ standardParallels: [25, 47], centralMeridian: 105, latitudeOfOrigin: 0 })
```

> `scale` 是构造参数里的倍率（内部半径 = 100 × scale）；`setScale(n)` 是直接设置像素半径，两者语义不同。

### 从 2.0 迁移

2.1.0 修正了 `Eoap`、`Mercator` 的实现，名称不变但像素结果会变：

- 旧 `Eoap` 实际是旋转法正射投影 → 用 `new Orthographic({ earthRadius: 100 * 7, center: [107, 36] })` 得到旧 x/y，z 深度也保留在 `Orthographic`。
- 旧 `Mercator` 实际是等距圆柱 × 0.8 → 用 `new Equirectangular({ earthRadius: 100 * 7, center: [107, 36], xCompression: 0.8 })`。

---

## 3. 引入方式

五种投影都在主包内，也各自提供深路径与 UMD：

```js
import { Mercator } from "vislite"
import Mercator from "vislite/Mercator"
```

```html
<script src="https://cdn.jsdelivr.net/npm/vislite@2.1.0-alpha.0/lib/Mercator/index.umd.min.js"></script>
```

`MapCoordinate` 也可以直接写类型名，不必手动实例化投影：

```js
new MapCoordinate({ api: "albersEqualArea", width: 800, height: 600 })
```

---

## 4. 选型速查

| 需求 | 推荐 |
| --- | --- |
| 对接 Web 瓦片/在线底图 | `mercator` |
| 中国等中纬度东西向区域、面积统计 | `albersEqualArea` |
| 以中国为中心的世界/半球图、保持角度 | `eoap` |
| 地球仪/三维感、单半球 | `orthographic` |
| 经纬度数据快速绘制、线性等距圆柱 | `equirectangular`（`xCompression` 可调压缩，如 0.8） |

---

## 5. 坐标加密模块 `vislite/CoordTransform`

独立模块，不进主包：

```js
import {
    wgs84ToGcj02, gcj02ToWgs84,
    gcj02ToBd09, bd09ToGcj02,
    wgs84ToBd09, bd09ToWgs84,
    transformGeoJSON, isOutOfChina
} from "vislite/CoordTransform"
```

- 单点函数输入输出均为 `[lng, lat]`，不修改输入；境外（约经度 73.66–135.05、纬度 3.86–53.55 开区间之外）原样返回。
- `gcj02ToWgs84` 采用不动点迭代（阈值 1e-12、最多 30 次）。
- BD-09 逆变换存在约 1e-6°（约 0.1 米）的亚米级固有误差（百度正逆并非严格互逆），属正常现象。
- `transformGeoJSON(geojson, fn)` 递归处理 FeatureCollection/Feature/GeometryCollection 及各类几何，也支持裸坐标数组；不修改输入、保留第三维高度。

接入 MapCoordinate：

```js
import { MapCoordinate } from "vislite"
import { wgs84ToGcj02, gcj02ToWgs84 } from "vislite/CoordTransform"

const map = new MapCoordinate({
    api: "mercator",
    coordTransform: wgs84ToGcj02,
    inverseCoordTransform: gcj02ToWgs84
})
```

---

## 6. 逆投影与精度

- 五种投影都支持 `inverse(x, y)`；`MapCoordinate.screenToLonlat` 会先还原投影坐标，再应用 `inverseCoordTransform`。
- `Eoap` 在中心对跖点退化，`Orthographic` 只对中心半球有定义，超出范围会抛错。
- `Mercator` 默认把纬度截断在 ±85.05112878°；`Equirectangular`、`albersEqualArea` 为解析式逆变换。
- 各投影的公式、参数与适用边界以文档站对应 API 页为准（`#/api/<tag>`）。
