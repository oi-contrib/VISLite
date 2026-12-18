import { BaseProjection, DEG } from "../BaseProjection"
import type { ProjectionOptions } from "../types"

// 绕 X 轴旋转（角度为弧度）
function rotateX(deg: number, x: number, y: number, z: number): [number, number, number] {
    const cos = Math.cos(deg), sin = Math.sin(deg)
    return [x, y * cos - z * sin, y * sin + z * cos]
}

// 绕 Y 轴旋转
function rotateY(deg: number, x: number, y: number, z: number): [number, number, number] {
    const cos = Math.cos(deg), sin = Math.sin(deg)
    return [z * sin + x * cos, y, z * cos - x * sin]
}

// 绕 Z 轴旋转
function rotateZ(deg: number, x: number, y: number, z: number): [number, number, number] {
    const cos = Math.cos(deg), sin = Math.sin(deg)
    return [x * cos - y * sin, x * sin + y * cos, z]
}

/**
 * 斜轴正射投影（Orthographic）。
 *
 * 这是旧版 `Eoap`（src/Eoap.ts）旋转法的真实算法：把球面按经纬度旋转到
 * 以投影中心为视点的位置后正交投影，等价于 Snyder 斜方位公式中放大系数 k=1。
 * 它呈现「从太空看地球」的透视效果，可见半球之外的点会落到背面。
 *
 * 适用：地球仪、3D  globe、直观的半球视角；
 * 不适用：大范围平面地图、面积/距离量算（边缘变形大，且只能显示一个半球）。
 *
 * 注意：为保证与旧 Eoap 视觉一致，这里保留其旋转顺序与 x 负号约定。
 */
export default class Orthographic extends BaseProjection {
    constructor(options: ProjectionOptions = {}) {
        super("Orthographic", options)
    }

    /** 旧 Eoap 的旋转结果，z 为旋转后的深度 */
    private project3(λ: number, φ: number): [number, number, number] {
        // 初始点位于 (R,0,0)，R 取 1，最终由 use 乘上实际半径
        // 旧实现 (360-φ) 度 = 2π-φ 弧度（旋转周期 2π，等价于 -φ）
        let p = rotateY(2 * Math.PI - φ, 1, 0, 0)
        p = rotateZ(λ, p[0], p[1], p[2])
        p = rotateZ(Math.PI / 2 - this.λ0, p[0], p[1], p[2])
        p = rotateX(Math.PI / 2 - this.φ0, p[0], p[1], p[2])

        // 旧实现：x 取负号以匹配浏览器坐标方向，y/z 直接使用
        return [-p[0], p[1], p[2]]
    }

    protected project(λ: number, φ: number): [number, number] {
        const [x, y] = this.project3(λ, φ)
        return [x, y]
    }

    /** 与旧 Eoap 完全一致：返回 [x, y, z]，z 是旋转后的深度 */
    use(lon: number, lat: number): [number, number, number] {
        const [x, y, z] = this.project3(lon * DEG, lat * DEG)
        return [this.R * x, this.R * y, this.R * z]
    }

    /** 逆投影：只对可见半球（单位圆内）有解 */
    inverse(x: number, y: number): [number, number] {
        const [ux, uy] = this.toUnit(x, y)

        // project3 的正交坐标：屏幕 x 与标准 x 相同，屏幕 y 取了反
        const X = ux
        const Y = -uy
        const ρ = Math.hypot(X, Y)

        if (ρ > 1 + 1e-9) {
            throw new Error("Orthographic.inverse: 该点在可见半球之外，无法反算经纬度。")
        }
        if (ρ < 1e-12) {
            return [this.λ0 / DEG, this.φ0 / DEG]
        }

        const c = Math.asin(Math.min(1, ρ))
        const sinc = Math.sin(c)
        const cosc = Math.cos(c)

        const φ = Math.asin(
            cosc * Math.sin(this.φ0) +
            (Y * sinc * Math.cos(this.φ0)) / ρ
        )
        const λ = this.λ0 + Math.atan2(
            X * sinc,
            ρ * Math.cos(this.φ0) * cosc - Y * Math.sin(this.φ0) * sinc
        )

        return [λ / DEG, φ / DEG]
    }
}
