import { toGeometry } from "./helper"
import type { GeometryType } from "../../types/geometry"

/**
 * 胶囊体（两端半球 + 中间圆柱）
 * 轴向为 y 轴，中心在原点，height 是总高度（含两个半球）
 * 半球细分不足时轮廓会有硬棱，所以 capSegments 默认给 8
 */
export default function capsule(radius: number = 1, height: number = 1, capSegments: number = 8, radialSegments: number = 16): GeometryType {
    const seg = Math.max(3, Math.floor(radialSegments))
    const capSeg = Math.max(1, Math.floor(capSegments))
    const r = Math.max(0.0001, radius)

    // 中间圆柱段的高度，总高不足两个半球时退化成球
    const cylinderHeight = Math.max(0, height - r * 2)
    const halfCylinder = cylinderHeight * 0.5

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    // 纬度环：从上极点到下极点，共 capSeg * 2 + 2 圈（两端的半球各 capSeg 圈 + 中间两圈）
    const rings: { y: number, radius: number, ny: number, nr: number }[] = []

    for (let i = 0; i <= capSeg; i++) {
        const angle = i / capSeg * Math.PI * 0.5      // 0 → PI/2
        rings.push({
            y: halfCylinder + r * Math.cos(angle),
            radius: r * Math.sin(angle),
            ny: Math.cos(angle),
            nr: Math.sin(angle)
        })
    }

    for (let i = capSeg; i >= 0; i--) {
        const angle = i / capSeg * Math.PI * 0.5
        rings.push({
            y: -halfCylinder - r * Math.cos(angle),
            radius: r * Math.sin(angle),
            ny: -Math.cos(angle),
            nr: Math.sin(angle)
        })
    }

    for (let j = 0; j < rings.length; j++) {
        const ring = rings[j]
        for (let i = 0; i <= seg; i++) {
            const u = i / seg
            const theta = u * Math.PI * 2
            const cos = Math.cos(theta)
            const sin = Math.sin(theta)

            position.push(ring.radius * cos, ring.y, ring.radius * sin)
            normal.push(ring.nr * cos, ring.ny, ring.nr * sin)
            uv.push(u, 1 - j / (rings.length - 1))
        }
    }

    const stride = seg + 1
    for (let j = 0; j < rings.length - 1; j++) {
        for (let i = 0; i < seg; i++) {
            const a = j * stride + i
            const b = a + 1
            const c = a + stride
            const d = c + 1

            // 逆时针朝外（从外面看），保证开启背面剔除时也能正确显示
            index.push(a, b, c, b, d, c)
        }
    }

    // 圆柱段和半球段之间如果退化（height <= 2r），上面的环会重合成一个点，
    // 这里不再单独补面，视觉上等价于一个球。
    return toGeometry(position, normal, uv, index)
}
