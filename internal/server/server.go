package server

import (
	"fmt"
	"io/fs"
	"net/http"
	"path"
	"strings"

	"github.com/gin-contrib/static"
	"github.com/gin-gonic/gin"

	"fileserver/internal/handler"
	"fileserver/internal/middleware"
	"fileserver/web"
)

type embedFileSystem struct {
	http.FileSystem
}

func (e embedFileSystem) Exists(prefix string, path string) bool {
	path = strings.TrimPrefix(path, prefix)
	f, err := e.Open(path)
	if err != nil {
		return false
	}
	defer f.Close()
	stat, err := f.Stat()
	if err != nil {
		return false
	}
	return !stat.IsDir()
}

func EmbedFolder(fsEmbed fs.FS, targetPath string) static.ServeFileSystem {
	subFS, err := fs.Sub(fsEmbed, targetPath)
	if err != nil {
		panic(err)
	}
	return embedFileSystem{FileSystem: http.FS(subFS)}
}

type Config struct {
	Addr   string
	Dir    string
	Auth   bool
	User   string
	Pass   string
	Title  string
	Prefix string
}

func Run(cfg Config) error {
	gin.SetMode(gin.ReleaseMode)
	r := gin.Default()

	// Normalize prefix: ensure leading slash, no trailing slash
	prefix := strings.Trim(cfg.Prefix, "/")
	if prefix != "" {
		prefix = "/" + prefix
	}

	var authMiddleware gin.HandlerFunc
	if cfg.Auth {
		authMiddleware = middleware.BasicAuth(cfg.User, cfg.Pass)
	}

	h := handler.New(cfg.Dir)

	api := r.Group(path.Join(prefix, "/api/v1"))
	{
		api.GET("/files", h.ListFiles)
		api.GET("/download", h.Download)
		api.GET("/config", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"title":  cfg.Title,
				"prefix": prefix,
			})
		})

		protected := api
		if authMiddleware != nil {
			protected = api.Group("", authMiddleware)
		}
		protected.POST("/upload", h.Upload)
		protected.DELETE("/files", h.DeleteFile)

		api.GET("/markdown", h.GetMarkdown)
	}

	distStaticFS := EmbedFolder(web.DistFS, "dist")
	r.Use(static.Serve(prefix+"/", distStaticFS))

	indexHTML := web.IndexHTMLTemplate
	if prefix != "" {
		indexHTML = strings.ReplaceAll(indexHTML, `"/assets/`, fmt.Sprintf(`"%s/assets/`, prefix))
		indexHTML = strings.Replace(indexHTML, "window.__ROUTE_PREFIX__ = null", fmt.Sprintf("window.__ROUTE_PREFIX__ = \"%s\"", prefix), 1)
	}

	r.NoRoute(func(c *gin.Context) {
		p := c.Request.URL.Path
		apiPrefix := prefix + "/api/"
		if strings.HasPrefix(p, apiPrefix) {
			c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
			return
		}

		storagePath := strings.TrimPrefix(p, prefix)
		if storagePath != "" && storagePath != "/" {
			if h.TryServeFile(c, storagePath) {
				return
			}
		}

		c.Header("Cache-Control", "no-cache")
		c.Data(http.StatusOK, "text/html; charset=utf-8", []byte(indexHTML))
	})

	fmt.Printf("Route prefix: %s\n", func() string {
		if prefix == "" {
			return "/"
		}
		return prefix
	}())
	return r.Run(cfg.Addr)
}
