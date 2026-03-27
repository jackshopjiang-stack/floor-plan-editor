# Floorplan Editor Background Image Workbench Design

## Overview

This document defines the next implementation slice for the floorplan editor:
turn the current one-shot image import into a persistent background-image
workbench for the active floor plan.

The approved scope is a controlled first version of a "background layer"
experience:

1. Each floor plan supports one persisted source image.
2. The source image can be repositioned, rotated, re-calibrated, shown or
   hidden, and locked or unlocked after import.
3. Background editing happens through an explicit editing mode so it does not
   interfere with wall drawing, furniture placement, or normal selection.
4. The background image remains a 2D drafting aid only. It does not render in
   the 3D viewport.

This slice is intended to make traced drafting practical without expanding into
a full multi-layer image system.

## Goals

- Upgrade the current source-image support from a static imported bitmap into a
  persistent editable background workbench.
- Keep the existing `FloorPlan.sourceImage` ownership model for this slice.
- Replace manual pixel-distance entry with in-canvas two-point calibration.
- Let the user keep working on the same imported background after the initial
  import instead of forcing re-import.
- Add a dedicated background-edit mode that isolates background transforms from
  normal plan editing tools.
- Persist all background state through the existing project auto-save flow.
- Keep undo and redo meaningful by recording only committed background edits.

## Non-Goals

- Multiple background images per floor plan
- Image cropping, mirroring, perspective correction, or filters
- Rendering the source image in 3D
- OCR or recognition workflow changes
- A generalized layer-management architecture for every asset type

## Product Decision Summary

The approved product decisions for this slice are:

- Start from the "background workbench" product direction, not the lightweight
  import modal.
- Keep the first version constrained:
  - one floor plan maps to one `sourceImage`
  - enter background editing explicitly
  - support move, opacity, rotation, re-calibration, visibility, and lock state
- Prefer right-panel controls for rotation and state changes over an advanced
  on-canvas transform gizmo.

This keeps the feature useful immediately while avoiding a large interaction
surface that would collide with the rest of the editor.

## Current Problem

The repository already has the beginnings of source-image support:

- [`ImageImportDialog.tsx`](src/features/import/ImageImportDialog.tsx) loads a
  file and asks for pixel and real-world distances manually.
- [`ImageLayer.tsx`](src/components/canvas2d/ImageLayer.tsx) renders the image
  in the 2D scene using the saved scale.
- [`floorplanStore.ts`](src/store/floorplanStore.ts) persists a single
  `sourceImage` object inside the floor plan.

That is enough to show a static image, but not enough for real drafting. The
user cannot re-position, rotate, re-calibrate, or manage the imported image as
part of normal editing. The current import flow also forces the user to measure
pixels manually outside the editor, which is both fragile and unnecessary.

## Chosen Approach

The implementation will keep `sourceImage` as a single persisted object on the
active floor plan, but expand that object into a proper editable background
model and add an explicit background-edit mode in the 2D workspace.

This is preferred over the alternatives because:

- it reuses the current floor-plan persistence shape
- it keeps the feature local to the active floor plan instead of introducing a
  broader layer architecture too early
- it gives the user a persistent workbench, not just a one-time import step
- it keeps the interaction boundaries tight enough to fit into the current
  workspace and state model

## Architecture

### Ownership Boundaries

- `floorplanStore`
  Remains the single source of truth for the persisted background object and all
  background mutations that should be undoable and savable.
- `editorStore`
  Owns transient UI state for background editing mode and in-progress
  calibration.
- `Canvas2D`
  Routes input either into normal editing interactions or background-edit
  interactions.
- `ImageLayer`
  Renders the final transformed background image.
- `BackgroundEditLayer`
  New component that renders selection chrome, calibration handles, and the hit
  target for moving the background while edit mode is active.
- `RightDock`
  Hosts a new background panel for visibility, opacity, rotation, lock state,
  and re-calibration actions.
- `ImageImportDialog`
  Stays responsible for file selection and preview only. It no longer owns the
  final calibration math flow.

### Why This Split

The key design rule is to keep durable floor-plan data separate from temporary
interaction state:

- final background values belong in `floorplanStore`
- in-progress calibration clicks and current editing mode belong in
  `editorStore`

That split matches the existing data model and avoids polluting floor-plan data
with partially completed UI state.

## Data Model

This slice extends the existing `SourceImageAsset` model rather than creating a
new background entity type.

### Approved Fields

The persisted `sourceImage` object should include:

- `id`
- `url`
- `width`
- `height`
- `scaleMmPerPixel`
- `rotationDeg`
- `originMm`
- `opacity`
- `visible`
- `locked`
- `calibrationPixels`
- `calibrationDistanceMm`

### Field Semantics

- `originMm`
  Position of the image's top-left corner in floor-plan millimetres.
- `scaleMmPerPixel`
  Primary conversion factor from source-image pixels into floor-plan space.
- `rotationDeg`
  Rotation applied only in the 2D editor.
- `opacity`
  Normalized display alpha for tracing.
- `visible`
  Allows hiding the background without deleting it.
- `locked`
  Prevents accidental drag interactions on the canvas.
- `calibrationPixels`
  Stores the two sampled source-image pixel points used for the latest valid
  calibration.
- `calibrationDistanceMm`
  Stores the real-world distance used for that calibration.

This model is intentionally still single-image and floor-plan-local.

## Interaction Model

### Entry Points

- The top bar import entry becomes a background-focused action:
  - when no image exists: `Import Background`
  - when an image exists: `Edit Background`
- The right dock exposes a background panel whenever a source image exists.

### Import Flow

1. User selects an image in `ImageImportDialog`.
2. The dialog stores image metadata and closes.
3. The editor enters background-edit mode immediately.
4. The canvas prompts the user to pick two points on the image.
5. The user enters the real-world distance for those points.
6. The editor computes `scaleMmPerPixel`, persists the finished background
   object, and keeps the image visible in the 2D canvas.

The dialog no longer asks the user to supply a pixel distance manually.

### Background Edit Mode

Background editing is explicit and modal relative to normal 2D editing:

- while active, wall drawing and normal canvas selection are suspended
- only background-specific interactions run
- `Esc` exits the current background sub-state before falling back to normal
  editor escape behavior

This prevents the background from competing with the primary drafting tools.

### Supported Operations

In the approved first version, background edit mode supports:

- move the image
- change opacity
- change rotation from the right panel
- hide or show the image
- lock or unlock the image
- re-enter two-point calibration

The first version does not include an on-canvas rotation handle. Rotation is
adjusted through the panel to keep complexity down.

### Re-Calibration

Re-calibration reuses the same two-step interaction:

1. enter calibration sub-state
2. pick two points on the image
3. enter the real-world distance
4. confirm and replace the previous calibration data

If calibration fails or is cancelled, the previous valid calibration remains in
place.

## Canvas Composition

### Runtime Layering

The 2D canvas will render the image below the editable plan geometry:

1. grid
2. background image
3. wall and furniture content
4. selection and dimension overlays
5. background editing overlays when edit mode is active

This keeps the source image useful for tracing without visually overpowering the
drawing.

### New Component

Introduce `BackgroundEditLayer.tsx` with responsibility for:

- image hit area while editing
- edit outline or bounding chrome
- calibration point markers
- calibration guide line
- lightweight editing affordances and instructional hints

`ImageLayer.tsx` should remain render-focused and not absorb all editing logic.

## Right Panel UX

The right dock gains a dedicated background panel instead of stuffing this into
the existing generic property panel body.

### Background Panel Responsibilities

- show current background status
- enter or exit background-edit mode
- toggle visible
- toggle locked
- edit opacity
- adjust rotation
- trigger re-calibration
- remove the background if needed

This keeps the workflow persistent and discoverable after the initial import.

## Persistence And History

### Persistence

Background changes flow through the existing path:

1. mutate `floorplanStore`
2. `useProjectLifecycle` observes the active floor plan change
3. `projectStore.syncActiveFloorPlan` merges it into the current project
4. auto-save persists the project to IndexedDB

No separate background persistence mechanism is added.

### Undo / Redo Rules

Background editing should create history checkpoints only at committed moments:

- after importing and confirming the first valid calibration
- after completing a drag
- after confirming a rotation change
- after confirming a re-calibration
- after deleting the background

The editor should not push a history snapshot on every drag frame or slider
tick. This keeps undo meaningful and avoids flooding the snapshot store.

## Error Handling

### Import Errors

- reject unsupported or unreadable image files
- do not create a persisted background object until the image metadata is
  loaded successfully

### Calibration Errors

- do not allow confirmation until two points and a positive real distance exist
- if the user cancels calibration, discard only the incomplete calibration
  attempt
- if the user is re-calibrating, preserve the last valid calibration until the
  new one is confirmed

### Interaction Safety

- when `locked`, the image remains visible but cannot be moved from the canvas
- when `visible` is false, the image is hidden but still persisted
- 3D rendering ignores the background image entirely, even if present

## Testing Strategy

Automated tests should focus on state seams and interaction boundaries rather
than trying to fully simulate complex canvas gestures end to end.

### Priority Coverage

- `floorplanStore` background object creation and updates
- calibration math from picked pixel points to `scaleMmPerPixel`
- `Canvas2D` mode switching between normal editing and background editing
- right-dock background controls for opacity, rotation, lock, and re-calibrate
- acceptance coverage for import -> calibrate -> persist -> restore

### Expected Test Files

- `src/store/floorplanStore.test.ts`
- `src/features/canvas2d/calibration.test.ts`
- new background panel tests under `src/features/workspace/`
- new canvas/background edit interaction tests under
  `src/components/canvas2d/`
- workspace persistence acceptance coverage

## Delivery Definition

This slice is complete when all of the following are true:

- a floor plan can import one background image
- the initial calibration is performed by clicking two points on the canvas
- the background remains editable after import
- the background can be moved, rotated, hidden, locked, and re-calibrated
- background edits do not interfere with normal wall and furniture editing
- all committed background changes participate in undo and redo
- background state persists through the existing auto-save and restore flow
- refreshing the app restores the same background image state for the floor plan
