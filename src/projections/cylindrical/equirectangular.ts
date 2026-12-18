import { BaseProjection, DEG } from "../BaseProjection"
import type { ProjectionOptions } from "../types"

/**
 * 等距圆柱投影（Equirectangular / Plate Carrée）。
 *
 * 经度、纬度线性映射到平面，是旧版 `Mercator`（src/Mercator.ts）的真实算法。
 * 历史实现对 x 乘了 0.8 的横向压缩系数，这里通过 xCompression 保留该能力，
 * 默认 1（标准等距圆柱）。
 *
 * 适用：全球/全国概览、经纬度网格直观、数据本身按经纬度存储时的快速绘制；
 * 不适用：需要面积/角度准确的量算，高纬地区面积与形状拉伸明显。
 */
export default class Equirectangular extends BaseProjection {
    constructor(options: ProjectionOptions = {}) {
        super("Equirectangular", options)
    }

    protected project(λ: number, φ: number): [number, number] {
        const compression = this.options.xCompression ?? 1
        return [
            (λ - this.λ0) * compression,
            -(φ - this.φ0)
        ]
    }

    inverse(x: number, y: number): [number, number] {
        const [ux, uy] = this.toUnit(x, y)
        const compression = this.options.xCompression ?? 1
        const λ = ux / compression + this.λ0
        const φ = -uy + this.φ0
        return [λ / DEG, φ / DEG]
    }
}
