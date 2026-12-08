/**
 * WebGL 轨道控制
 * --------------------------------------------------------
 * 只维护 yaw / pitch / distance 三个观察参数，不依赖矩阵库，也不负责绘制。
 * 支持鼠标拖拽旋转、滚轮缩放、双指旋转和双指缩放。
 *
 * 用法：
 *   var orbit = window.createOrbitControls(canvas, {
 *       yaw: 0.6, pitch: 0.35, distance: 5,
 *       minDistance: 2, maxDistance: 12,
 *       onChange: function (state) { render(); }
 *   });
 *
 *   // render 里读取：
 *   var state = orbit.getState();
 *   // 用你自己的 Matrix4 组合：
 *   // rotateY(state.yaw) -> rotateX(state.pitch) -> translate(0, 0, -state.distance)
 *
 *   orbit.setState({ distance: 8 });
 *   orbit.destroy();
 */
(function (global) {

    function clamp(value, min, max) {
        return value < min ? min : (value > max ? max : value);
    }

    function createOrbitControls(target, options) {
        var el = target && target.canvas ? target.canvas : target;
        if (!el || typeof el.addEventListener !== "function") {
            throw new Error("createOrbitControls 需要一个 DOM 元素或 WebGL 上下文");
        }

        options = options || {};

        var state = {
            yaw: options.yaw == null ? 0.6 : options.yaw,
            pitch: options.pitch == null ? 0.35 : options.pitch,
            distance: options.distance == null ? 5 : options.distance
        };
        var rotateSpeed = options.rotateSpeed == null ? 0.008 : options.rotateSpeed;
        var minPitch = -Math.PI / 2 + 0.05;
        var maxPitch = Math.PI / 2 - 0.05;
        var minDistance = options.minDistance == null ? 1 : options.minDistance;
        var maxDistance = options.maxDistance == null ? 50 : options.maxDistance;
        var onChange = typeof options.onChange === "function" ? options.onChange : null;
        var pointers = {};
        var pointerCount = 0;
        var pinchDistance = 0;
        var pinchStartDistance = 0;
        var oldTouchAction = el.style.touchAction;

        el.style.touchAction = "none";

        function getState() {
            return {
                yaw: state.yaw,
                pitch: state.pitch,
                distance: state.distance
            };
        }

        function emit() {
            if (onChange) onChange(getState());
        }

        function updatePointer(event) {
            pointers[event.pointerId] = { x: event.clientX, y: event.clientY };
        }

        function pointerList() {
            var result = [];
            for (var id in pointers) {
                if (Object.prototype.hasOwnProperty.call(pointers, id)) result.push(pointers[id]);
            }
            return result;
        }

        function distanceBetween(a, b) {
            var dx = a.x - b.x;
            var dy = a.y - b.y;
            return Math.sqrt(dx * dx + dy * dy);
        }

        function onPointerDown(event) {
            if (event.button != null && event.button !== 0) return;

            updatePointer(event);
            pointerCount = pointerList().length;

            if (el.setPointerCapture) {
                try { el.setPointerCapture(event.pointerId); } catch (e) { }
            }

            if (pointerCount === 1) {
                if (options.cursor !== false) el.style.cursor = "grabbing";
            } else if (pointerCount === 2) {
                var points = pointerList();
                pinchDistance = distanceBetween(points[0], points[1]);
                pinchStartDistance = state.distance;
            }

            emit();
        }

        function onPointerMove(event) {
            if (!pointers[event.pointerId]) return;

            var previous = pointers[event.pointerId];
            var dx = event.clientX - previous.x;
            var dy = event.clientY - previous.y;

            updatePointer(event);

            var points = pointerList();

            if (points.length === 1) {
                state.yaw += dx * rotateSpeed;
                state.pitch = clamp(state.pitch + dy * rotateSpeed, minPitch, maxPitch);
                emit();
            } else if (points.length === 2) {
                var nextDistance = distanceBetween(points[0], points[1]);
                if (pinchDistance > 0 && nextDistance > 0) {
                    state.distance = clamp(
                        pinchStartDistance * (pinchDistance / nextDistance),
                        minDistance,
                        maxDistance
                    );
                    emit();
                }
            }
        }

        function onPointerUp(event) {
            delete pointers[event.pointerId];
            pointerCount = pointerList().length;
            pinchDistance = 0;

            if (el.releasePointerCapture) {
                try { el.releasePointerCapture(event.pointerId); } catch (e) { }
            }

            if (!pointerCount) {
                if (options.cursor !== false) el.style.cursor = "";
            }
        }

        function onWheel(event) {
            event.preventDefault();
            state.distance = clamp(
                state.distance * Math.exp(event.deltaY * 0.001),
                minDistance,
                maxDistance
            );
            emit();
        }

        el.addEventListener("pointerdown", onPointerDown);
        el.addEventListener("pointermove", onPointerMove);
        el.addEventListener("pointerup", onPointerUp);
        el.addEventListener("pointercancel", onPointerUp);
        el.addEventListener("wheel", onWheel, { passive: false });

        if (options.cursor !== false) el.style.cursor = "grab";

        return {
            getState: getState,

            setState: function (next, silent) {
                if (!next) return getState();
                if (next.yaw != null) state.yaw = next.yaw;
                if (next.pitch != null) state.pitch = clamp(next.pitch, minPitch, maxPitch);
                if (next.distance != null) state.distance = clamp(next.distance, minDistance, maxDistance);
                if (!silent) emit();
                return getState();
            },

            destroy: function () {
                el.removeEventListener("pointerdown", onPointerDown);
                el.removeEventListener("pointermove", onPointerMove);
                el.removeEventListener("pointerup", onPointerUp);
                el.removeEventListener("pointercancel", onPointerUp);
                el.removeEventListener("wheel", onWheel);
                el.style.touchAction = oldTouchAction;
                if (options.cursor !== false) el.style.cursor = "";
                pointers = {};
                pointerCount = 0;
            }
        };
    }

    global.createOrbitControls = createOrbitControls;

})(window);
