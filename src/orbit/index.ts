import type OrbitCameraType from "../../types/camera"
import type { OrbitControlType, OrbitControlOptionsType, OrbitControlCameraType } from "../../types/orbit"

const PI = Math.PI

/**
 * 轨道交互：把鼠标/触摸操作变成对相机（vislite/camera 的 OrbitCamera）的 rotate / zoom / pan 调用
 *
 * 方向约定（写死在这里，全生态统一）：
 *   画面跟着手指走 —— 向右拖动，物体跟着往右转；向下拖动，看到物体顶部。
 *   对应到相机就是 rotate(-dx·k, -dy·k)：theta 往负方向走、phi 往负方向走（相机升高）。
 *   历史上"鼠标方向反了"反复出现，根因是每处手写绑定时符号各写各的，这里收敛成一处。
 *
 * 用法：
 *   const control = orbitControl(el, camera, { damping: 0.12 })
 *   control.destroy()   // 卸载时调用，解绑全部事件
 */
export default function orbitControl(
    el: HTMLElement,
    camera: OrbitCameraType | OrbitControlCameraType,
    options: OrbitControlOptionsType = {}
): OrbitControlType {

    const rotateSpeed = options.rotateSpeed !== undefined ? options.rotateSpeed : 1
    const zoomSpeed = options.zoomSpeed !== undefined ? options.zoomSpeed : 1
    const minDistance = options.minDistance !== undefined ? options.minDistance : 0.5
    const maxDistance = options.maxDistance !== undefined ? options.maxDistance : 50
    const damping = options.damping !== undefined && options.damping > 0
        ? Math.min(0.95, options.damping)
        : 0
    const panEnabled = options.pan === true
    const wheelEnabled = options.wheel !== false
    const touchEnabled = options.touch !== false
    const invertX = options.invertX === true
    const invertY = options.invertY === true

    // 目标状态（开启阻尼后，相机逐步逼近它）
    let targetTheta = camera.theta
    let targetPhi = camera.phi
    let targetDistance = camera.distance
    let targetOrthoSize = camera.orthoSize

    let enabled = true
    let destroyed = false

    // 当前按下的指针：单指旋转，双指缩放/平移
    const pointers: { [id: string]: { x: number, y: number } } = {}
    let pointerCount = 0
    let lastX = 0
    let lastY = 0
    let lastSpan = 0
    let lastMidX = 0
    let lastMidY = 0
    let dragging = false
    let panning = false

    let frame: number | null = null

    const clampDistance = function (value: number) {
        if (value < minDistance) return minDistance
        if (value > maxDistance) return maxDistance
        return value
    }

    const clampOrthoSize = function (value: number) {
        if (value < 0.001) return 0.001
        if (value > 10000) return 10000
        return value
    }

    const apply = function () {
        camera.theta = targetTheta
        camera.phi = targetPhi
        camera.distance = targetDistance
        if (camera.projectionType === "orthographic") {
            camera.orthoSize = targetOrthoSize
        }
    }

    // 阻尼：每帧把相机往目标状态推一段，剩余量小于阈值就收尾
    const tick = function () {
        frame = null
        if (destroyed) return

        const ratio = 1 - damping

        camera.theta += (targetTheta - camera.theta) * ratio
        camera.phi += (targetPhi - camera.phi) * ratio
        camera.distance += (targetDistance - camera.distance) * ratio

        const ortho = camera.projectionType === "orthographic"
        if (ortho) {
            camera.orthoSize += (targetOrthoSize - camera.orthoSize) * ratio
        }

        const epsilon = 0.0002
        const done = Math.abs(targetTheta - camera.theta) < epsilon &&
            Math.abs(targetPhi - camera.phi) < epsilon &&
            Math.abs(targetDistance - camera.distance) < epsilon &&
            (!ortho || Math.abs(targetOrthoSize - camera.orthoSize) < epsilon)

        if (done) {
            apply()
            return
        }

        frame = requestAnimationFrame(tick)
    }

    const flush = function () {
        if (damping <= 0) {
            apply()
            return
        }
        if (frame === null) frame = requestAnimationFrame(tick)
    }

    const rotateBy = function (dx: number, dy: number) {
        const rect = el.getBoundingClientRect()
        const k = (PI / Math.max(1, rect.height || 1)) * rotateSpeed

        targetTheta -= (invertX ? -dx : dx) * k
        targetPhi -= (invertY ? -dy : dy) * k

        // 俯仰角夹紧，避免翻到背面导致视图矩阵退化
        if (targetPhi < 0.001) targetPhi = 0.001
        if (targetPhi > PI - 0.001) targetPhi = PI - 0.001

        flush()
    }

    const zoomBy = function (delta: number) {
        const factor = Math.exp(delta * 0.0012 * zoomSpeed)
        if (camera.projectionType === "orthographic") {
            targetOrthoSize = clampOrthoSize(targetOrthoSize * factor)
        } else {
            targetDistance = clampDistance(targetDistance * factor)
        }
        flush()
    }

    const panBy = function (dx: number, dy: number) {
        camera.pan(dx, dy)
    }

    // ---- 事件 ----

    const onPointerDown = function (event: PointerEvent) {
        if (!enabled) return
        if (event.pointerType === "mouse" && event.button !== 0 && !panEnabled) return

        pointers[event.pointerId] = { x: event.clientX, y: event.clientY }
        pointerCount += 1

        // 每次重新按下都从相机当前值接着算，避免阻尼期间累积误差
        targetTheta = camera.theta
        targetPhi = camera.phi
        targetDistance = camera.distance
        targetOrthoSize = camera.orthoSize

        if (pointerCount === 1) {
            dragging = true
            panning = panEnabled && event.pointerType === "mouse" && event.button !== 0
            lastX = event.clientX
            lastY = event.clientY
        } else if (pointerCount === 2) {
            const ids = Object.keys(pointers)
            const a = pointers[ids[0]]
            const b = pointers[ids[1]]
            lastSpan = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
            lastMidX = (a.x + b.x) * 0.5
            lastMidY = (a.y + b.y) * 0.5
            dragging = false
        }

        if (el.setPointerCapture) {
            try {
                el.setPointerCapture(event.pointerId)
            } catch (error) {
                // 某些浏览器对已释放的指针会抛错，忽略即可
            }
        }
    }

    const onPointerMove = function (event: PointerEvent) {
        if (!enabled) return
        if (!pointers[event.pointerId]) return

        pointers[event.pointerId] = { x: event.clientX, y: event.clientY }

        if (pointerCount >= 2) {
            const ids = Object.keys(pointers)
            const a = pointers[ids[0]]
            const b = pointers[ids[1]]
            const span = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
            const midX = (a.x + b.x) * 0.5
            const midY = (a.y + b.y) * 0.5

            if (lastSpan > 0 && span > 0) {
                const factor = lastSpan / span
                if (camera.projectionType === "orthographic") {
                    targetOrthoSize = clampOrthoSize(targetOrthoSize * factor)
                } else {
                    targetDistance = clampDistance(targetDistance * factor)
                }
                flush()
            }

            if (panEnabled) {
                panBy(midX - lastMidX, lastMidY - midY)
            }

            lastSpan = span
            lastMidX = midX
            lastMidY = midY
            return
        }

        if (!dragging) return

        const dx = event.clientX - lastX
        const dy = event.clientY - lastY

        lastX = event.clientX
        lastY = event.clientY

        if (panning) {
            panBy(dx, dy)
            return
        }

        // 触摸时单指旋转同样遵循"画面跟手"
        rotateBy(dx, dy)
    }

    const onPointerUp = function (event: PointerEvent) {
        if (!pointers[event.pointerId]) return

        delete pointers[event.pointerId]
        pointerCount = Math.max(0, pointerCount - 1)

        if (pointerCount === 0) {
            dragging = false
            panning = false
        } else if (pointerCount === 1) {
            const ids = Object.keys(pointers)
            const rest = pointers[ids[0]]
            lastX = rest.x
            lastY = rest.y
            dragging = true
            panning = false
        }
    }

    const onWheel = function (event: WheelEvent) {
        if (!enabled || !wheelEnabled) return
        event.preventDefault()
        zoomBy(event.deltaY)
    }

    const onContextMenu = function (event: MouseEvent) {
        // 右键用于平移，屏蔽右键菜单
        if (panEnabled) event.preventDefault()
    }

    const bind = function () {
        el.addEventListener("pointerdown", onPointerDown)
        el.addEventListener("pointermove", onPointerMove)
        el.addEventListener("pointerup", onPointerUp)
        el.addEventListener("pointercancel", onPointerUp)
        el.addEventListener("wheel", onWheel, { passive: false })
        el.addEventListener("contextmenu", onContextMenu)

        if (touchEnabled) el.style.touchAction = "none"
    }

    const unbind = function () {
        el.removeEventListener("pointerdown", onPointerDown)
        el.removeEventListener("pointermove", onPointerMove)
        el.removeEventListener("pointerup", onPointerUp)
        el.removeEventListener("pointercancel", onPointerUp)
        el.removeEventListener("wheel", onWheel)
        el.removeEventListener("contextmenu", onContextMenu)

        if (touchEnabled) el.style.touchAction = ""
    }

    bind()

    const control: OrbitControlType = {
        enable() {
            if (enabled) return control
            enabled = true
            bind()
            return control
        },
        disable() {
            if (!enabled) return control
            enabled = false
            unbind()
            return control
        },
        update() {
            // 阻尼由内部 rAF 驱动；这里只是给外部渲染循环一个同步入口
            if (damping > 0 && frame === null && (
                Math.abs(targetTheta - camera.theta) > 0.0002 ||
                Math.abs(targetPhi - camera.phi) > 0.0002 ||
                Math.abs(targetDistance - camera.distance) > 0.0002 ||
                (camera.projectionType === "orthographic" &&
                    Math.abs(targetOrthoSize - camera.orthoSize) > 0.0002)
            )) {
                frame = requestAnimationFrame(tick)
            }
            return control
        },
        destroy() {
            destroyed = true
            enabled = false
            unbind()

            if (frame !== null) {
                cancelAnimationFrame(frame)
                frame = null
            }

            for (const id in pointers) delete pointers[id]
            pointerCount = 0
        },
        get damping() {
            return damping
        }
    } as OrbitControlType

    return control
}



