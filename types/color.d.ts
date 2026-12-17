/**
 * 颜色工具类型定义
 */
declare const color: {

    /**
     * 解析颜色字符串（#rgb / #rgba / #rrggbb / #rrggbbaa / rgb() / rgba() / 常用关键字）
     * @returns [r, g, b, a]，分量 0-255，解析失败回退黑色
     */
    parse(value: string): number[]

    /**
     * 按系数调整明暗
     * @param factor 大于 1 变亮，小于 1 变暗
     * @returns rgb() 字符串
     */
    shade(color: string, factor: number): string

    /**
     * 按比例混合两个颜色
     * @param t 0 表示全取 a，1 表示全取 b
     * @returns rgba() 字符串
     */
    mix(a: string, b: string, t: number): string
}

export declare function parse(value: string): number[]
export declare function shade(color: string, factor: number): string
export declare function mix(a: string, b: string, t: number): string

export default color
