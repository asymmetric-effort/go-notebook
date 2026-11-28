// Copyright (c) 2026 Asymmetric Effort, LLC. MIT License.

import { createElement } from '@asymmetric-effort/specifyjs';
import { docsTree } from '../generated/docs-data.js';

/** Tracks which sections are expanded and which leaf is active. */
const expandedSections = new Set<string>();
let activeLeafId: string | null = null;

function toggleSection(title: string): void {
  if (expandedSections.has(title)) {
    expandedSections.delete(title);
  } else {
    expandedSections.add(title);
  }
}

function toggleLeaf(id: string): void {
  activeLeafId = activeLeafId === id ? null : id;
}

export function DocsPane({ visible, onClose, rerender }: {
  visible: boolean;
  onClose: () => void;
  rerender: () => void;
}): ReturnType<typeof createElement> {
  return createElement(
    'aside',
    { className: visible ? 'docs-pane' : 'docs-pane docs-pane-hidden' },
    createElement(
      'div',
      { className: 'docs-pane-header' },
      createElement('span', { className: 'docs-pane-title' }, 'Documentation'),
      createElement(
        'button',
        {
          className: 'docs-pane-close',
          'aria-label': 'Close documentation',
          onClick: onClose,
        },
        '\u00D7',
      ),
    ),
    createElement(
      'nav',
      { className: 'docs-tree' },
      ...docsTree.map((section) => {
        const isExpanded = expandedSections.has(section.title);
        return createElement(
          'div',
          { className: 'docs-tree-section' },
          createElement(
            'div',
            {
              className: 'docs-tree-header',
              onClick: () => { toggleSection(section.title); rerender(); },
            },
            createElement('span', null, isExpanded ? '\u25BC' : '\u25B6'),
            createElement('span', null, section.title),
          ),
          isExpanded
            ? createElement(
                'div',
                { className: 'docs-tree-children' },
                ...section.children.map((leaf) => {
                  const isActive = activeLeafId === leaf.id;
                  return createElement(
                    'div',
                    null,
                    createElement(
                      'div',
                      {
                        className: isActive ? 'docs-tree-item active' : 'docs-tree-item',
                        onClick: () => { toggleLeaf(leaf.id); rerender(); },
                      },
                      leaf.title,
                    ),
                    isActive
                      ? createElement('div', {
                          className: 'docs-content',
                          dangerouslySetInnerHTML: { __html: leaf.html },
                        })
                      : null,
                  );
                }),
              )
            : null,
        );
      }),
    ),
  );
}
