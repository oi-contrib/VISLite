import getWebGLContext from "../../package/getWebGLContext/index"

/**
 * getWebGLContext 兼容基线
 * 用 mock getContext 固定画布创建、尺寸、插入顺序、缓存和旧 scale 语义。
 * 后续新增 pixelRatio/prepend 等选项时，这些断言必须继续通过。
 */
describe("getWebGLContext 兼容基线", function () {

    let el: HTMLDivElement
    let lastGL: any

    function createFakeGL(canvas: HTMLCanvasElement) {
        let gl: any = {
            canvas: canvas,
            LEQUAL: 515,
            DEPTH_TEST: 2929,
            viewport: jasmine.createSpy("viewport"),
            depthFunc: jasmine.createSpy("depthFunc"),
            enable: jasmine.createSpy("enable")
        }
        lastGL = gl
        return gl
    }

    function mockGetContext() {
        let prototype: any = HTMLCanvasElement.prototype
        spyOn(prototype, "getContext").and.callFake(function (this: HTMLCanvasElement, name: string) {
            if (name === "2d") return null
            return createFakeGL(this)
        })
    }

    beforeEach(function () {
        el = document.createElement("div")
        el.style.display = "block"
        el.style.width = "200px"
        el.style.height = "100px"
        document.body.appendChild(el)
        lastGL = null
        mockGetContext()
    })

    afterEach(function () {
        if (el && el.parentNode) {
            el.parentNode.removeChild(el)
        }
    })

    it("默认创建画布、设置 CSS/缓冲尺寸并使用旧 scale=1 的视口", function () {
        let gl = getWebGLContext(el, 1)

        let canvas = el.firstChild as HTMLCanvasElement
        expect(el.children.length).toBe(1)
        expect(canvas).toBe(gl.canvas as HTMLCanvasElement)
        expect(canvas.style.width).toBe("200px")
        expect(canvas.style.height).toBe("100px")
        expect(canvas.width).toBe(200)
        expect(canvas.height).toBe(100)
        expect((el as any)._vislite_webgl_canvas_).toBe(canvas)
        expect(el.getAttribute("vislite")).toBe("WebGL")

        expect(lastGL.viewport).toHaveBeenCalledWith(0, 0, 200, 100)
        expect(lastGL.depthFunc).toHaveBeenCalledWith(515)
        expect(lastGL.enable).toHaveBeenCalledWith(2929)
    })

    it("重复调用复用同一个画布，不重复插入", function () {
        let first = getWebGLContext(el, 1)
        let second = getWebGLContext(el, 1)

        expect(el.children.length).toBe(1)
        expect(first.canvas).toBe(second.canvas)
        expect((el as any)._vislite_webgl_canvas_).toBe(el.firstChild as HTMLCanvasElement)
    })

    it("旧 scale 仍只放大 viewport，不放大画布缓冲", function () {
        getWebGLContext(el, 2)

        let canvas = el.firstChild as HTMLCanvasElement
        expect(canvas.width).toBe(200)
        expect(canvas.height).toBe(100)
        expect(lastGL.viewport).toHaveBeenCalledWith(-100, -50, 400, 200)
    })

    it("旧 aspectFill 模式保持原有视口计算", function () {
        getWebGLContext(el, 1, "aspectFill")

        expect(lastGL.viewport).toHaveBeenCalledWith(0, -50, 200, 200)
    })
})
