import type { WebGLmodeType } from "../../../types/getWebGLContext"

// VisLite 自己的开关单独传入，避免污染要透传给 getContext 的标准属性对象
interface FeaturesType {
    // 可选：优先申请 WebGL2 上下文（失败时仍然回退到 WebGL1 的尝试顺序）
    webgl2?: boolean
    // 可选：容器尺寸变化时自动重设画布缓冲区并重算视口，默认关闭
    autoResize?: boolean
}

export default function (canvas: HTMLCanvasElement, scale: number, opts: WebGLContextAttributes = {}, mode: WebGLmodeType = "scaleToFill", features: FeaturesType = {}) {
    // 按标准顺序逐个尝试，命中即停止
    // （旧版先用 webgl 拿到上下文，又在循环里用 experimental-webgl 覆盖同一个变量，全靠浏览器把两者当同一上下文才没出错）
    const names = features.webgl2 === true
        ? ["webgl2", "webgl", "experimental-webgl", "webkit-3d", "moz-webgl"]
        : ["webgl", "experimental-webgl", "webkit-3d", "moz-webgl"]

    let painter: WebGLRenderingContext | null = null
    for (let i = 0; i < names.length; i++) {
        try {
            painter = canvas.getContext(names[i], opts) as WebGLRenderingContext | null
        } catch (e) {
            painter = null
        }
        if (painter) break
    }
    if (!painter) throw new Error('Non canvas or browser does not support webgl.')

    let currentScale = scale
    let currentMode = mode

    const applyViewport = () => {
        const p = painter as WebGLRenderingContext
        const width = p.canvas.width, height = p.canvas.height

        let scaleX = currentScale, scaleY = currentScale
        if (currentMode == "aspectFit") {
            if (width > height) {
                scaleX *= height / width
            } else if (height > width) {
                scaleY *= width / height
            }
        } else if (currentMode == "aspectFill") {
            if (width > height) {
                scaleY *= width / height
            } else if (height > width) {
                scaleX *= height / width
            }
        }

        const viewWidth = width * scaleX
        const viewHeight = height * scaleY

        p.viewport((width - viewWidth) * 0.5, (height - viewHeight) * 0.5, viewWidth, viewHeight)
    }

    applyViewport()

    // https://developer.mozilla.org/zh-CN/docs/Web/API/WebGLRenderingContext/depthFunc
    painter.depthFunc(painter.LEQUAL)

    // 开启深度计算
    painter.enable(painter.DEPTH_TEST)

    // 在上下文对象上补充 VisLite 扩展方法（非标准属性，不影响 WebGL 本身）
    const context = painter as any

    // 手动重算视口：可以同时更新缩放和填充模式
    // 用不可枚举属性挂载，避免影响 Object.keys / for...in / JSON 序列化等对外行为
    Object.defineProperty(context, 'updateViewport', {
        value: (nextScale?: number, nextMode?: WebGLmodeType) => {
            if (nextScale !== undefined) currentScale = nextScale
            if (nextMode !== undefined) currentMode = nextMode
            applyViewport()
            return context
        },
        enumerable: false,
        writable: true,
        configurable: true
    })

    // 容器尺寸变化监听（可选）
    if (features.autoResize === true) {
        const ratioX = canvas.clientWidth ? canvas.width / canvas.clientWidth : 1
        const ratioY = canvas.clientHeight ? canvas.height / canvas.clientHeight : 1

        const resize = () => {
            const width = canvas.clientWidth, height = canvas.clientHeight
            if (!width || !height) return

            const nextWidth = Math.round(width * ratioX)
            const nextHeight = Math.round(height * ratioY)

            if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
                canvas.width = nextWidth
                canvas.height = nextHeight
                applyViewport()
            }
        }

        let stopAutoResize: (() => void) | null = null

        if (typeof ResizeObserver !== 'undefined') {
            const observer = new ResizeObserver(resize)
            observer.observe(canvas)
            stopAutoResize = () => observer.disconnect()
        } else if (typeof window !== 'undefined') {
            window.addEventListener('resize', resize)
            stopAutoResize = () => window.removeEventListener('resize', resize)
        }

        // 只有开启 autoResize 时才挂 dispose，同样使用不可枚举属性
        Object.defineProperty(context, 'dispose', {
            value: () => {
                if (stopAutoResize) {
                    stopAutoResize()
                    stopAutoResize = null
                }
            },
            enumerable: false,
            writable: true,
            configurable: true
        })
    }

    return context as WebGLRenderingContext
}