/**
 * Client for the backend recognition service.
 *
 * Posts a floorplan image and returns a structured draft containing
 * wall segments, room polygons, and issue markers.
 */

import type { RecognitionDraft } from '../../types/import'

const DEFAULT_ENDPOINT = '/api/recognize'

export interface RecognitionResponse {
  walls: {
    id: string
    start: { x: number; y: number }
    end: { x: number; y: number }
    thickness: number
    confidence: number
  }[]
  rooms: {
    id: string
    polygon: { x: number; y: number }[]
    labelCandidate: string | null
    confidence: number
  }[]
  anchors: {
    imageWidth: number
    imageHeight: number
  }
  issues: {
    type: string
    message: string
    position: { x: number; y: number }
  }[]
}

function mapResponseToDraft(data: RecognitionResponse): RecognitionDraft {
  return {
    walls: data.walls.map((w) => ({
      id: w.id,
      points: [w.start, w.end],
      thicknessMm: w.thickness,
      confidence: w.confidence,
    })),
    rooms: data.rooms.map((r) => ({
      id: r.id,
      polygon: r.polygon,
      label: r.labelCandidate,
      confidence: r.confidence,
    })),
    issues: data.issues.map((issue, i) => ({
      id: `issue-${i}`,
      code: issue.type,
      message: issue.message,
      severity: 'warning' as const,
    })),
  }
}

export async function requestRecognitionDraft(
  imageBlob: Blob,
  endpoint: string = DEFAULT_ENDPOINT,
): Promise<RecognitionDraft> {
  const formData = new FormData()
  formData.append('image', imageBlob)

  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error(`Recognition request failed: ${response.status} ${response.statusText}`)
  }

  const data: RecognitionResponse = await response.json()
  return mapResponseToDraft(data)
}
