/**
 * Canvas绘图类型定义
 * 提供Canvas 2D绘图的各种方法和功能
 */
import CanvasConfigType from "./CanvasConfig"
import GradientType from "./Gradient"

export default interface CanvasType {
    /**
     * 配置画笔
     */
    config(configs: CanvasConfigType): this

    /**
     * 重置
     */
    reset(config?: CanvasConfigType): this

    /**
     * 绘制一个实心文字
     * @param text 需要绘制的文字
     * @param x 绘制位置的x坐标
     * @param y 绘制位置的y坐标
     * @param deg 可选，文字旋转角度（弧度制）
     */
    fillText(text: any, x: number, y: number, deg?: number): this

    /**
     * 绘制一个空心文字
     * @param text 需要绘制的文字
     * @param x 绘制位置的x坐标
     * @param y 绘制位置的y坐标
     * @param deg 可选，文字旋转角度（弧度制）
     */
    strokeText(text: any, x: number, y: number, deg?: number): this

    /**
     * 绘制一个空实心文字
     * @param text 需要绘制的文字
     * @param x 绘制位置的x坐标
     * @param y 绘制位置的y坐标
     * @param deg 可选，文字旋转角度（弧度制）
     */
    fullText(text: any, x: number, y: number, deg?: number): this

    /**
     * 绘制多行实心文字
     * @param contents 需要绘制的文字内容
     * @param x 绘制位置的x坐标
     * @param y 绘制位置的y坐标
     * @param width 绘制区域的宽度，超出会自动换行
     * @param lineHeight 可选，行高倍数，默认1.2
     * @param deg 可选，文字旋转角度（弧度制）
     */
    fillTexts(contents: string, x: number, y: number, width: number, lineHeight?: number, deg?: number): number

    /**
     * 绘制多行空心文字
     * @param contents 需要绘制的文字内容
     * @param x 绘制位置的x坐标
     * @param y 绘制位置的y坐标
     * @param width 绘制区域的宽度，超出会自动换行
     * @param lineHeight 可选，行高倍数，默认1.2
     * @param deg 可选，文字旋转角度（弧度制）
     */
    strokeTexts(contents: string, x: number, y: number, width: number, lineHeight?: number, deg?: number): number

    /**
     * 绘制多行空实心文字
     * @param contents 需要绘制的文字内容
     * @param x 绘制位置的x坐标
     * @param y 绘制位置的y坐标
     * @param width 绘制区域的宽度，超出会自动换行
     * @param lineHeight 可选，行高倍数，默认1.2
     * @param deg 可选，文字旋转角度（弧度制）
     */
    fullTexts(contents: string, x: number, y: number, width: number, lineHeight?: number, deg?: number): number

    /**
     * 计算文字宽
     * @param text 需要计算宽的文字
     */
    textWidth(text: string): number

    /**
     * 绘制一个实心的圆弧
     * @param cx 圆弧的圆心x坐标
     * @param cy 圆弧的圆心y坐标
     * @param r1 圆弧的内半径
     * @param r2 圆弧的外半径
     * @param beginDeg 开始弧度
     * @param deg 跨越弧度
     */
    fillArc(
        cx: number,
        cy: number,
        r1: number,
        r2: number,
        beginDeg: number,
        deg: number
    ): this

    /**
     * 绘制一个空心的圆弧
     * @param cx 圆弧的圆心x坐标
     * @param cy 圆弧的圆心y坐标
     * @param r1 圆弧的内半径
     * @param r2 圆弧的外半径
     * @param beginDeg 开始弧度
     * @param deg 跨越弧度
     */
    strokeArc(
        cx: number,
        cy: number,
        r1: number,
        r2: number,
        beginDeg: number,
        deg: number
    ): this

    /**
     * 绘制一个空实心的圆弧
     * @param cx 圆弧的圆心x坐标
     * @param cy 圆弧的圆心y坐标
     * @param r1 圆弧的内半径
     * @param r2 圆弧的外半径
     * @param beginDeg 开始弧度
     * @param deg 跨越弧度
     */
    fullArc(
        cx: number,
        cy: number,
        r1: number,
        r2: number,
        beginDeg: number,
        deg: number
    ): this

    /**
     * 绘制一个实心的圆
     * @param cx 圆心x坐标
     * @param cy 圆心y坐标
     * @param r 圆的半径
     */
    fillCircle(cx: number, cy: number, r: number): this

    /**
     * 绘制一个空心的圆
     * @param cx 圆心x坐标
     * @param cy 圆心y坐标
     * @param r 圆的半径
     */
    strokeCircle(cx: number, cy: number, r: number): this

    /**
     * 绘制一个空实心的圆
     * @param cx 圆心x坐标
     * @param cy 圆心y坐标
     * @param r 圆的半径
     */
    fullCircle(cx: number, cy: number, r: number): this

    /**
     * 绘制一个实心的矩形
     * @param x 可选，区域左上角X坐标
     * @param y 可选，区域左上角y坐标
     * @param width 可选，区域的宽
     * @param height 可选，区域的高
     */
    fillRect(x: number, y: number, width: number, height: number): this

    /**
     * 绘制一个空心的矩形
     * @param x 可选，区域左上角X坐标
     * @param y 可选，区域左上角y坐标
     * @param width 可选，区域的宽
     * @param height 可选，区域的高
     */
    strokeRect(x: number, y: number, width: number, height: number): this

    /**
     * 绘制一个空实心的矩形
     * @param x 可选，区域左上角X坐标
     * @param y 可选，区域左上角y坐标
     * @param width 可选，区域的宽
     * @param height 可选，区域的高
     */
    fullRect(x: number, y: number, width: number, height: number): this

    /**
     * 开始一段独立的路径
     */
    beginPath(): this

    /**
     * 闭合当前路径，也就是路径首尾闭合
     */
    closePath(): this

    /**
     * 画笔移动到点(x, y)，此时笔离开了画布
     */
    moveTo(x: number, y: number): this

    /**
     * 画笔移动到点(x, y)，此时笔没有离开画布
     */
    lineTo(x: number, y: number): this

    /**
     * 以(cx, cy)为圆心，半径r，从弧度beginDeg开始，跨越弧度deg画弧，此时笔没有离开画布
     */
    arc(cx: number, cy: number, r: number, beginDeg: number, deg: number): this

    /**
     * 把当前路径包裹的区域填充颜色
     */
    fill(): this

    /**
     * 把当前路径上色（轮廓线）
     */
    stroke(): this

    /**
     * 把当前路径画上轮廓线并填充颜色到当前路径所包裹的区域
     */
    full(): this

    /**
     * 二次贝塞尔曲线到
     * @param cpx 控制点x坐标
     * @param cpy 控制点y坐标
     * @param x 终点x坐标
     * @param y 终点y坐标
     */
    quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): this

    /**
     * 三次贝塞尔曲线到
     * @param cpx1 控制点1的x坐标
     * @param cpy1 控制点1的y坐标
     * @param cpx2 控制点2的x坐标
     * @param cpy2 控制点2的y坐标
     * @param x 终点x坐标
     * @param y 终点y坐标
     */
    bezierCurveTo(
        cp1x: number,
        cp1y: number,
        cp2x: number,
        cp2y: number,
        x: number,
        y: number
    ): this

    /**
     * 保存当前的绘图状态
     */
    save(): this

    /**
     * 恢复之前保存的绘图状态
     */
    restore(): this

    /**
     * 生成裁剪区域
     */
    clip(): this

    /**
     * 擦除画笔上的一个矩形区域
     * @param x 区域左上角X坐标
     * @param y 区域左上角y坐标
     * @param w 区域的宽
     * @param h 区域的高
     */
    clearRect(x: number, y: number, w: number, h: number): this

    /**
     * 擦除画笔上的一个圆形区域
     * @param cx 区域中心X坐标
     * @param cy 区域中心Y坐标
     * @param r 区域半径
     */
    clearCircle(cx: number, cy: number, r: number): this

    /**
     * 是否操作只影响区域
     */
    onlyRegion(flag: boolean): this

    /**
     * 是否操作只影响视图
     */
    onlyView(flag: boolean): this

    /**
     * 设置区域
     * 最多支持 15625 个不同区域名，超出后抛错
     */
    setRegion(regionName: string | number): this

    /**
     * 获取区域
     * 没有区域画布、坐标越界或读取失败时，Promise 解析为空字符串
     */
    getRegion(x: number, y: number): Promise<string>

    /**
     * 清空区域映射与区域画布（清空后需要重新绘制才会重新记录区域）
     */
    clearRegion(): this

    /**
     * 把画布变成url
     * @param type 【仅H5端有效】字符串类型，可选，表示要导出的图片格式，默认为 "image/png"（还可以设置为 "image/jpeg"、"image/webp" 等格式）
     * @param encoderOptions 【仅H5端有效】数值类型，可选，用于指定图像的质量，默认0.92，如果设置了该参数，则只对 "image/jpeg" 和 "image/webp" 格式有效，取值范围是 0 到 1 之间，其中 1 表示最高质量，0 表示最低质量。对于 PNG 格式，此参数无效。
     * @param scale 【仅H5端有效】导出倍率，可选。默认导出画布当前像素尺寸（受构造时 scale 影响，默认 2 倍，即实际尺寸是 CSS 尺寸的 2 倍）；传 1 表示按当前像素 1:1 导出
     */
    toDataURL(type?: string, encoderOptions?: number, scale?: number): Promise<string>

    /**
     * 获取原生画笔
     * @param isRegion 是否是区域
     */
    getContext(isRegion?: boolean): CanvasRenderingContext2D | null

    /**
     * 获取画布信息
     */
    getInfo(): {
        width: number
        height: number
    }

    /**
     * 创建线性渐变
     * @param x0 起点
     * @param y0
     * @param x1 终点
     * @param y1
     */
    createLinearGradient(
        x0: number,
        y0: number,
        x1: number,
        y1: number
    ): GradientType<CanvasGradient>

    /**
     * 创建环形渐变
     * @param cx 中心
     * @param cy
     * @param r 半径
     */
    createRadialGradient(cx: number, cy: number, r: number): GradientType<CanvasGradient>

    /**
     * 创建角度渐变
     * @param cx 中心
     * @param cy
     * @param beginDeg 开始弧度
     * @param deg 跨越弧度，可选，默认2PI
     */
    createConicGradient(cx: number, cy: number, beginDeg: number, deg?: number): GradientType<CanvasGradient>

    /**
     * 获取指定位置颜色
     * @param x
     * @param y
     */
    getColor(x: number, y: number): string

    /**
     * 刷新绘制（uni-app 独有）
     * 当前实现返回一个已完成的 Promise，仅用于等待绘制时序。
     * @param reserve 历史兼容参数，当前实现不会使用
     * @param callback 历史兼容参数，当前实现不会调用
     */
    draw(reserve?: boolean, callback?: Function): Promise<any>

    /**
     * 绘制图片
     * 图片加载失败时 Promise 同样会结束，不会一直挂起
     * @param img 需要绘制的图片
     * @param x
     * @param y
     * @param w
     * @param h
     * @param isUniapp 可选，uni-app 下传入已加载的图片对象时设为 true，跳过 URL 异步加载
     */
    drawImage(img: CanvasImageSource | string, x: number, y: number, w: number, h: number, isUniapp?: boolean): Promise<any>

    /**
     * 绑定事件（仅H5可用）
     * @param eventName 事件名称
     * @param callback 回调函数
     */
    bind(eventName: string, callback: (regionName: string, x: number, y: number) => void): this

    /**
     * 解绑事件（仅H5可用），不传递事件名称表示全部解绑
     * @param eventName 事件名称
     */
    off(eventName?: string): this

    /**
     * 销毁画笔（仅H5可用），会解绑事件并移除创建的画布
     */
    destroy(): this

    /**
     * 将画布的坐标原点向左右方向移动dx，向上下方向移动dy
     * @param dx
     * @param dy
     */
    translate(dx: number, dy: number): this

    /**
     * 将画布顺时针旋转deg弧度
     * @param deg 旋转角度（弧度制）
     */
    rotate(deg: number): this

    /**
     * 扩展绘制方法
     * @param methods
     */
    install(methods: {
        [key: string]: Function
    }): this
}
