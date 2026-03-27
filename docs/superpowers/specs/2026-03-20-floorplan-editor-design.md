# Floorplan Editor Phase 1 Design

## Overview

This document defines Phase 1 of the web-based floorplan editor. The product
target is a usable browser editor for non-professional users that combines 2D
editing, always-available 3D preview, image-based floorplan import, and a
backend-assisted recognition draft that users can correct before editing.

The visual direction follows the uploaded "Architectural Atelier" design
system: soft minimalism, blueprint blue as the action color, layered neutral
surfaces, glassmorphism for floating controls, and no hard 1px divider-heavy
CAD styling.

## Goals

- Deliver a web editor, not an app.
- Support a dual-mode workspace with synchronized 2D and 3D views.
- Let users upload a floorplan image and use it as a calibrated underlay.
- Support two import flows:
  - manual tracing on top of the image
  - backend-assisted recognition of wall outlines and room regions, followed by
    manual correction
- Make furniture placement a first-class workflow with left-click drag in 2D.
- Allow furniture adjustment in 3D with immediate sync back to shared project
  state.
- Persist projects so users can reopen and continue editing.

## Non-Goals For Phase 1

- Native mobile or desktop apps
- 360/VR video to floorplan reconstruction
- 3D editing of walls or openings
- AI furniture recognition or automatic furniture modeling
- Auto layout, environment simulation, construction drawings, PDF reports, or
  real-time collaboration

## Product Scope

Phase 1 ships one coherent workspace:

1. Import a floorplan image.
2. Calibrate scale on the image.
3. Either trace manually or request a recognition draft from the backend.
4. Correct the draft in 2D.
5. Continue editing the plan in a synchronized 2D/3D workspace.
6. Place and move furniture, with 3D furniture drag support.
7. Save and reopen the project.

## Primary User Flows

### 1. Image Import And Calibration

The user uploads a JPG or PNG floorplan image. The editor places it as a
background layer in the 2D canvas. The user sets scale using a simple distance
calibration interaction so later measurements are meaningful.

### 2. Recognition Draft Flow

The user requests automatic recognition. The backend returns a draft containing
wall segments, room polygons, anchor information, confidence metadata, and
issue markers. The editor enters a "recognition correction" mode instead of
writing directly into the final plan.

Low-confidence results remain visibly provisional. The user can drag points,
delete wrong segments, add missing walls, and confirm room closure before
applying the draft to the project.

### 3. Manual Tracing Flow

If recognition is skipped or fails, the user can still draw walls directly on
top of the calibrated image. The image is a reference layer, not a lock-in to
an AI workflow.

### 4. Editing Workspace Flow

The main editor uses a synchronized three-column layout:

- Left: tools and furniture library
- Center: primary 2D editing canvas
- Right: always-visible 3D viewport and property panel

2D is authoritative for walls, openings, room boundaries, and measurement
editing. 3D is authoritative only for furniture manipulation and spatial
preview. Both views read and write the same project data.

## Interface Design

### Top Bar

The top bar contains project name, image import, recognition trigger,
undo/redo, save state, and 2D/3D workspace controls. It is reserved for global
actions and should remain visually light.

### Left Rail

The upper section contains editor tools:

- select
- wall
- door
- window
- room label
- measure
- eraser

The lower section contains furniture assets grouped by category. Users can drag
from the catalog into the 2D canvas or place from a selected asset.

### Center 2D Canvas

The 2D canvas is the main structural editor. It supports:

- background image rendering
- scale calibration
- grid and snapping
- wall drawing and correction
- opening placement
- room labeling
- measurement overlays
- furniture placement and left-click dragging
- provisional recognition layers with confidence-based styling

### Right 3D And Property Area

The upper area renders a live 3D preview from the current floorplan state. The
lower area shows contextual properties for the selected wall, opening, room, or
furniture item.

In Phase 1, 3D interactions are limited to selecting and dragging furniture.
Walls and openings remain editable in 2D only.

## Architecture

### Frontend

The frontend remains a React + TypeScript application using Zustand stores.
Existing store and geometry modules in the repository provide a strong base:

- `src/store/editorStore.ts`
- `src/store/floorplanStore.ts`
- `src/engine/converter/sceneBuilder.ts`
- geometry and collision utilities under `src/engine`

The editor should be reorganized into focused feature modules rather than a
single `App.tsx` page.

Recommended frontend slices:

- `features/workspace`: page shell and layout
- `features/canvas2d`: Konva stage, image layer, wall editing, selection
- `features/viewport3d`: React Three Fiber scene, camera, furniture drag
- `features/catalog`: furniture browser and placement actions
- `features/properties`: contextual object editing
- `features/import`: image upload, calibration, recognition workflow
- `features/project`: save/load, project metadata

### Backend Recognition Service

Phase 1 supports a separate backend service for image recognition. The backend
is intentionally narrow: it accepts a floorplan image and returns a structured
draft suitable for human correction.

The backend does not own project state. It produces candidate geometry only.

## Shared Data Model

The project state should be layered instead of flattened:

- `sourceImage`: uploaded image, transform, and calibration data
- `recognitionDraft`: provisional walls, rooms, confidence values, issues
- `floorPlan`: confirmed walls, joints, openings, rooms, furniture, materials
- `viewState`: tool, selection, viewport, panel visibility, 2D/3D mode

This split is critical. Recognition output must not overwrite confirmed project
data until the user explicitly applies it.

Coordinate handling for Phase 1 must be explicit:

- recognition responses are expressed in image pixel coordinates
- calibration converts image-space distances into editor millimeter units
- confirmed `floorPlan` geometry is stored in millimeters only
- 3D conversion maps confirmed millimeter geometry into metres at render time

## Recognition API Contract

The frontend should expect the backend to return structured JSON similar to:

```json
{
  "walls": [
    {
      "id": "draft-wall-1",
      "start": { "x": 120, "y": 80 },
      "end": { "x": 840, "y": 80 },
      "thickness": 240,
      "confidence": 0.94
    }
  ],
  "rooms": [
    {
      "id": "draft-room-1",
      "polygon": [
        { "x": 120, "y": 80 },
        { "x": 840, "y": 80 },
        { "x": 840, "y": 620 },
        { "x": 120, "y": 620 }
      ],
      "labelCandidate": null,
      "confidence": 0.81
    }
  ],
  "anchors": {
    "imageWidth": 1200,
    "imageHeight": 900
  },
  "issues": [
    {
      "type": "open-corner",
      "message": "Possible wall gap",
      "position": { "x": 840, "y": 620 }
    }
  ]
}
```

Draft objects should carry confidence metadata so the frontend can show
provisional styling and guide correction.

When a draft is applied, the frontend must convert image-space geometry into
confirmed plan-space millimeter geometry using the current calibration mapping.

## 2D And 3D Synchronization

`floorPlan` is the single source of truth.

- The 2D canvas renders directly from `floorPlan`.
- The 3D view is derived from `floorPlan` via scene conversion utilities.
- Furniture dragging in 3D updates `floorPlan.furniture`.
- That update then re-renders both the 2D and 3D views.

The 3D scene should never become an independent editable data source.

## Interaction Rules

### 2D

- Default pointer behavior is select, then left-click drag to move.
- Grid snapping and visual guides apply during draw and move operations.
- Collision warnings are visible during furniture movement.
- Recognition draft layers are visually distinct from confirmed geometry.

### 3D

- 3D supports orbit, pan, zoom, object selection, and furniture drag.
- 3D furniture movement should project motion onto the floor plane and write
  back world coordinates in plan space.
- 3D drag should preserve object elevation and only change planar position in
  Phase 1.

## Error Handling

The system must recover gracefully from recognition issues and state sync
problems.

- If image recognition fails, the user falls back to manual tracing.
- If recognition is incomplete, unresolved parts stay in draft state and are
  not silently committed.
- If the 3D scene becomes stale or inconsistent, rebuild it from `floorPlan`
  rather than trusting local mesh state.
- If furniture overlaps or exceeds room bounds, show warnings first instead of
  blocking the user with hard constraints.

## Persistence

Projects should be saved locally in Phase 1, with room to add remote sync later.
The existing dependency set already includes `idb`, which is suitable for
browser-side project persistence.

Expected persistence content:

- project metadata
- source image references or embedded image strategy
- confirmed floorplan data
- furniture placement
- editor calibration and view settings needed to reopen predictably

For Phase 1, the source image should be persisted inside IndexedDB with the
rest of the project data. Relying on an external file path would make reloads
fragile and would break the reopen flow.

## Testing Strategy

### Unit Tests

Cover geometry and store behavior:

- grid snapping
- joint merge behavior
- room area and perimeter calculations
- room detection from wall loops
- AABB furniture collisions
- 2D-to-3D coordinate mapping
- recognition draft application into confirmed state

### Interaction Tests

Cover the core editor workflows:

- upload image and calibrate scale
- import recognition draft and correct it
- draw walls manually on the background image
- place and drag furniture in 2D
- select in 2D and inspect the same object in 3D
- drag furniture in 3D and verify 2D sync
- save and reload a project

### Manual Acceptance Paths

Minimum acceptance scenarios for Phase 1:

1. Upload image -> recognize walls -> correct draft -> apply to project ->
   continue editing
2. Upload image -> skip recognition -> trace manually -> place openings ->
   place furniture -> view in 3D
3. Save project -> refresh -> restore project -> continue editing

## Delivery Definition

Phase 1 is complete when a user can:

- upload a floorplan image
- calibrate it
- get a wall-and-room recognition draft or trace manually
- correct the structure in 2D
- place and move furniture in 2D and 3D
- see synchronized 3D feedback
- save and reopen the project

## Follow-On Phases

Later phases may add:

- 360/VR video ingestion
- 3D editing of walls and openings
- AI furniture recognition
- auto layout
- environment and engineering analysis
- export systems and collaboration

These are explicitly out of scope for Phase 1.
