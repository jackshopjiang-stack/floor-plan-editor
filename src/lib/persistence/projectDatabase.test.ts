/* @vitest-environment jsdom */

import { beforeEach, describe, expect, it } from 'vitest'
import type { Project } from '../../types/project'
import { loadProject, saveProject } from './projectDatabase'

const projectFixture: Project = {
  id: 'p1',
  name: 'Demo',
  floorPlans: [
    {
      id: 'fp1',
      walls: [],
      joints: [],
      rooms: [],
      furniture: [],
      materials: [],
      metadata: {
        name: '1F',
        createdAt: 1,
        updatedAt: 1,
        floorLevel: 0,
        defaultWallHeight: 2800,
        defaultWallThickness: 240,
      },
      sourceImage: {
        id: 'img1',
        url: 'blob:test',
        width: 1200,
        height: 800,
        scaleMmPerPixel: 12.5,
        rotationDeg: 0,
        originMm: { x: 0, y: 0 },
        opacity: 0.5,
        visible: true,
        locked: false,
        calibrationPixels: [
          { x: 100, y: 100 },
          { x: 300, y: 100 },
        ],
        calibrationDistanceMm: 2500,
      },
      recognitionDraft: {
        walls: [],
        rooms: [],
        issues: [],
      },
    },
  ],
  activeFloorPlanId: 'fp1',
  createdAt: 1,
  updatedAt: 1,
}

describe('projectDatabase', () => {
  beforeEach(async () => {
    if (typeof indexedDB === 'undefined' || !indexedDB.databases) {
      return
    }

    const databases = await indexedDB.databases()

    await Promise.all(
      databases
        .map((database) => database.name)
        .filter((name): name is string => Boolean(name))
        .map(
          (name) =>
            new Promise<void>((resolve, reject) => {
              const request = indexedDB.deleteDatabase(name)
              request.onsuccess = () => resolve()
              request.onerror = () => reject(request.error)
              request.onblocked = () => reject(new Error(`delete blocked for ${name}`))
            }),
        ),
    )
  })

  it('round-trips source image and recognition draft data', async () => {
    await saveProject(projectFixture)

    await expect(loadProject('p1')).resolves.toMatchObject(projectFixture)
  })
})
