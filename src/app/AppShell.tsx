import '../design-system/theme.css'
import { WorkspaceScreen } from '../features/workspace/WorkspaceScreen'
import { useProjectLifecycle } from './useProjectLifecycle'

export function AppShell() {
  useProjectLifecycle()
  return <WorkspaceScreen />
}
