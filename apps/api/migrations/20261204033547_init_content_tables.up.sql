-- The page index derived from the handbook's Markdown. The API rebuilds it on every start;
-- the Markdown files stay the source of truth.

CREATE TABLE tracks (
    slug        varchar(64)  PRIMARY KEY,
    title       varchar(200) NOT NULL,
    description text         NOT NULL DEFAULT '',
    roadmap_url varchar(500) NOT NULL DEFAULT '',
    position    integer      NOT NULL,
    synced_at   timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE sections (
    track_slug   varchar(64)  NOT NULL REFERENCES tracks (slug) ON DELETE CASCADE,
    slug         varchar(128) NOT NULL,
    number       varchar(4)   NOT NULL,
    title        varchar(200) NOT NULL,
    description  text         NOT NULL DEFAULT '',
    position     integer      NOT NULL,
    has_overview boolean      NOT NULL DEFAULT false,
    body         text         NOT NULL DEFAULT '',
    headings     jsonb        NOT NULL DEFAULT '[]',
    source_path  varchar(500) NOT NULL DEFAULT '',
    PRIMARY KEY (track_slug, slug)
);

CREATE TABLE concepts (
    track_slug      varchar(64)  NOT NULL,
    section_slug    varchar(128) NOT NULL,
    slug            varchar(160) NOT NULL,
    title           varchar(300) NOT NULL,
    group_name      varchar(200) NOT NULL DEFAULT '',
    covers          jsonb        NOT NULL DEFAULT '[]',
    status          varchar(32)  NOT NULL
        CHECK (status IN ('approved', 'draft', 'needs-rewrite', 'not-started', 'covered-elsewhere')),
    position        integer      NOT NULL,
    has_page        boolean      NOT NULL DEFAULT false,
    body            text         NOT NULL DEFAULT '',
    headings        jsonb        NOT NULL DEFAULT '[]',
    last_reviewed   date,
    covered_label   varchar(300) NOT NULL DEFAULT '',
    covered_track   varchar(64)  NOT NULL DEFAULT '',
    covered_section varchar(128) NOT NULL DEFAULT '',
    covered_slug    varchar(160) NOT NULL DEFAULT '',
    source_path     varchar(500) NOT NULL DEFAULT '',
    PRIMARY KEY (track_slug, section_slug, slug),
    FOREIGN KEY (track_slug, section_slug) REFERENCES sections (track_slug, slug) ON DELETE CASCADE
);

CREATE INDEX concepts_track_status_idx ON concepts (track_slug, status);
