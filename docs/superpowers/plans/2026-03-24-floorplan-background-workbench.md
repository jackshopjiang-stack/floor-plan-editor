# Floorplan Editor Background Workbench Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the current one-shot image import into a persistent single-background workbench with in-canvas calibration, controlled background editing mode, and full save/restore behavior.

**Architecture:** Keep `FloorPlan.sourceImage` as the only persisted background object for this slice, extend it with editable state, and keep in-progress background-edit UI state in `editorStore`. Build the feature in layers: pure calibration and geometry helpers first, then workspace controls, then canvas interactions, and finally acceptance coverage over persistence and restore.

**Tech Stack:** React 19, TypeScript, Zustand, react-konva, Vitest, React Testing Library, jsdom, IndexedDB persistence through the existing project lifecycle flow.

---

## Repo Notes

- The workspace is currently **not** a git repository. Keep commit steps in the plan, but skip them unless the owner initializes git first.
- Existing source-image support already lives in:
  - `src/types/import.ts`
  - `src/store/floorplanStore.ts`
  - `src/components/canvas2d/ImageLayer.tsx`
  - `src/features/import/ImageImportDialog.tsx`
- Existing save/restore flow is already working and should be reused, not replaced:
  - `src/app/useProjectLifecycle.ts`
  - `src/store/projectStore.ts`
- This plan covers only the approved scope:
  - one persisted background image per floor plan
  - explicit background-edit mode
  - move, opacity, rotation, visibility, lock, and re-calibration
  - 2D-only background rendering
- This plan explicitly does **not** cover:
  - multiple background images
  - cropping, mirroring, perspective correction, filters
  - 3D background rendering
  - recognition workflow changes

## Planned File Structure

### Background Data And Editor Mode

- Modify: `src/types/import.ts`
- Modify: `src/store/floorplanStore.ts`
- Test: `src/store/floorplanStore.test.ts`
- Modify: `src/store/editorStore.ts`
- Create: `src/store/editorStore.test.ts`

Responsibilities:

- `import.ts` defines the expanded persisted background model.
- `floorplanStore.ts` owns durable background mutations such as set, update, and clear.
- `editorStore.ts` owns explicit background-edit mode and in-progress calibration state.

### Calibration And Geometry Helpers

- Modify: `src/features/canvas2d/calibration.ts`
- Test: `src/features/canvas2d/calibration.test.ts`
- Create: `src/components/canvas2d/backgroundGeometry.ts`
- Test: `src/components/canvas2d/backgroundGeometry.test.ts`

Responsibilities:

- `calibration.ts` stays focused on conversion-factor creation from image-space inputs.
- `backgroundGeometry.ts` owns pure transform math for background image size, position, rotation, and point conversion so canvas code stays thin and testable.

### Import Flow And Workspace Controls

- Modify: `src/features/import/ImageImportDialog.tsx`
- Create: `src/features/import/ImageImportDialog.test.tsx`
- Modify: `src/features/workspace/TopBar.tsx`
- Test: `src/features/workspace/TopBar.test.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.tsx`
- Create: `src/features/workspace/BackgroundPanel.tsx`
- Create: `src/features/workspace/BackgroundPanel.test.tsx`
- Modify: `src/features/workspace/RightDock.tsx`

Responsibilities:

- `ImageImportDialog.tsx` becomes file-pick and preview only.
- `TopBar.tsx` exposes the approved import/edit background entry point.
- `WorkspaceScreen.tsx` coordinates the import -> background-edit handoff.
- `BackgroundPanel.tsx` hosts ongoing background controls in the right dock.

### Canvas Rendering And Editing

- Create: `src/components/canvas2d/BackgroundEditLayer.tsx`
- Create: `src/components/canvas2d/BackgroundEditLayer.test.tsx`
- Create: `src/components/canvas2d/ImageLayer.test.tsx`
- Modify: `src/components/canvas2d/ImageLayer.tsx`
- Modify: `src/components/canvas2d/Canvas2D.tsx`
- Modify: `src/components/canvas2d/Canvas2D.module.css`
- Modify: `src/hooks/useKeyboard.ts`

Responsibilities:

- `ImageLayer.tsx` renders the transformed persisted background.
- `BackgroundEditLayer.tsx` owns hit area, calibration points, guide line, and background drag interactions while edit mode is active.
- `Canvas2D.tsx` arbitrates between normal plan-edit mode and background-edit mode.
- `useKeyboard.ts` keeps `Esc` behavior coherent with the background-edit state machine.

### Acceptance And Regression Coverage

- Modify: `src/features/workspace/WorkspaceScreen.test.tsx`
- Modify: `src/features/workspace/WorkspacePersistence.test.tsx`
- Modify: `src/app/AppShell.test.tsx`

Responsibilities:

- Keep shell tests stable while verifying the new background-edit entry points.
- Extend persistence acceptance to include background save and restore.

## Task 1: Expand The Persisted Background Model And Add Editor Mode State

**Files:**
- Modify: `src/types/import.ts`
- Modify: `src/store/floorplanStore.ts`
- Test: `src/store/floorplanStore.test.ts`
- Modify: `src/store/editorStore.ts`
- Create: `src/store/editorStore.test.ts`

- [ ] **Step 1: Extend `floorplanStore.test.ts` with the failing editable-background round-trip case**

```ts
it('round-trips editable background image properties through getFloorPlan', () => {
  const store = useFloorplanStore.getState()

  store.setSourceImage({
    id: 'img-1',
    url: 'blob:test',
    width: 1200,
    height: 800,
    scaleMmPerPixel: 12,
    rotationDeg: 15,
    originMm: { x: 500, y: 250 },
    opacity: 0.45,
    visible: true,
    locked: false,
    calibrationPixels: [{ x: 10, y: 20 }, { x: 210, y: 20 }],
    calibrationDistanceMm: 3000,
  })

  expect(store.getFloorPlan().sourceImage).toMatchObject({
    originMm: { x: 500, y: 250 },
    opacity: 0.45,
    locked: false,
    calibrationDistanceMm: 3000,
  })
})
```

- [ ] **Step 2: Add the failing update-and-clear store test**

```ts
it('updates and clears the persisted background image', () => {
  const store = useFloorplanStore.getState()

  store.setSourceImage({
    id: 'img-1',
    url: 'blob:test',
    width: 1200,
    height: 800,
    scaleMmPerPixel: 12,
    rotationDeg: 0,
    originMm: { x: 0, y: 0 },
    opacity: 0.5,
    visible: true,
    locked: false,
    calibrationPixels: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
    calibrationDistanceMm: 1200,
  })

  store.updateSourceImage({ rotationDeg: 30, locked: true })
  expect(store.getFloorPlan().sourceImage).toMatchObject({
    rotationDeg: 30,
    locked: true,
  })

  store.clearSourceImage()
  expect(store.getFloorPlan().sourceImage).toBeNull()
})
```

- [ ] **Step 3: Run the floorplan store tests to verify they fail**

Run: `npm run test -- --run src/store/floorplanStore.test.ts`
Expected: FAIL because `SourceImageAsset` and `floorplanStore` do not yet support the new background fields and update helpers.

- [ ] **Step 4: Create the failing editor-mode test**

```ts
import { beforeEach, describe, expect, it } from 'vitest'
import { useEditorStore } from './editorStore'

describe('editorStore background mode', () => {
  beforeEach(() => {
    useEditorStore.setState({
      backgroundMode: 'idle',
      calibrationDraft: [],
    } as Partial<ReturnType<typeof useEditorStore.getState>>)
  })

  it('tracks explicit background editing and calibration points', () => {
    const store = useEditorStore.getState()

    store.enterBackgroundMode()
    store.setCalibrationPoint(0, { x: 10, y: 20 })
    store.setCalibrationPoint(1, { x: 110, y: 20 })

    expect(useEditorStore.getState().backgroundMode).toBe('editing')
    expect(useEditorStore.getState().calibrationDraft).toEqual([
      { x: 10, y: 20 },
      { x: 110, y: 20 },
    ])

    store.exitBackgroundMode()
    expect(useEditorStore.getState().calibrationDraft).toEqual([])
  })
})
```

- [ ] **Step 5: Run the editor store test to verify it fails**

Run: `npm run test -- --run src/store/editorStore.test.ts`
Expected: FAIL because `editorStore.ts` does not yet expose background mode and calibration draft APIs.

- [ ] **Step 6: Implement the minimal data-model changes**

Update `src/types/import.ts` so `SourceImageAsset` includes:

```ts
originMm: Vec2
opacity: number
visible: boolean
locked: boolean
calibrationPixels: [Vec2, Vec2]
calibrationDistanceMm: number
```

Keep this type single-image and floor-plan-local.

- [ ] **Step 7: Implement focused background helpers in `floorplanStore.ts`**

Add:

```ts
updateSourceImage: (updates: Partial<SourceImageAsset>) => void
clearSourceImage: () => void
```

Rules:

- `setSourceImage`, `updateSourceImage`, and `clearSourceImage` update `metadata.updatedAt`
- `updateSourceImage` is a no-op when no image exists
- `getFloorPlan()` and `loadFloorPlan()` continue round-tripping the full background object

- [ ] **Step 8: Implement explicit background mode state in `editorStore.ts`**

Add focused state instead of overloading `activeTool`:

```ts
backgroundMode: 'idle' | 'editing' | 'calibrating'
calibrationDraft: Vec2[]
enterBackgroundMode: () => void
exitBackgroundMode: () => void
startBackgroundCalibration: () => void
setCalibrationPoint: (index: 0 | 1, point: Vec2) => void
clearCalibrationDraft: () => void
```

Rules:

- leaving background mode clears in-progress calibration points
- background mode does not mutate `activeTool`

- [ ] **Step 9: Re-run the targeted store tests**

Run: `npm run test -- --run src/store/floorplanStore.test.ts src/store/editorStore.test.ts`
Expected: PASS

- [ ] **Step 10: Run regression checks for project persistence seams**

Run: `npm run test -- --run src/store/projectStore.test.ts src/app/useProjectLifecycle.test.tsx`
Expected: PASS

- [ ] **Step 11: Commit**

```bash
git add src/types/import.ts src/store/floorplanStore.ts src/store/floorplanStore.test.ts src/store/editorStore.ts src/store/editorStore.test.ts
git commit -m "feat: add editable background state model"
```

Skip commit if git is not initialized.

## Task 2: Add Pure Calibration And Background Geometry Helpers

**Files:**
- Modify: `src/features/canvas2d/calibration.ts`
- Test: `src/features/canvas2d/calibration.test.ts`
- Create: `src/components/canvas2d/backgroundGeometry.ts`
- Test: `src/components/canvas2d/backgroundGeometry.test.ts`

- [ ] **Step 1: Add the failing two-point calibration test**

```ts
it('creates a calibration from two image-space points', () => {
  const calibration = createCalibrationFromPoints({
    start: { x: 10, y: 20 },
    end: { x: 210, y: 20 },
    realDistanceMm: 3000,
  })

  expect(calibration.pixelDistance).toBeCloseTo(200)
  expect(calibration.mmPerPixel).toBeCloseTo(15)
})
```

- [ ] **Step 2: Run the calibration tests to verify they fail**

Run: `npm run test -- --run src/features/canvas2d/calibration.test.ts`
Expected: FAIL because `createCalibrationFromPoints` does not exist.

- [ ] **Step 3: Create the failing geometry round-trip test**

```ts
import { describe, expect, it } from 'vitest'
import { imagePixelToWorldPoint, worldPointToImagePixel } from './backgroundGeometry'

describe('backgroundGeometry', () => {
  it('round-trips between image pixels and world millimetres', () => {
    const image = {
      originMm: { x: 500, y: 250 },
      scaleMmPerPixel: 10,
      rotationDeg: 0,
    }

    const world = imagePixelToWorldPoint({ x: 20, y: 30 }, image)
    expect(world).toEqual({ x: 700, y: 550 })
    expect(worldPointToImagePixel(world, image)).toEqual({ x: 20, y: 30 })
  })
})
```

- [ ] **Step 4: Extend the geometry test with a rotated case**

```ts
it('projects rotated world points back into image space', () => {
  const image = {
    originMm: { x: 0, y: 0 },
    scaleMmPerPixel: 10,
    rotationDeg: 90,
  }

  expect(worldPointToImagePixel({ x: -200, y: 100 }, image)).toMatchObject({
    x: 10,
    y: 20,
  })
})
```

- [ ] **Step 5: Run the geometry test to verify it fails**

Run: `npm run test -- --run src/components/canvas2d/backgroundGeometry.test.ts`
Expected: FAIL because `backgroundGeometry.ts` does not exist.

- [ ] **Step 6: Implement minimal helper APIs**

Add to `src/features/canvas2d/calibration.ts`:

```ts
export function createCalibrationFromPoints(input: {
  start: Vec2
  end: Vec2
  realDistanceMm: number
}): Calibration & { pixelDistance: number }
```

Add to `src/components/canvas2d/backgroundGeometry.ts`:

```ts
export function getBackgroundWorldSize(image: Pick<SourceImageAsset, 'width' | 'height' | 'scaleMmPerPixel'>): { widthMm: number; heightMm: number }
export function imagePixelToWorldPoint(pixel: Vec2, image: Pick<SourceImageAsset, 'originMm' | 'scaleMmPerPixel' | 'rotationDeg'>): Vec2
export function worldPointToImagePixel(world: Vec2, image: Pick<SourceImageAsset, 'originMm' | 'scaleMmPerPixel' | 'rotationDeg'>): Vec2
```

Keep the math pure and free of React or Konva dependencies.

- [ ] **Step 7: Re-run the targeted helper tests**

Run: `npm run test -- --run src/features/canvas2d/calibration.test.ts src/components/canvas2d/backgroundGeometry.test.ts`
Expected: PASS

- [ ] **Step 8: Commit**

```bash
git add src/features/canvas2d/calibration.ts src/features/canvas2d/calibration.test.ts src/components/canvas2d/backgroundGeometry.ts src/components/canvas2d/backgroundGeometry.test.ts
git commit -m "feat: add background calibration geometry helpers"
```

Skip commit if git is not initialized.

## Task 3: Rework The Import Flow And Background Entry Points

**Files:**
- Modify: `src/features/import/ImageImportDialog.tsx`
- Create: `src/features/import/ImageImportDialog.test.tsx`
- Modify: `src/features/workspace/TopBar.tsx`
- Test: `src/features/workspace/TopBar.test.tsx`
- Modify: `src/features/workspace/WorkspaceScreen.tsx`

- [ ] **Step 1: Write the failing import-dialog metadata test**

```tsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ImageImportDialog } from './ImageImportDialog'

describe('ImageImportDialog', () => {
  beforeEach(() => {
    global.URL.createObjectURL = vi.fn(() => 'blob:test')
    class MockImage {
      naturalWidth = 1200
      naturalHeight = 800
      onload: null | (() => void) = null
      set src(_value: string) {
        this.onload?.()
      }
    }
    vi.stubGlobal('Image', MockImage)
  })

  it('returns image metadata without manual calibration fields', async () => {
    const onImport = vi.fn()
    render(<ImageImportDialog open onClose={() => {}} onImport={onImport} />)

    const file = new File(['x'], 'plan.png', { type: 'image/png' })
    await userEvent.upload(screen.getByLabelText(/image file/i), file)
    await userEvent.click(screen.getByRole('button', { name: /import background/i }))

    await waitFor(() => {
      expect(onImport).toHaveBeenCalledWith({
        imageUrl: 'blob:test',
        width: 1200,
        height: 800,
      })
    })
  })
})
```

- [ ] **Step 2: Run the import dialog test to verify it fails**

Run: `npm run test -- --run src/features/import/ImageImportDialog.test.tsx`
Expected: FAIL because the dialog still requires manual calibration input and returns `mmPerPixel`.

- [ ] **Step 3: Rewrite the top-bar test around background actions**

```tsx
it('shows the background import action when no source image exists', () => {
  useFloorplanStore.setState({ sourceImage: null })
  render(<TopBar />)
  expect(screen.getByRole('button', { name: /import background/i })).toBeInTheDocument()
})

it('shows the background edit action when a source image exists', () => {
  useFloorplanStore.setState({
    sourceImage: {
      id: 'img-1',
      url: 'blob:test',
      width: 1000,
      height: 800,
      scaleMmPerPixel: 10,
      rotationDeg: 0,
      originMm: { x: 0, y: 0 },
      opacity: 0.5,
      visible: true,
      locked: false,
      calibrationPixels: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
      calibrationDistanceMm: 1000,
    },
  })

  render(<TopBar />)
  expect(screen.getByRole('button', { name: /edit background/i })).toBeInTheDocument()
})
```

- [ ] **Step 4: Run the top-bar test to verify it fails**

Run: `npm run test -- --run src/features/workspace/TopBar.test.tsx`
Expected: FAIL because `TopBar.tsx` still renders `Import Image`.

- [ ] **Step 5: Implement the minimal import-flow changes**

Update `ImageImportDialog.tsx` so it:

- keeps file validation and preview
- removes manual pixel-distance and real-distance form fields
- returns only:

```ts
{
  imageUrl: string
  width: number
  height: number
}
```

- [ ] **Step 6: Update top-bar and workspace coordination**

Required behavior:

- `TopBar.tsx` shows `Import Background` when no image exists
- `TopBar.tsx` shows `Edit Background` when a background exists
- `WorkspaceScreen.tsx` handles the import callback by:
  - creating a default persisted background object with sane defaults
  - storing it in `floorplanStore`
  - entering background-edit mode
  - starting calibration immediately

Recommended initial defaults:

```ts
originMm: { x: 0, y: 0 }
rotationDeg: 0
opacity: 0.5
visible: true
locked: false
```

- [ ] **Step 7: Re-run the targeted import and top-bar tests**

Run: `npm run test -- --run src/features/import/ImageImportDialog.test.tsx src/features/workspace/TopBar.test.tsx`
Expected: PASS

- [ ] **Step 8: Run a workspace regression check**

Run: `npm run test -- --run src/features/workspace/WorkspaceScreen.test.tsx src/features/workspace/EditorAcceptance.test.tsx`
Expected: PASS

- [ ] **Step 9: Commit**

```bash
git add src/features/import/ImageImportDialog.tsx src/features/import/ImageImportDialog.test.tsx src/features/workspace/TopBar.tsx src/features/workspace/TopBar.test.tsx src/features/workspace/WorkspaceScreen.tsx
git commit -m "feat: rework background import entry flow"
```

Skip commit if git is not initialized.

## Task 4: Add The Persistent Right-Dock Background Panel

**Files:**
- Create: `src/features/workspace/BackgroundPanel.tsx`
- Create: `src/features/workspace/BackgroundPanel.test.tsx`
- Modify: `src/features/workspace/RightDock.tsx`

- [ ] **Step 1: Write the failing background-panel control test**

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { useFloorplanStore } from '../../store/floorplanStore'
import { BackgroundPanel } from './BackgroundPanel'

describe('BackgroundPanel', () => {
  it('updates opacity, rotation, and lock state for the persisted background', async () => {
    useFloorplanStore.setState({
      sourceImage: {
        id: 'img-1',
        url: 'blob:test',
        width: 1000,
        height: 800,
        scaleMmPerPixel: 10,
        rotationDeg: 0,
        originMm: { x: 0, y: 0 },
        opacity: 0.5,
        visible: true,
        locked: false,
        calibrationPixels: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
        calibrationDistanceMm: 1000,
      },
    })

    render(<BackgroundPanel />)

    await userEvent.clear(screen.getByLabelText(/background opacity/i))
    await userEvent.type(screen.getByLabelText(/background opacity/i), '0.7')
    await userEvent.clear(screen.getByLabelText(/background rotation/i))
    await userEvent.type(screen.getByLabelText(/background rotation/i), '15')
    await userEvent.click(screen.getByLabelText(/lock background/i))

    expect(useFloorplanStore.getState().sourceImage).toMatchObject({
      opacity: 0.7,
      rotationDeg: 15,
      locked: true,
    })
  })
})
```

- [ ] **Step 2: Run the background panel test to verify it fails**

Run: `npm run test -- --run src/features/workspace/BackgroundPanel.test.tsx`
Expected: FAIL because `BackgroundPanel.tsx` does not exist.

- [ ] **Step 3: Implement `BackgroundPanel.tsx`**

Minimum behavior:

- render nothing or an empty state when no background exists
- show:
  - edit-mode entry/exit action
  - visible toggle
  - locked toggle
  - opacity input or range
  - rotation input
  - `Recalibrate`
  - `Remove Background`

State ownership:

- durable changes write through `floorplanStore.updateSourceImage`
- mode transitions write through `editorStore`

- [ ] **Step 4: Wire the panel into `RightDock.tsx`**

Rules:

- keep current wall / room / furniture property panels intact
- add the background panel in a predictable dedicated section
- do not make background state depend on `viewMode === '3d'`

- [ ] **Step 5: Re-run the targeted background panel test**

Run: `npm run test -- --run src/features/workspace/BackgroundPanel.test.tsx`
Expected: PASS

- [ ] **Step 6: Run right-dock regression checks**

Run: `npm run test -- --run src/features/properties/PropertyPanel.test.tsx src/features/workspace/WorkspaceScreen.test.tsx`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/features/workspace/BackgroundPanel.tsx src/features/workspace/BackgroundPanel.test.tsx src/features/workspace/RightDock.tsx
git commit -m "feat: add persistent background control panel"
```

Skip commit if git is not initialized.

## Task 5: Implement Canvas Background Editing, Rendering, And Keyboard Boundaries

**Files:**
- Create: `src/components/canvas2d/BackgroundEditLayer.tsx`
- Create: `src/components/canvas2d/BackgroundEditLayer.test.tsx`
- Create: `src/components/canvas2d/ImageLayer.test.tsx`
- Modify: `src/components/canvas2d/ImageLayer.tsx`
- Modify: `src/components/canvas2d/Canvas2D.tsx`
- Modify: `src/components/canvas2d/Canvas2D.module.css`
- Modify: `src/hooks/useKeyboard.ts`

- [ ] **Step 1: Write the failing transformed-image render test**

```tsx
import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const imageProps = vi.hoisted(() => ({ last: null as null | Record<string, unknown> }))

vi.mock('react-konva', () => ({
  Image: (props: Record<string, unknown>) => {
    imageProps.last = props
    return null
  },
}))

import { useFloorplanStore } from '../../store/floorplanStore'
import { ImageLayer } from './ImageLayer'

describe('ImageLayer', () => {
  it('renders the persisted background transform and opacity', () => {
    useFloorplanStore.setState({
      sourceImage: {
        id: 'img-1',
        url: 'blob:test',
        width: 100,
        height: 50,
        scaleMmPerPixel: 10,
        rotationDeg: 30,
        originMm: { x: 400, y: 200 },
        opacity: 0.4,
        visible: true,
        locked: false,
        calibrationPixels: [{ x: 0, y: 0 }, { x: 10, y: 0 }],
        calibrationDistanceMm: 100,
      },
    })

    render(<ImageLayer />)

    expect(imageProps.last).toMatchObject({
      x: 400,
      y: 200,
      width: 1000,
      height: 500,
      rotation: 30,
      opacity: 0.4,
    })
  })
})
```

- [ ] **Step 2: Run the image-layer test to verify it fails**

Run: `npm run test -- --run src/components/canvas2d/ImageLayer.test.tsx`
Expected: FAIL because `ImageLayer.tsx` does not yet apply origin, rotation, or visibility.

- [ ] **Step 3: Add the failing background-edit mode routing test**

```tsx
import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useEditorStore } from '../../store/editorStore'

vi.mock('./BackgroundEditLayer', () => ({
  BackgroundEditLayer: () => createElement('div', { 'data-testid': 'background-edit-layer' }),
}))

import { Canvas2D } from './Canvas2D'

describe('Canvas2D background mode', () => {
  it('renders the background edit layer while background mode is active', () => {
    useEditorStore.setState({
      backgroundMode: 'editing',
    } as Partial<ReturnType<typeof useEditorStore.getState>>)

    render(<Canvas2D />)
    expect(screen.getByTestId('background-edit-layer')).toBeInTheDocument()
  })
})
```

- [ ] **Step 4: Run the canvas mode test to verify it fails**

Run: `npm run test -- --run src/components/canvas2d/BackgroundEditLayer.test.tsx`
Expected: FAIL until `Canvas2D.tsx` and the new background layer are wired.

- [ ] **Step 5: Implement `ImageLayer.tsx` for persisted transforms**

Required behavior:

- return `null` when no background exists or `visible === false`
- render at `originMm.x` / `originMm.y`
- size from `width * scaleMmPerPixel` and `height * scaleMmPerPixel`
- apply `rotationDeg`
- apply persisted `opacity`

- [ ] **Step 6: Implement `BackgroundEditLayer.tsx`**

Minimum API:

- read current `sourceImage`
- read `backgroundMode` and `calibrationDraft`
- when mode is `editing` and the background is unlocked:
  - allow dragging the whole image
  - update `originMm`
  - push one history snapshot on drag start or drag end, not every frame
- when mode is `calibrating`:
  - capture two clicked points in image-space pixels
  - render point markers and a guide line
  - do not update the persisted calibration until the real distance is confirmed

Keep complex coordinate math in `backgroundGeometry.ts`, not inline in the component.

- [ ] **Step 7: Update `Canvas2D.tsx` to arbitrate interaction modes**

Rules:

- when `backgroundMode !== 'idle'`, suspend normal empty-space selection and wall/opening placement
- still render plan geometry for tracing context
- mount `BackgroundEditLayer` above the background image but below selection overlays where practical

- [ ] **Step 8: Update keyboard handling**

In `useKeyboard.ts`:

- if `backgroundMode === 'calibrating'`, `Escape` cancels only the in-progress calibration draft
- if `backgroundMode === 'editing'`, `Escape` exits background mode
- only after those checks should existing escape behavior run

- [ ] **Step 9: Re-run the targeted canvas tests**

Run: `npm run test -- --run src/components/canvas2d/ImageLayer.test.tsx src/components/canvas2d/BackgroundEditLayer.test.tsx`
Expected: PASS

- [ ] **Step 10: Run canvas regressions**

Run: `npm run test -- --run src/features/canvas2d/calibration.test.ts src/store/floorplanStore.test.ts src/features/workspace/EditorAcceptance.test.tsx`
Expected: PASS

- [ ] **Step 11: Commit**

```bash
git add src/components/canvas2d/BackgroundEditLayer.tsx src/components/canvas2d/BackgroundEditLayer.test.tsx src/components/canvas2d/ImageLayer.test.tsx src/components/canvas2d/ImageLayer.tsx src/components/canvas2d/Canvas2D.tsx src/components/canvas2d/Canvas2D.module.css src/hooks/useKeyboard.ts
git commit -m "feat: add canvas background editing mode"
```

Skip commit if git is not initialized.

## Task 6: Cover Persistence, Restore, And Full Verification

**Files:**
- Modify: `src/features/workspace/WorkspaceScreen.test.tsx`
- Modify: `src/features/workspace/WorkspacePersistence.test.tsx`
- Modify: `src/app/AppShell.test.tsx`

- [ ] **Step 1: Extend workspace persistence acceptance with a saved background restore case**

```tsx
it('restores the persisted background image state after bootstrapping', async () => {
  database.loadProject.mockResolvedValue({
    id: 'p1',
    name: 'Demo',
    activeFloorPlanId: 'fp1',
    createdAt: 1,
    updatedAt: 2,
    floorPlans: [{
      id: 'fp1',
      walls: [],
      joints: [],
      rooms: [],
      furniture: [],
      materials: [],
      metadata: {
        name: '1F',
        createdAt: 1,
        updatedAt: 2,
        floorLevel: 0,
        defaultWallHeight: 2800,
        defaultWallThickness: 240,
      },
      sourceImage: {
        id: 'img-1',
        url: 'blob:test',
        width: 1000,
        height: 800,
        scaleMmPerPixel: 10,
        rotationDeg: 15,
        originMm: { x: 200, y: 100 },
        opacity: 0.5,
        visible: true,
        locked: true,
        calibrationPixels: [{ x: 0, y: 0 }, { x: 100, y: 0 }],
        calibrationDistanceMm: 1000,
      },
      recognitionDraft: null,
    }],
  })
  session.getLastOpenedProjectId.mockReturnValue('p1')

  render(createElement(AppShell))

  await waitFor(() => {
    expect(useFloorplanStore.getState().sourceImage).toMatchObject({
      rotationDeg: 15,
      originMm: { x: 200, y: 100 },
      locked: true,
    })
  })
})
```

- [ ] **Step 2: Run the persistence acceptance file to verify the new case fails**

Run: `npm run test -- --run src/features/workspace/WorkspacePersistence.test.tsx`
Expected: FAIL until the new background fields consistently round-trip through restore and workspace bootstrapping.

- [ ] **Step 3: Fix any final restore or UI-label issues**

Typical last-mile gaps to resolve here:

- import/edit background action labels not stable in tests
- background fields missing from persisted restore state
- `ImageLayer` not hiding when `visible === false`
- `BackgroundPanel` not appearing after restore

- [ ] **Step 4: Re-run the focused acceptance suite**

Run: `npm run test -- --run src/features/import/ImageImportDialog.test.tsx src/features/workspace/BackgroundPanel.test.tsx src/features/workspace/TopBar.test.tsx src/features/workspace/WorkspaceScreen.test.tsx src/features/workspace/WorkspacePersistence.test.tsx src/store/floorplanStore.test.ts src/store/editorStore.test.ts src/features/canvas2d/calibration.test.ts src/components/canvas2d/backgroundGeometry.test.ts src/components/canvas2d/ImageLayer.test.tsx src/components/canvas2d/BackgroundEditLayer.test.tsx`
Expected: PASS

- [ ] **Step 5: Run full automated verification**

Run: `npm run test:run`
Expected: PASS

Run: `npm run lint`
Expected: PASS

Run: `npm run build`
Expected: PASS

- [ ] **Step 6: Run manual acceptance**

Verify this user flow:

1. open the editor
2. import a background image
3. pick two calibration points and confirm the real-world distance
4. drag the background in edit mode and confirm plan-edit interactions are suspended
5. rotate it from the right panel
6. lock it and confirm the canvas no longer drags it
7. refresh the page and confirm the same background restores

- [ ] **Step 7: Commit**

```bash
git add src/features/workspace/WorkspaceScreen.test.tsx src/features/workspace/WorkspacePersistence.test.tsx src/app/AppShell.test.tsx
git commit -m "test: cover background workbench persistence"
```

Skip commit if git is not initialized.

## Final Verification Checklist

- [ ] `npm run test:run`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Verify import creates one persisted background per floor plan
- [ ] Verify calibration is performed from two canvas points
- [ ] Verify background edit mode isolates background interactions
- [ ] Verify move, rotation, opacity, visible, and lock all persist
- [ ] Verify refresh restores the same background image state

## Execution Notes

- Keep `FloorPlan.sourceImage` as a single object for this slice. Do not broaden the model into `imageLayers[]`.
- Do not render the background in `Canvas3D`.
- Prefer small pure helpers for geometry over embedding transform math in React components.
- Keep history checkpoints at committed user actions only, not every drag frame or slider tick.
- When the import dialog closes after a successful file pick, the next user-facing step should be background edit mode, not a second modal form.
