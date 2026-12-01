# Resonant Wilds — authored materials and HDA intake (2026-11-30)

## Material A/B
Serve this branch's `resonant-wilds/` from an HTTP server; do not use the live hosted Glass redirect as evidence of this branch. Compare identical spawn/camera and lighting with `?grove=full&materials=classic`, `toon`, and `pbr`. The default remains classic. Both checked-in Grove source copies are synchronized; hosted Wix runtime and Unreal prototype mirror are not changed.

- Toon: base colour, UV0–UV3, normal/AO/light/emissive/alpha maps, alpha cutoff and vertex colours; existing RGB toon bands. No metallic/roughness/iridescence BRDF in this mode.
- PBR: clone glTF material and retain physical properties/extensions; environment lighting/refraction quality not established.
- Merge by material identity and attribute layout in authored modes. Existing part budgets remain; static non-mirrored meshes only. Unsupported assets can fail their import; existing base-kit/optional fallback behavior stays.
- Open `resonant-wilds/grove-material-test.html` for synthetic assertions. Still required: run browser checks, actual GLB intake, shader compilation, visual comparisons, frame time and memory on desktop/iPhone, rhythm input and save regression. No runtime validation performed remotely.

## HDA inventory
Full recursive Git trees on 2026-11-30:
- [MelodiaMelusinaV2 main hda/](https://github.com/fromage3900/MelodiaMelusinaV2/tree/main/hda): 150 tracked project HDA/HDA-LC paths, of which 40 are KaleidoNave backups; 110 non-backup paths (versions/native alternatives not deduplicated). All 150 are pointer-sized (129–132 bytes); sample HarpGazebo confirmed actual Git LFS pointer. 15 additional Houdini Engine examples/tools excluded.
- [melodia-houdini native convergence](https://github.com/fromage3900/melodia-houdini/tree/codex/poitou-native-convergence/hda): three non-pointer-sized HDA paths: MelodiaChladniWeave_1.0.hda (27098 bytes), MelodiaTrimUV_1.0.hda (12665), poitou_layout_live.hdalc (212157). Cookability and licensing untested.
- melodia-houdini main: no HDA paths; includes hip/mr_beluga_canon_rig_v02_export.hip.
- my-site main: no HDA paths; existing GLB intake.

### First export queue (not a cook verification)
1. MelodiaTrimUV_2.0 / 1.0, MelodiaTrimSheet_1.0: common UV/material contract.
2. MelodiaExp_HarpGazebo_1.0, MelodiaExp_ChladniFountainBench_1.0, MelodiaExp_KintsugiArchPortal_1.0, MelodiaExp_OrreryLanternTree_1.0, MelodiaExp_BellflowerSpire_1.0: small landmark kit.
3. Melodia_BellflowerNook_Builder.1.0, Melodia_StoneSong_Rock_Lab.1.0: modular dressing.
4. MelodiaHousing_1.2, MelodiaHouseTerrain_2.0, HDA_Poitou_AbbeyBuilder_1.0, MelodiaPoitouArchitecture_2.0, poitou_layout_live: authored hub and canal modules.
5. MelodiaCathedralModuleKit_1.0, MelodiaStainedGlassWindow_Vex, MelodiaChladniWeave_1.0, MelodiaSilkDrape_1.0, HDA_Faraway_SilkBanners_3_0: material and silhouette studies.

Cook offline in licensed Houdini, resolve LFS and external dependencies, export GLB/static meshes with UVs/normals/tangents and explicit material slots, bake PBR textures, verify scale/pivot and triangle/texture/draw-call budgets, then import only approved assets. No HDA runtime in the browser. Preserve gameplay collision authority and placement seed. No claim of actual HDA cook or deployed game change.
