/**
 * GeoJSON 坐标批量转换。
 *
 * 递归遍历 Point / MultiPoint / LineString / MultiLineString / Polygon /
 * MultiPolygon / GeometryCollection / Feature / FeatureCollection，
 * 对每个 [lng, lat]（可带第三维高度）应用转换函数；也支持直接传入裸坐标数组。
 *
 * 不修改输入对象，返回深拷贝后的新 GeoJSON。
 */

export type CoordinateTransformFn = (
    lng: number,
    lat: number
) => [number, number]

/**
 * 递归处理任意层级的坐标数组：
 * 首元素为数字即视为一个坐标点，否则继续向下递归。
 */
function transformCoords(coords: any[], fn: CoordinateTransformFn): any {
    if (!Array.isArray(coords)) {
        return coords
    }

    if (typeof coords[0] === "number") {
        const [lng, lat] = fn(coords[0], coords[1])
        // 保留高度等额外维度
        return coords.length > 2
            ? [lng, lat, ...coords.slice(2)]
            : [lng, lat]
    }

    return coords.map((child) => transformCoords(child, fn))
}

export function transformGeoJSON<T = any>(
    geojson: T,
    fn: CoordinateTransformFn
): T {
    if (!geojson || typeof geojson !== "object") {
        return geojson
    }

    // 裸坐标点 [lng, lat] 或坐标嵌套数组
    if (Array.isArray(geojson)) {
        return transformCoords(geojson as any[], fn) as T
    }

    const geo: any = { ...(geojson as any) }

    switch (geo.type) {
        case "FeatureCollection":
            geo.features = (geo.features || []).map((feature: any) =>
                transformGeoJSON(feature, fn)
            )
            break

        case "Feature":
            if (geo.geometry) {
                geo.geometry = transformGeoJSON(geo.geometry, fn)
            }
            break

        case "GeometryCollection":
            geo.geometries = (geo.geometries || []).map((geometry: any) =>
                transformGeoJSON(geometry, fn)
            )
            break

        default:
            // 各类几何对象的 coordinates
            if (Array.isArray(geo.coordinates)) {
                geo.coordinates = transformCoords(geo.coordinates, fn)
            }
    }

    return geo as T
}
