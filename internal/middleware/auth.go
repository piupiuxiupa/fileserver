package middleware

import "github.com/gin-gonic/gin"

// BasicAuth returns a gin middleware that enforces HTTP Basic Authentication
// with the given username and password.
func BasicAuth(username, password string) gin.HandlerFunc {
	accounts := gin.Accounts{
		username: password,
	}
	return gin.BasicAuth(accounts)
}
