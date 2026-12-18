/**
 * 坐标加密转换（GCJ-02 / BD-09）类型定义。
 *
 * 坐标偏移不是地图投影，本模块为独立深路径：`vislite/CoordTransform`。
 */

/** 判断坐标是否在中国大陆偏移范围内（境外不偏移） */
export declare function isOutOfChina(lng: number, lat: number): boolean

/** WGS-84（GPS 原始坐标）转 GCJ-02（高德/腾讯/谷歌中国） */
export declare function wgs84ToGcj02(
    lng: number,
    lat: number
): [number, number]

/** GCJ-02 迭代反算 WGS-84（高精度，默认 30 次迭代） */
export declare function gcj02ToWgs84(
    lng: number,
    lat: number,
    iterations?: number
): [number, number]

/** GCJ-02 转 BD-09（百度） */
export declare function gcj02ToBd09(
    lng: number,
    lat: number
): [number, number]

/** BD-09 转 GCJ-02 */
export declare function bd09ToGcj02(
    bdLng: number,
    bdLat: number
): [number, number]

/** WGS-84 直接转 BD-09 */
export declare function wgs84ToBd09(
    lng: number,
    lat: number
): [number, number]

/** BD-09 直接转 WGS-84 */
export declare function bd09ToWgs84(
    bdLng: number,
    bdLat: number
): [number, number]

/** 递归转换 GeoJSON 中所有坐标，返回新对象（不修改输入） */
export declare function transformGeoJSON<T = any>(
    geojson: T,
    fn: (lng: number, lat: number) => [number, number]
): T

declare const coordTransform: {
    isOutOfChina: typeof isOutOfChina
    wgs84ToGcj02: typeof wgs84ToGcj02
    gcj02ToWgs84: typeof gcj02ToWgs84
    gcj02ToBd09: typeof gcj02ToBd09
    bd09ToGcj02: typeof bd09ToGcj02
    wgs84ToBd09: typeof wgs84ToBd09
    bd09ToWgs84: typeof bd09ToWgs84
    transformGeoJSON: typeof transformGeoJSON
}

export default coordTransform
