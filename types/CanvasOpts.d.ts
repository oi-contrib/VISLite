export default interface CanvasOptsType {

    // https://html.spec.whatwg.org/multipage/canvas.html#concept-canvas-will-read-frequently
    willReadFrequently?: boolean

    /** 是否保留 alpha 通道，默认 true（同 Canvas 2D 上下文） */
    alpha?: boolean

}