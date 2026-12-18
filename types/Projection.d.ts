/**
 * 地图投影相关公共类型（手写声明，随 types 目录发布，不依赖 src）
 */

/**
 * 投影类型联合。
 * 只保留数据可视化常用投影：
 * - eoap：等角斜方位（球极）
 * - mercator：墨卡托（Web Mercator）
 * - orthographic：斜轴正射
 * - equirectangular：等距圆柱
 * - albersEqualArea：阿尔伯斯等积圆锥
 */
export type ProjectionType =
    | "eoap"
    | "mercator"
    | "orthographic"
    | "equirectangular"
    | "albersEqualArea"

/**
 * 投影构造参数（全部可选，未传时使用各投影默认值）。
 */
export interface ProjectionOptions {
    /** 投影中心 [经度, 纬度]，默认 [107, 36] */
    center?: [number, number]

    /**
     * 像素缩放倍数（与 earthRadius 相乘得到实际半径 R）。
     * 兼容旧构造：new Mercator(scale) 时内部使用 earthRadius = 100 * scale。
     */
    scale?: number

    /** 地球半径（投影单位）；fit 自适应时内部按 1 计算，直接绘制可用 6378137 等真实米制半径 */
    earthRadius?: number

    /** Web Mercator 纬度截断（度），默认 85.05112878 */
    maxLatitude?: number

    /** 圆锥投影的两条标准纬线 [φ1, φ2]（度） */
    standardParallels?: [number, number]

    /** 中央经线（度），圆锥/横轴/世界投影使用 */
    centralMeridian?: number

    /** 原点纬度（度） */
    latitudeOfOrigin?: number

    /**
     * 等距圆柱的横向压缩系数（历史兼容）。
     * 旧 Mercator 线性实现使用 0.8；标准等距圆柱为 1。
     */
    xCompression?: number
}

/**
 * MapConfig.projection 配置对象。
 */
export interface ProjectionConfig extends ProjectionOptions {
    /** 投影类型；不传时沿用 api 字段或默认 equirectangular */
    type?: ProjectionType | string
}

/**
 * 坐标加密/纠偏函数（如 GCJ-02、BD-09）。
 * 输入输出均为 [经度, 纬度]（度）。
 */
export type CoordTransform = (longitude: number, latitude: number) => [number, number]
