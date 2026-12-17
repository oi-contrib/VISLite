import type { GeometryType } from "../../types/geometry"

/**
 * 圆环
 * 位于 xoy 平面，管截面沿 z 轴方向
 *
 * 两个参数的组合就是圆环面：
 *   u 是绕主圆的环向角（0 ~ 2PI），决定「在环的第几圈」；
 *   v 是管截面的周向角，决定「截面圆周上的位置」。
 * 位置 = 主圆上的点 + 管半径沿截面法线方向偏移：
 *   P = ((radius + tube · cos v) · cos u,
 *        (radius + tube · cos v) · sin u,
 *         tube · sin v)
 * 法线取单位方向 (cos v · cos u, cos v · sin u, sin v)：
 * 先算出环面在该点的外法线，长度恒为 1，所以不用再归一化。
 */
export default function torus(radius: number = 1, tube: number = 0.4, radialSegments: number = 16, tubularSegments: number = 64): GeometryType {
    const rSeg = Math.max(3, Math.floor(radialSegments))
    const tSeg = Math.max(3, Math.floor(tubularSegments))

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    for (let i = 0; i <= tSeg; i++) {
        const u = i / tSeg * Math.PI * 2
        const cosU = Math.cos(u)
        const sinU = Math.sin(u)

        for (let j = 0; j <= rSeg; j++) {
            const v = j / rSeg * Math.PI * 2
            const cosV = Math.cos(v)
            const sinV = Math.sin(v)

            const nx = cosV * cosU
            const ny = cosV * sinU
            const nz = sinV

            position.push((radius + tube * cosV) * cosU, (radius + tube * cosV) * sinU, tube * sinV)
            normal.push(nx, ny, nz)
            uv.push(i / tSeg, j / rSeg)
        }
    }

    const stride = rSeg + 1
    for (let i = 0; i < tSeg; i++) {
        for (let j = 0; j < rSeg; j++) {
            const a = i * stride + j
            const b = a + stride

            index.push(a, b, a + 1, b, b + 1, a + 1)
        }
    }

    return {
        position: new Float32Array(position),
        normal: new Float32Array(normal),
        uv: new Float32Array(uv),
        index: new Uint16Array(index)
    }
}