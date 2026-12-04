package main

import "github.com/longtk26/swe-engineer-handbook/apps/api/app"

func main() {
	application := app.NewApp()
	application.Run()
}
