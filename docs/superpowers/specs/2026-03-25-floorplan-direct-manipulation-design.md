# Floorplan Editor 2D Direct Manipulation Design

## Overview

This document defines the next implementation slice for the floorplan editor:
add direct in-canvas manipulation for core 2D drafting objects.

The approved scope for this slice is intentionally narrow:

1. Walls can be edited in-canvas after selection.
2. Doors and windows can be edited in-canvas after selection.
3. Direct manipulation remains subordinate to the existing selection model.
4. Background editing mode continues to fully suspend normal geometry editing.

This slice is intended to make the editor feel like a practical drafting tool
without broadening into full multi-object transform tooling.

## Goals

- Let users adjust core plan geometry directly on the 2D canvas instead of
  relying only on right-panel numeric inputs.
- Keep interaction predictable by requiring explicit selection before any
  draggable handles appear.
- Preserve the current wall graph topology when moving wall endpoints.
- Let doors and windows stay constrained to their host wall while being edited.
- Reuse the current undo/redo and autosave flow with committed-only history.

## Non-Goals

- Multi-floor management
- Recognition draft workflow changes
- Furniture rotation or resize gizmos
- Generic transform gizmos shared across every object type
- Automatic topology repair, wall splitting, or re-routing
- Multi-select transforms

## Product Decision Summary

The approved product decisions for this slice are:

- Start with direct manipulation for walls plus wall openings only.
- Require the user to select an object first; do not enable hover-to-drag
  editing.
- Use visible handles and hotspots after selection instead of hidden implicit
  drag zones.
- Keep doors and windows attached to their current wall during wall movement.
- Defer furniture direct manipulation until a later slice.

This keeps the first version useful while sharply limiting accidental edits and
geometry complexity.

## Current Problem

The repository already supports selection and numeric editing through the right
dock, but direct geometry edits are still limited:

- [`Canvas2D.tsx`](src/components/canvas2d/Canvas2D.tsx) routes drawing,
  placement, and selection, but not direct wall/opening transforms.
- [`RightDock.tsx`](src/features/workspace/RightDock.tsx) exposes property
  inputs for walls, rooms, and furniture, but not fast on-canvas editing.
- [`floorplanStore.ts`](src/store/floorplanStore.ts) stores walls and openings,
  but does not yet expose focused mutation APIs for direct manipulation.

That is enough for basic editing, but not enough for a drafting workflow where
users expect to grab and adjust selected geometry directly on the plan.

## Chosen Approach

The implementation will add a dedicated direct-manipulation layer to the 2D
canvas and keep committed geometry changes in `floorplanStore` while using
`editorStore` for transient drag state.

This is preferred over the alternatives because:

- it fits the current selection-first interaction model
- it isolates direct-manipulation logic from general canvas routing
- it preserves existing undo/autosave behavior without flooding history
- it avoids forcing a generic gizmo abstraction too early

## Interaction Model

### Selection Gate

- Users must select a wall, door, or window before any manipulation affordances
  appear.
- No direct drag affordances are shown on hover alone.
- Background editing mode suppresses all direct-manipulation affordances.

### Wall Manipulation

- Selecting a wall reveals:
  - one handle at the start endpoint
  - one handle at the end endpoint
  - one center hotspot for whole-segment translation when allowed
- Dragging an endpoint edits the wall by moving its corresponding joint.
- Dragging the center hotspot translates the whole wall segment only when both
  endpoints are not shared with other walls.

### Opening Manipulation

- Selecting a door or window reveals a constrained drag hotspot.
- Dragging an opening slides it along its host wall only.
- Openings do not detach from their host wall in this slice.
- Deletion remains available through a lightweight control path rather than a
  full transform gizmo.

### Constraint Rules

- When a wall with attached openings moves, its openings remain attached to the
  same wall and move with it.
- Opening movement is clamped to the valid wall span.
- Overlapping openings on the same wall are rejected at commit time.
- Invalid edits never partially commit.

## Architecture

### Ownership Boundaries

- `Canvas2D`
  Continues to own top-level mode routing between drawing, selection, direct
  manipulation, and background editing.
- `DirectManipulationLayer`
  New component responsible for rendering handles, hover state, and drag
  previews for selected walls and openings.
- `editorStore`
  Owns transient direct-manipulation UI state such as active handle, hover
  target, and drag draft data.
- `floorplanStore`
  Owns committed geometry mutations and remains the only source of truth for
  walls and openings.
- `RightDock`
  Remains available for precise numeric editing and deletion controls.

### Why This Split

The key design rule is to keep transient drag state separate from committed
geometry:

- draft geometry and active drag metadata belong in `editorStore`
- final accepted wall/opening mutations belong in `floorplanStore`

That preserves predictable state transitions and avoids mixing incomplete drag
frames into persisted project data.

## Geometry Rules

### Endpoint Dragging

- Dragging a wall endpoint moves the underlying wall joint, not just a single
  isolated wall coordinate.
- If that joint is shared by multiple walls, all connected walls update
  together.
- This preserves the existing wall graph topology.

### Whole-Wall Translation

- Whole-segment translation is available only when both wall endpoints are
  unshared.
- Shared-endpoint walls do not expose the center translation hotspot in this
  slice.
- The first version does not attempt to decide whether translating a shared
  wall should drag other walls or detach topology.

### Opening Sliding

- Opening movement stays constrained to the host wall axis.
- Drag results are clamped to the wall's usable range.
- Opening overlap on the same wall is treated as invalid and rejected on
  commit.

### Invalid Geometry

- Zero-length or near-zero-length wall results are invalid.
- Out-of-range openings are clamped when possible.
- Invalid commits are cancelled rather than auto-repaired.
- The system does not auto-split walls, auto-reconnect topology, or invent new
  joints in this slice.

## Data Flow

### Drag Lifecycle

1. User selects a supported object.
2. `DirectManipulationLayer` renders the relevant handles/hotspots.
3. Pointer down begins a drag draft in `editorStore`.
4. Pointer move updates preview geometry in `editorStore` only.
5. Pointer up runs geometry validation.
6. If valid:
   - push one history snapshot
   - commit one final mutation into `floorplanStore`
7. If invalid:
   - discard the draft
   - keep the original committed geometry

### Persistence

Committed geometry changes continue through the existing save path:

1. `floorplanStore` mutates walls or openings
2. `useProjectLifecycle` syncs the active floor plan into `projectStore`
3. autosave persists the project to IndexedDB

No new persistence mechanism is added for this slice.

## Store And Helper Changes

### `editorStore`

Add focused transient state for direct manipulation:

- whether a manipulation drag is active
- what object and handle type is active
- preview geometry for the current drag
- hover target metadata

This state must not affect persisted floor-plan data directly.

### `floorplanStore`

Add focused mutation APIs for committed direct edits, such as:

- move wall endpoint
- translate independent wall segment
- slide opening along wall
- remove opening

These mutations should update `metadata.updatedAt` and remain compatible with
the current history and autosave flow.

### Geometry Helper Module

Introduce a pure helper module for direct-manipulation rules so geometry logic
does not live inside React event handlers. This helper should cover:

- endpoint movement calculations
- whole-wall translation eligibility
- opening projection and clamping along a wall
- opening overlap detection

## Error Handling

### Interaction Feedback

- Visible handles appear only for valid selected targets.
- Hover state changes cursor and highlight styling clearly.
- Dragging shows a preview of the resulting wall or opening position.
- Invalid preview states use warning styling.

### Cancel And Recovery

- Pressing `Escape` during an active direct-manipulation drag cancels only that
  drag draft.
- Cancelling a drag keeps the current selection intact.
- Failed validation never mutates committed geometry.

### Commit Rules

- Only successful committed edits push history.
- Drag frames do not create intermediate undo states.
- Background mode continues to take priority over direct manipulation.

## Testing Strategy

Automated tests should focus on geometry rules, state boundaries, and mode
interaction rather than trying to fully simulate every pointer nuance.

### Priority Coverage

- pure geometry helper tests for:
  - endpoint movement
  - independent-wall translation eligibility
  - opening projection/clamping
  - opening overlap rejection
- store tests for:
  - shared-joint wall updates
  - independent wall translation with attached openings
  - invalid commit rejection
- canvas/component tests for:
  - handles appearing only after selection
  - no direct-manipulation affordances during background edit mode
  - a single history push per successful drag
- acceptance coverage for:
  - selected wall endpoint edit
  - selected opening sliding along wall
  - wall tool staying suspended while direct manipulation is active

### Expected File Areas

- new direct manipulation layer and helper tests under
  `src/components/canvas2d/`
- store tests in `src/store/`
- keyboard and canvas regression tests where escape handling and mode routing
  are affected

## Delivery Definition

This slice is complete when all of the following are true:

- selected walls expose endpoint handles
- independent selected walls expose a center translation hotspot
- dragging a shared endpoint updates all connected walls consistently
- selected doors and windows can slide along their host wall
- openings remain attached to their host wall during valid wall translation
- direct-manipulation drags commit only once and integrate with undo/redo
- invalid drag results are rejected without corrupting persisted geometry
- background editing mode suppresses direct-manipulation affordances

