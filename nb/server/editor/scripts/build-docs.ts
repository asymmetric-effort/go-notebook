// Copyright (c) 2026 Asymmetric Effort, LLC. MIT License.

/**
 * Build-time docs generation for the editor documentation pane.
 * Reads markdown files from site/content/, splits by ## headings,
 * converts to HTML, and outputs a TypeScript module.
 *
 * Usage: bun scripts/build-docs.ts
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { resolve, dirname } from 'path';

// ---------------------------------------------------------------------------
// Markdown converter (copied from site/scripts/markdown.ts)
// ---------------------------------------------------------------------------

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function processInline(text: string): string {
  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  text = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  return text;
}

function markdownToHtml(markdown: string): string {
  const lines = markdown.split('\n');
  const result: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') { i++; continue; }

    const codeMatch = line.match(/^```(\w*)/);
    if (codeMatch) {
      const lang = codeMatch[1];
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      const cls = lang ? ` class="language-${lang}"` : '';
      result.push(`<pre><code${cls}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    const headingMatch = line.match(/^(#{1,6})\s+(.+)/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      result.push(`<h${level}>${processInline(escapeHtml(headingMatch[2]))}</h${level}>`);
      i++;
      continue;
    }

    if (/^(-{3,}|_{3,}|\*{3,})\s*$/.test(line.trim())) {
      result.push('<hr />');
      i++;
      continue;
    }

    if (line.trimStart().startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i].trimStart().startsWith('> ') || lines[i].trimStart().startsWith('>'))) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ''));
        i++;
      }
      result.push(`<blockquote>${markdownToHtml(quoteLines.join('\n'))}</blockquote>`);
      continue;
    }

    if (line.includes('|') && i + 1 < lines.length && /^\s*\|?\s*[-:]+[-|:\s]+\s*$/.test(lines[i + 1])) {
      const parseRow = (row: string): string[] =>
        row.split('|').map(c => c.trim()).filter((_, idx, arr) => {
          if (idx === 0 && arr[idx] === '') return false;
          if (idx === arr.length - 1 && arr[idx] === '') return false;
          return true;
        });
      const headers = parseRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim() !== '') {
        rows.push(parseRow(lines[i]));
        i++;
      }
      let table = '<table><thead><tr>';
      for (const h of headers) table += `<th>${processInline(escapeHtml(h))}</th>`;
      table += '</tr></thead><tbody>';
      for (const row of rows) {
        table += '<tr>';
        for (const cell of row) table += `<td>${processInline(escapeHtml(cell))}</td>`;
        table += '</tr>';
      }
      table += '</tbody></table>';
      result.push(table);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        let itemText = lines[i].replace(/^\s*[-*]\s+/, '');
        i++;
        while (i < lines.length && lines[i].match(/^\s{2,}/) && !/^\s*[-*]\s+/.test(lines[i])) {
          itemText += ' ' + lines[i].trim();
          i++;
        }
        items.push(itemText);
      }
      result.push('<ul>' + items.map(item => `<li>${processInline(escapeHtml(item))}</li>`).join('') + '</ul>');
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        let itemText = lines[i].replace(/^\s*\d+\.\s+/, '');
        i++;
        while (i < lines.length && lines[i].match(/^\s{2,}/) && !/^\s*\d+\.\s+/.test(lines[i])) {
          itemText += ' ' + lines[i].trim();
          i++;
        }
        items.push(itemText);
      }
      result.push('<ol>' + items.map(item => `<li>${processInline(escapeHtml(item))}</li>`).join('') + '</ol>');
      continue;
    }

    if (line.trimStart().startsWith('<!--')) {
      while (i < lines.length && !lines[i].includes('-->')) i++;
      i++;
      continue;
    }

    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].match(/^```/) &&
      !lines[i].match(/^#{1,6}\s/) &&
      !lines[i].match(/^\s*[-*]\s+/) &&
      !lines[i].match(/^\s*\d+\.\s+/) &&
      !lines[i].match(/^\s*>/) &&
      !lines[i].match(/^(-{3,}|_{3,}|\*{3,})\s*$/) &&
      !lines[i].match(/^\s*<!--/)
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      result.push(`<p>${processInline(escapeHtml(paraLines.join(' ')))}</p>`);
    }
  }

  return result.join('\n');
}

// ---------------------------------------------------------------------------
// Docs tree builder
// ---------------------------------------------------------------------------

interface DocLeaf {
  title: string;
  id: string;
  html: string;
}

interface DocSection {
  title: string;
  children: DocLeaf[];
}

const EDITOR_DIR = resolve(dirname(import.meta.path), '..');
const SITE_DIR = resolve(EDITOR_DIR, '..', '..', '..', 'site');
const CONTENT_DIR = resolve(SITE_DIR, 'content');
const OUT_DIR = resolve(EDITOR_DIR, 'src', 'generated');

// Files in display order
const docFiles: Array<[string, string]> = [
  ['getting-started.md', 'Getting Started'],
  ['user-guide.md', 'User Guide'],
  ['editor.md', 'Editor'],
  ['charts.md', 'Charts'],
  ['encryption.md', 'Encryption'],
  ['cli.md', 'CLI'],
  ['report-binary.md', 'Report Binary'],
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function splitSections(markdown: string, fileSlug: string): DocLeaf[] {
  const lines = markdown.split('\n');
  const sections: DocLeaf[] = [];
  let currentTitle = '';
  let currentLines: string[] = [];

  function flush(): void {
    if (currentTitle && currentLines.length > 0) {
      const md = currentLines.join('\n').trim();
      if (md) {
        sections.push({
          title: currentTitle,
          id: `${fileSlug}-${slugify(currentTitle)}`,
          html: markdownToHtml(md),
        });
      }
    }
    currentLines = [];
  }

  for (const line of lines) {
    const h2Match = line.match(/^##\s+(.+)/);
    if (h2Match) {
      flush();
      currentTitle = h2Match[1].trim();
      continue;
    }
    // Skip the top-level heading (# Title)
    if (line.match(/^#\s+/)) continue;
    currentLines.push(line);
  }
  flush();

  return sections;
}

function main(): void {
  if (!existsSync(OUT_DIR)) {
    mkdirSync(OUT_DIR, { recursive: true });
  }

  const tree: DocSection[] = [];

  for (const [filename, sectionTitle] of docFiles) {
    const fullPath = resolve(CONTENT_DIR, filename);
    if (!existsSync(fullPath)) {
      console.warn(`Warning: ${filename} not found, skipping.`);
      continue;
    }

    const markdown = readFileSync(fullPath, 'utf-8');
    const fileSlug = slugify(sectionTitle);
    const children = splitSections(markdown, fileSlug);

    if (children.length > 0) {
      tree.push({ title: sectionTitle, children });
      console.log(`  ${sectionTitle}: ${children.length} sections`);
    }
  }

  const tsContent = `// Copyright (c) 2026 Asymmetric Effort, LLC. MIT License.
// Auto-generated by scripts/build-docs.ts — do not edit manually.

export interface DocLeaf {
  title: string;
  id: string;
  html: string;
}

export interface DocSection {
  title: string;
  children: DocLeaf[];
}

export const docsTree: DocSection[] = ${JSON.stringify(tree, null, 2)};
`;

  const outPath = resolve(OUT_DIR, 'docs-data.ts');
  writeFileSync(outPath, tsContent, 'utf-8');

  console.log(`\nGenerated ${outPath} with ${tree.length} sections.`);
}

main();
