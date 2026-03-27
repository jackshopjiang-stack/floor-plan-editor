# Floorplan Editor Workspace Sync And Persistence Design

## Overview

This document defines the next implementation slice for the floorplan editor:
connect the existing editing engines into the new workspace shell, keep a live
2D and 3D workspace visible at the same time, and make project state recover
reliably through IndexedDB-backed auto-save.

This is not a new product phase. It is a focused integration pass that turns
the current partial implementation into a coherent editing loop:

1. Open the editor and restore the previous project automatically.
2. Edit the plan in 2D while keeping a live 3D preview visible.
3. Drag furniture in either 2D or 3D and keep both views in sync.
4. Persist the latest project state automatically.
5. Refresh and continue from the last saved state.

## Goals

- Keep `AppShell -> WorkspaceScreen` as the only page-level entry point.
- Use the new `features/workspace` shell as the primary UI structure.
- Replace the placeholder center and right panels with real `Canvas2D` and
  `Canvas3D` integrations.
- Keep 2D and 3D connected to a shared floorplan state instead of duplicated
  local scene state.
- Restore the last-opened project automatically on startup.
- Save edits to IndexedDB automatically with an explicit top-bar save action.
- Support dragging furniture in 3D and writing that result back into the 2D
  plan state immediately.
- Clean up current garbled UI strings that block usable interaction.

## Non-Goals

- Image import and scale calibration
- Recognition draft fetching or correction workflows
- 3D editing of walls, doors, or windows
- High-detail furniture models or model import pipelines
- Remote sync, accounts, or collaboration
- A full deletion or refactor of all legacy components in one pass

## Current Problem

The repository currently contains two competing UI structures:

- `src/features/workspace/*` is the newer shell aligned with the product
  design, but it still renders placeholders.
- `src/components/layout/*` and `src/components/canvas*/*` contain real editor
  behavior, but they are wired through an older layout structure.

The real blocker is not missing geometry or rendering code. The blocker is that
the real editing behavior is not mounted inside the intended workspace shell.
This iteration resolves that mismatch instead of building new features on the
older layout.

## Chosen Approach

The implementation will keep the new `features/workspace` layout as the product
surface and progressively wire existing editor capabilities into it.

This is preferred over restoring the old layout because:

- it matches the existing Phase 1 product direction
- it avoids a second migration later
- it lets future work such as import, recognition, and project management build
  on stable page-level boundaries

Legacy layout components may still be mined for reusable logic, but they will
no longer act as the page-level composition root.

## Workspace Architecture

### Page Composition

`WorkspaceScreen` becomes the stable three-column editor surface:

- left rail: tools, assets, and layer controls
- center: authoritative 2D editing canvas
- right dock upper section: always-visible 3D viewport
- right dock lower section: property and project panels

`TopBar` remains the global action surface for save status, save, undo, redo,
and project restore entry points.

### Component Ownership

- `features/workspace/*`
  Owns page composition, layout, panel grouping, and top-level actions.
- `components/canvas2d/*`
  Owns structural editing and 2D furniture interaction.
- `components/canvas3d/*`
  Owns 3D rendering and 3D furniture manipulation.
- `store/editorStore.ts`
  Owns tool state, selection state, viewport state, and transient UI state.
- `store/floorplanStore.ts`
  Owns the active floorplan data.
- `store/sceneStore.ts`
  Owns camera, lighting, and 3D display preferences only.
- `store/projectStore.ts`
  Owns the loaded project, recent projects, save and load operations, and
  session-level restore metadata.

## Source Of Truth Rules

The design keeps a strict separation of concerns:

- `floorplanStore` is the single source of truth for walls, rooms, openings,
  furniture, materials, and the active floor plan payload.
- `sceneStore` never becomes an authoritative editing source. It stores only
  3D view preferences.
- `projectStore` owns project lifecycle, but not an independently editable copy
  of the active floor plan.
- `editorStore` owns UI state such as selected ids and active tool, but not
  spatial data.

2D edits, 3D furniture drags, property edits, and save operations all converge
back into the same `floorplanStore` state.

## Floorplan And Project Synchronization

The key requirement for persistence is to remove drift between the active
project object and the active editable floor plan.

### Load Flow

On startup:

1. Read a lightweight session record for the last-opened project id.
2. If the id exists, load that project from IndexedDB.
3. If the project exists, place it into `projectStore.currentProject`.
4. Resolve `activeFloorPlanId` from that project and hydrate the matching
   floor plan into `floorplanStore`.
5. If any step fails, create a new empty project and continue into the editor.

### Save Flow

Saving runs in the opposite direction:

1. Read the latest active floor plan from `floorplanStore`.
2. Merge it back into `projectStore.currentProject.floorPlans` by
   `activeFloorPlanId`.
3. Update project timestamps and session metadata.
4. Persist the full project through the IndexedDB database layer.

This merge-on-save behavior prevents the active in-memory editor state from
diverging from the persisted project aggregate.

## Persistence Behavior

### Auto-Save

The editor will use a dirty-state and debounce model:

- any meaningful 2D or 3D edit marks the project as dirty
- a debounced timer flushes the merged project state to IndexedDB
- repeated drag updates reset the timer until interaction settles
- when the timer completes successfully, the save state changes to `Saved`

### Explicit Save

The top-bar `Save` button remains visible and forces an immediate flush of any
pending dirty state. This is not the only save path. It acts as a manual
confirmation and recovery control.

### Save Status

The top bar will expose a minimal save indicator:

- `Unsaved changes`
- `Saving...`
- `Saved`
- `Save failed`

Save failure does not discard in-memory edits. It only changes status and
allows the user to retry.

### Restore Entry Points

The product uses two restore surfaces:

- automatic restore of the last-opened project on startup
- a top-bar recent-projects control for opening another persisted project

Switching projects should flush pending changes before opening the next one.

## 2D And 3D Interaction Model

### Always-Visible Split

The center panel remains the main 2D editor. The right dock keeps a persistent
3D preview visible instead of switching between a full 2D page and a full 3D
page.

This means the existing top-bar `2D / 3D` toggle can no longer represent page
mode. It must either be removed, hidden, or repurposed into a display
preference that does not conflict with the permanent split layout.

### Structural Editing Authority

Walls, openings, and rooms remain 2D-authored. The 3D view visualizes those
results but does not edit them in this iteration.

### Furniture Editing Authority

Furniture remains shared across both views:

- 2D may place and drag furniture
- 3D may select and drag furniture
- both write back into `floorplanStore.furniture`

There is no second authoritative furniture position inside the 3D scene graph.

## Selection Synchronization

Selection state is shared through `editorStore.selectedIds`.

- selecting a room or furniture item in 2D updates the right dock and 3D
  highlight state
- selecting a furniture item in 3D writes to the same shared selection state
- the property panel reads only from the shared selection state

This keeps 2D highlight, 3D highlight, and property editing aligned.

## 3D Furniture Drag Rules

This iteration adds a single 3D editing capability: planar furniture drag.

### Drag Mapping

- the drag interaction projects pointer motion onto the floor plane
- 3D world coordinates are represented in metres
- projected planar coordinates are converted back into millimetres before
  updating `floorplanStore`

### Constraints

- dragging changes only planar position
- furniture elevation remains unchanged
- rotation is not edited through 3D drag in this iteration
- on drag end, the editor records a history commit point and forces an
  immediate save flush

### Interaction Guard

To avoid two views fighting over the same object, the editor will maintain a
lightweight interaction-source flag such as:

- `none`
- `canvas2d`
- `canvas3d`

While one surface is actively dragging a furniture item, the other surface
responds only by re-rendering the updated shared state.

## Legacy Component Strategy

Legacy page-level layout components are not deleted in this pass. They are
demoted from product entry-point status.

This gives the integration work a lower-risk path:

- reuse proven behavior where practical
- avoid a large simultaneous rewrite
- defer file deletion and structural cleanup until the new workspace is fully
  stable

## UX Copy Cleanup

Multiple current UI components contain garbled Chinese strings. Those strings
block usability and also make tests and acceptance checks unreliable.

This iteration includes a copy cleanup for any UI directly touched by the new
workspace integration, favoring clear Chinese labels where the current product
already uses Chinese.

## Error Handling

### Save Failures

- keep the current in-memory editor state intact
- show `Save failed` in the top bar
- allow explicit retry through the save action

### Restore Failures

- if the last-opened project id is missing or invalid, fall back to a new empty
  project
- do not block editor startup on restore failure

### 3D Failures

- if the 3D viewport fails to render, preserve 2D editing and save behavior
- show a degraded-state message in the 3D region instead of breaking the whole
  workspace

## Testing Strategy

This iteration emphasizes tests around shared-state and persistence seams rather
than deep browser-level drag simulation.

### Automated Tests

Priority coverage:

- project restore and auto-save behavior
- workspace render integration for live 2D and 3D regions
- 3D drag projection from world units back into floorplan millimetres

### Manual Validation

Minimum manual acceptance for this iteration:

1. open editor and restore the last project automatically
2. place or move furniture in 2D and confirm the 3D viewport updates
3. drag furniture in 3D and confirm 2D and the property panel update
4. stop editing and observe auto-save completion
5. refresh the page and confirm the project restores correctly
6. use the top-bar `Save` action to force an immediate flush

## Out Of Scope Follow-Up

Once this integration slice is complete, the next logical work items are:

- image import and calibration
- recognition draft workflow
- stronger project browsing and recent-project UX
- removal of legacy layout entry points once the new shell is fully trusted

## Delivery Definition

This design is complete when the implemented workspace satisfies all of the
following:

- `WorkspaceScreen` is the active editor shell
- the center panel renders the real 2D editor
- the right dock renders a persistent live 3D preview
- 2D and 3D share a single floorplan data source
- furniture can be dragged in 3D and synced back to 2D
- project state auto-saves to IndexedDB
- the last-opened project restores automatically on startup
- the top bar exposes save status and a manual save action
