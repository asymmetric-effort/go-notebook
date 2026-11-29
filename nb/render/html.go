// Copyright (c) 2026 Asymmetric Effort, LLC. MIT License.

package render

import (
	"fmt"
	"html"
	"strings"

	"github.com/asymmetric-effort/go-notebook/nb/commonmark"
	"github.com/asymmetric-effort/go-notebook/nb/document"
)

// cspMetaNoScript is the CSP meta tag for reports without inline scripts.
// Allows inline styles (for styling), data URI images (for raster charts),
// and inline SVG rendering (for vector charts).
const cspMetaNoScript = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'unsafe-inline'; img-src data: 'self'; font-src 'self';">`

// HTML renders a document to a standalone HTML file. Display output is
// embedded. Images are inlined as data URIs. The CSP blocks all remote loads.
func HTML(doc *document.Document, title string) string {
	var body strings.Builder

	for _, e := range doc.Elements {
		switch e.Kind {
		case document.KindProse:
			// Convert Markdown prose to HTML via the CommonMark renderer.
			body.WriteString("<div class=\"prose\">")
			body.WriteString(commonmark.ToHTML(e.Content))
			body.WriteString("</div>\n")
		case document.KindDisplay:
			if e.Mime == "text/markdown" {
				body.WriteString("<div class=\"output\">")
				body.WriteString(html.EscapeString(e.Content))
				body.WriteString("</div>\n")
			} else if e.Mime == "image/svg+xml" {
				// Inline SVG for vector charts — renders text and shapes directly.
				body.WriteString("<div class=\"chart\">")
				body.WriteString(e.Content)
				body.WriteString("</div>\n")
			} else if strings.HasPrefix(e.Mime, "image/") {
				body.WriteString(fmt.Sprintf("<img src=\"data:%s;base64,%s\" alt=\"%s\">\n",
					e.Mime, e.Content, html.EscapeString(e.CellName)))
			}
		case document.KindError:
			body.WriteString(fmt.Sprintf("<div class=\"error\"><strong>Error in cell %q (line %d):</strong> %s</div>\n",
				html.EscapeString(e.CellName), e.Line, html.EscapeString(e.Content)))
		case document.KindImage:
			if e.Mime == "image/svg+xml" {
				body.WriteString("<div class=\"chart\">")
				body.WriteString(e.Content)
				body.WriteString("</div>\n")
			} else {
				body.WriteString(fmt.Sprintf("<img src=\"data:%s;base64,%s\" alt=\"image\">\n",
					e.Mime, e.Content))
			}
		}
	}

	// Use script-aware CSP if the document has SVG chart displays that
	// would benefit from an interactive chart script.
	cspTag := cspMetaNoScript

	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>%s</title>
%s
<style>
body { font-family: system-ui, sans-serif; max-width: 800px; margin: 2em auto; padding: 0 1em; }
.error { background: #fee; border: 1px solid #c00; padding: 1em; margin: 1em 0; }
.output { background: #f8f8f8; padding: 1em; margin: 1em 0; }
pre { background: #f4f4f4; padding: 1em; overflow-x: auto; }
.chart { margin: 1em 0; }
.chart svg { max-width: 100%%; height: auto; }
</style>
</head>
<body>
%s</body>
</html>
`, html.EscapeString(title), cspTag, body.String())
}
