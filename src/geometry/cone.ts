import { toGeometry } from "./helper"
import type { GeometryType } from "../../types/geometry"

/**
 * 圆锥（含底面）
 * 轴向为 y 轴，中心在原点：底面在 -height/2，顶点在 +height/2
 *
 * 侧面单独一圈顶点（不与底面共用）：圆锥顶点的法线是多方向平均，
 * 和底面法线 (0,-1,0) 共用会把拐角光照抹平，看起来像布袋子。
 */
export default function cone(radius: number = 1, height: number = 1, radialSegments: number = 32): GeometryType {
    const seg = Math.max(3, Math.floor(radialSegments))
    const halfH = height * 0.5

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    // 母线长度，用来修正侧面法线的倾斜量
    const slant = Math.sqrt(radius * radius + height * height) || 1

    // 侧面：底面一圈 + 顶点，每个扇形单独三个顶点，保证硬边
    for (let i = 0; i < seg; i++) {
        const u0 = i / seg
        const u1 = (i + 1) / seg
        const t0 = u0 * Math.PI * 2
        const t1 = u1 * Math.PI * 2

        const c0 = Math.cos(t0), s0 = Math.sin(t0)
        const c1 = Math.cos(t1), s1 = Math.sin(t1)

        const base = position.length / 3

        // 底面左、底面右、顶点
        position.push(radius * c0, -halfH, radius * s0)
        normal.push(c0 * height / slant, radius / slant, s0 * height / slant)
        uv.push(u0, 0)

        position.push(radius * c1, -halfH, radius * s1)
        normal.push(c1 * height / slant, radius / slant, s1 * height / slant)
        uv.push(u1, 0)

        position.push(0, halfH, 0)
        const apexNx = (c0 + c1) * 0.5 * height / slant
        const apexNy = radius / slant
        const apexNz = (s0 + s1) * 0.5 * height / slant
        const apexLen = Math.sqrt(apexNx * apexNx + apexNy * apexNy + apexNz * apexNz) || 1
        normal.push(apexNx / apexLen, apexNy / apexLen, apexNz / apexLen)
        uv.push((u0 + u1) * 0.5, 1)

        // 逆时针朝外（从外面看），保证开启背面剔除时也能正确显示
        index.push(base, base + 2, base + 1)
    }

    // 底面圆盘
    const center = position.length / 3
    position.push(0, -halfH, 0)
    normal.push(0, -1, 0)
    uv.push(0.5, 0.5)

    const start = position.length / 3
    for (let i = 0; i <= seg; i++) {
        const theta = i / seg * Math.PI * 2
        const cos = Math.cos(theta)
        const sin = Math.sin(theta)

        position.push(radius * cos, -halfH, radius * sin)
        normal.push(0, -1, 0)
        uv.push(cos * 0.5 + 0.5, sin * 0.5 + 0.5)
    }

    for (let i = 0; i < seg; i++) {
        index.push(center, start + i, start + i + 1)
    }

    return toGeometry(position, normal, uv, index)
}
