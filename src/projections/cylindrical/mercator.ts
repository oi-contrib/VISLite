import { BaseProjection, DEG } from '../BaseProjection'
import type { ProjectionOptions } from '../types'

/**
 * 墨卡托投影（Mercator / Web Mercator，EPSG:3857）。
 *
 * 球形墨卡托：x 随经度线性变化，y = ln tan(π/4 + φ/2)，
 * 等角但面积随纬度急剧放大，纬度默认截断在 ±85.05112878°，
 * 便于与在线地图瓦片对齐。
 *
 * 历史上的 Mercator 是「带 0.8 横向压缩的等距圆柱」，
 * 该旧视觉结果由 {@link Equirectangular}({ xCompression: 0.8 }) 承接。
 * 2.1.0 起 Mercator 直接实现名称所指的墨卡托公式。
 *
 * 构造签名 `(scale = 7, center = [107, 36])` 保持不变，
 * 也支持 `new Mercator({ earthRadius, center })` 供 MapCoordinate 使用。
 */
export default class Mercator extends BaseProjection {
    private readonly maxLat: number
    private readonly y0: number

    constructor(scale: number | ProjectionOptions = 7, center: [number, number] = [107, 36]) {
        const options: ProjectionOptions = typeof scale === 'number'
            ? { earthRadius: 100 * scale, center }
            : scale
        super('Mercator', options)

        this.maxLat = (options.maxLatitude ?? 85.05112878) * DEG
        this.y0 = Math.log(Math.tan(Math.PI / 4 + this.φ0 / 2))
    }

    private mercY(φ: number): number {
        const clamped = Math.max(-this.maxLat, Math.min(this.maxLat, φ))
        return Math.log(Math.tan(Math.PI / 4 + clamped / 2))
    }

    protected project(λ: number, φ: number): [number, number] {
        return [
            λ - this.λ0,
            -(this.mercY(φ) - this.y0)
        ]
    }

    inverse(x: number, y: number): [number, number] {
        const [ux, uy] = this.toUnit(x, y)
        const yMerc = -uy + this.y0
        const φ = 2 * Math.atan(Math.exp(yMerc)) - Math.PI / 2
        const λ = ux + this.λ0
        return [λ / DEG, φ / DEG]
    }
}
