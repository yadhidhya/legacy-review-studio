import { useCallback, useEffect, useState } from 'react';

const workspaceScreens = [
  'dashboard', 'code-review', 'results', 'sonarqube', 'llm-review',
  'defect-prediction', 'explainability', 'history', 'reports', 'settings', 'login', 'signup',
] as const;

type WorkspaceScreen = typeof workspaceScreens[number];
export type WorkspaceTab = Exclude<WorkspaceScreen, 'login' | 'signup'>;

export function readWorkspaceScreen(): WorkspaceScreen {
  const screen = window.history.state?.legacyReviewScreen;
  return workspaceScreens.find(knownScreen => knownScreen === screen) ?? 'dashboard';
}

export function useWorkspaceNavigation() {
  const [screen, setScreen] = useState(readWorkspaceScreen);

  useEffect(() => {
    const restoreScreen = () => setScreen(readWorkspaceScreen());
    window.addEventListener('popstate', restoreScreen);
    return () => window.removeEventListener('popstate', restoreScreen);
  }, []);

  const navigate = useCallback((next: WorkspaceScreen) => {
    const current = readWorkspaceScreen();
    if (current === next) return;
    if (next === 'dashboard') {
      window.history.back();
      return;
    }

    // All workspace sections share one entry above Dashboard, so Back skips earlier sections.
    const state = { ...window.history.state, legacyReviewScreen: next };
    if (current === 'dashboard') window.history.pushState(state, '');
    else window.history.replaceState(state, '');
    setScreen(next);
  }, []);

  return { screen, navigate };
}
