/* @vitest-environment jsdom */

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
