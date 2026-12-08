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
}

/**
 * 获取WebGL上下文对象
 */
export default interface getWebGLContextType {
    (el: HTMLElement | null, scale?: number, mode?: WebGLmodeType, options?: WebGLContextOptionsType): WebGLRenderingContext
}