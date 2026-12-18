/**
 * 屏幕拾取与射线求交类型定义
 * 纯数学，不依赖 DOM，也不依赖具体渲染器
 */

/** 屏幕空间的点 */
export interface ScreenPointType {
    x: number
    y: number
}

/** 屏幕命中结果 */
export interface ScreenHitType {
    /** 命中的 NDC 深度，越小越近 */
    depth: number
    /** 命中处的世界坐标 */
    point: number[]
}

/** 折线命中结果 */
export interface PolylineHitType extends ScreenHitType {
    /** 命中的线段下标 */
    segmentIndex: number
}

/** 轴对齐包围盒 */
export interface BoundsType {
    min: number[]
    max: number[]
}

/**
 * 投影函数：把世界坐标投成 [屏幕 x, 屏幕 y, NDC 深度]
 */
export type ProjectorType = (x: number, y: number, z: number) => number[]

/**
 * 用相机生成投影函数
 * @param camera 只要提供 project(point, width?, height?) 即可
 * @param width 视口宽度（像素模式）
 * @param height 视口高度
 */
export declare function projector(camera: { project(point: number[], width?: number, height?: number): number[] }, width?: number, height?: number): ProjectorType

/** 屏幕空间三角形命中，未命中返回 null */
export declare function screenTriangle(project: ProjectorType, a: number[], b: number[], c: number[], x: number, y: number): ScreenHitType | null

/** 已经投影过的屏幕三角形命中，避免重复投影 */
export declare function screenTriangleProjected(pa: number[], pb: number[], pc: number[], a: number[], b: number[], c: number[], x: number, y: number): ScreenHitType | null

/** 折线命中：按屏幕距离判断，tolerance 单位像素 */
export declare function screenPolyline(screenPoints: ScreenPointType[] | number[][], worldPoints: number[][], depths: number[], x: number, y: number, tolerance?: number): PolylineHitType | null

/** 屏幕点集凸包（Andrew 单调链） */
export declare function hull(points: ScreenPointType[] | number[][]): number[][]

/** 点是否在多边形内（边界算命中） */
export declare function insidePolygon(points: ScreenPointType[] | number[][], x: number, y: number): boolean

/** 射线与三角形求交（Möller–Trumbore），命中返回 t，未命中返回 null */
export declare function rayTriangle(origin: number[], direction: number[], a: number[], b: number[], c: number[]): number | null

/** 线段 eye → target 是否被三角形挡住 */
export declare function segmentTriangle(eye: number[], target: number[], a: number[], b: number[], c: number[]): boolean

/** 线段是否与轴对齐包围盒相交 */
export declare function segmentBox(eye: number[], target: number[], min: number[], max: number[]): boolean

/** 一组点的轴对齐包围盒 */
export declare function bounds(points: number[][]): BoundsType

declare const pick: {
    projector: typeof projector
    screenTriangle: typeof screenTriangle
    screenTriangleProjected: typeof screenTriangleProjected
    screenPolyline: typeof screenPolyline
    hull: typeof hull
    insidePolygon: typeof insidePolygon
    rayTriangle: typeof rayTriangle
    segmentTriangle: typeof segmentTriangle
    segmentBox: typeof segmentBox
    bounds: typeof bounds
}

export default pick
