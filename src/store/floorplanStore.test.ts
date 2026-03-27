import { beforeEach, describe, expect, it } from 'vitest';
import type { SourceImageAsset } from '../types/import';
import { useFloorplanStore } from './floorplanStore';

describe('floorplanStore', () => {
  beforeEach(() => {
    useFloorplanStore.getState().clearAll();
  });

  it('preserves the loaded floor plan id when reading it back', () => {
    const floorPlan = {
      id: 'fp-1',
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
      sourceImage: null,
      recognitionDraft: null,
    };

    useFloorplanStore.getState().loadFloorPlan(floorPlan);

    expect(useFloorplanStore.getState().getFloorPlan()).toMatchObject({
      id: 'fp-1',
      sourceImage: null,
      recognitionDraft: null,
    });
  });

  it('round-trips editable background fields through loadFloorPlan and getFloorPlan', () => {
    const image = {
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
      calibrationPixels: [
        { x: 10, y: 20 },
        { x: 210, y: 20 },
      ],
      calibrationDistanceMm: 3000,
    } as unknown as SourceImageAsset;

    useFloorplanStore.getState().loadFloorPlan({
      id: 'fp-1',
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
      sourceImage: image,
      recognitionDraft: null,
    });

    expect(useFloorplanStore.getState().getFloorPlan().sourceImage).toEqual(image);
  });

  it('updates and clears the source image', () => {
    const image = {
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
      calibrationPixels: [
        { x: 10, y: 20 },
        { x: 210, y: 20 },
      ],
      calibrationDistanceMm: 3000,
    } as unknown as SourceImageAsset;

    useFloorplanStore.getState().setSourceImage(image);
    useFloorplanStore.getState().updateSourceImage({
      rotationDeg: 30,
      locked: true,
    });

    expect(useFloorplanStore.getState().sourceImage).toMatchObject({
      rotationDeg: 30,
      locked: true,
    });

    useFloorplanStore.getState().clearSourceImage();

    expect(useFloorplanStore.getState().sourceImage).toBeNull();
  });

  it('commits a wall endpoint move by updating the shared joint and connected walls', () => {
    const store = useFloorplanStore.getState();
    const wallA = store.addWall({ x: 0, y: 0 }, { x: 3000, y: 0 });
    const wallB = store.addWall({ x: 0, y: 0 }, { x: 0, y: 2000 });

    expect(store.moveWallEndpoint(wallA.id, 'start', { x: 0, y: 1000 })).toBe(
      true,
    );
    expect(
      useFloorplanStore.getState().walls.find((wall) => wall.id === wallA.id)
        ?.start,
    ).toEqual({
      x: 0,
      y: 1000,
    });
    expect(
      useFloorplanStore.getState().walls.find((wall) => wall.id === wallB.id)
        ?.start,
    ).toEqual({
      x: 0,
      y: 1000,
    });
  });

  it('translates an independent wall while keeping its opening offset intact', () => {
    const store = useFloorplanStore.getState();
    const wall = store.addWall({ x: 0, y: 0 }, { x: 3000, y: 0 });
    store.addOpening(wall.id, {
      type: 'door',
      offsetAlongWall: 800,
      width: 900,
      height: 2100,
      sillHeight: 0,
      flipDirection: false,
    });

    expect(store.translateIndependentWall(wall.id, { x: 250, y: 400 })).toBe(
      true,
    );

    expect(useFloorplanStore.getState().walls[0]).toMatchObject({
      start: { x: 250, y: 400 },
      end: { x: 3250, y: 400 },
    });
    expect(
      useFloorplanStore.getState().walls[0]?.openings[0]?.offsetAlongWall,
    ).toBe(800);
  });

  it('finds an opening by id and slides it without detaching from its wall', () => {
    const store = useFloorplanStore.getState();
    const wall = store.addWall({ x: 0, y: 0 }, { x: 3000, y: 0 });
    store.addOpening(wall.id, {
      type: 'door',
      offsetAlongWall: 500,
      width: 900,
      height: 2100,
      sillHeight: 0,
      flipDirection: false,
    });
    store.addOpening(wall.id, {
      type: 'window',
      offsetAlongWall: 100,
      width: 600,
      height: 1200,
      sillHeight: 900,
      flipDirection: false,
    });

    const openingId = useFloorplanStore.getState().walls[0]?.openings[0]?.id as
      string;

    expect(store.findOpeningById(openingId)?.wallId).toBe(wall.id);
    expect(store.slideOpening(wall.id, openingId, 2500)).toBe(true);
    expect(store.findOpeningById(openingId)?.wallId).toBe(wall.id);
    expect(store.findOpeningById(openingId)?.opening.offsetAlongWall).toBe(
      2000,
    );
  });

  it('rejects an invalid direct manipulation commit without changing updatedAt', () => {
    const store = useFloorplanStore.getState();
    const sharedWall = store.addWall({ x: 0, y: 0 }, { x: 3000, y: 0 });
    store.addWall({ x: 0, y: 0 }, { x: 0, y: 2000 });

    const updatedAtBeforeInvalidMove = useFloorplanStore.getState().metadata.updatedAt;

    expect(
      store.translateIndependentWall(sharedWall.id, { x: 200, y: 0 }),
    ).toBe(false);
    expect(useFloorplanStore.getState().metadata.updatedAt).toBe(
      updatedAtBeforeInvalidMove,
    );
  });
});
