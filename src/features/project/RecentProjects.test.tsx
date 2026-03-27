import { createElement } from 'react'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { useProjectStore } from '../../store/projectStore'
import { RecentProjects } from './RecentProjects'

vi.mock('../../lib/persistence/projectDatabase', () => ({
  saveProject: vi.fn().mockResolvedValue(undefined),
  listRecentProjects: vi.fn().mockResolvedValue([]),
  loadProject: vi.fn().mockResolvedValue(null),
  deleteProject: vi.fn().mockResolvedValue(undefined),
}))

describe('RecentProjects', () => {
  beforeEach(() => {
    useProjectStore.setState({
      currentProject: null,
      recentProjects: [],
      saveState: 'idle',
    })
  })

  afterEach(() => {
    cleanup()
  })

  it('shows empty state when no projects exist', () => {
    render(createElement(RecentProjects))
    expect(screen.getAllByText('No recent projects').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('New Project').length).toBeGreaterThanOrEqual(1)
  })

  it('lists recent projects', () => {
    useProjectStore.setState({
      recentProjects: [
        { id: 'p1', name: 'My Floor Plan', updatedAt: Date.now() },
        { id: 'p2', name: 'Office Layout', updatedAt: Date.now() - 86400000 },
      ],
    })

    render(createElement(RecentProjects))
    expect(screen.getAllByText('My Floor Plan').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Office Layout').length).toBeGreaterThanOrEqual(1)
  })

  it('creates a new project when clicking "New Project"', async () => {
    const user = userEvent.setup()
    render(createElement(RecentProjects))

    await user.click(screen.getAllByText('New Project')[0])

    const project = useProjectStore.getState().currentProject
    expect(project).not.toBeNull()
    expect(project?.name).toBe('Untitled')
  })
})
