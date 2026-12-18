import { BaseProjection, DEG } from '../BaseProjection'
import type { ProjectionOptions } from '../types'

/**
 * 等角斜方位投影（Eoap，Oblique Stereographic）。
 *
 * 从球面投影中心向切平面作球极投影，角度保持不变，
 * 放大系数 k = 2 / (1 + cos c)，c 为该点到投影中心的角距。
 *
 * 历史上的 Eoap 用旋转链实现，数学上等价于 k=1 的正射投影；
 * 该旧视觉结果由 {@link Orthographic} 承接。2.1.0 起 Eoap 直接实现
 * 名称所指的等角斜方位公式，它的 z 恒为 0。
 *
 * 构造签名 `(scale = 7, center = [107, 36])` 保持不变，
 * 也支持 `new Eoap({ earthRadius, center })` 供 MapCoordinate 使用。
 */
export default class Eoap extends BaseProjection {
    constructor(scale: number | ProjectionOptions = 7, center: [number, number] = [107, 36]) {
        super('Eoap', typeof scale === 'number'
            ? { earthRadius: 100 * scale, center }
            : scale)
    }

    protected project(λ: number, φ: number): [number, number] {
        const Δλ = λ - this.λ0
        const cosφ = Math.cos(φ)
        const sinφ = Math.sin(φ)
        const cosφ0 = Math.cos(this.φ0)
        const sinφ0 = Math.sin(this.φ0)

        const cosc = sinφ0 * sinφ + cosφ0 * cosφ * Math.cos(Δλ)
        if (cosc <= -1 + 1e-12) {
            throw new Error("Eoap: 投影中心的对跖点无法投影（球极投影在该点退化）。")
        }
        const k = 2 / (1 + cosc)

        // 数学坐标（y 向北为正），屏幕 y 向下取反
        return [
            k * cosφ * Math.sin(Δλ),
            -k * (cosφ0 * sinφ - sinφ0 * cosφ * Math.cos(Δλ))
        ]
    }

    inverse(x: number, y: number): [number, number] {
        const [ux, uy] = this.toUnit(x, y)
        const X = ux
        const Y = -uy

        const ρ = Math.hypot(X, Y)
        if (ρ < 1e-12) {
            return [this.λ0 / DEG, this.φ0 / DEG]
        }

        const c = 2 * Math.atan(ρ / 2)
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
