package dto

// TrackParamsDto is the :track path parameter.
type TrackParamsDto struct {
	Track string `uri:"track" json:"track" binding:"required,max=64,slug"`
}

// SectionParamsDto is the :track/:section path.
type SectionParamsDto struct {
	Track   string `uri:"track" json:"track" binding:"required,max=64,slug"`
	Section string `uri:"section" json:"section" binding:"required,max=128,slug"`
}

// ConceptParamsDto is the :track/:section/:slug path.
type ConceptParamsDto struct {
	Track   string `uri:"track" json:"track" binding:"required,max=64,slug"`
	Section string `uri:"section" json:"section" binding:"required,max=128,slug"`
	Slug    string `uri:"slug" json:"slug" binding:"required,max=160,slug"`
}
