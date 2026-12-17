export type WebGLmodeType = "scaleToFill" | "aspectFit" | "aspectFill"

/**
 * WebGL 画布选项
 */
export interface WebGLContextOptionsType {

    /** 像素比，可选，默认 1；只放大画布缓冲，不影响 CSS 尺寸 */
    pixelRatio?: number

    /** 是否把画布插入到容器首位，可选，默认 false（追加到末尾） */
    prepend?: boolean

    /** 画布 z-index，可选，不传则不设置 */
    zIndex?: number

    /** WebGL 上下文属性，可选，默认 {} */
    context?: WebGLContextAttributes

    /** 是否优先申请 WebGL2 上下文，可选，默认 false（失败时仍会回退到 WebGL1 尝试） */
    webgl2?: boolean

    /** 容器尺寸变化时是否自动重设画布缓冲区并重算视口，可选，默认 false */
    autoResize?: boolean
}

/**
 * VisLite 在 WebGL 上下文对象上补充的扩展方法
 */
export interface WebGLContextExtendType {

    /**
     * 手动重算视口
     * @param scale 新的缩放倍率，可选，不传则沿用上一次
     * @param mode 新的填充模式，可选，不传则沿用上一次
     */
    updateViewport(scale?: number, mode?: WebGLmodeType): WebGLRenderingContext

    /** 停止 autoResize 监听（仅在 options.autoResize 为 true 时存在） */
    dispose?(): void
}

/**
 * 获取WebGL上下文对象
 */
export default interface getWebGLContextType {
    (el: HTMLElement | null, scale?: number, mode?: WebGLmodeType, options?: WebGLContextOptionsType): WebGLRenderingContext & WebGLContextExtendType
}