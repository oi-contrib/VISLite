import type { GeometryType } from "../../types/geometry"

/**
 * 圆柱（含上下盖）
 * 轴向为 y 轴，中心在原点
 *
 * 上下半径可以不同，所以实际能生成圆台（cone 也走这套参数）。
 * 侧面法线不能直接取 (cos, 0, sin)：半径从下往上变化时侧面是斜面，
 * 法线要朝外倾斜一点才正确，倾斜量就是坡度 slope = (rBottom - rTop) / height，
 * 再除以 sqrt(1 + slope²) 归一化，这样圆台侧面的光照过渡才是平滑的。
 */
export default function cylinder(radiusTop: number = 1, radiusBottom: number = 1, height: number = 1, radialSegments: number = 32): GeometryType {
    const seg = Math.max(3, Math.floor(radialSegments))
    const halfH = height * 0.5

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    // 侧面：两圈顶点（上、下）
    for (let i = 0; i <= seg; i++) {
        const u = i / seg
        const theta = u * Math.PI * 2
        const cos = Math.cos(theta)
        const sin = Math.sin(theta)

        // 法线做锥度修正，保证圆柱/圆台都能正确受光
        const slope = (radiusBottom - radiusTop) / height
        const len = Math.sqrt(1 + slope * slope)

        position.push(radiusTop * cos, halfH, radiusTop * sin)
        normal.push(cos / len, slope / len, sin / len)
        uv.push(u, 1)

        position.push(radiusBottom * cos, -halfH, radiusBottom * sin)
        normal.push(cos / len, slope / len, sin / len)
        uv.push(u, 0)
    }

    for (let i = 0; i < seg; i++) {
        const a = i * 2
        const b = a + 2

        index.push(a, b, a + 1, b, b + 1, a + 1)
    }

    // 上下盖
    const caps: { y: number, radius: number, ny: number }[] = [
        { y: halfH, radius: radiusTop, ny: 1 },
        { y: -halfH, radius: radiusBottom, ny: -1 }
    ]

    for (let c = 0; c < caps.length; c++) {
        const cap = caps[c]
        if (cap.radius <= 0) continue

        const center = position.length / 3

        position.push(0, cap.y, 0)
        normal.push(0, cap.ny, 0)
        uv.push(0.5, 0.5)

        const start = position.length / 3
        for (let i = 0; i <= seg; i++) {
            const theta = i / seg * Math.PI * 2
            const cos = Math.cos(theta)
            const sin = Math.sin(theta)

            position.push(cap.radius * cos, cap.y, cap.radius * sin)
            normal.push(0, cap.ny, 0)
            uv.push(cos * 0.5 + 0.5, sin * 0.5 + 0.5)
        }

        for (let i = 0; i < seg; i++) {
            if (cap.ny > 0) {
                // 顶盖从 +y 方向看是逆时针：center → i+1 → i
                index.push(center, start + i + 1, start + i)
            } else {
                // 底盖从 -y 方向看是逆时针：center → i → i+1
                index.push(center, start + i, start + i + 1)
            }
        }
    }

    return {
        position: new Float32Array(position),
        normal: new Float32Array(normal),
        uv: new Float32Array(uv),
        index: new Uint16Array(index)
    }
}