# Floorplan Editor 2D Direct Manipulation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add selection-gated in-canvas direct manipulation for walls, doors, and windows, with committed-only history, autosave compatibility, and full suppression while background edit mode is active.

**Architecture:** Keep geometry math and validation in a new engine-level helper module, keep hover/drag preview state in `editorStore`, and keep committed mutations in `floorplanStore`. Extend the existing wall/opening render path so openings become selectable, then mount a dedicated `DirectManipulationLayer` from `Canvas2D` to render handles, previews, and commit/cancel behavior without polluting the normal tool-click flow.

**Tech Stack:** React 19, TypeScript, Zustand, Immer, react-konva, Vitest, React Testing Library, jsdom.

---

## Repo Notes

- The workspace is currently **not** a git repository. Keep commit steps in the plan, but skip them unless the owner initializes git first.
- `WallSegment.openings` is still an embedded array on each wall. This slice should keep that model and avoid introducing a separate opening store.
- `WallLayer.tsx` currently renders doors and windows with `listening={false}`, so openings are visible but not selectable.
- `useKeyboard.ts` currently deletes only walls and furniture. Once openings become selectable, delete and escape behavior must be updated deliberately.
- `Canvas2D.tsx` currently owns most 2D pointer routing. The direct-manipulation slice should add a bounded interaction path rather than rewriting canvas tools wholesale.

## Planned File Structure

### Geometry And Validation

- Create: `src/engine/wall/directManipulation.ts`
- Create: `src/engine/wall/directManipulation.test.ts`

Responsibilities:

- `directManipulation.ts` owns pure wall/opening drag math.
- It computes preview results and validity for:
  - wall endpoint movement
  - independent whole-wall translation
  - opening sliding along a host wall
- It should not import React, Zustand, or Konva.

### Store State And Commit APIs

- Modify: `src/store/editorStore.ts`
- Modify: `src/store/editorStore.test.ts`
- Modify: `src/store/floorplanStore.ts`
- Modify: `src/store/floorplanStore.test.ts`

Responsibilities:

- `editorStore.ts` owns transient hover and drag-preview state for direct manipulation only.
- `floorplanStore.ts` exposes the committed mutation APIs used by `Canvas2D` and the right dock.
- Store commits must reuse the pure helper logic instead of duplicating geometry rules inside UI handlers.

### Selection And Property Fallback

- Modify: `src/components/canvas2d/WallLayer.tsx`
- Create: `src/components/canvas2d/WallLayer.test.tsx`
- Modify: `src/features/workspace/RightDock.tsx`
- Modify: `src/features/properties/PropertyPanel.test.tsx`

Responsibilities:

- `WallLayer.tsx` makes openings selectable without breaking wall selection.
- `RightDock.tsx` becomes the numeric fallback for a selected opening and hosts the lightweight delete path promised by the design.

### Canvas Affordances And Keyboard Flow

- Create: `src/components/canvas2d/DirectManipulationLayer.tsx`
- Create: `src/components/canvas2d/DirectManipulationLayer.test.tsx`
- Modify: `src/components/canvas2d/Canvas2D.tsx`
- Create: `src/components/canvas2d/Canvas2D.test.tsx`
- Modify: `src/hooks/useKeyboard.ts`
- Create: `src/hooks/useKeyboard.test.tsx`

Responsibilities:

- `DirectManipulationLayer.tsx` renders handles and preview overlays for the selected wall/opening.
- `Canvas2D.tsx` decides when the layer is active and routes pointer move/up events into the transient-preview and commit path.
- `useKeyboard.ts` keeps `Escape` and `Delete` coherent once direct manipulation exists.

## Task 1: Add Pure Direct-Manipulation Geometry Helpers

**Files:**
- Create: `src/engine/wall/directManipulation.ts`
- Create: `src/engine/wall/directManipulation.test.ts`

- [ ] **Step 1: Create the failing geometry test for shared-joint endpoint movement**

```ts
it('moves every wall connected to the dragged endpoint joint', () => {
  const result = draftWallEndpointMove({
    walls: [wallA, wallB],
    joints: [sharedJoint, endJointA, endJointB],
    wallId: wallA.id,
    endpoint: 'start',
    nextPosition: { x: 0, y: 1200 },
  })

  expect(result.valid).toBe(true)
  expect(result.nextJoints.find((joint) => joint.id === sharedJoint.id)?.position).toEqual({
    x: 0,
    y: 1200,
  })
  expect(result.nextWalls.find((wall) => wall.id === wallB.id)?.start).toEqual({
    x: 0,
    y: 1200,
  })
})
```

- [ ] **Step 2: Add the failing test for independent wall translation eligibility**

```ts
it('allows whole-wall translation only when both endpoints are unshared', () => {
  expect(canTranslateWallSegment(independentWall, independentJoints)).toBe(true)
  expect(canTranslateWallSegment(sharedWall, sharedJoints)).toBe(false)
})
```

- [ ] **Step 3: Add the failing opening-slide test**

```ts
it('projects, clamps, and validates an opening slide against sibling openings', () => {
  const result = draftOpeningSlide({
    wall,
    openingId: 'opening-a',
    pointerWorld: { x: 2950, y: 40 },
  })

  expect(result.valid).toBe(true)
  expect(result.offsetAlongWall).toBeLessThanOrEqual(2000)
})
```

- [ ] **Step 4: Run the new geometry tests to verify they fail**

Run: `npm run test -- --run src/engine/wall/directManipulation.test.ts`
Expected: FAIL because `directManipulation.ts` does not exist yet.

- [ ] **Step 5: Implement the pure helper module**

Create `src/engine/wall/directManipulation.ts` with these exports:

```ts
export function canTranslateWallSegment(
  wall: WallSegment,
  joints: WallJoint[],
): boolean

export function draftWallEndpointMove(args: {
  walls: WallSegment[]
  joints: WallJoint[]
  wallId: string
  endpoint: 'start' | 'end'
  nextPosition: Vec2
  minWallLengthMm?: number
}): {
  valid: boolean
  nextWalls: WallSegment[]
  nextJoints: WallJoint[]
  reason?: string
}

export function draftWallTranslation(args: {
  walls: WallSegment[]
  joints: WallJoint[]
  wallId: string
  delta: Vec2
}): {
  valid: boolean
  nextWalls: WallSegment[]
  nextJoints: WallJoint[]
  reason?: string
}

export function draftOpeningSlide(args: {
  wall: WallSegment
  openingId: string
  pointerWorld: Vec2
  minDistanceFromEndMm?: number
  minGapMm?: number
}): {
  valid: boolean
  offsetAlongWall: number
  reason?: string
}
```

Rules:

- endpoint movement updates the dragged joint and every connected wall endpoint that references it
- whole-wall translation preserves `offsetAlongWall` for all openings on that wall
- opening slide clamps to the usable wall span and ignores the moving opening when checking overlap
- invalid results must return `valid: false` and leave the original geometry untouched

- [ ] **Step 6: Re-run the geometry tests**

Run: `npm run test -- --run src/engine/wall/directManipulation.test.ts`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/engine/wall/directManipulation.ts src/engine/wall/directManipulation.test.ts
git commit -m "feat: add direct manipulation geometry helpers"
```

Skip commit if git is not initialized.

## Task 2: Extend Stores For Drag Preview State And Committed Geometry Mutations

**Files:**
- Modify: `src/store/editorStore.ts`
- Modify: `src/store/editorStore.test.ts`
- Modify: `src/store/floorplanStore.ts`
- Modify: `src/store/floorplanStore.test.ts`

- [ ] **Step 1: Add the failing editor-store drag lifecycle test**

```ts
it('tracks hover and active drag state for direct manipulation', () => {
  const store = useEditorStore.getState()

  store.setDirectManipulationHover({
    kind: 'wall-endpoint',
    wallId: 'wall-1',
    endpoint: 'start',
  })

  store.startDirectManipulationDraft({
    kind: 'wall-endpoint',
    wallId: 'wall-1',
    endpoint: 'start',
    pointerStart: { x: 0, y: 0 },
  })

  expect(useEditorStore.getState().directManipulationHover?.kind).toBe('wall-endpoint')
  expect(useEditorStore.getState().directManipulationDraft?.wallId).toBe('wall-1')

  store.cancelDirectManipulationDraft()
  expect(useEditorStore.getState().directManipulationDraft).toBeNull()
})
```

- [ ] **Step 2: Run the editor store test to verify it fails**

Run: `npm run test -- --run src/store/editorStore.test.ts`
Expected: FAIL because `editorStore.ts` does not yet define direct-manipulation state or actions.

- [ ] **Step 3: Add the failing floorplan commit tests**

```ts
it('commits a wall endpoint move by updating the shared joint and connected walls', () => {
  const store = useFloorplanStore.getState()
  const wallA = store.addWall({ x: 0, y: 0 }, { x: 3000, y: 0 })
  const wallB = store.addWall({ x: 0, y: 0 }, { x: 0, y: 2000 })

  expect(store.moveWallEndpoint(wallA.id, 'start', { x: 0, y: 1000 })).toBe(true)
  expect(useFloorplanStore.getState().walls.find((wall) => wall.id === wallB.id)?.start).toEqual({
    x: 0,
    y: 1000,
  })
})

it('finds and removes a selected opening by id', () => {
  const store = useFloorplanStore.getState()
  const wall = store.addWall({ x: 0, y: 0 }, { x: 4000, y: 0 })
  store.addOpening(wall.id, {
    type: 'door',
    offsetAlongWall: 1000,
    width: 900,
    height: 2100,
    sillHeight: 0,
    flipDirection: false,
  })

  const openingId = useFloorplanStore.getState().walls[0]?.openings[0]?.id as string
  expect(store.findOpeningById(openingId)?.wallId).toBe(wall.id)
})
```

- [ ] **Step 4: Run the floorplan store tests to verify they fail**

Run: `npm run test -- --run src/store/floorplanStore.test.ts`
Expected: FAIL because the direct-manipulation commit APIs and opening lookup helper do not exist yet.

- [ ] **Step 5: Add direct-manipulation state to `editorStore.ts`**

Add a focused transient model:

```ts
type DirectManipulationHover =
  | { kind: 'wall-endpoint'; wallId: string; endpoint: 'start' | 'end' }
  | { kind: 'wall-translate'; wallId: string }
  | { kind: 'opening-slide'; wallId: string; openingId: string }

type DirectManipulationDraft =
  | {
      kind: 'wall-endpoint'
      wallId: string
      endpoint: 'start' | 'end'
      pointerStart: Vec2
      previewWalls: WallSegment[]
      previewJoints: WallJoint[]
      invalidReason?: string
    }
  | {
      kind: 'wall-translate'
      wallId: string
      pointerStart: Vec2
      previewWalls: WallSegment[]
      previewJoints: WallJoint[]
      invalidReason?: string
    }
  | {
      kind: 'opening-slide'
      wallId: string
      openingId: string
      pointerStart: Vec2
      previewOffsetAlongWall: number
      invalidReason?: string
    }
```

Expose:

```ts
setDirectManipulationHover(...)
startDirectManipulationDraft(...)
updateDirectManipulationDraft(...)
cancelDirectManipulationDraft()
clearDirectManipulationHover()
```

Rules:

- this state must never mutate persisted floor-plan data directly
- leaving background mode should clear any active direct-manipulation draft

- [ ] **Step 6: Add committed mutation APIs to `floorplanStore.ts`**

Add:

```ts
findOpeningById(openingId: string): {
  wallId: string
  wall: WallSegment
  opening: WallOpening
} | null

moveWallEndpoint(
  wallId: string,
  endpoint: 'start' | 'end',
  nextPosition: Vec2,
): boolean

translateIndependentWall(
  wallId: string,
  delta: Vec2,
): boolean

slideOpening(
  wallId: string,
  openingId: string,
  nextOffsetAlongWall: number,
): boolean
```

Implementation rules:

- use the new `directManipulation.ts` helpers for validation and geometry generation
- mutate state only when the helper returns `valid: true`
- update `metadata.updatedAt` only on successful commits
- do not push history inside the store; `Canvas2D` and `useKeyboard` stay responsible for snapshot boundaries

- [ ] **Step 7: Re-run the targeted store tests**

Run: `npm run test -- --run src/store/editorStore.test.ts src/store/floorplanStore.test.ts`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add src/store/editorStore.ts src/store/editorStore.test.ts src/store/floorplanStore.ts src/store/floorplanStore.test.ts
git commit -m "feat: add direct manipulation state and commit APIs"
```

Skip commit if git is not initialized.

## Task 3: Make Openings Selectable And Expose Numeric Fallback In The Right Dock

**Files:**
- Modify: `src/components/canvas2d/WallLayer.tsx`
- Create: `src/components/canvas2d/WallLayer.test.tsx`
- Modify: `src/features/workspace/RightDock.tsx`
- Modify: `src/features/properties/PropertyPanel.test.tsx`

- [ ] **Step 1: Create the failing wall-layer selection test for openings**

```ts
it('selects an opening when its hit target is clicked in select mode', () => {
  useEditorStore.getState().setActiveTool('select')
  seedWallWithDoor()

  render(createElement(WallLayer, { cursorPos: { x: 0, y: 0 } }))

  fireEvent.click(screen.getByLabelText('opening-hit-door-1'))
  expect(useEditorStore.getState().selectedIds).toEqual(['door-1'])
})
```

- [ ] **Step 2: Create the failing right-dock test for selected openings**

```ts
it('shows opening controls and delete action for a selected opening', () => {
  const { wallId, openingId } = seedWallWithWindow()
  useEditorStore.getState().setSelectedIds([openingId])

  render(createElement(RightDock))

  expect(screen.getByText('开口')).toBeInTheDocument()
  expect(screen.getByLabelText('开口沿墙偏移')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '删除开口' })).toBeInTheDocument()
})
```

- [ ] **Step 3: Run the new component tests to verify they fail**

Run: `npm run test -- --run src/components/canvas2d/WallLayer.test.tsx src/features/properties/PropertyPanel.test.tsx`
Expected: FAIL because openings are not selectable and `RightDock.tsx` does not resolve selected openings.

- [ ] **Step 4: Update `WallLayer.tsx` so openings become selectable**

Implementation notes:

- keep the existing visual door/window drawing intact
- add an invisible Konva hit target per opening with a stable accessibility/test label such as `opening-hit-${opening.id}`
- only set selection when `activeTool === 'select'`
- selected opening clicks should set `selectedIds` to `[opening.id]`, not the parent wall id

- [ ] **Step 5: Extend `RightDock.tsx` for selected openings**

Resolve the first selected opening via `findOpeningById(selectedId)` and render a new property group:

```tsx
<h4 className={styles.propGroupTitle}>开口</h4>
<input aria-label="开口沿墙偏移" ... />
<input aria-label="开口宽度" ... />
<input aria-label="开口高度" ... />
<input aria-label="开口翻转方向" type="checkbox" ... />
<button type="button">删除开口</button>
```

Rules:

- edits should call `updateOpening(wallId, openingId, ...)`
- delete should push one history snapshot, remove the opening, and clear selection
- existing wall/room/furniture sections must remain unchanged

- [ ] **Step 6: Re-run the targeted component tests**

Run: `npm run test -- --run src/components/canvas2d/WallLayer.test.tsx src/features/properties/PropertyPanel.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/components/canvas2d/WallLayer.tsx src/components/canvas2d/WallLayer.test.tsx src/features/workspace/RightDock.tsx src/features/properties/PropertyPanel.test.tsx
git commit -m "feat: make wall openings selectable"
```

Skip commit if git is not initialized.

## Task 4: Add The Direct Manipulation Layer And Canvas Routing

**Files:**
- Create: `src/components/canvas2d/DirectManipulationLayer.tsx`
- Create: `src/components/canvas2d/DirectManipulationLayer.test.tsx`
- Modify: `src/components/canvas2d/Canvas2D.tsx`
- Create: `src/components/canvas2d/Canvas2D.test.tsx`

- [ ] **Step 1: Create the failing direct-manipulation layer test for selected walls**

```ts
it('renders two endpoint handles and a center hotspot for an independent selected wall', () => {
  seedIndependentWall()
  useEditorStore.getState().setSelectedIds(['wall-1'])

  render(createElement(DirectManipulationLayer))

  expect(screen.getByLabelText('wall-handle-wall-1-start')).toBeInTheDocument()
  expect(screen.getByLabelText('wall-handle-wall-1-end')).toBeInTheDocument()
  expect(screen.getByLabelText('wall-translate-wall-1')).toBeInTheDocument()
})
```

- [ ] **Step 2: Add the failing test for selected openings**

```ts
it('renders a single slide handle for a selected opening', () => {
  seedWallWithDoor()
  useEditorStore.getState().setSelectedIds(['door-1'])

  render(createElement(DirectManipulationLayer))

  expect(screen.getByLabelText('opening-slide-door-1')).toBeInTheDocument()
})
```

- [ ] **Step 3: Add the failing canvas gating test**

```ts
it('does not render direct manipulation affordances while background mode is active', () => {
  useEditorStore.setState({
    backgroundMode: 'editing',
    selectedIds: ['wall-1'],
  } as Partial<ReturnType<typeof useEditorStore.getState>>)

  render(createElement(Canvas2D))

  expect(screen.queryByTestId('direct-manipulation-layer')).not.toBeInTheDocument()
})
```

- [ ] **Step 4: Run the new layer and canvas tests to verify they fail**

Run: `npm run test -- --run src/components/canvas2d/DirectManipulationLayer.test.tsx src/components/canvas2d/Canvas2D.test.tsx`
Expected: FAIL because the direct-manipulation layer does not exist and `Canvas2D.tsx` does not mount it.

- [ ] **Step 5: Implement `DirectManipulationLayer.tsx`**

Render only for a single selected wall or opening. Use stable labeled nodes for tests:

```tsx
<Circle aria-label={`wall-handle-${wall.id}-start`} ... />
<Circle aria-label={`wall-handle-${wall.id}-end`} ... />
<Rect aria-label={`wall-translate-${wall.id}`} ... />
<Circle aria-label={`opening-slide-${opening.id}`} ... />
```

Implementation rules:

- use committed geometry when idle
- use `editorStore.directManipulationDraft` preview geometry when a drag is active
- hide the center translation hotspot when `canTranslateWallSegment(...)` is false
- show invalid-preview styling when the active draft carries `invalidReason`

- [ ] **Step 6: Integrate the layer into `Canvas2D.tsx`**

Routing rules:

- mount `DirectManipulationLayer` only when:
  - `activeTool === 'select'`
  - `backgroundMode === 'idle'`
  - no wall draw is in progress
- on pointer move, if a direct-manipulation draft exists, recompute preview via the pure helper and update only `editorStore`
- on pointer up, validate once, push one history snapshot, then call the matching `floorplanStore` commit method
- keep existing wall placement, opening placement, and empty-canvas clear-selection behavior unchanged when no direct drag is active

- [ ] **Step 7: Re-run the targeted direct-manipulation tests**

Run: `npm run test -- --run src/components/canvas2d/DirectManipulationLayer.test.tsx src/components/canvas2d/Canvas2D.test.tsx`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add src/components/canvas2d/DirectManipulationLayer.tsx src/components/canvas2d/DirectManipulationLayer.test.tsx src/components/canvas2d/Canvas2D.tsx src/components/canvas2d/Canvas2D.test.tsx
git commit -m "feat: add 2d direct manipulation layer"
```

Skip commit if git is not initialized.

## Task 5: Finish Keyboard Semantics, Delete Flow, And Regression Coverage

**Files:**
- Modify: `src/hooks/useKeyboard.ts`
- Create: `src/hooks/useKeyboard.test.tsx`
- Modify: `src/store/floorplanStore.test.ts`
- Modify: `src/store/editorStore.test.ts`

- [ ] **Step 1: Add the failing keyboard test for escape cancel**

```ts
it('cancels only the active direct manipulation draft on Escape and keeps selection', () => {
  useEditorStore.setState({
    selectedIds: ['wall-1'],
    directManipulationDraft: {
      kind: 'wall-endpoint',
      wallId: 'wall-1',
      endpoint: 'start',
      pointerStart: { x: 0, y: 0 },
      previewWalls: [],
      previewJoints: [],
    },
  } as Partial<ReturnType<typeof useEditorStore.getState>>)

  renderHook(() => useKeyboard())
  fireEvent.keyDown(window, { key: 'Escape' })

  expect(useEditorStore.getState().directManipulationDraft).toBeNull()
  expect(useEditorStore.getState().selectedIds).toEqual(['wall-1'])
})
```

- [ ] **Step 2: Add the failing keyboard test for selected opening deletion**

```ts
it('deletes the selected opening on Delete without removing its wall', () => {
  const { wallId, openingId } = seedWallWithDoor()
  useEditorStore.getState().setSelectedIds([openingId])

  renderHook(() => useKeyboard())
  fireEvent.keyDown(window, { key: 'Delete' })

  expect(useFloorplanStore.getState().findOpeningById(openingId)).toBeNull()
  expect(useFloorplanStore.getState().walls.find((wall) => wall.id === wallId)).toBeTruthy()
})
```

- [ ] **Step 3: Run the keyboard tests to verify they fail**

Run: `npm run test -- --run src/hooks/useKeyboard.test.tsx`
Expected: FAIL because `useKeyboard.ts` does not yet prioritize direct-manipulation cancel or opening deletion.

- [ ] **Step 4: Update `useKeyboard.ts`**

Rules:

- when `Escape` is pressed and `directManipulationDraft` exists, cancel that draft first
- keep the current selection after cancelling a drag draft
- support deleting a selected opening via `findOpeningById(...)` and `removeOpening(...)`
- continue to push a single undo snapshot before successful delete actions
- preserve existing background-mode and wall-draw escape behavior

- [ ] **Step 5: Add final regression assertions to the existing store tests**

Cover these cases in `editorStore.test.ts` and `floorplanStore.test.ts`:

- `exitBackgroundMode()` clears any stale direct-manipulation draft
- invalid direct-manipulation store commits return `false` and do not update `metadata.updatedAt`
- successful opening slide keeps the opening attached to the same wall id

- [ ] **Step 6: Re-run the focused regressions**

Run: `npm run test -- --run src/store/editorStore.test.ts src/store/floorplanStore.test.ts src/hooks/useKeyboard.test.tsx`
Expected: PASS

- [ ] **Step 7: Run the full verification suite**

Run: `npm run test:run`
Expected: PASS

Run: `npm run lint`
Expected: PASS

Run: `npm run build`
Expected: PASS

- [ ] **Step 8: Manual acceptance pass**

Verify in the running app:

- selecting a wall shows endpoint handles
- a wall with shared endpoints shows no center translate hotspot
- dragging an independent wall moves its attached openings with it
- selecting a door or window shows exactly one slide handle
- dragging an opening never detaches it from its wall
- entering background edit mode hides all direct-manipulation affordances
- `Escape` during drag cancels preview only; a second `Escape` clears selection only if no drag is active

- [ ] **Step 9: Commit**

```bash
git add src/hooks/useKeyboard.ts src/hooks/useKeyboard.test.tsx src/store/editorStore.test.ts src/store/floorplanStore.test.ts
git commit -m "feat: finish direct manipulation interactions"
```

Skip commit if git is not initialized.

