package main

import (
	"flag"
	"fmt"
	"log"

	"fileserver/internal/server"
)

func main() {
	addr := flag.String("addr", ":8080", "Listen address")
	dir := flag.String("dir", "./uploads", "File storage directory")
	auth := flag.Bool("auth", false, "Enable basic auth")
	user := flag.String("user", "admin", "Basic auth username")
	pass := flag.String("pass", "admin", "Basic auth password")
	title := flag.String("title", "File Server", "Site title displayed in header")
	prefix := flag.String("prefix", "", "Route prefix for reverse proxy (e.g. /files)")
	flag.Parse()

	cfg := server.Config{
		Addr:   *addr,
		Dir:    *dir,
		Auth:   *auth,
		User:   *user,
		Pass:   *pass,
		Title:  *title,
		Prefix: *prefix,
	}

	fmt.Printf("File Server starting on %s\n", cfg.Addr)
	fmt.Printf("Storage directory: %s\n", cfg.Dir)
	if *auth {
		fmt.Printf("Basic auth enabled (user: %s)\n", cfg.User)
	}

	if err := server.Run(cfg); err != nil {
		log.Fatalf("Server error: %v", err)
	}
}
