import { wgs84ToGcj02, gcj02ToWgs84 } from "./gcj02"

/**
 * BD-09（百度坐标系）与 GCJ-02 / WGS-84 互转。
 *
 * BD-09 是在 GCJ-02 基础上再次做的非线性偏移（百度自有加密），
 * 同样属于坐标加密转换，不是地图投影。
 */

const PI = Math.PI
const X_PI = (PI * 3000.0) / 180.0

/** GCJ-02（高德/腾讯/谷歌中国）转 BD-09（百度） */
export function gcj02ToBd09(lng: number, lat: number): [number, number] {
    const z =
        Math.sqrt(lng * lng + lat * lat) +
        0.00002 * Math.sin(lat * X_PI)
    const theta =
        Math.atan2(lat, lng) +
        0.000003 * Math.cos(lng * X_PI)

    return [z * Math.cos(theta) + 0.0065, z * Math.sin(theta) + 0.006]
}

/** BD-09 转 GCJ-02 */
export function bd09ToGcj02(bdLng: number, bdLat: number): [number, number] {
    const x = bdLng - 0.0065
    const y = bdLat - 0.006
    const z =
        Math.sqrt(x * x + y * y) -
        0.00002 * Math.sin(y * X_PI)
    const theta =
        Math.atan2(y, x) -
        0.000003 * Math.cos(x * X_PI)

    return [z * Math.cos(theta), z * Math.sin(theta)]
}

/** WGS-84 直接转 BD-09（先 GCJ-02 再 BD-09） */
export function wgs84ToBd09(lng: number, lat: number): [number, number] {
    const [gLng, gLat] = wgs84ToGcj02(lng, lat)
    return gcj02ToBd09(gLng, gLat)
}

/** BD-09 直接转 WGS-84（先 GCJ-02 再迭代反算 WGS-84） */
export function bd09ToWgs84(bdLng: number, bdLat: number): [number, number] {
    const [gLng, gLat] = bd09ToGcj02(bdLng, bdLat)
    return gcj02ToWgs84(gLng, gLat)
}
