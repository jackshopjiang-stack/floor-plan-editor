import { createElement } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

const lifecycle = vi.hoisted(() => ({
  useProjectLifecycle: vi.fn(),
}))

vi.mock('./useProjectLifecycle', () => ({
  useProjectLifecycle: lifecycle.useProjectLifecycle,
}))

vi.mock('../features/workspace/WorkspaceScreen', () => ({
  WorkspaceScreen: () => createElement('div', { 'data-testid': 'workspace-screen' }, 'Workspace'),
}))

import { AppShell } from './AppShell'

describe('AppShell', () => {
  it('starts project lifecycle orchestration and renders the workspace shell', () => {
    render(createElement(AppShell))

    expect(lifecycle.useProjectLifecycle).toHaveBeenCalled()
    expect(screen.getByTestId('workspace-screen')).toBeInTheDocument()
  })
})
