// Copyright (c) 2026 Asymmetric Effort, LLC. MIT License.

/** Global state for the active editor view. */
export type ViewName = 'notebook' | 'secrets' | 'diagnostics';

let activeView: ViewName = 'notebook';
let rerenderFn: (() => void) | null = null;

export function getActiveView(): ViewName {
  return activeView;
}

export function setActiveView(view: ViewName): void {
  activeView = view;
  if (rerenderFn) rerenderFn();
}

export function setRerenderFn(fn: () => void): void {
  rerenderFn = fn;
}

/** Docs pane visibility state, persisted in localStorage. */
let docsPaneVisible: boolean = localStorage.getItem('editor-docs-pane') !== 'hidden';

export function isDocsPaneVisible(): boolean {
  return docsPaneVisible;
}

export function toggleDocsPane(): void {
  docsPaneVisible = !docsPaneVisible;
  localStorage.setItem('editor-docs-pane', docsPaneVisible ? 'visible' : 'hidden');
  if (rerenderFn) rerenderFn();
}
