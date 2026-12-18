import { toGeometry, normalize3, cross3 } from "./helper"
import type { GeometryType } from "../../types/geometry"

/** 把若干控制点按 Catmull-Rom 加密 */
function sampleSmooth(points: number[][], count: number, closed: boolean): number[][] {
    const result: number[][] = []
    const total = points.length
    if (total < 2) return points.slice()

    const at = (index: number) => {
        if (closed) return points[((index % total) + total) % total]
        return points[Math.max(0, Math.min(total - 1, index))]
    }

    const segments = closed ? total : total - 1

    for (let i = 0; i < count; i++) {
        const t = i / count * segments
        const segment = Math.min(segments - 1, Math.floor(t))
        const local = t - segment

        const p0 = at(segment - 1)
        const p1 = at(segment)
        const p2 = at(segment + 1)
        const p3 = at(segment + 2)

        const t2 = local * local
        const t3 = t2 * local

        const point: number[] = []
        for (let c = 0; c < 3; c++) {
            point.push(
                0.5 * ((2 * p1[c]) +
                    (-p0[c] + p2[c]) * local +
                    (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 +
                    (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)
            )
        }
        result.push(point)
    }

    if (!closed) result.push(points[total - 1].slice())

    return result
}

/** 按弧长把折线均匀重采样成 count 段 */
function sampleLinear(points: number[][], count: number): number[][] {
    const lengths: number[] = []
    let total = 0

    for (let i = 0; i < points.length - 1; i++) {
        const a = points[i]
        const b = points[i + 1]
        const length = Math.sqrt(
            (b[0] - a[0]) * (b[0] - a[0]) +
            (b[1] - a[1]) * (b[1] - a[1]) +
            (b[2] - a[2]) * (b[2] - a[2])
        )
        lengths.push(length)
        total += length
    }

    if (total <= 0) return points.slice()

    const result: number[][] = [points[0].slice()]
    let cursor = 0
    let walked = 0

    for (let i = 1; i < count; i++) {
        const target = total * i / count

        while (cursor < lengths.length - 1 && walked + lengths[cursor] < target) {
            walked += lengths[cursor]
            cursor += 1
        }

        const ratio = lengths[cursor] > 0 ? (target - walked) / lengths[cursor] : 0
        const a = points[cursor]
        const b = points[cursor + 1]

        result.push([
            a[0] + (b[0] - a[0]) * ratio,
            a[1] + (b[1] - a[1]) * ratio,
            a[2] + (b[2] - a[2]) * ratio
        ])
    }

    result.push(points[points.length - 1].slice())
    return result
}

/**
 * 管道：把一条三维折线扫掠成圆管
 *
 * points 是控制点；smooth 打开时按 Catmull-Rom 平滑，否则按弧长均匀取直段。
 * 圆环截面用「平行传输」推进，不会像固定 up 向量那样在竖直段出现翻转。
 * closed 打开时首尾相接、不封口。
 */
export default function tube(
    points: number[][],
    radius: number = 0.1,
    tubularSegments: number = 64,
    radialSegments: number = 8,
    closed: boolean = false,
    smooth: boolean = false
): GeometryType {
    const source = (points || []).filter(p => p && p.length >= 3)
    if (source.length < 2) {
        throw new Error("geometry.tube: at least two points are required.")
    }

    const path = smooth
        ? sampleSmooth(source, Math.max(3, Math.floor(tubularSegments)), closed)
        : sampleLinear(source, Math.max(3, Math.floor(tubularSegments)))

    const seg = Math.max(3, Math.floor(radialSegments))
    const r = Math.max(0.00001, radius)

    // 每个采样点的切向
    const tangents: number[][] = []
    for (let i = 0; i < path.length; i++) {
        const prev = path[closed ? (i - 1 + path.length) % path.length : Math.max(0, i - 1)]
        const next = path[closed ? (i + 1) % path.length : Math.min(path.length - 1, i + 1)]

        tangents.push(normalize3([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]]))
    }

    // 平行传输：从与首切向垂直的一个向量开始，逐个截面搬运
    const first = tangents[0]
    let startNormal: number[]
    if (Math.abs(first[1]) > 0.9) {
        startNormal = normalize3(cross3(first, [1, 0, 0]))
    } else {
        startNormal = normalize3(cross3(first, [0, 1, 0]))
    }

    const normals: number[][] = [startNormal]
    for (let i = 1; i < path.length; i++) {
        const previous = normals[i - 1]
        const tangent = tangents[i]

        // 把上一截面法线投影到当前截面上（去掉沿切向的分量）
        const dot = previous[0] * tangent[0] + previous[1] * tangent[1] + previous[2] * tangent[2]
        normals.push(normalize3([
            previous[0] - tangent[0] * dot,
            previous[1] - tangent[1] * dot,
            previous[2] - tangent[2] * dot
        ]))
    }

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    for (let i = 0; i < path.length; i++) {
        const center = path[i]
        const tangent = tangents[i]
        const normalVector = normals[i]
        const binormal = normalize3(cross3(tangent, normalVector))

        for (let j = 0; j <= seg; j++) {
            const v = j / seg
            const theta = v * Math.PI * 2
            const cos = Math.cos(theta)
            const sin = Math.sin(theta)

            const nx = normalVector[0] * cos + binormal[0] * sin
            const ny = normalVector[1] * cos + binormal[1] * sin
            const nz = normalVector[2] * cos + binormal[2] * sin

            position.push(center[0] + nx * r, center[1] + ny * r, center[2] + nz * r)
            normal.push(nx, ny, nz)
            uv.push(i / (path.length - 1 || 1), v)
        }
    }

    const stride = seg + 1
    const ringCount = closed ? path.length : path.length - 1
    for (let i = 0; i < ringCount; i++) {
        const nextRing = closed ? (i + 1) % path.length : i + 1
        for (let j = 0; j < seg; j++) {
            const a = i * stride + j
            const b = a + 1
            const c = nextRing * stride + j
            const d = c + 1

            // 逆时针朝外；闭合路径最后一圈接回第一圈
            index.push(a, b, c, b, d, c)
        }
    }

    // 两端封口（closed 时不需要）
    if (!closed) {
        const caps: { ringIndex: number, dir: number }[] = [
            { ringIndex: 0, dir: -1 },
            { ringIndex: path.length - 1, dir: 1 }
        ]

        for (let c = 0; c < caps.length; c++) {
            const cap = caps[c]
            const centerPoint = path[cap.ringIndex]
            const tangent = tangents[cap.ringIndex]

            const centerIndex = position.length / 3
            position.push(centerPoint[0], centerPoint[1], centerPoint[2])
            normal.push(tangent[0] * cap.dir, tangent[1] * cap.dir, tangent[2] * cap.dir)
            uv.push(0.5, 0.5)

            const start = position.length / 3
            const ringStart = cap.ringIndex * stride

            for (let j = 0; j <= seg; j++) {
                // position 是扁平数组，顶点下标要乘 3
                const from = (ringStart + j) * 3
                position.push(position[from], position[from + 1], position[from + 2])
                normal.push(tangent[0] * cap.dir, tangent[1] * cap.dir, tangent[2] * cap.dir)
                uv.push(0.5, 0.5)
            }

            for (let j = 0; j < seg; j++) {
                if (cap.dir < 0) {
                    index.push(centerIndex, start + j, start + j + 1)
                } else {
                    index.push(centerIndex, start + j + 1, start + j)
                }
            }
        }
    }

    return toGeometry(position, normal, uv, index)
}
