import { AppToolbarWorkspace, type AppToolbarWorkspaceProps } from '../features/toolbar/AppToolbarWorkspace';

export function AppToolbar(props: AppToolbarWorkspaceProps = {}) {
  return <AppToolbarWorkspace {...props} />;
}
