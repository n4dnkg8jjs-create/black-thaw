# Textures and materials (RENDER)

## 1. Detail set: use this for clothes, props, furniture, weapons, vehicles, food
`import {mat,detail,dress,layerOf} from './js/world/materials.js'` (one pair of texture arrays for the whole game, 36 tiles, colour + normal + roughness + baked crevices).
**No UVs needed.** The pattern is projected at true size in the model's own space (people: rest pose, so it sticks to the cloth). 1 unit = 1 m.

ids: `wool tweed knit denim canvas twill cotton nylon quilt silk velvet fleece plaid leather leather_old wicker wood wood_fine wood_paint planks metal steel iron rust plastic rubber ceramic paper cardboard concrete terrazzo carpet bread flesh bone skin`
- wool = coat cloth · twill = uniforms, trousers · nylon = tactical gear, bags · quilt = puffer jacket · cotton = shirts, aprons, tablecloths · plaid = scarves, blankets · leather_old = worn sofa, boots · wood = raw, long grain · wood_fine = varnished furniture, bars · wood_paint = flaking paint · metal = painted sheet with chips · steel = brushed · iron = dark worn · ceramic = cups, tiles, enamel · flesh = muscle (wet) · bone · skin = pores for close views.

**From Blender (easiest):** name the material `m_<id>` (`m_leather`, `m_leather.001`), set Base Color, Roughness, Metallic as usual, no textures. In code call `dress(gltf.scene)` once after loading. Same id + same colour + same roughness = same material, so parts can be merged. Vertex colours multiply the colour: use them for tint, dirt and AO.
**One mesh, many cloths, one draw (people, cars):** export a float vertex attribute `_LAYER` (Blender: custom attribute named `_LAYER`, point domain, glTF export option "Attributes" on). Value = `layerOf(id)`: 0 nothing, 1 wool, 2 tweed ... in the order of the list above. Then `detail(material,{layer:'attr'})`. Works on top of an atlas (map, normalMap, roughnessMap), skinned, instanced, batched.
**In code:** `mat('leather',{tint:0x3a2418,rough:.6,metal:0,k:1})` shared material; `detail(anyStandardMaterial,{layer:'knit',k:.8})` adds to an existing one.
**Street kit (CITY):** painted keys already carry grain (woodP woodL wood, canvas, steel, gmetal, iron, red/blue/green metal, rubber, paper ...). For models in the props swarm: in `bufFrom`, when `mt.name` is `m_<id>` write `glowOf(id)` into the glow byte instead of 0. No extra draw.

Do not write your own onBeforeCompile for texture detail, do not add new tiling textures without asking RENDER, do not ship 2048 maps except faces.

## 2. Tiling surfaces (`<id>_c.jpg` colour, `_n` normal GL, `_r` roughness)
`asphalt asphalt_snow sidewalk cobble snow snow_trodden brick brick2 stone concrete concrete_panel plaster plaster2 marble metal corrugated rust roof wood rock tiles wall_paint floor_lino floor_wood carpet bark`
Use the materials `M.<name>` / `BUCKET.<name>` from materials.js, not the files. (These are being replaced by better ones under the same names.) snow_trodden = 6 m per tile, snow = 4 m.

## 3. Footprints
`footprint.png/_n.jpg` boot, `footprint_bare.png/_n.jpg` bare foot: each covers 0.44 x 0.44 m, toe up, right foot.

Sources: ambientCG (CC0) toned by tools/tex_detail.py and tools/tex_snow.py; bread, flesh, bone, skin and all snow drawn by us.
