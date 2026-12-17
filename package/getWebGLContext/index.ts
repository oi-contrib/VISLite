import getWebGLContext from "../../src/common/webgl/getWebGLContext"
import type { WebGLmodeType, WebGLContextOptionsType } from "../../types/getWebGLContext"

export default (el: HTMLElement | null, scale: number = 1, mode?: WebGLmodeType, options?: WebGLContextOptionsType) => {
    if (!el) {
        throw new Error("VISLite getWebGLContext:The mount point requires an HTMLElement type but encountered null.")
    }

    const width = el.clientWidth, height = el.clientHeight

    const pixelRatio = options && options.pixelRatio !== undefined && options.pixelRatio > 0
        ? options.pixelRatio
        : 1
    const prepend = options ? options.prepend === true : false
    const context = options && options.context ? options.context : {}

    let ViewCanvas: HTMLCanvasElement | null = null

    const _el = el as any

    // 优先使用 WebGL 专属缓存，避免和 Canvas 画笔共用 _vislite_canvas_ 而互相覆盖
    // 2026年11月25日 于南京
    if (_el._vislite_webgl_canvas_) {
        ViewCanvas = _el._vislite_webgl_canvas_
    }

    // 兼容旧版缓存：老版本把 WebGL 画布存放在 _vislite_canvas_ 上（单个元素，不是数组）
    else if (_el._vislite_canvas_ && !Array.isArray(_el._vislite_canvas_)) {
        ViewCanvas = _el._vislite_canvas_
    }

    // 否则就初始化
    if (!ViewCanvas) {

        ViewCanvas = document.createElement('canvas')

        // 默认仍然追加到末尾；只有显式 prepend 才插到最前面
        if (prepend) {
            el.insertBefore(ViewCanvas, el.firstChild)
        } else {
            el.appendChild(ViewCanvas)
        }

        _el._vislite_webgl_canvas_ = ViewCanvas

        el.setAttribute('vislite', 'WebGL')

    } else if (prepend && ViewCanvas.parentNode === el && el.firstChild !== ViewCanvas) {
        // 复用缓存画布时，如果要求前置且当前不在首位，则调整顺序
        el.insertBefore(ViewCanvas, el.firstChild)
    }

    // 设置画布大小
    const pixelWidth = pixelRatio === 1 ? width : Math.round(width * pixelRatio)
    const pixelHeight = pixelRatio === 1 ? height : Math.round(height * pixelRatio)

    ViewCanvas.style.width = width + "px"
    ViewCanvas.setAttribute('width', pixelWidth + "")

    ViewCanvas.style.height = height + "px"
    ViewCanvas.setAttribute('height', pixelHeight + "")

    if (options && options.zIndex !== undefined) {
        ViewCanvas.style.zIndex = options.zIndex + ""
    }

    // 把 VisLite 自己的开关作为独立参数传入，context 原样透传给 getContext
    return getWebGLContext(ViewCanvas, scale, context, mode, {
        webgl2: options ? options.webgl2 === true : false,
        autoResize: options ? options.autoResize === true : false
    })
}