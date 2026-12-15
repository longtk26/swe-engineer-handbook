package configs

type ServerConfig struct {
	Port string
	Env  string
}

// DatabaseConfig connects with URL when it is set (Neon gives one, with sslmode=require);
// otherwise it builds a local connection from the parts.
type DatabaseConfig struct {
	URL      string
	Host     string
	Port     string
	User     string
	Password string
	DBName   string
}

// ContentConfig points at the handbook repository root: the folder that holds README.md and concepts/.
type ContentConfig struct {
	Dir string
}

// ReviewConfig turns on local review (F10): approving pages and leaving comments from the website,
// which writes into concepts/ and reviews/. Only for the owner's own machine, never on Render.
type ReviewConfig struct {
	Enabled bool
}

type LoggerConfig struct {
	Level  string // debug | info | warn | error
	Format string // console | json
}

type Config struct {
	Server   ServerConfig
	Database DatabaseConfig
	Content  ContentConfig
	Review   ReviewConfig
	Logger   LoggerConfig
}

// IsProduction switches Gin to release mode and hides query parameters in SQL logs.
func (c *Config) IsProduction() bool { return c.Server.Env == "production" }
