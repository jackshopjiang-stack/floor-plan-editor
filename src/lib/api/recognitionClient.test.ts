import { describe, expect, it, vi } from 'vitest'
import { requestRecognitionDraft } from './recognitionClient'

describe('requestRecognitionDraft', () => {
  it('maps backend JSON into draft objects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        walls: [],
        rooms: [],
        anchors: { imageWidth: 1200, imageHeight: 800 },
        issues: [],
      }),
    }))

    await expect(requestRecognitionDraft(new Blob(['x']))).resolves.toMatchObject({
      walls: [],
      rooms: [],
      issues: [],
    })

    vi.unstubAllGlobals()
  })

  it('throws on non-ok response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      statusText: 'Internal Server Error',
    }))

    await expect(requestRecognitionDraft(new Blob(['x']))).rejects.toThrow('Recognition request failed')

    vi.unstubAllGlobals()
  })

  it('maps walls and rooms with confidence', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        walls: [{
          id: 'w1',
          start: { x: 10, y: 20 },
          end: { x: 100, y: 20 },
          thickness: 240,
          confidence: 0.92,
        }],
        rooms: [{
          id: 'r1',
          polygon: [{ x: 10, y: 20 }, { x: 100, y: 20 }, { x: 100, y: 80 }, { x: 10, y: 80 }],
          labelCandidate: 'Living Room',
          confidence: 0.85,
        }],
        anchors: { imageWidth: 200, imageHeight: 100 },
        issues: [{ type: 'open-corner', message: 'Gap detected', position: { x: 100, y: 80 } }],
      }),
    }))

    const draft = await requestRecognitionDraft(new Blob(['x']))
    expect(draft.walls).toHaveLength(1)
    expect(draft.walls[0].confidence).toBe(0.92)
    expect(draft.rooms).toHaveLength(1)
    expect(draft.rooms[0].label).toBe('Living Room')
    expect(draft.issues).toHaveLength(1)
    expect(draft.issues[0].code).toBe('open-corner')

    vi.unstubAllGlobals()
  })
})
