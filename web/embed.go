package web

import "embed"

//go:embed dist
var DistFS embed.FS

//go:embed dist/index.html
var IndexHTMLTemplate string
