const COLOR_NAMES: { [name: string]: string } = {
    black: "#000000",
    white: "#ffffff",
    red: "#ff0000",
    green: "#008000",
    blue: "#0000ff",
    yellow: "#ffff00",
    orange: "#ffa500",
    gray: "#808080",
    grey: "#808080",
    transparent: "rgba(0,0,0,0)"
}

function clamp(value: number) {
    if (value < 0) return 0
    if (value > 255) return 255
    return Math.round(value)
}

/**
 * 颜色解析
 * 支持 #rgb / #rgba / #rrggbb / #rrggbbaa / rgb() / rgba() / 少量常用关键字
 * 返回 [r, g, b, a]，分量范围 0-255；解析失败回退黑色
 */
function parse(color: string): number[] {
    if (!color) return [0, 0, 0, 255]

    let value = String(color).trim().toLowerCase()

    if (COLOR_NAMES[value]) value = COLOR_NAMES[value]

    if (value.charAt(0) === "#") {
        const hex = value.slice(1)

        const read = function (text: string) {
            const result = parseInt(text, 16)
            return isNaN(result) ? 0 : result
        }

        if (hex.length === 3 || hex.length === 4) {
            const r = read(hex.charAt(0) + hex.charAt(0))
            const g = read(hex.charAt(1) + hex.charAt(1))
            const b = read(hex.charAt(2) + hex.charAt(2))
            if (isNaN(r) || isNaN(g) || isNaN(b)) return [0, 0, 0, 255]
            const a = hex.length === 4
                ? read(hex.charAt(3) + hex.charAt(3))
                : 255
            return [r, g, b, a]
        }

        if (hex.length === 6 || hex.length === 8) {
            const r = read(hex.slice(0, 2))
            const g = read(hex.slice(2, 4))
            const b = read(hex.slice(4, 6))
            if (isNaN(r) || isNaN(g) || isNaN(b)) return [0, 0, 0, 255]
            const a = hex.length === 8
                ? read(hex.slice(6, 8))
                : 255
            return [r, g, b, a]
        }

        return [0, 0, 0, 255]
    }

    const match = value.match(/^rgba?\(([^)]+)\)$/)
    if (match) {
        const parts = match[1].split(",")
        if (parts.length >= 3) {
            const alpha = parts.length >= 4
                ? clamp(parseFloat(parts[3]) * 255)
                : 255
            return [
                clamp(parseFloat(parts[0])),
                clamp(parseFloat(parts[1])),
                clamp(parseFloat(parts[2])),
                alpha
            ]
        }
    }

    return [0, 0, 0, 255]
}

/** 按系数调整明暗，返回 rgb() 字符串（系数大于 1 变亮，小于 1 变暗） */
function shade(color: string, factor: number): string {
    const rgb = parse(color)

    return "rgb(" +
        clamp(rgb[0] * factor) + ", " +
        clamp(rgb[1] * factor) + ", " +
        clamp(rgb[2] * factor) +
        ")"
}

/** 按比例混合两个颜色，t 从 0（全 a）到 1（全 b），返回 rgba() 字符串 */
function mix(a: string, b: string, t: number): string {
    const left = parse(a)
    const right = parse(b)
    const ratio = t < 0 ? 0 : (t > 1 ? 1 : t)

    const channel = function (index: number) {
        return Math.round(left[index] + (right[index] - left[index]) * ratio)
    }

    return "rgba(" + channel(0) + ", " + channel(1) + ", " + channel(2) + ", " + +(channel(3) / 255).toFixed(3) + ")"
}

export default {
    parse,
    shade,
    mix
}
