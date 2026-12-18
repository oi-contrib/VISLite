/**
 * 投影真实地图示例的地理数据获取。
 *
 * 重要：为绘图临时下载的 GeoJSON / TopoJSON 只放在系统临时目录
 * （默认 os.tmpdir()/vislite-geo，可用 VISLITE_GEO_CACHE 覆盖），
 * 不提交到仓库；生成的 SVG 已把坐标内联，作为文档产物提交。
 *
 * 例外：docs/data/china.json 是在线 demo / 教程运行时 fetch 的示例数据，
 * 已在仓库中，这里直接读取（简化版，不含南海诸岛，图上配声明）。
 *
 * 运行：由投影示意图/地图相关脚本按需引入。
 */
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const ROOT = path.resolve(__dirname, "..")

export const GEO_CACHE =
    process.env.VISLITE_GEO_CACHE || path.join(os.tmpdir(), "vislite-geo")

const SOURCES = {
    nanjing:
        "https://geo.datav.aliyun.com/areas_v3/bound/320100_full.json",
    // 完整中国（含南海诸岛），默认不使用；需要时 VISLITE_CHINA_FULL=1
    chinaFull:
        "https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json",
    world:
        "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
}

async function download(name, url) {
    fs.mkdirSync(GEO_CACHE, { recursive: true })
    const file = path.join(GEO_CACHE, `${name}.json`)
    if (fs.existsSync(file) && fs.statSync(file).size > 0) return file

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 20000)
    try {
        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const text = await res.text()
        fs.writeFileSync(file, text, "utf8")
        return file
    } finally {
        clearTimeout(timer)
    }
}

/** 读取仓库内的中国省级数据（demo 共用，勿删） */
export function loadChina() {
    const file = path.join(ROOT, "docs/data/china.json")
    return JSON.parse(fs.readFileSync(file, "utf8"))
}

/** 南京市 / 区县边界（DataV，临时缓存） */
export async function loadNanjing() {
    const file = await download("nanjing", SOURCES.nanjing)
    return JSON.parse(fs.readFileSync(file, "utf8"))
}

/**
 * 世界国家边界（world-atlas TopoJSON，临时缓存）。
 * 手写极简 TopoJSON -> GeoJSON 解码，避免引入 topojson-client 依赖。
 */
export async function loadWorld() {
    const file = await download("world", SOURCES.world)
    const topo = JSON.parse(fs.readFileSync(file, "utf8"))
    return decodeTopology(topo)
}

/** 可选：完整中国（含南海诸岛），仅在显式开启时下载 */
export async function loadChinaFull() {
    const file = await download("chinaFull", SOURCES.chinaFull)
    return JSON.parse(fs.readFileSync(file, "utf8"))
}

function decodeTopology(topo) {
    const scale = topo.transform?.scale || [1, 1]
    const translate = topo.transform?.translate || [0, 0]

    // arcs 增量解码为绝对坐标
    const arcs = topo.arcs.map((arc) => {
        let x = 0
        let y = 0
        return arc.map(([dx, dy]) => {
            x += dx
            y += dy
            return [x * scale[0] + translate[0], y * scale[1] + translate[1]]
        })
    })

    // 由 arc 索引（负数表示反向）拼接一个闭合环
    function ring(indexes) {
        const coords = []
        for (const idx of indexes) {
            const arc = idx < 0 ? arcs[~idx].slice().reverse() : arcs[idx]
            if (coords.length === 0) {
                for (const p of arc) coords.push(p)
            } else {
                // 去掉与上一段重复的首点
                for (let i = 1; i < arc.length; i++) coords.push(arc[i])
            }
        }
        return coords
    }

    function decodeGeometry(g) {
        if (g.type === "Polygon") {
            return { type: "Polygon", coordinates: g.arcs.map(ring) }
        }
        if (g.type === "MultiPolygon") {
            return {
                type: "MultiPolygon",
                coordinates: g.arcs.map((poly) => poly.map(ring))
            }
        }
        return null
    }

    const geometries = topo.objects?.countries?.geometries || []
    const features = geometries
        .map((g) => {
            const geometry = decodeGeometry(g)
            if (!geometry) return null
            return {
                type: "Feature",
                properties: { name: g.properties?.name || g.id || "" },
                geometry
            }
        })
        .filter(Boolean)

    return { type: "FeatureCollection", features }
}

/** 遍历 FeatureCollection 中所有环（Polygon / MultiPolygon） */
export function collectRings(geojson) {
    const rings = []
    for (const f of geojson.features || []) {
        const g = f.geometry
        if (!g) continue
        if (g.type === "Polygon") {
            for (const r of g.coordinates) rings.push(r)
        } else if (g.type === "MultiPolygon") {
            for (const poly of g.coordinates) {
                for (const r of poly) rings.push(r)
            }
        }
    }
    return rings
}

/** 计算所有环的经纬度包围盒 */
export function lonLatBounds(rings) {
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const ring of rings) {
        for (const [lng, lat] of ring) {
            if (lng < minX) minX = lng
            if (lng > maxX) maxX = lng
            if (lat < minY) minY = lat
            if (lat > maxY) maxY = lat
        }
    }
    return { minX, maxX, minY, maxY }
}
