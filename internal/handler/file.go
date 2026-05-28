package handler

import (
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type FileHandler struct {
	storageDir string
}

type fileEntry struct {
	Name       string    `json:"name"`
	Type       string    `json:"type"`
	Size       int64     `json:"size"`
	ModifiedAt time.Time `json:"modifiedAt"`
	IsMarkdown bool      `json:"isMarkdown"`
	IsText     bool      `json:"isText"`
}

func New(storageDir string) *FileHandler {
	return &FileHandler{storageDir: storageDir}
}

var textExtensions = map[string]bool{
	".txt": true, ".md": true, ".json": true, ".js": true, ".ts": true,
	".tsx": true, ".jsx": true, ".css": true, ".scss": true, ".less": true,
	".html": true, ".htm": true, ".xml": true, ".yaml": true, ".yml": true,
	".toml": true, ".ini": true, ".cfg": true, ".conf": true,
	".sh": true, ".bash": true, ".zsh": true, ".fish": true,
	".py": true, ".rb": true, ".go": true, ".java": true, ".c": true,
	".cpp": true, ".h": true, ".hpp": true, ".rs": true, ".swift": true,
	".kt": true, ".scala": true, ".sql": true, ".log": true, ".csv": true,
	".env": true, ".gitignore": true, ".editorconfig": true,
	".dockerfile": true, ".makefile": true, ".cmake": true,
	".vue": true, ".svelte": true, ".graphql": true, ".gql": true,
	".proto": true, ".tf": true, ".hcl": true, ".dart": true,
	".lua": true, ".r": true, ".m": true, ".pl": true, ".ex": true,
	".exs": true, ".erl": true, ".hs": true, ".ml": true, ".fs": true,
	".clj": true, ".lisp": true, ".vim": true, ".properties": true,
	".gradle": true, ".plist": true, ".lock": true,
	".map": true, ".svg": true,
}

func isTextFile(name string) bool {
	lower := strings.ToLower(name)
	ext := filepath.Ext(lower)
	if textExtensions[ext] {
		return true
	}
	base := filepath.Base(lower)
	textNames := map[string]bool{
		"dockerfile": true, "makefile": true, "rakefile": true,
		"gemfile": true, "vagrantfile": true, ".gitignore": true,
		".gitattributes": true, ".editorconfig": true, ".env": true,
		".babelrc": true, ".eslintrc": true, ".prettierrc": true,
		"license": true, "readme": true, "changelog": true,
	}
	if textNames[base] {
		return true
	}
	return false
}

func (h *FileHandler) ensureDir() error {
	return os.MkdirAll(h.storageDir, 0755)
}

func (h *FileHandler) safePath(queryPath string) (string, error) {
	cleaned := filepath.Clean("/" + queryPath)
	if strings.Contains(cleaned, "..") {
		return "", fmt.Errorf("invalid path")
	}
	full := filepath.Join(h.storageDir, cleaned)
	absBase, err := filepath.Abs(h.storageDir)
	if err != nil {
		return "", err
	}
	absFull, err := filepath.Abs(full)
	if err != nil {
		return "", err
	}
	if !strings.HasPrefix(absFull, absBase) {
		return "", fmt.Errorf("path traversal denied")
	}
	return absFull, nil
}

func (h *FileHandler) ListFiles(c *gin.Context) {
	queryPath := c.DefaultQuery("path", "/")
	dirPath, err := h.safePath(queryPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	entries, err := os.ReadDir(dirPath)
	if err != nil {
		if os.IsNotExist(err) {
			c.JSON(http.StatusOK, []interface{}{})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	files := make([]fileEntry, 0)
	for _, entry := range entries {
		info, err := entry.Info()
		if err != nil {
			continue
		}
		name := entry.Name()
		isDir := entry.IsDir()
		ft := fileEntry{
			Name:       name,
			Type:       "file",
			Size:       info.Size(),
			ModifiedAt: info.ModTime(),
			IsMarkdown: strings.HasSuffix(strings.ToLower(name), ".md"),
			IsText:     isTextFile(name),
		}
		if isDir {
			ft.Type = "directory"
			ft.Size = 0
		}
		files = append(files, ft)
	}

	sort.SliceStable(files, func(i, j int) bool {
		if files[i].Type != files[j].Type {
			return files[i].Type == "directory"
		}
		return strings.ToLower(files[i].Name) < strings.ToLower(files[j].Name)
	})

	c.JSON(http.StatusOK, gin.H{"data": files})
}

func (h *FileHandler) Upload(c *gin.Context) {
	if err := h.ensureDir(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "cannot create storage directory"})
		return
	}

	queryPath := c.DefaultQuery("path", "/")
	dirPath, err := h.safePath(queryPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	form, err := c.MultipartForm()
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "invalid multipart form"})
		return
	}

	files := form.File["file"]
	if len(files) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no files provided"})
		return
	}

	if err := os.MkdirAll(dirPath, 0755); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "cannot create directory"})
		return
	}

	type uploadedFile struct {
		Name string `json:"name"`
		Size int64  `json:"size"`
	}

	var uploaded []uploadedFile
	for _, fileHeader := range files {
		cleanName := filepath.Base(fileHeader.Filename)
		if cleanName != fileHeader.Filename || strings.Contains(cleanName, "..") {
			c.JSON(http.StatusBadRequest, gin.H{"error": "invalid filename: " + fileHeader.Filename})
			return
		}
		dest := filepath.Join(dirPath, cleanName)
		if err := c.SaveUploadedFile(fileHeader, dest); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": "failed to save: " + cleanName})
			return
		}
		uploaded = append(uploaded, uploadedFile{
			Name: cleanName,
			Size: fileHeader.Size,
		})
	}

	c.JSON(http.StatusOK, gin.H{"files": uploaded})
}

func (h *FileHandler) Download(c *gin.Context) {
	queryPath := c.Query("path")
	if queryPath == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "path is required"})
		return
	}

	filePath, err := h.safePath(queryPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	info, err := os.Stat(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if info.IsDir() {
		c.JSON(http.StatusBadRequest, gin.H{"error": "cannot download a directory"})
		return
	}

	fileName := filepath.Base(filePath)
	c.FileAttachment(filePath, fileName)
}

func (h *FileHandler) DeleteFile(c *gin.Context) {
	queryPath := c.Query("path")
	if queryPath == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "path is required"})
		return
	}

	filePath, err := h.safePath(queryPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	info, err := os.Stat(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	if info.IsDir() {
		if err := os.RemoveAll(filePath); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	} else {
		if err := os.Remove(filePath); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}

	c.JSON(http.StatusOK, gin.H{"message": "deleted"})
}

func (h *FileHandler) TryServeFile(c *gin.Context, urlPath string) bool {
	filePath, err := h.safePath(urlPath)
	if err != nil {
		return false
	}

	info, err := os.Stat(filePath)
	if err != nil || info.IsDir() {
		return false
	}

	c.FileAttachment(filePath, filepath.Base(filePath))
	return true
}

func (h *FileHandler) GetMarkdown(c *gin.Context) {
	queryPath := c.Query("path")
	if queryPath == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "path is required"})
		return
	}

	filePath, err := h.safePath(queryPath)
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	data, err := os.ReadFile(filePath)
	if err != nil {
		if os.IsNotExist(err) {
			c.JSON(http.StatusNotFound, gin.H{"error": "file not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.Data(http.StatusOK, "text/plain; charset=utf-8", data)
}

