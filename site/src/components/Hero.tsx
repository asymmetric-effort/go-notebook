import { createElement } from '@asymmetric-effort/specifyjs';

export function Hero(): ReturnType<typeof createElement> {
  return createElement(
    'section',
    {
      style: {
        textAlign: 'center',
        padding: 'clamp(2rem, 5vw, 4rem) 20px clamp(1.5rem, 4vw, 3rem)',
        backgroundColor: 'var(--bg-primary)',
        color: 'var(--text-secondary)',
      },
    },
    createElement('img', {
      src: '/logo.png',
      alt: 'go-notebook',
      width: '96',
      height: '96',
      style: { borderRadius: '16px', marginBottom: '1.5rem' },
    }),
    createElement(
      'h1',
      {
        style: {
          fontSize: 'clamp(1.4rem, 4vw, 2rem)',
          fontWeight: 'bold',
          marginBottom: '0.5rem',
          color: 'var(--text-primary)',
        },
      },
      createElement('span', { style: { color: 'var(--accent)' } }, 'go'),
      createElement('span', { style: { color: 'var(--text-primary)' } }, '-notebook'),
    ),
    createElement(
      'p',
      {
        style: {
          fontSize: 'clamp(0.95rem, 2.5vw, 1.1rem)',
          maxWidth: '640px',
          margin: '0 auto 2rem',
          padding: '0 8px',
          lineHeight: '1.6',
          color: 'var(--text-muted)',
        },
      },
      'A Jupyter-like notebook built in Go, with Go as the cell language. ' +
      'Notebooks are CommonMark Markdown files that run iteratively in notebook mode ' +
      'or compile into standalone report binaries that render Markdown, HTML, or PDF. ' +
      'Features post-quantum encryption, chart rendering, and an LSP-powered browser editor.',
    ),
    createElement(
      'div',
      {
        style: {
          display: 'flex',
          gap: '1rem',
          justifyContent: 'center',
          flexWrap: 'wrap',
        },
      },
      createElement(
        'a',
        {
          href: '#/getting-started',
          style: {
            padding: '8px 24px',
            backgroundColor: 'var(--accent)',
            color: '#ffffff',
            borderRadius: '6px',
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '14px',
          },
        },
        'Get Started',
      ),
      createElement(
        'a',
        {
          href: '#/cli',
          style: {
            padding: '8px 24px',
            border: '1px solid var(--accent)',
            color: 'var(--accent)',
            borderRadius: '6px',
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '14px',
          },
        },
        'CLI Reference',
      ),
    ),
    createElement(
      'pre',
      {
        style: {
          marginTop: '2rem',
          display: 'inline-block',
          padding: '12px 24px',
          backgroundColor: 'var(--code-bg)',
          borderRadius: '6px',
          fontFamily: 'monospace',
          fontSize: 'clamp(11px, 2.5vw, 13px)',
          lineHeight: '1.5',
          color: 'var(--code-text)',
          maxWidth: '100%',
          overflowX: 'auto',
          boxSizing: 'border-box',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-all',
        },
      },
      'go install github.com/asymmetric-effort/go-notebook/cmd/gobook@latest',
    ),
  );
}
