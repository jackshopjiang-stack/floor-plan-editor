# Floorplan Editor Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Phase 1 of the web floorplan editor: image import and calibration, optional backend recognition draft, 2D structural editing, synchronized 3D preview, 2D/3D furniture movement, and local project persistence.

**Architecture:** Keep the existing React + TypeScript + Zustand + CSS-modules foundation instead of introducing Tailwind. Split the current template app into feature modules. Treat the 2D canvas as the structural editor, derive 3D from shared plan state, and keep recognition output as a separate draft layer until the user explicitly applies it.

**Tech Stack:** React 19, TypeScript, Vite 8, Zustand, react-konva, React Three Fiber, @react-three/drei, idb, CSS Modules, Vitest, React Testing Library, jsdom.

---

## Repo Notes

- Current workspace is **not** a git repository. Commit steps below should be executed only after the project lives inside a git repo or after `git init` is done intentionally by the owner.
- Current workspace also has a **pre-existing failing baseline** for `npm run lint` and `npm run build`. Those failures must be cleared before Task 1 can be considered fully verified.
- Current repo already contains:
  - geometry, collision, room, wall, and 3D conversion utilities under `src/engine`
  - editor, floorplan, history, project, and scene stores under `src/store`
  - a design-token layer under `src/design-system`
- Current repo does **not** contain:
  - application UI beyond the Vite starter
  - test tooling in `package.json`
  - feature folders for workspace, import, 2D canvas, 3D viewport, or persistence adapters

## Planned File Structure

### App Shell And Tooling

- Modify: `package.json`
- Modify: `eslint.config.js`
- Modify: `tsconfig.app.json`
- Modify: `src/main.tsx`
- Modify: `src/App.tsx`
- Modify: `src/index.css`
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/app/AppShell.tsx`
- Create: `src/app/AppShell.module.css`
- Test: `src/app/AppShell.test.tsx`

### Domain And Persistence

- Modify: `src/types/project.ts`
- Create: `src/types/import.ts`
- Modify: `src/store/projectStore.ts`
- Modify: `src/store/editorStore.ts`
- Create: `src/lib/persistence/projectDatabase.ts`
- Test: `src/lib/persistence/projectDatabase.test.ts`

### Workspace UI

- Create: `src/features/workspace/WorkspaceScreen.tsx`
- Create: `src/features/workspace/WorkspaceScreen.module.css`
- Create: `src/features/workspace/TopBar.tsx`
- Create: `src/features/workspace/LeftRail.tsx`
- Create: `src/features/workspace/RightDock.tsx`
- Test: `src/features/workspace/WorkspaceScreen.test.tsx`

### Import And 2D Canvas

- Create: `src/features/import/ImageImportDialog.tsx`
- Create: `src/features/import/RecognitionPanel.tsx`
- Create: `src/lib/api/recognitionClient.ts`
- Test: `src/lib/api/recognitionClient.test.ts`
- Create: `src/store/recognitionStore.ts`
- Create: `src/features/canvas2d/EditorCanvas2D.tsx`
- Create: `src/features/canvas2d/EditorCanvas2D.module.css`
- Create: `src/features/canvas2d/calibration.ts`
- Test: `src/features/canvas2d/calibration.test.ts`
- Create: `src/features/canvas2d/layers/GridLayer.tsx`
- Create: `src/features/canvas2d/layers/BackgroundImageLayer.tsx`
- Create: `src/features/canvas2d/layers/RecognitionDraftLayer.tsx`
- Create: `src/features/canvas2d/layers/WallsLayer.tsx`
- Create: `src/features/canvas2d/layers/OpeningsLayer.tsx`
- Create: `src/features/canvas2d/layers/RoomsLayer.tsx`
- Create: `src/features/canvas2d/layers/FurnitureLayer.tsx`
- Create: `src/features/canvas2d/layers/MeasurementLayer.tsx`
- Create: `src/features/canvas2d/layers/SelectionLayer.tsx`
- Create: `src/features/canvas2d/tools/useWallTool.ts`
- Create: `src/features/canvas2d/tools/useOpeningTool.ts`
- Create: `src/features/canvas2d/tools/useFurnitureDrag.ts`

### Catalog, Properties, And 3D

- Create: `src/features/catalog/furnitureCatalog.ts`
- Create: `src/features/catalog/FurnitureCatalog.tsx`
- Create: `src/features/catalog/FurnitureCatalog.module.css`
- Test: `src/features/catalog/FurnitureCatalog.test.tsx`
- Create: `src/features/properties/PropertyPanel.tsx`
- Create: `src/features/properties/PropertyPanel.module.css`
- Test: `src/features/properties/PropertyPanel.test.tsx`
- Create: `src/features/viewport3d/Viewport3D.tsx`
- Create: `src/features/viewport3d/Viewport3D.module.css`
- Create: `src/features/viewport3d/SceneContent.tsx`
- Create: `src/features/viewport3d/use3DFurnitureDrag.ts`
- Test: `src/features/viewport3d/use3DFurnitureDrag.test.ts`

### Existing Core Files That Will Be Extended

- Modify: `src/store/floorplanStore.ts`
- Modify: `src/store/historyStore.ts`
- Modify: `src/store/sceneStore.ts`
- Modify: `src/engine/converter/sceneBuilder.ts`
- Modify: `src/engine/collision/aabb.ts`
- Modify: `src/engine/geometry/snap.ts`
- Modify: `src/engine/wall/roomDetector.ts`

## Task 0: Restore A Clean Repo Baseline

**Files:**
- Modify: `src/design-system/components/Tooltip.tsx`
- Modify: `src/engine/collision/spatialHash.ts`
- Modify: `src/engine/converter/floorBuilder.ts`
- Modify: `src/engine/converter/wallExtruder.ts`
- Modify: `src/engine/geometry/snap.ts`
- Modify: `src/engine/geometry/triangulate.ts`
- Modify: `src/engine/wall/openingPlacer.ts`
- Modify: `src/engine/wall/roomDetector.ts`
- Modify: `src/engine/wall/wallThickness.ts`
- Modify: `src/hooks/useKeyboard.ts`
- Modify: `src/store/floorplanStore.ts`
- Modify: `src/types/furniture.ts`
- Modify: `src/types/project.ts`
- Modify: `src/types/room.ts`
- Modify: `src/types/wall.ts`

- [ ] **Step 1: Capture the current failing baseline**

Run: `npm run lint`

Run: `npm run build`

Expected: both commands FAIL on the current pre-existing issues listed in the execution log.

- [ ] **Step 2: Fix the mechanical baseline issues**

Clean up the existing repo-wide blockers without changing behavior:

- remove unused imports and unused locals
- convert type imports to `import type` where `verbatimModuleSyntax` requires it
- fix the `Tooltip` effect pattern so it no longer triggers `react-hooks/set-state-in-effect`
- fix `useKeyboard` so it does not read a ref during render

Do not add new features in this task. The goal is a clean baseline, not product progress.

- [ ] **Step 3: Re-run the verification commands**

Run: `npm run lint`

Run: `npm run build`

Expected: both commands PASS

- [ ] **Step 4: Commit**

```bash
git add src/design-system/components/Tooltip.tsx src/engine/collision/spatialHash.ts src/engine/converter/floorBuilder.ts src/engine/converter/wallExtruder.ts src/engine/geometry/snap.ts src/engine/geometry/triangulate.ts src/engine/wall/openingPlacer.ts src/engine/wall/roomDetector.ts src/engine/wall/wallThickness.ts src/hooks/useKeyboard.ts src/store/floorplanStore.ts src/types/furniture.ts src/types/project.ts src/types/room.ts src/types/wall.ts
git commit -m "chore: restore clean lint and build baseline"
```

Skip commit if git is not initialized.

## Task 1: Establish Tooling And Replace The Starter App

**Files:**
- Modify: `package.json`
- Modify: `eslint.config.js`
- Modify: `tsconfig.app.json`
- Modify: `src/main.tsx`
- Modify: `src/App.tsx`
- Modify: `src/index.css`
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/app/AppShell.tsx`
- Create: `src/app/AppShell.module.css`
- Test: `src/app/AppShell.test.tsx`

- [ ] **Step 1: Write the failing App shell smoke test**

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppShell } from './AppShell'

describe('AppShell', () => {
  it('renders the main workspace regions', () => {
    render(<AppShell />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-left-rail')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-2d-canvas')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-3d-panel')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Add the test runner and scripts**

Run: `npm install -D vitest @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom`

Then update `package.json` scripts to include:

```json
{
  "test": "vitest",
  "test:run": "vitest run"
}
```

Add `vitest.config.ts` and `src/test/setup.ts` so jsdom and `@testing-library/jest-dom` are loaded automatically.

- [ ] **Step 3: Replace the Vite starter with an App shell**

Implement a minimal `AppShell` that imports `src/design-system/theme.css`, removes the starter hero, and renders placeholder regions for top bar, left rail, 2D canvas, and 3D dock.

- [ ] **Step 4: Run the targeted test**

Run: `npm run test -- --run src/app/AppShell.test.tsx`

Expected: PASS

- [ ] **Step 5: Run baseline verification**

Run: `npm run lint`

Run: `npm run build`

Expected: both commands PASS

- [ ] **Step 6: Commit**

If git is initialized:

```bash
git add package.json package-lock.json eslint.config.js tsconfig.app.json vitest.config.ts src/main.tsx src/App.tsx src/index.css src/test/setup.ts src/app/AppShell.tsx src/app/AppShell.module.css src/app/AppShell.test.tsx
git commit -m "feat: replace starter app with editor shell"
```

If git is not initialized, record a manual checkpoint and continue.

## Task 2: Add Phase 1 Domain Types And IndexedDB Persistence

**Files:**
- Modify: `src/types/project.ts`
- Create: `src/types/import.ts`
- Modify: `src/store/projectStore.ts`
- Modify: `src/store/editorStore.ts`
- Create: `src/lib/persistence/projectDatabase.ts`
- Test: `src/lib/persistence/projectDatabase.test.ts`

- [ ] **Step 1: Write the failing persistence round-trip test**

```ts
import { describe, expect, it } from 'vitest'
import { saveProject, loadProject } from './projectDatabase'

describe('projectDatabase', () => {
  it('round-trips source image and recognition draft data', async () => {
    const project = {
      id: 'p1',
      name: 'Demo',
      floorPlans: [{
        id: 'fp1',
        walls: [],
        joints: [],
        rooms: [],
        furniture: [],
        materials: [],
        metadata: { name: '1F', createdAt: 1, updatedAt: 1, floorLevel: 0, defaultWallHeight: 2800, defaultWallThickness: 240 },
        sourceImage: { id: 'img1', url: 'blob:test', width: 1200, height: 800, scaleMmPerPixel: 12.5, rotationDeg: 0 },
        recognitionDraft: { walls: [], rooms: [], issues: [] }
      }],
      activeFloorPlanId: 'fp1',
      createdAt: 1,
      updatedAt: 1
    }

    await saveProject(project)
    await expect(loadProject('p1')).resolves.toMatchObject(project)
  })
})
```

- [ ] **Step 2: Extend the project types**

Add `SourceImageAsset`, `RecognitionDraft`, `RecognitionDraftWall`, `RecognitionDraftRoom`, and `RecognitionIssue` in `src/types/import.ts`.

Update `src/types/project.ts` so each `FloorPlan` contains:

```ts
sourceImage: SourceImageAsset | null
recognitionDraft: RecognitionDraft | null
```

Also fix the garbled default project name string while you are in that file.

- [ ] **Step 3: Implement IndexedDB persistence**

Create `src/lib/persistence/projectDatabase.ts` using `idb` and move `src/store/projectStore.ts` off `localStorage`.

The database layer should expose exact functions:

```ts
export async function saveProject(project: Project): Promise<void>
export async function loadProject(projectId: string): Promise<Project | null>
export async function listRecentProjects(): Promise<RecentProjectInfo[]>
export async function deleteProject(projectId: string): Promise<void>
```

- [ ] **Step 4: Wire the project store to the persistence layer**

Make `src/store/projectStore.ts` delegate save/load behavior to the new database module. Keep the store API stable where possible so later UI work can build on it.

- [ ] **Step 5: Run the targeted test**

Run: `npm run test -- --run src/lib/persistence/projectDatabase.test.ts`

Expected: PASS

- [ ] **Step 6: Run baseline verification**

Run: `npm run lint`

Run: `npm run build`

Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/types/project.ts src/types/import.ts src/store/projectStore.ts src/store/editorStore.ts src/lib/persistence/projectDatabase.ts src/lib/persistence/projectDatabase.test.ts
git commit -m "feat: add phase one project persistence model"
```

Skip commit if git is not initialized.

## Task 3: Build The Workspace Chrome And Shared Layout

**Files:**
- Create: `src/features/workspace/WorkspaceScreen.tsx`
- Create: `src/features/workspace/WorkspaceScreen.module.css`
- Create: `src/features/workspace/TopBar.tsx`
- Create: `src/features/workspace/LeftRail.tsx`
- Create: `src/features/workspace/RightDock.tsx`
- Modify: `src/app/AppShell.tsx`
- Test: `src/features/workspace/WorkspaceScreen.test.tsx`

- [ ] **Step 1: Write the failing workspace layout test**

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WorkspaceScreen } from './WorkspaceScreen'

describe('WorkspaceScreen', () => {
  it('renders the three-column editor layout', () => {
    render(<WorkspaceScreen />)
    expect(screen.getByText('Auto Recognize')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-left-rail')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-2d-canvas')).toBeInTheDocument()
    expect(screen.getByLabelText('workspace-3d-panel')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Implement the shell components**

Create a `WorkspaceScreen` that composes:

- `TopBar`
- `LeftRail`
- central canvas container
- `RightDock`

Do not embed Konva or Three.js yet. Render stable placeholders with the correct regions and labels so future tasks can fill them in without layout churn.

- [ ] **Step 3: Apply the design-system look**

Use the existing token CSS and CSS Modules for layout, glassy floating surfaces, and neutral layered panels. Do **not** introduce Tailwind in this repo.

- [ ] **Step 4: Run the targeted test**

Run: `npm run test -- --run src/features/workspace/WorkspaceScreen.test.tsx`

Expected: PASS

- [ ] **Step 5: Verify the app manually**

Run: `npm run dev`

Expected: the browser shows a three-column editor shell instead of the Vite starter.

- [ ] **Step 6: Commit**

```bash
git add src/app/AppShell.tsx src/features/workspace/WorkspaceScreen.tsx src/features/workspace/WorkspaceScreen.module.css src/features/workspace/TopBar.tsx src/features/workspace/LeftRail.tsx src/features/workspace/RightDock.tsx src/features/workspace/WorkspaceScreen.test.tsx
git commit -m "feat: add workspace chrome"
```

Skip commit if git is not initialized.

## Task 4: Add Image Import, Calibration, And 2D Canvas Foundation

**Files:**
- Create: `src/features/import/ImageImportDialog.tsx`
- Create: `src/features/canvas2d/calibration.ts`
- Test: `src/features/canvas2d/calibration.test.ts`
- Create: `src/features/canvas2d/EditorCanvas2D.tsx`
- Create: `src/features/canvas2d/EditorCanvas2D.module.css`
- Create: `src/features/canvas2d/layers/GridLayer.tsx`
- Create: `src/features/canvas2d/layers/BackgroundImageLayer.tsx`
- Create: `src/features/canvas2d/layers/SelectionLayer.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.tsx`
- Modify: `src/store/editorStore.ts`

- [ ] **Step 1: Write the failing calibration utility test**

```ts
import { describe, expect, it } from 'vitest'
import { createCalibration } from './calibration'

describe('createCalibration', () => {
  it('converts image pixels into millimeters', () => {
    const calibration = createCalibration({
      pixelDistance: 250,
      realDistanceMm: 3000,
    })

    expect(calibration.mmPerPixel).toBeCloseTo(12)
    expect(calibration.toMillimeters(100)).toBeCloseTo(1200)
  })
})
```

- [ ] **Step 2: Implement calibration math and image import flow**

Create the calibration helper and an image import dialog that:

- accepts JPG and PNG
- reads image dimensions
- stores the imported source image in project state
- lets the user enter one known real-world distance to derive `mmPerPixel`

- [ ] **Step 3: Build the initial Konva stage**

`EditorCanvas2D.tsx` should render:

- a grid layer
- a background image layer
- a selection layer

The stage should read viewport and grid settings from `editorStore`.

- [ ] **Step 4: Run the targeted test**

Run: `npm run test -- --run src/features/canvas2d/calibration.test.ts`

Expected: PASS

- [ ] **Step 5: Run a manual check**

Run: `npm run dev`

Expected: importing a floorplan image places it in the canvas and stores a calibration value after the user confirms the scale.

- [ ] **Step 6: Commit**

```bash
git add src/features/import/ImageImportDialog.tsx src/features/canvas2d/calibration.ts src/features/canvas2d/calibration.test.ts src/features/canvas2d/EditorCanvas2D.tsx src/features/canvas2d/EditorCanvas2D.module.css src/features/canvas2d/layers/GridLayer.tsx src/features/canvas2d/layers/BackgroundImageLayer.tsx src/features/canvas2d/layers/SelectionLayer.tsx src/features/workspace/WorkspaceScreen.tsx src/store/editorStore.ts
git commit -m "feat: add calibrated 2d canvas foundation"
```

Skip commit if git is not initialized.

## Task 5: Add Recognition Draft Fetching And Correction Mode

**Files:**
- Create: `src/lib/api/recognitionClient.ts`
- Test: `src/lib/api/recognitionClient.test.ts`
- Create: `src/store/recognitionStore.ts`
- Create: `src/features/import/RecognitionPanel.tsx`
- Create: `src/features/canvas2d/layers/RecognitionDraftLayer.tsx`
- Modify: `src/features/workspace/TopBar.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.tsx`

- [ ] **Step 1: Write the failing recognition client test**

```ts
import { describe, expect, it, vi } from 'vitest'
import { requestRecognitionDraft } from './recognitionClient'

describe('requestRecognitionDraft', () => {
  it('maps backend JSON into draft objects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ walls: [], rooms: [], anchors: { imageWidth: 1200, imageHeight: 800 }, issues: [] }),
    }))

    await expect(requestRecognitionDraft(new Blob(['x']))).resolves.toMatchObject({
      walls: [],
      rooms: [],
      issues: [],
    })
  })
})
```

- [ ] **Step 2: Implement the client and draft store**

The client should POST the source image to a configurable endpoint and return typed draft data.

The draft store should support:

- loading a draft
- clearing a draft
- marking issues as resolved
- applying the confirmed draft into `floorplanStore`

- [ ] **Step 3: Build recognition correction UI**

`RecognitionPanel.tsx` should show request status, retry action, and apply/discard actions.

`RecognitionDraftLayer.tsx` should render provisional walls and rooms with distinct styling for low-confidence segments.

- [ ] **Step 4: Run the targeted test**

Run: `npm run test -- --run src/lib/api/recognitionClient.test.ts`

Expected: PASS

- [ ] **Step 5: Run a manual flow check**

Run: `npm run dev`

Expected: clicking `Auto Recognize` creates a visible draft state and a correction flow, even if the endpoint is temporarily mocked.

- [ ] **Step 6: Commit**

```bash
git add src/lib/api/recognitionClient.ts src/lib/api/recognitionClient.test.ts src/store/recognitionStore.ts src/features/import/RecognitionPanel.tsx src/features/canvas2d/layers/RecognitionDraftLayer.tsx src/features/workspace/TopBar.tsx src/features/workspace/WorkspaceScreen.tsx
git commit -m "feat: add recognition draft workflow"
```

Skip commit if git is not initialized.

## Task 6: Implement Structural Editing In 2D

**Files:**
- Create: `src/features/canvas2d/layers/WallsLayer.tsx`
- Create: `src/features/canvas2d/layers/OpeningsLayer.tsx`
- Create: `src/features/canvas2d/layers/RoomsLayer.tsx`
- Create: `src/features/canvas2d/tools/useWallTool.ts`
- Create: `src/features/canvas2d/tools/useOpeningTool.ts`
- Create: `src/features/properties/PropertyPanel.tsx`
- Create: `src/features/properties/PropertyPanel.module.css`
- Test: `src/features/properties/PropertyPanel.test.tsx`
- Modify: `src/store/floorplanStore.ts`
- Modify: `src/store/historyStore.ts`
- Modify: `src/engine/wall/roomDetector.ts`
- Modify: `src/features/workspace/RightDock.tsx`

- [ ] **Step 1: Write the failing structural edit test**

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PropertyPanel } from './PropertyPanel'

describe('PropertyPanel', () => {
  it('shows editable wall dimensions for a selected wall', () => {
    render(<PropertyPanel />)
    expect(screen.getByLabelText('wall-thickness-input')).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Implement 2D wall and opening tools**

Wire Konva pointer interactions into existing stores and geometry helpers so users can:

- draw walls
- place door/window openings on walls
- select and edit wall/opening properties
- recompute rooms when wall loops change

Push snapshots into `historyStore` only on meaningful commit points, not on every pointer move.

- [ ] **Step 3: Render structural layers**

Render confirmed walls, openings, and rooms inside the 2D stage using separate layers. Keep recognition draft visuals separate from confirmed geometry.

- [ ] **Step 4: Run targeted tests**

Run: `npm run test -- --run src/features/properties/PropertyPanel.test.tsx`

Expected: PASS

- [ ] **Step 5: Run manual validation**

Run: `npm run dev`

Expected: a user can draw walls, add at least one door or window, select a structural element, and edit its properties from the right dock.

- [ ] **Step 6: Commit**

```bash
git add src/features/canvas2d/layers/WallsLayer.tsx src/features/canvas2d/layers/OpeningsLayer.tsx src/features/canvas2d/layers/RoomsLayer.tsx src/features/canvas2d/tools/useWallTool.ts src/features/canvas2d/tools/useOpeningTool.ts src/features/properties/PropertyPanel.tsx src/features/properties/PropertyPanel.module.css src/features/properties/PropertyPanel.test.tsx src/store/floorplanStore.ts src/store/historyStore.ts src/engine/wall/roomDetector.ts src/features/workspace/RightDock.tsx
git commit -m "feat: add structural editing in 2d"
```

Skip commit if git is not initialized.

## Task 7: Add Furniture Catalog, 2D Placement, Collision, And Measurements

**Files:**
- Create: `src/features/catalog/furnitureCatalog.ts`
- Create: `src/features/catalog/FurnitureCatalog.tsx`
- Create: `src/features/catalog/FurnitureCatalog.module.css`
- Test: `src/features/catalog/FurnitureCatalog.test.tsx`
- Create: `src/features/canvas2d/layers/FurnitureLayer.tsx`
- Create: `src/features/canvas2d/layers/MeasurementLayer.tsx`
- Create: `src/features/canvas2d/tools/useFurnitureDrag.ts`
- Modify: `src/store/floorplanStore.ts`
- Modify: `src/engine/collision/aabb.ts`

- [ ] **Step 1: Write the failing catalog interaction test**

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FurnitureCatalog } from './FurnitureCatalog'

describe('FurnitureCatalog', () => {
  it('lists placeable items by category', async () => {
    render(<FurnitureCatalog />)
    expect(screen.getByText('Sofa')).toBeInTheDocument()
    await userEvent.click(screen.getByText('Sofa'))
  })
})
```

- [ ] **Step 2: Add a seeded furniture catalog**

Create a small catalog with enough items to validate the workflow:

- sofa
- dining table
- chair
- bed
- cabinet

Each item should define 2D icon data, footprint dimensions, and optional 3D model metadata.

- [ ] **Step 3: Implement 2D furniture placement and drag**

Users must be able to place and left-drag furniture in 2D. During drag:

- snap to grid if enabled
- show collision warnings from AABB checks
- show measurement overlays against nearby obstacles when selected

- [ ] **Step 4: Run the targeted test**

Run: `npm run test -- --run src/features/catalog/FurnitureCatalog.test.tsx`

Expected: PASS

- [ ] **Step 5: Run a manual interaction check**

Run: `npm run dev`

Expected: a user can place a sofa, drag it with the left mouse button, and see collision/measurement feedback.

- [ ] **Step 6: Commit**

```bash
git add src/features/catalog/furnitureCatalog.ts src/features/catalog/FurnitureCatalog.tsx src/features/catalog/FurnitureCatalog.module.css src/features/catalog/FurnitureCatalog.test.tsx src/features/canvas2d/layers/FurnitureLayer.tsx src/features/canvas2d/layers/MeasurementLayer.tsx src/features/canvas2d/tools/useFurnitureDrag.ts src/store/floorplanStore.ts src/engine/collision/aabb.ts
git commit -m "feat: add 2d furniture editing"
```

Skip commit if git is not initialized.

## Task 8: Add The Live 3D Viewport And 3D Furniture Drag Sync

**Files:**
- Create: `src/features/viewport3d/Viewport3D.tsx`
- Create: `src/features/viewport3d/Viewport3D.module.css`
- Create: `src/features/viewport3d/SceneContent.tsx`
- Create: `src/features/viewport3d/use3DFurnitureDrag.ts`
- Test: `src/features/viewport3d/use3DFurnitureDrag.test.ts`
- Modify: `src/engine/converter/sceneBuilder.ts`
- Modify: `src/store/sceneStore.ts`
- Modify: `src/features/workspace/RightDock.tsx`

- [ ] **Step 1: Write the failing 3D drag projection test**

```ts
import { describe, expect, it } from 'vitest'
import { projectDragToFloor } from './use3DFurnitureDrag'

describe('projectDragToFloor', () => {
  it('maps a 3d drag result back into floorplan millimeters', () => {
    const next = projectDragToFloor({ x: 1.2, y: 0, z: -0.8 })
    expect(next).toEqual({ x: 1200, y: 800 })
  })
})
```

- [ ] **Step 2: Implement the viewport shell**

Render a basic React Three Fiber scene using the confirmed `floorPlan` state:

- walls
- floors
- ceilings
- furniture blocks or models

Use existing scene conversion utilities and scene settings from `sceneStore`.

- [ ] **Step 3: Implement furniture drag write-back**

In Phase 1, only furniture is editable in 3D. Implement a drag helper that:

- picks a furniture object
- projects pointer motion onto the floor plane
- converts metre coordinates back into millimeters
- writes the updated position into `floorplanStore`

- [ ] **Step 4: Run the targeted test**

Run: `npm run test -- --run src/features/viewport3d/use3DFurnitureDrag.test.ts`

Expected: PASS

- [ ] **Step 5: Run a manual sync check**

Run: `npm run dev`

Expected: dragging a furniture item in 3D moves the same item in the 2D canvas after the shared store updates.

- [ ] **Step 6: Commit**

```bash
git add src/features/viewport3d/Viewport3D.tsx src/features/viewport3d/Viewport3D.module.css src/features/viewport3d/SceneContent.tsx src/features/viewport3d/use3DFurnitureDrag.ts src/features/viewport3d/use3DFurnitureDrag.test.ts src/engine/converter/sceneBuilder.ts src/store/sceneStore.ts src/features/workspace/RightDock.tsx
git commit -m "feat: add synchronized 3d furniture editing"
```

Skip commit if git is not initialized.

## Task 9: Finish Undo/Redo, Save/Load, And Acceptance Verification

**Files:**
- Modify: `src/store/historyStore.ts`
- Modify: `src/store/projectStore.ts`
- Modify: `src/features/workspace/TopBar.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.tsx`
- Create: `src/features/project/RecentProjects.tsx`
- Create: `src/features/project/RecentProjects.test.tsx`
- Create: `src/features/workspace/EditorAcceptance.test.tsx`

- [ ] **Step 1: Write the failing acceptance smoke test**

```tsx
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { WorkspaceScreen } from './WorkspaceScreen'

describe('WorkspaceScreen acceptance smoke', () => {
  it('shows save and undo controls in the final workspace', () => {
    render(<WorkspaceScreen />)
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /undo/i })).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Wire undo/redo and project save actions end-to-end**

Make sure the top bar can:

- undo and redo committed floorplan changes
- save the current project to IndexedDB
- show recent projects
- reopen a saved project into the workspace

- [ ] **Step 3: Add recent-project UI and final acceptance coverage**

`RecentProjects.tsx` should provide a minimal reopen flow. `EditorAcceptance.test.tsx` should cover the final happy-path surface area, even if some deep canvas interactions still need manual validation.

- [ ] **Step 4: Run the focused verification set**

Run: `npm run test -- --run src/features/project/RecentProjects.test.tsx src/features/workspace/EditorAcceptance.test.tsx`

Expected: PASS

- [ ] **Step 5: Run full project verification**

Run: `npm run test:run`

Run: `npm run lint`

Run: `npm run build`

Expected: all commands PASS

- [ ] **Step 6: Run manual acceptance**

Verify all three acceptance paths from the design spec:

1. image upload -> recognition draft -> correction -> apply -> continue editing
2. image upload -> manual tracing -> openings -> furniture -> 3D sync
3. save -> refresh -> restore -> continue editing

- [ ] **Step 7: Commit**

```bash
git add src/store/historyStore.ts src/store/projectStore.ts src/features/workspace/TopBar.tsx src/features/workspace/WorkspaceScreen.tsx src/features/project/RecentProjects.tsx src/features/project/RecentProjects.test.tsx src/features/workspace/EditorAcceptance.test.tsx
git commit -m "feat: complete phase one editor workflow"
```

Skip commit if git is not initialized.

## Final Verification Checklist

- [ ] `npm run test:run`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Manually verify the three Phase 1 acceptance paths
- [ ] Confirm no Vite starter UI remains anywhere in `src/App.tsx`
- [ ] Confirm `.superpowers/` remains ignored in `.gitignore`

## Execution Notes

- Prefer CSS Modules and `src/design-system/theme.css` over introducing a new
  styling system.
- Keep 3D editing limited to furniture in Phase 1.
- Keep recognition output provisional until explicit apply.
- Keep 2D/3D in sync by writing everything back through shared state, never by
  mutating 3D scene objects as authoritative data.
- Use local persistence first; defer remote sync and collaboration.
