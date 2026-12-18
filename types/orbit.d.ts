import type OrbitCameraType from "./camera"
import type { CameraProjectionType } from "./camera"

/**
 * 轨道交互真正用到的最小相机接口。
 *
 * 不直接要求完整 OrbitCameraType，这样 renderer3d 的 Camera3D 这类
 * "字段语义相同、但不是同一个类" 的相机也能直接传进来。
 */
export interface OrbitControlCameraType {
    theta: number
    phi: number
    distance: number
    orthoSize: number
    projectionType: CameraProjectionType
    pan(dx: number, dy: number): any
}

/**
 * 轨道交互配置
 */
export interface OrbitControlOptionsType {

    /** 旋转灵敏度，1 表示拖过整个视口高度转 180°，默认 1 */
    rotateSpeed?: number

    /** 滚轮缩放灵敏度，默认 1 */
    zoomSpeed?: number

    /** 最近距离，默认 0.5 */
    minDistance?: number

    /** 最远距离，默认 50 */
    maxDistance?: number

    /**
     * 惯性阻尼，0 表示关闭（默认）。
     * 0.08 ~ 0.2 之间手感比较自然，越大越"滑"
     */
    damping?: number

    /** 是否允许右键/中键拖动平移，默认 false */
    pan?: boolean

    /** 是否响应滚轮，默认 true */
    wheel?: boolean

    /** 是否响应触摸（并设置 touch-action:none），默认 true */
    touch?: boolean

    /** 水平方向反向，默认 false */
    invertX?: boolean

    /** 垂直方向反向，默认 false */
    invertY?: boolean
}

/**
 * 轨道交互控制器
 */
export interface OrbitControlType {

    /** 重新启用交互 */
    enable(): this

    /** 暂停交互（保留当前相机状态） */
    disable(): this

    /** 在外部渲染循环里同步一次阻尼（内部 rAF 已自驱，通常不需要调用） */
    update(delta?: number): this

    /** 解绑全部事件并停止阻尼，卸载时调用 */
    destroy(): void

    /** 当前生效的阻尼系数，只读 */
    readonly damping: number
}

/**
 * 轨道交互：把鼠标/触摸操作转成对相机的 rotate / zoom / pan
 * @param el 绑定的元素
 * @param camera 轨道相机（vislite/camera，或其他字段语义相同的相机）
 * @param options 配置
 */
export declare function orbitControl(el: HTMLElement, camera: OrbitCameraType | OrbitControlCameraType, options?: OrbitControlOptionsType): OrbitControlType

declare const _orbitControl: typeof orbitControl

export default _orbitControl


