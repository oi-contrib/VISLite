import type Matrix4Type from "./Matrix4"

/**
 * 投影方式
 * perspective：标准透视投影；orthographic：正交投影（工程制图、无透视变形）
 */
export type CameraProjectionType = "perspective" | "orthographic"

/**
 * 轨道相机选项
 */
export interface OrbitCameraOptionsType {

    /** 观察目标点，默认 [0, 0, 0] */
    target?: number[]

    /** 相机到目标点的距离，默认 5 */
    distance?: number

    /** 水平角（弧度），默认 PI/4 */
    theta?: number

    /** 垂直角（弧度，从 +y 轴开始），默认 PI/3 */
    phi?: number

    /** 垂直视场角（弧度），默认 PI/4 */
    fov?: number

    /** 宽高比，默认 1 */
    aspect?: number

    /** 近裁剪面，默认 0.1 */
    near?: number

    /** 远裁剪面，默认 1000 */
    far?: number

    /** 正交投影的半高，默认 2.5 */
    orthoSize?: number

    /** 投影方式，默认 "perspective" */
    projection?: CameraProjectionType
}

/**
 * 轨道相机
 * 围绕目标点用球坐标定位，鼠标拖动改 theta/phi，滚轮改 distance
 */
export default interface OrbitCameraType {

    /** 观察目标点 */
    target: number[]

    /** 相机到目标点的距离 */
    distance: number

    /** 水平角（弧度） */
    theta: number

    /** 垂直角（弧度，从 +y 轴量起） */
    phi: number

    /** 垂直视场角（弧度） */
    fov: number

    /** 宽高比 */
    aspect: number

    /** 近裁剪面 */
    near: number

    /** 远裁剪面 */
    far: number

    /** 正交投影的半高 */
    orthoSize: number

    /** 当前投影方式 */
    projectionType: CameraProjectionType

    /** 当前相机位置 */
    eye(): number[]

    /** 设置视口尺寸（只更新宽高比） */
    setSize(width: number, height: number): this

    /** 切换投影方式，可同时指定正交半高 */
    setProjection(kind: CameraProjectionType, orthoSize?: number): this

    /**
     * 旋转视角
     * @param dTheta 水平角增量
     * @param dPhi 垂直角增量，可选，默认 0
     */
    rotate(dTheta: number, dPhi?: number): this

    /**
     * 缩放（按倍率；透视改 distance，正交改 orthoSize）
     * @param scale 倍率，小于 1 拉近，大于 1 推远
     */
    zoom(scale: number): this

    /** 缩放到指定距离 */
    zoomTo(distance: number): this

    /**
     * 平移目标点（拖动画面）
     * @param dx 横向像素增量
     * @param dy 纵向像素增量
     */
    pan(dx: number, dy: number): this

    /**
     * 根据包围盒自动定位
     * @param min 包围盒最小点
     * @param max 包围盒最大点
     * @param padding 边距系数，默认 1.2
     */
    fit(min: number[], max: number[], padding?: number): this

    /** 视图矩阵 */
    view(): Matrix4Type

    /**
     * 投影矩阵
     * @param kind 投影方式，缺省用 projectionType
     * @param orthoSize 正交半高，缺省用 this.orthoSize
     */
    projection(kind?: CameraProjectionType, orthoSize?: number): Matrix4Type

    /** 投影矩阵 × 视图矩阵 */
    matrix(kind?: CameraProjectionType, orthoSize?: number): Matrix4Type

    /** 投影矩阵 × 视图矩阵 的列主序扁平数组 */
    matrixValues(kind?: CameraProjectionType, orthoSize?: number): number[]

    /**
     * 世界坐标 → 屏幕
     * 给了 width/height 返回像素坐标（y 向下），否则返回 NDC，第三项都是 NDC 深度
     */
    project(point: number[] | { x: number, y: number, z: number }, width?: number, height?: number): number[]
}

/**
 * 轨道相机（可直接 new，得到 OrbitCameraType 的一个实现）
 */
export default class OrbitCamera implements OrbitCameraType {

    constructor(options?: OrbitCameraOptionsType)

    target: number[]
    distance: number
    theta: number
    phi: number
    fov: number
    aspect: number
    near: number
    far: number
    orthoSize: number
    projectionType: CameraProjectionType

    eye(): number[]
    setSize(width: number, height: number): this
    setProjection(kind: CameraProjectionType, orthoSize?: number): this
    rotate(dTheta: number, dPhi?: number): this
    zoom(scale: number): this
    zoomTo(distance: number): this
    pan(dx: number, dy: number): this
    fit(min: number[], max: number[], padding?: number): this
    view(): Matrix4Type
    projection(kind?: CameraProjectionType, orthoSize?: number): Matrix4Type
    matrix(kind?: CameraProjectionType, orthoSize?: number): Matrix4Type
    matrixValues(kind?: CameraProjectionType, orthoSize?: number): number[]
    project(point: number[] | { x: number, y: number, z: number }, width?: number, height?: number): number[]
}
