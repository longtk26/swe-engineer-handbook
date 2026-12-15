package entity

import (
	"crypto/rand"
	"encoding/hex"
	"path"
	"time"
)

// Comment statuses. A comment stays in its file once resolved, so its conversation is kept.
const (
	CommentOpen     = "open"
	CommentResolved = "resolved"
)

// PagePath is a page that can be reviewed: concepts/<track>/<section>/<name>.md, where name is
// a concept slug or README (the section overview). Build it with rules.ParsePagePath.
type PagePath struct {
	Track   string
	Section string
	Name    string
}

// IsOverview reports a section README, which has no status and cannot be approved.
func (p PagePath) IsOverview() bool { return p.Name == "README" }

// SourcePath is the page's path from the repository root, as the content API returns it.
func (p PagePath) SourcePath() string {
	return path.Join("concepts", p.Track, p.Section, p.Name+".md")
}

// ReviewPath is where the page's comments are kept: reviews/<track>/<section>/<name>.json.
func (p PagePath) ReviewPath() string {
	return path.Join("reviews", p.Track, p.Section, p.Name+".json")
}

// TrackReadmePath is the track README whose progress table lists the page.
func (p PagePath) TrackReadmePath() string {
	return path.Join("concepts", p.Track, "README.md")
}

// TrackHref is the page's link as the track README writes it, relative to the track folder.
func (p PagePath) TrackHref() string {
	return path.Join(p.Section, p.Name+".md")
}

// Who wrote a message in a comment's conversation.
const (
	ByOwner  = "owner"
	ByClaude = "claude"
	ByAgy    = "agy"
)

// Message is one turn of a comment's conversation after its first message (Body): a follow-up from
// the owner, or an answer from claude or agy.
type Message struct {
	By   string `json:"by"`
	Text string `json:"text"`
	At   string `json:"at"`
}

// Comment is one note the owner left on highlighted text. Quote, Prefix and Suffix find the text
// again (in the rendered page and, roughly, in the Markdown); Heading says which part of the page.
// Body is the owner's first message; Thread holds the conversation that follows.
type Comment struct {
	ID         string    `json:"id"`
	Quote      string    `json:"quote"`
	Prefix     string    `json:"prefix"`
	Suffix     string    `json:"suffix"`
	Heading    string    `json:"heading"`
	Body       string    `json:"body"`
	Status     string    `json:"status"`
	CreatedAt  string    `json:"createdAt"`
	ResolvedAt string    `json:"resolvedAt"`
	Thread     []Message `json:"thread"`
}

// NewComment builds an open comment with a fresh id and the current time.
func NewComment(quote, prefix, suffix, heading, body string, now time.Time) Comment {
	return Comment{
		ID:        newCommentID(),
		Quote:     quote,
		Prefix:    prefix,
		Suffix:    suffix,
		Heading:   heading,
		Body:      body,
		Status:    CommentOpen,
		CreatedAt: now.UTC().Format(time.RFC3339),
		Thread:    []Message{},
	}
}

// AddMessage appends a turn to the conversation. A follow-up from the owner on a resolved comment
// reopens it: the conversation goes on.
func (c *Comment) AddMessage(by, text string, now time.Time) {
	c.Thread = append(c.Thread, Message{By: by, Text: text, At: now.UTC().Format(time.RFC3339)})
	if by == ByOwner && c.Status == CommentResolved {
		c.SetStatus(CommentOpen, now)
	}
}

// SetStatus opens or resolves the comment; resolving stamps the time, reopening clears it.
func (c *Comment) SetStatus(status string, now time.Time) {
	c.Status = status
	if status == CommentResolved {
		c.ResolvedAt = now.UTC().Format(time.RFC3339)
	} else {
		c.ResolvedAt = ""
	}
}

// CommentFile is the content of one reviews/<...>.json file.
type CommentFile struct {
	Page     string    `json:"page"`
	Comments []Comment `json:"comments"`
}

func newCommentID() string {
	b := make([]byte, 4)
	_, _ = rand.Read(b)
	return "c" + hex.EncodeToString(b)
}
