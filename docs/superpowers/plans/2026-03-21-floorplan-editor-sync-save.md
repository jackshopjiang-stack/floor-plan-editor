# Floorplan Editor Workspace Sync And Persistence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current floorplan editor into a coherent working loop with a live 2D canvas, always-visible 3D preview, 3D furniture dragging, and automatic IndexedDB-backed project restore/save.

**Architecture:** Keep `AppShell -> WorkspaceScreen` as the only page entry and wire the real `components/canvas2d` and `components/canvas3d` implementations into that shell. Keep `floorplanStore` as the single source of truth for the active floor plan, use `projectStore` only for project lifecycle and persistence state, and bootstrap restore/auto-save from a dedicated app-level lifecycle hook.

**Tech Stack:** React 19, TypeScript, Vite 8, Zustand, react-konva, React Three Fiber, @react-three/drei, idb, CSS Modules, Vitest, React Testing Library, jsdom.

---

## Repo Notes

- Current workspace is **not** a git repository. Keep commit steps in the plan, but skip them unless the owner intentionally initializes git first.
- `npm run lint` currently passes.
- `npm run build` currently passes, but in this Codex Windows sandbox it may require non-sandbox execution because Vite can hit `spawn EPERM` during config loading. Treat that as an environment verification concern, not a product bug, unless the same failure reproduces outside the sandbox.
- The codebase already has real 2D and 3D editor code under:
  - `src/components/canvas2d/*`
  - `src/components/canvas3d/*`
- The current product-shell mismatch is:
  - `src/features/workspace/*` renders the intended layout, but mostly placeholders
  - `src/components/layout/*` contains older page composition with real editor wiring
- This plan only covers the approved slice:
  - live split 2D/3D workspace
  - auto-restore and auto-save
  - top-bar save/restore surface
  - 3D furniture drag sync
- This plan explicitly does **not** cover:
  - image import
  - calibration
  - recognition draft

## Planned File Structure

### App Bootstrap And Lifecycle

- Modify: `src/app/AppShell.tsx`
- Create: `src/app/useProjectLifecycle.ts`
- Test: `src/app/AppShell.test.tsx`
- Test: `src/app/useProjectLifecycle.test.tsx`

Responsibilities:

- `AppShell.tsx` stays thin and mounts the project lifecycle hook before rendering the workspace.
- `useProjectLifecycle.ts` owns startup restore, empty-project fallback, floorplan hydration, dirty tracking, and debounced auto-save orchestration.

### Persistence And Project Synchronization

- Create: `src/lib/persistence/projectSession.ts`
- Test: `src/lib/persistence/projectSession.test.ts`
- Modify: `src/store/projectStore.ts`
- Modify: `src/store/projectStore.test.ts`
- Modify: `src/lib/persistence/projectDatabase.ts`

Responsibilities:

- `projectSession.ts` stores only lightweight session metadata such as `lastOpenedProjectId`.
- `projectStore.ts` owns current project, recent projects, save state, dirty state, and merging the active floor plan into the current project before persistence.
- `projectDatabase.ts` remains the IndexedDB project store and should stay focused on project document I/O, not session metadata.

### Workspace Shell Integration

- Modify: `src/features/workspace/WorkspaceScreen.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.module.css`
- Modify: `src/features/workspace/TopBar.tsx`
- Modify: `src/features/workspace/LeftRail.tsx`
- Modify: `src/features/workspace/RightDock.tsx`
- Create: `src/features/workspace/RecentProjectsMenu.tsx`
- Test: `src/features/workspace/WorkspaceScreen.test.tsx`
- Test: `src/features/workspace/RecentProjectsMenu.test.tsx`

Responsibilities:

- `WorkspaceScreen.tsx` becomes the real shell that mounts `Canvas2D` in the center and the right-dock composition.
- `TopBar.tsx` owns save status, explicit save, undo/redo buttons, and recent-project entry points.
- `LeftRail.tsx` and `RightDock.tsx` keep existing shell responsibilities but clean up labels and stop acting as placeholders.
- `RecentProjectsMenu.tsx` keeps the project-switch UI out of the already-busy top bar component.

### 3D Drag And Shared Interaction State

- Modify: `src/store/editorStore.ts`
- Modify: `src/components/canvas2d/FurnitureLayer.tsx`
- Modify: `src/components/canvas3d/Canvas3D.tsx`
- Modify: `src/components/canvas3d/FurnitureMesh.tsx`
- Create: `src/components/canvas3d/use3DFurnitureDrag.ts`
- Test: `src/components/canvas3d/use3DFurnitureDrag.test.ts`

Responsibilities:

- `editorStore.ts` adds a lightweight interaction-source flag so 2D and 3D drags do not fight over the same furniture item.
- `FurnitureLayer.tsx` keeps 2D selection and drag behavior aligned with the new shared interaction model.
- `use3DFurnitureDrag.ts` owns projection math and drag write-back helpers.
- `Canvas3D.tsx` and `FurnitureMesh.tsx` wire pointer selection/dragging to shared store updates.

### Existing Supporting Files That Will Be Extended

- Modify: `src/hooks/useKeyboard.ts`
- Modify: `src/store/historyStore.ts`
- Modify: `src/store/floorplanStore.ts`
- Modify: `src/components/canvas2d/Canvas2D.tsx`
- Modify: `src/components/canvas3d/CameraController.tsx` (only if drag interactions need tighter orbit-control coordination)

Responsibilities:

- `useKeyboard.ts` continues to own keyboard shortcuts, but should align with the same undo/redo and save orchestration used by the top bar.
- `historyStore.ts` remains the snapshot store and may need a small API extension if the top bar needs cleaner undo/redo calls.
- `floorplanStore.ts` should stay the floorplan source of truth and may need small helpers only when unavoidable.

## Task 1: Add Project Session Metadata And Active-Floorplan Save Merging

**Files:**
- Create: `src/lib/persistence/projectSession.ts`
- Test: `src/lib/persistence/projectSession.test.ts`
- Modify: `src/store/projectStore.ts`
- Modify: `src/store/projectStore.test.ts`
- Modify: `src/lib/persistence/projectDatabase.ts`

- [ ] **Step 1: Write the failing session-metadata test**

```ts
import { describe, expect, it } from 'vitest'
import {
  clearLastOpenedProjectId,
  getLastOpenedProjectId,
  setLastOpenedProjectId,
} from './projectSession'

describe('projectSession', () => {
  it('round-trips the last opened project id', () => {
    clearLastOpenedProjectId()
    setLastOpenedProjectId('project-42')
    expect(getLastOpenedProjectId()).toBe('project-42')
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- --run src/lib/persistence/projectSession.test.ts`
Expected: FAIL because `projectSession.ts` does not exist yet.

- [ ] **Step 3: Extend `projectStore.test.ts` with the failing merge-before-save case**

```ts
it('merges the latest active floor plan into the current project before saving', async () => {
  const store = useProjectStore.getState()

  store.loadProject({
    id: 'p1',
    name: 'Demo',
    floorPlans: [{ id: 'fp1', walls: [], joints: [], rooms: [], furniture: [], materials: [], metadata: { name: '1F', createdAt: 1, updatedAt: 1, floorLevel: 0, defaultWallHeight: 2800, defaultWallThickness: 240 }, sourceImage: null, recognitionDraft: null }],
    activeFloorPlanId: 'fp1',
    createdAt: 1,
    updatedAt: 1,
  })

  store.syncActiveFloorPlan({
    id: 'fp1',
    walls: [{ id: 'w1' }],
    joints: [],
    rooms: [],
    furniture: [],
    materials: [],
    metadata: { name: '1F', createdAt: 1, updatedAt: 2, floorLevel: 0, defaultWallHeight: 2800, defaultWallThickness: 240 },
    sourceImage: null,
    recognitionDraft: null,
  } as any)

  await store.saveProject()

  expect(persistence.saveProject).toHaveBeenCalledWith(
    expect.objectContaining({
      floorPlans: [expect.objectContaining({ id: 'fp1', walls: [expect.objectContaining({ id: 'w1' })] })],
    }),
  )
})
```

- [ ] **Step 4: Run the targeted project-store test**

Run: `npm run test -- --run src/store/projectStore.test.ts`
Expected: FAIL because `syncActiveFloorPlan`, dirty/save state handling, or merged save behavior is missing.

- [ ] **Step 5: Implement the minimal persistence/session layer**

Add `projectSession.ts` with an intentionally tiny API:

```ts
const LAST_OPENED_PROJECT_ID_KEY = 'floorplan-editor:last-opened-project-id'

export function getLastOpenedProjectId(): string | null
export function setLastOpenedProjectId(projectId: string): void
export function clearLastOpenedProjectId(): void
```

Keep this file localStorage-only. Do not move session metadata into IndexedDB.

- [ ] **Step 6: Extend `projectStore.ts` with the approved project-sync API**

Add focused state and actions:

```ts
type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

saveState: SaveState
syncActiveFloorPlan: (floorPlan: FloorPlan) => void
setSaveState: (saveState: SaveState) => void
saveProject: () => Promise<void>
```

Rules:

- `syncActiveFloorPlan` merges a floor plan into `currentProject.floorPlans` by `activeFloorPlanId`
- `syncActiveFloorPlan` marks the project dirty
- `saveProject` persists the already-merged `currentProject`
- on successful save, update `recentProjects` and `lastOpenedProjectId`

- [ ] **Step 7: Re-run the targeted tests**

Run: `npm run test -- --run src/lib/persistence/projectSession.test.ts src/store/projectStore.test.ts`
Expected: PASS

- [ ] **Step 8: Run regression verification**

Run: `npm run test -- --run src/lib/persistence/projectDatabase.test.ts src/store/floorplanStore.test.ts`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add src/lib/persistence/projectSession.ts src/lib/persistence/projectSession.test.ts src/store/projectStore.ts src/store/projectStore.test.ts src/lib/persistence/projectDatabase.ts
git commit -m "feat: add project session and merged save state"
```

Skip commit if git is not initialized.

## Task 2: Bootstrap Restore And Debounced Auto-Save In The App Shell

**Files:**
- Modify: `src/app/AppShell.tsx`
- Create: `src/app/useProjectLifecycle.ts`
- Test: `src/app/AppShell.test.tsx`
- Test: `src/app/useProjectLifecycle.test.tsx`
- Modify: `src/store/projectStore.ts`
- Modify: `src/store/floorplanStore.ts`

- [ ] **Step 1: Write the failing lifecycle restore test**

```tsx
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useProjectLifecycle } from './useProjectLifecycle'
import { useProjectStore } from '../store/projectStore'
import { useFloorplanStore } from '../store/floorplanStore'

vi.mock('../lib/persistence/projectSession', () => ({
  getLastOpenedProjectId: () => 'p1',
}))

describe('useProjectLifecycle', () => {
  it('loads the last opened project and hydrates the active floor plan', async () => {
    const project = {
      id: 'p1',
      name: 'Demo',
      floorPlans: [{ id: 'fp1', walls: [], joints: [], rooms: [], furniture: [], materials: [], metadata: { name: '1F', createdAt: 1, updatedAt: 1, floorLevel: 0, defaultWallHeight: 2800, defaultWallThickness: 240 }, sourceImage: null, recognitionDraft: null }],
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 1,
    }

    const loadProjectById = vi.fn().mockResolvedValue(project)

    useProjectStore.setState({ loadProjectById } as Partial<ReturnType<typeof useProjectStore.getState>>)

    renderHook(() => useProjectLifecycle())

    await waitFor(() => {
      expect(loadProjectById).toHaveBeenCalledWith('p1')
    })

    expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({ id: 'fp1' })
  })
})
```

- [ ] **Step 2: Run the lifecycle test to verify it fails**

Run: `npm run test -- --run src/app/useProjectLifecycle.test.tsx`
Expected: FAIL because the lifecycle hook does not exist.

- [ ] **Step 3: Add the failing auto-save debounce test**

```tsx
it('flushes dirty floor plan changes after the debounce window', async () => {
  vi.useFakeTimers()
  const saveProject = vi.fn().mockResolvedValue(undefined)

  useProjectStore.setState({
    currentProject: {
      id: 'p1',
      name: 'Demo',
      floorPlans: [useFloorplanStore.getState().getFloorPlan()],
      activeFloorPlanId: useFloorplanStore.getState().getFloorPlan().id,
      createdAt: 1,
      updatedAt: 1,
    },
    saveProject,
  } as Partial<ReturnType<typeof useProjectStore.getState>>)

  renderHook(() => useProjectLifecycle())

  useFloorplanStore.getState().addFurniture({
    catalogId: 'chair',
    name: 'Chair',
    category: 'chair',
    position: { x: 100, y: 100 },
    rotation: 0,
    width: 450,
    depth: 450,
    height: 900,
    svgIcon: '',
    color: '#999',
    locked: false,
    visible: true,
  })

  await vi.advanceTimersByTimeAsync(800)

  expect(saveProject).toHaveBeenCalled()
})
```

- [ ] **Step 4: Run the targeted lifecycle test file**

Run: `npm run test -- --run src/app/useProjectLifecycle.test.tsx`
Expected: FAIL because dirty tracking and debounced save are not implemented.

- [ ] **Step 5: Implement `useProjectLifecycle.ts`**

Keep the hook focused on orchestration only:

- on mount, read `lastOpenedProjectId`
- try `projectStore.loadProjectById`
- if no project is restored, create a default project
- hydrate the active floor plan into `floorplanStore`
- subscribe to `floorplanStore` changes
- merge the latest floor plan into `projectStore`
- debounce `projectStore.saveProject()`

Use one explicit debounce timer, not a generic abstraction.

- [ ] **Step 6: Keep `AppShell.tsx` thin**

Expected shape:

```tsx
import '../design-system/theme.css'
import { WorkspaceScreen } from '../features/workspace/WorkspaceScreen'
import { useProjectLifecycle } from './useProjectLifecycle'

export function AppShell() {
  useProjectLifecycle()
  return <WorkspaceScreen />
}
```

- [ ] **Step 7: Re-run the targeted lifecycle tests**

Run: `npm run test -- --run src/app/useProjectLifecycle.test.tsx src/app/AppShell.test.tsx`
Expected: PASS

- [ ] **Step 8: Run store regression checks**

Run: `npm run test -- --run src/store/projectStore.test.ts src/store/floorplanStore.test.ts`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add src/app/AppShell.tsx src/app/AppShell.test.tsx src/app/useProjectLifecycle.ts src/app/useProjectLifecycle.test.tsx src/store/projectStore.ts src/store/floorplanStore.ts
git commit -m "feat: bootstrap project restore and autosave"
```

Skip commit if git is not initialized.

## Task 3: Replace Workspace Placeholders With The Live 2D/3D Split Shell

**Files:**
- Modify: `src/features/workspace/WorkspaceScreen.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.module.css`
- Modify: `src/features/workspace/LeftRail.tsx`
- Modify: `src/features/workspace/RightDock.tsx`
- Test: `src/features/workspace/WorkspaceScreen.test.tsx`
- Modify: `src/components/canvas2d/Canvas2D.tsx`
- Modify: `src/components/canvas3d/Canvas3D.tsx`

- [ ] **Step 1: Rewrite the workspace test around mocked live canvases**

```tsx
vi.mock('../../components/canvas2d/Canvas2D', () => ({
  Canvas2D: () => <div data-testid="canvas2d-live">Canvas2D</div>,
}))

vi.mock('../../components/canvas3d/Canvas3D', () => ({
  Canvas3D: () => <div data-testid="canvas3d-live">Canvas3D</div>,
}))

it('renders the live split workspace shell', () => {
  render(<WorkspaceScreen />)
  expect(screen.getByTestId('canvas2d-live')).toBeInTheDocument()
  expect(screen.getByTestId('canvas3d-live')).toBeInTheDocument()
  expect(screen.getByLabelText('workspace-left-rail')).toBeInTheDocument()
})
```

- [ ] **Step 2: Run the workspace test to verify it fails**

Run: `npm run test -- --run src/features/workspace/WorkspaceScreen.test.tsx`
Expected: FAIL because the workspace still renders placeholder labels instead of live canvases.

- [ ] **Step 3: Mount the real editor surfaces**

Required composition:

- `WorkspaceScreen` center region renders `<Canvas2D />`
- `RightDock` upper region renders `<Canvas3D />`
- `RightDock` lower region keeps the property/project surface

Do **not** route through `components/layout/EditorLayout.tsx`.

- [ ] **Step 4: Clean up directly touched UI copy**

Fix garbled labels in:

- `LeftRail.tsx`
- `RightDock.tsx`
- any button labels touched in `WorkspaceScreen.tsx`

Prefer clear Chinese copy. Do not spend time normalizing untouched legacy files in this task.

- [ ] **Step 5: Adjust the split layout CSS**

Update `WorkspaceScreen.module.css` so the right dock is wide enough for a real 3D preview and the center canvas can shrink safely.

Concrete targets:

- desktop: three-column layout with a materially wider right dock than the current placeholder width
- tablet: left rail and right dock remain usable without crushing the center canvas
- mobile: stack panels vertically without hiding the canvas entirely

- [ ] **Step 6: Re-run the targeted workspace test**

Run: `npm run test -- --run src/features/workspace/WorkspaceScreen.test.tsx src/app/AppShell.test.tsx`
Expected: PASS

- [ ] **Step 7: Run a manual shell check**

Run: `npm run dev`
Expected: the editor shows live 2D in the center and a live 3D preview in the right dock, not placeholder cards.

- [ ] **Step 8: Commit**

```bash
git add src/features/workspace/WorkspaceScreen.tsx src/features/workspace/WorkspaceScreen.module.css src/features/workspace/LeftRail.tsx src/features/workspace/RightDock.tsx src/features/workspace/WorkspaceScreen.test.tsx src/components/canvas2d/Canvas2D.tsx src/components/canvas3d/Canvas3D.tsx
git commit -m "feat: mount live 2d and 3d workspace shell"
```

Skip commit if git is not initialized.

## Task 4: Add Save Status, Manual Save, Undo/Redo, And Recent Project Switching

**Files:**
- Modify: `src/features/workspace/TopBar.tsx`
- Create: `src/features/workspace/RecentProjectsMenu.tsx`
- Test: `src/features/workspace/RecentProjectsMenu.test.tsx`
- Modify: `src/hooks/useKeyboard.ts`
- Modify: `src/store/historyStore.ts`
- Modify: `src/store/projectStore.ts`

- [ ] **Step 1: Write the failing recent-project menu test**

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RecentProjectsMenu } from './RecentProjectsMenu'

describe('RecentProjectsMenu', () => {
  it('lists recent projects and opens one when clicked', async () => {
    const onOpen = vi.fn()
    render(
      <RecentProjectsMenu
        projects={[{ id: 'p1', name: 'Demo', updatedAt: 1 }]}
        onOpen={onOpen}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: /recent projects/i }))
    await userEvent.click(screen.getByRole('button', { name: /demo/i }))

    expect(onOpen).toHaveBeenCalledWith('p1')
  })
})
```

- [ ] **Step 2: Run the recent-project test to verify it fails**

Run: `npm run test -- --run src/features/workspace/RecentProjectsMenu.test.tsx`
Expected: FAIL because the component does not exist.

- [ ] **Step 3: Extend `TopBar.tsx` to reflect the approved controls**

Top-bar behavior for this slice:

- keep undo and redo buttons
- wire them to the same history flow already used by keyboard shortcuts
- show save-state text
- keep explicit `Save`
- add recent-projects trigger
- remove or hide the old `2D / 3D` page toggle
- remove the recognition-first emphasis from this slice

- [ ] **Step 4: Implement `RecentProjectsMenu.tsx`**

Keep it minimal:

- trigger button
- popover/panel anchored in the top bar
- render `recentProjects`
- call `projectStore.saveProject()` before switching if current state is dirty
- then call `projectStore.loadProjectById(projectId)` and hydrate the matching floor plan

- [ ] **Step 5: Align keyboard and button history behavior**

If needed, extend `historyStore.ts` with tiny helpers so top-bar clicks and keyboard shortcuts use the same undo/redo sequence cleanly. Keep the API focused; do not redesign the whole history system.

- [ ] **Step 6: Re-run the targeted UI tests**

Run: `npm run test -- --run src/features/workspace/RecentProjectsMenu.test.tsx src/features/workspace/WorkspaceScreen.test.tsx`
Expected: PASS

- [ ] **Step 7: Manual verification**

Run: `npm run dev`
Expected:

- top bar shows `Unsaved changes`, `Saving...`, `Saved`, or `Save failed`
- `Save` forces an immediate flush
- recent projects can be opened from the top bar
- undo and redo buttons operate on the active floor plan

- [ ] **Step 8: Commit**

```bash
git add src/features/workspace/TopBar.tsx src/features/workspace/RecentProjectsMenu.tsx src/features/workspace/RecentProjectsMenu.test.tsx src/hooks/useKeyboard.ts src/store/historyStore.ts src/store/projectStore.ts
git commit -m "feat: add workspace save and restore controls"
```

Skip commit if git is not initialized.

## Task 5: Implement 3D Furniture Drag Projection And Shared Selection Sync

**Files:**
- Create: `src/components/canvas3d/use3DFurnitureDrag.ts`
- Test: `src/components/canvas3d/use3DFurnitureDrag.test.ts`
- Modify: `src/store/editorStore.ts`
- Modify: `src/components/canvas3d/Canvas3D.tsx`
- Modify: `src/components/canvas3d/FurnitureMesh.tsx`
- Modify: `src/components/canvas2d/FurnitureLayer.tsx`
- Modify: `src/store/historyStore.ts`

- [ ] **Step 1: Write the failing projection test**

```ts
import { describe, expect, it } from 'vitest'
import { projectDragToFloor } from './use3DFurnitureDrag'

describe('projectDragToFloor', () => {
  it('maps metres in 3d space back into floorplan millimetres', () => {
    expect(projectDragToFloor({ x: 1.2, y: 0, z: -0.8 })).toEqual({
      x: 1200,
      y: 800,
    })
  })
})
```

- [ ] **Step 2: Run the 3D drag test to verify it fails**

Run: `npm run test -- --run src/components/canvas3d/use3DFurnitureDrag.test.ts`
Expected: FAIL because the helper does not exist yet.

- [ ] **Step 3: Add the interaction-source state to `editorStore.ts`**

Add a tiny state machine:

```ts
type InteractionSource = 'none' | 'canvas2d' | 'canvas3d'

interactionSource: InteractionSource
setInteractionSource: (source: InteractionSource) => void
```

Do not remove `viewMode` in this slice. Legacy components still reference it.

- [ ] **Step 4: Implement `use3DFurnitureDrag.ts`**

Minimum API:

```ts
export function projectDragToFloor(position: { x: number; y: number; z: number }): { x: number; y: number }
export function use3DFurnitureDrag(): {
  beginDrag: (id: string) => void
  updateDrag: (id: string, world: { x: number; y: number; z: number }) => void
  endDrag: () => void
}
```

Rules:

- convert `x` metres to `x` millimetres
- convert `-z` metres to `y` millimetres
- preserve existing furniture height
- push one history snapshot on drag start or drag end, not every frame

- [ ] **Step 5: Wire selection and drag into the 3D mesh layer**

Required behavior:

- clicking a furniture mesh sets `selectedIds` to that furniture id
- dragging a furniture mesh updates `floorplanStore.updateFurniture`
- selected furniture is visually distinct
- while 3D drag is active, 2D furniture drag handlers should not start competing updates

- [ ] **Step 6: Align 2D furniture drag with the shared guard**

Update `FurnitureLayer.tsx` so it:

- respects `interactionSource`
- updates selection consistently
- records history only on committed drag end

- [ ] **Step 7: Re-run the targeted tests**

Run: `npm run test -- --run src/components/canvas3d/use3DFurnitureDrag.test.ts src/store/floorplanStore.test.ts`
Expected: PASS

- [ ] **Step 8: Manual sync verification**

Run: `npm run dev`
Expected:

- selecting furniture in 2D highlights the matching 3D object
- selecting furniture in 3D highlights the matching 2D object
- dragging furniture in 3D updates 2D and the property panel immediately

- [ ] **Step 9: Commit**

```bash
git add src/components/canvas3d/use3DFurnitureDrag.ts src/components/canvas3d/use3DFurnitureDrag.test.ts src/store/editorStore.ts src/components/canvas3d/Canvas3D.tsx src/components/canvas3d/FurnitureMesh.tsx src/components/canvas2d/FurnitureLayer.tsx src/store/historyStore.ts
git commit -m "feat: add synchronized 3d furniture dragging"
```

Skip commit if git is not initialized.

## Task 6: Final Acceptance Coverage And Full Verification

**Files:**
- Create: `src/features/workspace/WorkspacePersistence.test.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.test.tsx`
- Modify: `src/app/AppShell.test.tsx`

- [ ] **Step 1: Write the failing persistence acceptance test**

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppShell } from '../../app/AppShell'

describe('workspace persistence acceptance', () => {
  it('shows the live workspace with a manual save action after bootstrapping a project', () => {
    render(<AppShell />)
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-2d-canvas')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-3d-panel')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run the focused acceptance test**

Run: `npm run test -- --run src/features/workspace/WorkspacePersistence.test.tsx`
Expected: FAIL until the final workspace surface and lifecycle wiring are stable.

- [ ] **Step 3: Fix any remaining acceptance gaps**

Typical last-mile issues to resolve here:

- save-state text not rendering consistently
- recent-project menu inaccessible in tests
- workspace labels missing after live-canvas integration
- bootstrap fallback not creating an empty project cleanly

- [ ] **Step 4: Re-run the focused acceptance suite**

Run: `npm run test -- --run src/app/useProjectLifecycle.test.tsx src/features/workspace/RecentProjectsMenu.test.tsx src/features/workspace/WorkspaceScreen.test.tsx src/features/workspace/WorkspacePersistence.test.tsx src/components/canvas3d/use3DFurnitureDrag.test.ts`
Expected: PASS

- [ ] **Step 5: Run full automated verification**

Run: `npm run test:run`
Expected: PASS

Run: `npm run lint`
Expected: PASS

Run: `npm run build`
Expected: PASS

Note: in this Codex Windows environment, `npm run build` may need non-sandbox execution to avoid `spawn EPERM`.

- [ ] **Step 6: Run manual acceptance**

Verify the approved user flow:

1. launch app and restore the last project automatically
2. move or place furniture in 2D and confirm live 3D sync
3. drag the same furniture in 3D and confirm 2D/property sync
4. wait for auto-save to complete
5. refresh the page and confirm the same project restores
6. click `Save` and confirm explicit flush still works

- [ ] **Step 7: Commit**

```bash
git add src/features/workspace/WorkspacePersistence.test.tsx src/features/workspace/WorkspaceScreen.test.tsx src/app/AppShell.test.tsx
git commit -m "test: cover workspace sync and persistence acceptance"
```

Skip commit if git is not initialized.

## Final Verification Checklist

- [ ] `npm run test:run`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Verify auto-restore of the last project
- [ ] Verify 2D to 3D furniture sync
- [ ] Verify 3D to 2D furniture sync
- [ ] Verify explicit save and debounced auto-save
- [ ] Verify refreshed page resumes the last project

## Execution Notes

- Keep `WorkspaceScreen` as the active composition root. Do not reintroduce `components/layout/EditorLayout.tsx` as the app entry.
- Do not delete legacy layout files in this slice unless they directly block the work. Demote them by removing usage, not by forcing a cleanup refactor.
- Keep `floorplanStore` authoritative for the active floor plan.
- Keep `projectStore` authoritative for project lifecycle and persistence status only.
- Keep 3D editing limited to furniture drag.
- Keep the new code path focused on this approved slice and defer import/recognition work.
