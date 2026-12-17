import box from "./box"
import sphere from "./sphere"
import plane from "./plane"
import torus from "./torus"
import cylinder from "./cylinder"
import cone from "./cone"
import capsule from "./capsule"
import ring from "./ring"
import tube from "./tube"
import lathe from "./lathe"
import torusKnot from "./torusKnot"
import heightmap from "./heightmap"
import type { GeometryModuleType } from "../../types/geometry"

const geometry: GeometryModuleType = {
    box,
    sphere,
    plane,
    torus,
    cylinder,
    cone,
    capsule,
    ring,
    tube,
    lathe,
    torusKnot,
    heightmap
}

export default geometry
export { box, sphere, plane, torus, cylinder, cone, capsule, ring, tube, lathe, torusKnot, heightmap }
