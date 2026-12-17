import type { GeometryType } from "../../types/geometry"

/**
 * 立方体
 * 每个面使用独立顶点，保证硬边和正确法线
 *
 * 六个面各给 4 个顶点，而不是复用 8 个角点：共享顶点只能有一个法线，
 * 立方体相邻面法线相互垂直，共用会让拐角的光照被插值抹平，看起来像布袋子。
 * 每个面按「从外面看逆时针」排列，配合 Uint16 索引组成两个三角形，
 * 这样默认开启背面剔除时六个面都朝外。
 */
export default function box(width: number = 1, height: number = 1, depth: number = 1): GeometryType {
    const w = width * 0.5, h = height * 0.5, d = depth * 0.5

    const position: number[] = []
    const normal: number[] = []
    const uv: number[] = []
    const index: number[] = []

    // 六个面：法线 + 四个角（逆时针，朝外）
    const faces: { n: number[], v: number[][] }[] = [
        // +X
        { n: [1, 0, 0], v: [[w, -h, d], [w, -h, -d], [w, h, -d], [w, h, d]] },
        // -X
        { n: [-1, 0, 0], v: [[-w, -h, -d], [-w, -h, d], [-w, h, d], [-w, h, -d]] },
        // +Y
        { n: [0, 1, 0], v: [[-w, h, d], [w, h, d], [w, h, -d], [-w, h, -d]] },
        // -Y
        { n: [0, -1, 0], v: [[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d]] },
        // +Z
        { n: [0, 0, 1], v: [[-w, -h, d], [w, -h, d], [w, h, d], [-w, h, d]] },
        // -Z
        { n: [0, 0, -1], v: [[w, -h, -d], [-w, -h, -d], [-w, h, -d], [w, h, -d]] }
    ]

    const faceUV: number[][] = [[0, 0], [1, 0], [1, 1], [0, 1]]

    for (let f = 0; f < faces.length; f++) {
        const face = faces[f]
        const base = position.length / 3

        for (let i = 0; i < 4; i++) {
            position.push(face.v[i][0], face.v[i][1], face.v[i][2])
            normal.push(face.n[0], face.n[1], face.n[2])
            uv.push(faceUV[i][0], faceUV[i][1])
        }

        index.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }

    return {
        position: new Float32Array(position),
        normal: new Float32Array(normal),
        uv: new Float32Array(uv),
        index: new Uint16Array(index)
    }
}