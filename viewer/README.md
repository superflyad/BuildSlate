# Assembly viewer

The viewer opens with a visual phone preview, illustrative exterior details, and a nonfunctional screen. Rotate the concept or use Front and Rear views. Switch to **Engineering view** for the Slate Pocket v1R editable concept CAD, generated assembly geometry, part source references, evidence classes, keepouts, and current program gate context. Preview details are presentation graphics and are not part of the CAD or proof records. The viewer does not edit repository inputs.

The public viewer is at [superflyad.github.io/BuildSlate](https://superflyad.github.io/BuildSlate/). Open the [128 GB external-package outline study](https://superflyad.github.io/BuildSlate/?model=memory8), [compact Micron 128 GB outline study](https://superflyad.github.io/BuildSlate/?model=compact8&tab=proof), [phone collision study](https://superflyad.github.io/BuildSlate/?model=phonefit&tab=proof), [compact memory and modem outline](https://superflyad.github.io/BuildSlate/?model=compactphone&tab=proof), [USB connector outline](https://superflyad.github.io/BuildSlate/?model=usbfit&tab=proof), [battery pack collision study](https://superflyad.github.io/BuildSlate/?model=batteryfit&tab=proof), [CAD proof](https://superflyad.github.io/BuildSlate/?tab=proof), or [hardware readiness](https://superflyad.github.io/BuildSlate/?tab=hardware) directly. The external package boxes are not the observed X2 memory-on-package layout. The GitHub Pages deployment runs from `main` after repository validation and CAD export succeed.

## Run it

From the repository root, verify or regenerate the assembly assets before starting the web app:

```bash
python -m buildslate.assembly --check
python validation/validate_concept_cad.py
cd viewer
npm ci
npm run dev
```

Open the local address printed by Vite. If the assembly check reports stale output after an input change, run `python -m buildslate regenerate --stale` from the repository root. If the concept check reports stale output, run `python -m buildslate.cad` in the [CAD environment](../cad/slate-pocket-v1r/concept-cad/README.md). Review the generated diff before starting the viewer again.

## Explore the model

| Control | Use |
| --- | --- |
| Drag, scroll, select | Rotate, zoom, and inspect a part in the 3D viewport. |
| Phone preview / Engineering view | Switch between a simplified visual presentation and the full technical inspection workspace. Selecting the phone opens its part details in Engineering view. |
| Model selector | Switch between the 41-solid baseline, two 45-solid two-sided memory studies, 46-solid rejected modem layout, 46-solid compact modem outline study, 41-solid USB and battery envelope studies, and original 26 planning boxes. |
| 3D, Front, Rear, Side | Switch to a fixed camera orientation. |
| Fit model, Expand view | Restore the assembly camera or give the model the full browser area. Press Escape to leave the expanded view. |
| Search and Systems | Find components or filter a subsystem; **Show all** restores the list. |
| Explode assembly | Separate the solids to see the internal arrangement. |
| Reveal internals | Separate the solids and hide the cover glass, display, and thermal layers to expose the planning packages. The individual layer toggles can restore those surfaces. |
| Hover a part | See its name, evidence class, and envelope size before selecting it. |
| Section cut | Clip the model along X, Y, or Z; move the slider to position the cut in millimeters. The plane is a visual inspection aid, not an interference result. |
| Exterior | Hide or show the outer shell to expose internal parts. |
| Keepouts | Show reserved regions that should remain clear. |
| Deferred concepts | Show items that are not part of the current build. |
| Proof conflicts | Color concept solids with keepout or reservation conflicts. |
| Inspect | Focus or isolate a selected part and read its dimensions, evidence class, and source. |
| Program | Review every component library role, its source evidence status, concept solids, gates, and blockers. Click a represented part to inspect it. |
| Proof | Review solid integrity, STEP round trip, intersections, nominal gaps, camera pupil paths, keepouts, and local thickness results. Select a finding to inspect its part. |
| Hardware | Review selected parts, the 128 GB platform gap, the 1 TB UFS and battery candidate screens, assembly and first-power procedure status, design release requirements, and physical test status. |

All displayed distances are in millimeters. The [assembly contract](../engineering/assembly/README.md) defines the coordinate frame, stable IDs, and source mapping.

## Generated asset contract

`public/assembly.json` and `.gltf` contain the 26 source planning envelopes. `public/concept.json` and `.gltf` contain the 41-solid baseline. `public/memory-8x16.json` and `.gltf` contain the 45-solid alternative with eight public-reference package outlines. `public/memory-8x16-compact.json` and `.gltf` contain the separate 45-solid compact-package study. `public/phone-fit-conflict.json` and `.gltf` contain the 46-solid rejected board expansion with a modem reference. `public/phone-fit-compact-outline.json` and `.gltf` contain the 46-solid compact-memory and modem reference study. `public/usb4525-outline.json` and `.gltf` contain the 41-solid drawing-based USB connector envelope study. `public/lp4473109-pack-outline.json` and `.gltf` contain the 41-solid rejected battery pack study. Each concept model has a matching `-proof.json` report, with the baseline at `public/proof.json`. The source pair is generated by `buildslate.assembly`; all seven concept pairs and proof assets by `buildslate.cad` with Python 3.12 and `requirements-cad.txt`. The exporter also writes the seven [STEP assemblies](../cad/slate-pocket-v1r/concept-cad/README.md). Do not edit generated files by hand.

The viewer is a Vite static application. `npm run build` writes `dist/`, including the generated assets; `npm run preview` serves that build locally. `npm run build:pages` sets the `/BuildSlate/` base path for GitHub Pages. `npm run check:model` verifies that the glTF loads and contains the expected assembly meshes. `npm run format:check` checks the web source.

## Interpretation limits

Concept solids include rounded profiles, package recesses, a drilled board, speaker slots, camera lenses, a port opening, a coil reserve, and a gasket path. Their added placements and details are assumptions with source links. The [proofing method](../docs/engineering/cad_proofing.md) checks nominal geometry and exports, while keeping open conflicts visible. It does not prove physical fit, tolerance stack, electrical routing, thermal or RF performance, qualification, or manufacturing readiness. The Program tab reflects source registries and does not make a release decision. Replacing a concept solid requires reviewed supplier or design geometry with revision, units, coordinate transform, evidence class, and acceptance review.
