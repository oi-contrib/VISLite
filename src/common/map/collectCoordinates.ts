/**
 * 递归收集 GeoJSON / 裸坐标中的全部 [经度, 纬度] 点。
 *
 * 相比旧的 mllData（只支持 FeatureCollection 下的 Polygon/MultiPolygon），
 * 这里支持：
 * - FeatureCollection / Feature
 * - Point / MultiPoint / LineString / MultiLineString / Polygon / MultiPolygon
 * - GeometryCollection
 * - 任意层级的裸坐标数组（如 [[lon,lat], ...]）
 * - 多个入参（setGeos(...geos)）
 */

export type LonLat = [number, number]

function isCoordinate(value: unknown): value is LonLat {
    return Array.isArray(value)
        && value.length >= 2
        && typeof value[0] === "number"
        && typeof value[1] === "number"
}

function walk(node: unknown, out: LonLat[]): void {
    if (node === null || node === undefined) return

    // 单个坐标点 [lon, lat]
    if (isCoordinate(node)) {
        out.push([node[0], node[1]])
        return
    }

    // 坐标环 / 线 / 多边形 / 点集合：继续向下递归
    if (Array.isArray(node)) {
        for (let i = 0; i < node.length; i++) {
            walk(node[i], out)
        }
        return
    }

    if (typeof node !== "object") return

    const obj = node as Record<string, unknown>

    // FeatureCollection
    if (obj.type === "FeatureCollection" && Array.isArray(obj.features)) {
        for (let i = 0; i < obj.features.length; i++) {
            walk(obj.features[i], out)
        }
        return
    }

    // Feature：只取 geometry，避免 properties 中的数组被误当作坐标
    if (obj.type === "Feature") {
        walk(obj.geometry, out)
        return
    }

    // GeometryCollection
    if (obj.type === "GeometryCollection" && Array.isArray(obj.geometries)) {
        for (let i = 0; i < obj.geometries.length; i++) {
            walk(obj.geometries[i], out)
        }
        return
    }

    // 标准 GeoJSON Geometry：coordinates 字段
    if ("coordinates" in obj) {
        walk(obj.coordinates, out)
        return
    }

    // 兜底：遍历对象上的数组/对象字段（兼容非标准结构）
    for (const key of Object.keys(obj)) {
        const value = obj[key]
        if (Array.isArray(value) || (value !== null && typeof value === "object")) {
            walk(value, out)
        }
    }
}

/** 从任意多个 GeoJSON / 裸坐标入参中收集全部经纬度点 */
export function collectCoordinates(...geos: unknown[]): LonLat[] {
    const points: LonLat[] = []
    for (let i = 0; i < geos.length; i++) {
        walk(geos[i], points)
    }
    return points
}

/** 计算点集的经纬度包围盒 [minLon, maxLon, minLat, maxLat]；无有效点时返回 null */
export function getLonLatBounds(points: LonLat[]): [number, number, number, number] | null {
    if (!points.length) return null

    let minLon = Infinity
    let maxLon = -Infinity
    let minLat = Infinity
    let maxLat = -Infinity

    for (let i = 0; i < points.length; i++) {
        const lon = points[i][0]
        const lat = points[i][1]
        if (lon < minLon) minLon = lon
        if (lon > maxLon) maxLon = lon
        if (lat < minLat) minLat = lat
        if (lat > maxLat) maxLat = lat
    }

    return [minLon, maxLon, minLat, maxLat]
}
