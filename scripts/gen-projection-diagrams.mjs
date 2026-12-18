/**
 * 生成投影大类的静态轴测示意图（教材风矢量 SVG）。
 *
 * 输出到 docs/images/projections/<category>.svg：
 *   cylindrical / conic / azimuthal / transverse / pseudocylindrical
 *
 * 这些是「球 + 投影面」的几何示意，不依赖地理数据；
 * 具体某投影的真实世界轮廓预览由 gen-projection-previews.mjs 生成。
 *
 * 运行：node scripts/gen-projection-diagrams.mjs
 */
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const OUT_DIR = path.resolve(__dirname, "../docs/images/projections")
fs.mkdirSync(OUT_DIR, { recursive: true })

const D2R = Math.PI / 180
const W = 720
const H = 486
const CX = 250
const CY = 252
const R = 124
const TILT = 16 * D2R
const CT = Math.cos(TILT)
const ST = Math.sin(TILT)

// 3D 球面坐标 -> 屏幕（y 北向上，z 朝向观察者）
const P = (x, y, z) => [CX + x, CY - (y * CT - z * ST)]
const sph = (lat, lon) => {
    const p = lat * D2R
    const l = lon * D2R
    return [
        R * Math.cos(p) * Math.cos(l),
        R * Math.sin(p),
        R * Math.cos(p) * Math.sin(l)
    ]
}

function pathFrom3D(points, { stroke = "#5b6b85", sw = 1.2, dash = "", fill = "none" } = {}) {
    let d = ""
    points.forEach((p, i) => {
        const [X, Y] = P(...p)
        d += `${i ? "L" : "M"}${X.toFixed(1)} ${Y.toFixed(1)} `
    })
    return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`
}

// 纬线：前半实线、后半虚线
function parallel(phi, { sw = 1.1, stroke = "#c3ccdb", front = "#8fa0bb" } = {}) {
    let out = ""
    let seg = []
    const flush = () => {
        if (seg.length > 1) out += pathFrom3D(seg, { stroke: front, sw })
        seg = []
    }
    for (let l = -180; l <= 180; l += 2) {
        const q = sph(phi, l)
        if (q[2] >= 0) seg.push(q)
        else flush()
    }
    flush()
    return out
}

// 经线
function meridian(lon, { sw = 1, stroke = "#d3dbe8" } = {}) {
    let out = ""
    let seg = []
    const flush = () => {
        if (seg.length > 1) out += pathFrom3D(seg, { stroke, sw })
        seg = []
    }
    for (let p = -90; p <= 90; p += 2) {
        const q = sph(p, lon)
        if (q[2] >= 0) seg.push(q)
        else flush()
    }
    flush()
    return out
}

function globe({ highlightLat = null, highlightLon = null } = {}) {
    let g = `<circle cx="${CX}" cy="${CY}" r="${R}" fill="#fbfcfe" stroke="#33415c" stroke-width="2"/>`
    for (let l = -150; l <= 180; l += 30) g += meridian(l)
    for (const la of [-60, -30, 0, 30, 60]) {
        g += parallel(la, la === 0
            ? { stroke: "#1f6feb", front: "#1f6feb", sw: 1.8 }
            : {})
    }
    if (highlightLat !== null) {
        g += parallel(highlightLat, { stroke: "#e08a1e", front: "#e08a1e", sw: 2.2 })
    }
    if (highlightLon !== null) {
        g += meridian(highlightLon, { stroke: "#e08a1e", sw: 2.2 })
    }
    return g
}

// 标题与底部说明统一放到文档 HTML 图注中，避免图内文字与椭圆重叠、
// 也避免和页面 h2 重复；这里保留函数签名但不输出文字。
function caption() {
    return ""
}

function title() {
    return ""
}

// 直立圆柱（切于赤道）
function cylindrical() {
    const rc = R * 1.16
    const hh = R * 1.22
    const topY = CY - hh * CT
    const botY = CY + hh * CT
    const ry = rc * ST
    let s = title("圆柱投影：球面切于（或割于）圆柱面，展开为矩形")
    // 柱体填充
    s += `<path d="M${CX - rc} ${topY} L${CX - rc} ${botY} A${rc} ${ry} 0 0 0 ${CX + rc} ${botY} L${CX + rc} ${topY} A${rc} ${ry} 0 0 1 ${CX - rc} ${topY} Z" fill="rgba(31,111,235,0.06)"/>`
    s += globe()
    // 柱轮廓
    s += `<line x1="${CX - rc}" y1="${topY}" x2="${CX - rc}" y2="${botY}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<line x1="${CX + rc}" y1="${topY}" x2="${CX + rc}" y2="${botY}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<ellipse cx="${CX}" cy="${topY}" rx="${rc}" ry="${ry}" fill="none" stroke="#9aa7bd" stroke-width="1.2" stroke-dasharray="6 5"/>`
    s += `<ellipse cx="${CX}" cy="${botY}" rx="${rc}" ry="${ry}" fill="none" stroke="#33415c" stroke-width="1.6"/>`
    s += `<text x="${CX + rc + 12}" y="${CY}" font-size="15" fill="#1f6feb">赤道（标准纬线）</text>`
    s += caption("经线为平行直线、纬线为水平直线；适合世界地图与航海图")
    return wrap(s)
}

// 圆锥（割于 φ1/φ2），复用精确几何
function conic() {
    const p1 = 25 * D2R
    const p2 = 47 * D2R
    const y1 = R * Math.sin(p1)
    const r1 = R * Math.cos(p1)
    const y2 = R * Math.sin(p2)
    const r2 = R * Math.cos(p2)
    const m = (r1 - r2) / (y2 - y1)
    const yB = y1 + r1 / m
    const yBottom = -R * 1.18
    const rBottom = m * (yB - yBottom)
    const B = P(0, yB, 0)
    const BL = P(-rBottom, yBottom, 0)
    const BR = P(rBottom, yBottom, 0)
    const R1 = P(-r1, y1, 0)
    const R2 = P(-r2, y2, 0)
    const ryB = rBottom * ST
    let s = title("圆锥投影：球面被圆锥相割于两条标准纬线，展开为扇形")
    s += `<path d="M${B[0]} ${B[1]} L${BL[0]} ${BL[1]} A${rBottom} ${ryB} 0 0 0 ${BR[0]} ${BR[1]} Z" fill="rgba(31,111,235,0.06)"/>`
    s += globe({ highlightLat: 25 })
    s += `<line x1="${B[0]}" y1="${B[1]}" x2="${BL[0]}" y2="${BL[1]}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<line x1="${B[0]}" y1="${B[1]}" x2="${BR[0]}" y2="${BR[1]}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<ellipse cx="${CX}" cy="${CY - yBottom * CT}" rx="${rBottom}" ry="${ryB}" fill="none" stroke="#9aa7bd" stroke-width="1.2" stroke-dasharray="6 5"/>`
    s += `<circle cx="${B[0]}" cy="${B[1]}" r="3.5" fill="#33415c"/>`
    s += `<text x="${B[0] + 12}" y="${B[1] + 5}" font-size="20" font-style="italic" fill="#1a2233">B</text>`
    s += `<text x="${R2[0] - 46}" y="${R2[1] + 6}" font-size="18" font-style="italic" fill="#e08a1e">φ₂</text>`
    s += `<text x="${R1[0] - 46}" y="${R1[1] + 6}" font-size="18" font-style="italic" fill="#e08a1e">φ₁</text>`
    s += caption("φ₁、φ₂ 为标准纬线（示意 25°N / 47°N）；适合中纬度东西延伸区域")
    return wrap(s)
}

// 方位（切平面于北极，射线从球心出发）
function azimuthal() {
    const rp = R * 1.55
    const nY = CY - R * CT
    const ry = rp * ST
    let s = title("方位投影：球面点沿射线投影到切平面（或割平面）")
    // 射线（球心 -> 平面边缘）
    const O = [CX, CY]
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const ex = CX + rp * Math.cos(a)
        const ey = nY + ry * Math.sin(a)
        s += `<line x1="${O[0]}" y1="${O[1]}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#c3ccdb" stroke-width="1" stroke-dasharray="4 4"/>`
    }
    s += `<ellipse cx="${CX}" cy="${nY}" rx="${rp}" ry="${ry}" fill="rgba(31,111,235,0.07)" stroke="#33415c" stroke-width="1.8"/>`
    s += globe()
    s += `<circle cx="${CX}" cy="${nY}" r="4" fill="#e08a1e"/>`
    s += `<text x="${CX + 10}" y="${nY - 8}" font-size="15" fill="#e08a1e">切点（投影中心）</text>`
    s += caption("从投影中心看方位角不变；适合极地、半球与大圆航线")
    return wrap(s)
}

// 横轴圆柱（横放，中央经线高亮）
function transverse() {
    const rc = R * 1.12
    const hh = R * 1.28
    const ry = rc * ST
    const leftX = CX - hh
    const rightX = CX + hh
    let s = title("横轴圆柱投影：圆柱轴沿赤道方向，切于一条中央经线")
    s += `<path d="M${leftX} ${CY - rc} L${rightX} ${CY - rc} A${ry} ${rc} 0 0 1 ${rightX} ${CY + rc} L${leftX} ${CY + rc} A${ry} ${rc} 0 0 1 ${leftX} ${CY - rc} Z" fill="rgba(31,111,235,0.06)"/>`
    s += globe({ highlightLon: 90 })
    s += `<line x1="${leftX}" y1="${CY - rc}" x2="${rightX}" y2="${CY - rc}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<line x1="${leftX}" y1="${CY + rc}" x2="${rightX}" y2="${CY + rc}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<ellipse cx="${leftX}" cy="${CY}" rx="${ry}" ry="${rc}" fill="none" stroke="#9aa7bd" stroke-width="1.2" stroke-dasharray="6 5"/>`
    s += `<ellipse cx="${rightX}" cy="${CY}" rx="${ry}" ry="${rc}" fill="none" stroke="#33415c" stroke-width="1.6"/>`
    s += `<text x="${CX}" y="${CY - R - 8}" text-anchor="middle" font-size="15" fill="#e08a1e">中央经线</text>`
    s += caption("圆柱横放并切于中央经线；适合南北延伸的国家与区域")
    return wrap(s)
}

// 伪圆柱（圆柱外形 + 弯曲经线）
function pseudo() {
    const rc = R * 1.16
    const hh = R * 1.22
    const topY = CY - hh * CT
    const botY = CY + hh * CT
    const ry = rc * ST
    let s = title("伪圆柱投影：纬线为平行直线，经线为对称曲线")
    s += `<path d="M${CX - rc} ${topY} L${CX - rc} ${botY} A${rc} ${ry} 0 0 0 ${CX + rc} ${botY} L${CX + rc} ${topY} A${rc} ${ry} 0 0 1 ${CX - rc} ${topY} Z" fill="rgba(31,111,235,0.06)"/>`
    s += globe()
    // 在球前叠加几条弯曲经线（正弦示意）
    for (const off of [-0.66, -0.33, 0.33, 0.66]) {
        let d = ""
        for (let p = -80; p <= 80; p += 4) {
            const phi = p * D2R
            const x = CX + off * R * Math.cos(phi) * (0.55 + 0.45 * Math.cos(phi))
            const y = CY - R * Math.sin(phi) * CT
            d += `${p === -80 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)} `
        }
        s += `<path d="${d}" fill="none" stroke="#1f6feb" stroke-width="1.3" opacity="0.75"/>`
    }
    s += `<line x1="${CX - rc}" y1="${topY}" x2="${CX - rc}" y2="${botY}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<line x1="${CX + rc}" y1="${topY}" x2="${CX + rc}" y2="${botY}" stroke="#33415c" stroke-width="1.8"/>`
    s += `<ellipse cx="${CX}" cy="${topY}" rx="${rc}" ry="${ry}" fill="none" stroke="#9aa7bd" stroke-width="1.2" stroke-dasharray="6 5"/>`
    s += `<ellipse cx="${CX}" cy="${botY}" rx="${rc}" ry="${ry}" fill="none" stroke="#33415c" stroke-width="1.6"/>`
    s += caption("纬线为直线、经线为向两极收敛的曲线；适合世界等积专题")
    return wrap(s)
}

function wrap(inner) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="PingFang SC, Microsoft YaHei, Georgia, serif">
<rect width="${W}" height="${H}" fill="#ffffff"/>
${inner}
</svg>`
}

const diagrams = {
    cylindrical: cylindrical(),
    conic: conic(),
    azimuthal: azimuthal(),
    transverse: transverse(),
    pseudocylindrical: pseudo()
}

for (const [name, svg] of Object.entries(diagrams)) {
    fs.writeFileSync(path.join(OUT_DIR, `${name}.svg`), svg, "utf8")
}

// 桌面验收用 contact sheet（内联）
const sheet = `<!doctype html><html><head><meta charset="utf-8"><title>投影轴测示意图</title>
<style>body{margin:0;background:#f4f6fa;font-family:"PingFang SC",sans-serif}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;padding:20px}
.card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px}
.card h3{margin:4px 8px 10px;color:#1a2233}
img{width:100%;height:auto;display:block}</style></head><body><div class="grid">
${Object.entries(diagrams).map(([n, svg]) =>
    `<div class="card"><h3>${n}</h3>${svg}</div>`).join("\n")}
</div></body></html>`
fs.writeFileSync("/Users/yelloxing/Desktop/design-vislite/projection-diagrams.html", sheet, "utf8")

console.log("generated:", Object.keys(diagrams).join(", "))
