/**
 * 坐标加密转换（GCJ-02 / BD-09）独立模块。
 *
 * 与地图投影的区别：投影是把球面经纬度展开为平面坐标（改变 x/y 表示），
 * 而 GCJ-02/BD-09 是对经纬度数值本身做非线性加密偏移（坐标基准转换）。
 * 因此本模块不进入主聚合包，通过 `vislite/CoordTransform` 单独引入。
 *
 * 典型用法（接入 MapCoordinate）：
 * ```ts
 * import { wgs84ToGcj02, gcj02ToWgs84 } from "vislite/CoordTransform"
 *
 * new MapCoordinate({
 *   coordTransform: wgs84ToGcj02,       // 数据是 WGS-84，投影前转 GCJ-02
 *   inverseCoordTransform: gcj02ToWgs84 // 屏幕反算后还原 WGS-84
 * })
 * ```
 */

export {
    isOutOfChina,
    wgs84ToGcj02,
    gcj02ToWgs84
} from "./gcj02"

export {
    gcj02ToBd09,
    bd09ToGcj02,
    wgs84ToBd09,
    bd09ToWgs84
} from "./bd09"

export { transformGeoJSON } from "./geojson"
export type { CoordinateTransformFn } from "./geojson"

import {
    isOutOfChina,
    wgs84ToGcj02,
    gcj02ToWgs84
} from "./gcj02"
import {
    gcj02ToBd09,
    bd09ToGcj02,
    wgs84ToBd09,
    bd09ToWgs84
} from "./bd09"
import { transformGeoJSON } from "./geojson"

const coordTransform = {
    isOutOfChina,
    wgs84ToGcj02,
    gcj02ToWgs84,
    gcj02ToBd09,
    bd09ToGcj02,
    wgs84ToBd09,
    bd09ToWgs84,
    transformGeoJSON
}

export default coordTransform
