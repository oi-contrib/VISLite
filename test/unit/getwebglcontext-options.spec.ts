import getWebGLContext from "../../package/getWebGLContext/index"

/**
 * getWebGLContext 新增选项
 * 旧调用路径由 getwebglcontext-compat.spec.ts 锁定，这里只验证显式 options 分支。
 */
describe("getWebGLContext 选项", function () {

    let el: HTMLDivElement
    let lastGL: any
    let contextCalls: any[]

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
        spyOn(prototype, "getContext").and.callFake(function (this: HTMLCanvasElement, name: string, opts: any) {
            contextCalls.push([name, opts])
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
        contextCalls = []
        mockGetContext()
    })

    afterEach(function () {
        if (el && el.parentNode) {
            el.parentNode.removeChild(el)
        }
    })

    it("pixelRatio 只放大画布缓冲，CSS 尺寸不变", function () {
        getWebGLContext(el, 1, undefined, { pixelRatio: 2 })

        let canvas = el.firstChild as HTMLCanvasElement
        expect(canvas.style.width).toBe("200px")
        expect(canvas.style.height).toBe("100px")
        expect(canvas.width).toBe(400)
        expect(canvas.height).toBe(200)
        expect(lastGL.viewport).toHaveBeenCalledWith(0, 0, 400, 200)
    })

    it("pixelRatio 非正数回退为 1", function () {
        getWebGLContext(el, 1, undefined, { pixelRatio: 0 })

        let canvas = el.firstChild as HTMLCanvasElement
        expect(canvas.width).toBe(200)
        expect(canvas.height).toBe(100)
    })

    it("prepend 把新画布插到容器首位，并设置 zIndex", function () {
        let existing = document.createElement("div")
        el.appendChild(existing)

        getWebGLContext(el, 1, undefined, { prepend: true, zIndex: 0 })

        let canvas = el.firstChild as HTMLCanvasElement
        expect(canvas.tagName).toBe("CANVAS")
        expect(canvas.style.zIndex).toBe("0")
        expect(el.children.length).toBe(2)
        expect(el.children[1]).toBe(existing)
    })

    it("复用缓存画布时 prepend 会调整到首位", function () {
        let existing = document.createElement("div")
        el.appendChild(existing)

        getWebGLContext(el, 1)
        expect(el.children.length).toBe(2)
        expect(el.children[0]).toBe(existing)

        getWebGLContext(el, 1, undefined, { prepend: true })
        expect(el.firstChild).toBe((el as any)._vislite_webgl_canvas_)
        expect(el.children[1]).toBe(existing)
    })

    it("默认不设置 zIndex", function () {
        getWebGLContext(el, 1)

        let canvas = el.firstChild as HTMLCanvasElement
        expect(canvas.style.zIndex).toBe("")
    })

    it("context 属性透传给 getContext", function () {
        let context = {
            alpha: true,
            antialias: false,
            premultipliedAlpha: false,
            preserveDrawingBuffer: true
        }

        getWebGLContext(el, 1, undefined, { context: context })

        expect(contextCalls.length).toBeGreaterThan(0)
        for (let index = 0; index < contextCalls.length; index++) {
            expect(contextCalls[index][1]).toEqual(context)
        }
    })
})
