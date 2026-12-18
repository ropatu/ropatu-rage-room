# Ropatu · Golden Hour and Midnight Office

A first-person rebuild of the Ropatu rage room. The original targets, health values, damage rules and keyboard shortcuts carry over from [ropatu/ropatu-rage-room](https://github.com/ropatu/ropatu-rage-room).

## Play

Open **Ropatu.html** in a recent WebGL 2 browser. This generated copy includes the textures, fonts, physics runtime and game code. No network connection is needed.

Click or tap anything you want to break. Drag to look around. You can also use the target arrows and the Smash button. Try hitting the desk before the monitor or collapsing a full shelf. The counter tracks intact targets, including breakable contents and fixtures. Clear them all for replay. A few adjacent small objects such as files and pens count as a group.

| Input | Action |
| --- | --- |
| W A S D | Walk |
| Left and right arrows | Select and face a target |
| 1 / 2 / 3 | Bat / crowbar / sledge |
| Space or Enter | Strike the selected target |
| G | Switch between golden hour and midnight |
| R | Reset all breakage |
| M / H / F | Sound / help / fullscreen |

The bat does one damage per hit. The crowbar does two and the slower sledge does three. The CRT has four health points, the chair five and the cabinet six. Score counts successful strikes. Target selection assists aim and lets you hit from across the room. Smash furniture, windows, shelves, documents, lights, the door and overhead metalwork. Large debris can be struck again. Walls, floors and the ceiling chip and crack at the impact point. A fixed structural boundary keeps the player and debris inside the playable office.

## Develop

Use Node.js 22.12 or newer. Run these commands from this folder.

```powershell
npm.cmd ci
npm.cmd run dev
```

Use the local URL printed by Vite. The source game.html needs the dev server. The root index.html is generated. The generated Ropatu.html works directly.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4173
```

For production, run npm run release before committing and include the generated root index.html, assets, maps, icons and third-party notices. The current Pages deployment publishes the repository root.

The build produces the static website in dist/ for hosting at the site root and a standalone Ropatu.html alongside the source. To smoke-test with installed Chrome, run `node tests/play.mjs` against the preview or `node tests/play.mjs offline` for the standalone build. The smoke test checks hits, all three tools, a pane, a desk collapse, lighting, reset, target switching, help and mute. The simulation tests run the real Three.js object transforms and Rapier engine without WebGL. They cover the entire room, support collapse, breaking lights, fracture area and replay. It saves screenshots in .check/.

## Rendering and physics

The office opens at golden hour. A lattice of 4,620 probes samples 80 directions per probe and traces a single diffuse sunlight bounce from the room envelope. Switching lighting rebuilds the grid. The bake approximates the shell and windows. Moving furniture casts real-time shadows but does not rebake the indirect lighting. A depth pass estimates contact shading, rays through the sun shadow map approximate illuminated haze, and a mirrored camera renders wet floor reflections. The tools use a separate first-person view.

Rapier steps at 90 Hz. Furniture consists of authored parts with individual masses and oriented colliders. Removing supports releases their contents. Off-centre hits apply torque, and collision energy can trigger further destruction. Window and monitor glass splits into impact-centred Voronoi cells with matching convex collision hulls. For speed, small fragments do not collide with one another, and the simulation retires older light debris under load. Web Audio synthesizes tool and impact sounds.

## Assets

[Poly Haven](https://polyhaven.com/license) supplied CC0 material scans and environment imagery. The bundled assets are [wall](https://polyhaven.com/a/concrete_wall_007), [floor](https://polyhaven.com/a/concrete_floor_worn_001), [wood](https://polyhaven.com/a/wood_table_worn), [metal](https://polyhaven.com/a/rusty_metal_04), [leather](https://polyhaven.com/a/brown_leather), [office HDR](https://polyhaven.com/a/unfinished_office_night) and [city panorama](https://polyhaven.com/a/shanghai_bund). Additional scans include [damaged floor](https://polyhaven.com/a/concrete_floor_damaged_01), [concrete](https://polyhaven.com/a/dirty_concrete), [leather upholstery](https://polyhaven.com/a/fabric_leather_01), [steel](https://polyhaven.com/a/green_metal_rust), [brick](https://polyhaven.com/a/painted_worn_brick), [pine](https://polyhaven.com/a/stained_pine) and [sunset panorama](https://polyhaven.com/a/sunset_jhbcentral). The city view was resized and converted to WebP with Sharp. Anton and Barlow Condensed are bundled locally through Fontsource.
