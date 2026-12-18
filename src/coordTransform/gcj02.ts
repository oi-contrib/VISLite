/**
 * GCJ-02（火星坐标系）与 WGS-84 互转。
 *
 * 注意：GCJ-02 是国家测绘局对中国大陆坐标施加的**非线性加密偏移**，
 * 属于坐标基准/加密转换，**不是地图投影**（投影只改变平面展开方式，不改变经纬度数值）。
 * 因此本模块独立于投影体系，不进入主聚合包。
 *
 * 算法为公开的标准偏移公式（与 coordtransform 等主流实现一致）。
 * 境外坐标不做偏移（isOutOfChina 判定）。
 */

const PI = Math.PI
/** 克拉索夫斯基椭球长半轴（米） */
const A = 6378245.0
/** 第一偏心率平方 */
const EE = 0.00669342162296594323

/**
 * 判断坐标是否在中国大陆偏移范围内。
 * 范围：经度 73.66~135.05，纬度 3.86~53.55（含港澳台边界的常用近似）。
 */
export function isOutOfChina(lng: number, lat: number): boolean {
    return !(lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55)
}

function transformLat(x: number, y: number): number {
    let ret =
        -100.0 +
        2.0 * x +
        3.0 * y +
        0.2 * y * y +
        0.1 * x * y +
        0.2 * Math.sqrt(Math.abs(x))

    ret +=
        (20.0 * Math.sin(6.0 * x * PI) +
            20.0 * Math.sin(2.0 * x * PI)) *
        (2.0 / 3.0)
    ret +=
        (20.0 * Math.sin(y * PI) +
            40.0 * Math.sin((y / 3.0) * PI)) *
        (2.0 / 3.0)
    ret +=
        (160.0 * Math.sin((y / 12.0) * PI) +
            320.0 * Math.sin((y * PI) / 30.0)) *
        (2.0 / 3.0)

    return ret
}

function transformLng(x: number, y: number): number {
    let ret =
        300.0 +
        x +
        2.0 * y +
        0.1 * x * x +
        0.1 * x * y +
        0.1 * Math.sqrt(Math.abs(x))

    ret +=
        (20.0 * Math.sin(6.0 * x * PI) +
            20.0 * Math.sin(2.0 * x * PI)) *
        (2.0 / 3.0)
    ret +=
        (20.0 * Math.sin(x * PI) +
            40.0 * Math.sin((x / 3.0) * PI)) *
        (2.0 / 3.0)
    ret +=
        (150.0 * Math.sin((x / 12.0) * PI) +
            300.0 * Math.sin((x / 30.0) * PI)) *
        (2.0 / 3.0)

    return ret
}

/**
 * WGS-84（GPS 原始坐标）转 GCJ-02（高德/腾讯/谷歌中国）。
 * 境外原样返回。
 */
export function wgs84ToGcj02(lng: number, lat: number): [number, number] {
    if (isOutOfChina(lng, lat)) {
        return [lng, lat]
    }

    let dLat = transformLat(lng - 105.0, lat - 35.0)
    let dLng = transformLng(lng - 105.0, lat - 35.0)

    const radLat = (lat / 180.0) * PI
    let magic = Math.sin(radLat)
    magic = 1 - EE * magic * magic
    const sqrtMagic = Math.sqrt(magic)

    dLat =
        (dLat * 180.0) /
        (((A * (1 - EE)) / (magic * sqrtMagic)) * PI)
    dLng =
        (dLng * 180.0) /
        ((A / sqrtMagic) * Math.cos(radLat) * PI)

    return [lng + dLng, lat + dLat]
}

/**
 * GCJ-02 反算 WGS-84。
 *
 * 官方常见的单点公式 `2*gcj - wgs84(gcj)` 只做一次线性近似，误差可达数米。
 * 这里采用不动点迭代：反复用 WGS→GCJ 正算逼近，直到残差小于阈值，
 * 通常 3~5 次即可收敛到 1e-10 度以内。境外原样返回。
 *
 * @param iterations 最大迭代次数，默认 30
 */
export function gcj02ToWgs84(
    lng: number,
    lat: number,
    iterations = 30
): [number, number] {
    if (isOutOfChina(lng, lat)) {
        return [lng, lat]
    }

    let wLng = lng
    let wLat = lat

    for (let i = 0; i < iterations; i++) {
        const [gLng, gLat] = wgs84ToGcj02(wLng, wLat)
        const dLng = lng - gLng
        const dLat = lat - gLat

        wLng += dLng
        wLat += dLat

        if (Math.abs(dLng) < 1e-12 && Math.abs(dLat) < 1e-12) {
            break
        }
    }

    return [wLng, wLat]
}
