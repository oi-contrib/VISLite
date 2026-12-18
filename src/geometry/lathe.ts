import { toGeometry } from "./helper"
import type { GeometryType } from "../../types/geometry"

/**
 * 旋转体（车削体）
 *
 * profile 是剖面上的点，每项 [半径, 高度]，按「从下往上」的顺序给出，
 * 绕 y 轴旋转 segments 份就是实体。花瓶、灯罩、陀螺都用它。
 * 半径必须 >= 0；半径为 0 的点自然收成尖顶。
 * 剖面两端不自动封口，需要底面就自己在 profile 里加 [0, y] 收口。
 */
export default function lathe(profile: number[][], segments: number = 32): GeometryType {
    const points = (profile || []).filter(p => p && p.length >= 2)
    if (points.length < 2) {
        throw new Error("geometry.lathe: profile needs at least two points.")
    }

    const seg = Math.max(3, Math.floor(segments))

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    // 每个剖面点的法线：由相邻剖面的走向 (dr, dy) 得到 (dy, -dr)
    const rows = points.length

    for (let i = 0; i < rows; i++) {
        const current = points[i]
        const previous = points[Math.max(0, i - 1)]
        const next = points[Math.min(rows - 1, i + 1)]

        const dr = next[0] - previous[0]
        const dy = next[1] - previous[1]
        const length = Math.sqrt(dr * dr + dy * dy) || 1

        // 剖面坐标系里的外法线
        const nr = dy / length
        const ny = -dr / length

        const r = Math.max(0, current[0])
        const y = current[1]

        for (let j = 0; j <= seg; j++) {
            const v = j / seg
            const theta = v * Math.PI * 2
            const cos = Math.cos(theta)
            const sin = Math.sin(theta)

            position.push(r * cos, y, r * sin)
            normal.push(nr * cos, ny, nr * sin)
            uv.push(v, i / (rows - 1))
        }
    }

    const stride = seg + 1
    for (let i = 0; i < rows - 1; i++) {
        for (let j = 0; j < seg; j++) {
            const a = i * stride + j
            const b = a + 1
            const c = a + stride
            const d = c + 1

            // 逆时针朝外：a→c→b、b→c→d
            index.push(a, c, b, b, c, d)
        }
    }

    return toGeometry(position, normal, uv, index)
}
