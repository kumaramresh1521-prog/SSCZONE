-- One-time safe migration for existing D1 database: ssczone-english-db
-- Fixes the 5M+/day rows-read spike caused by full-table scans on /words/:slug, /words, /sitemap-slugs.
-- Safe & idempotent: only drops two superseded indexes and creates covering indexes. Zero data changes.

DROP INDEX IF EXISTS idx_dict_word_lower;
DROP INDEX IF EXISTS idx_dict_letter_pub;

CREATE INDEX IF NOT EXISTS idx_dict_pub_word_lower
  ON dictionary_words (is_published, lower(word), slug, word);

CREATE INDEX IF NOT EXISTS idx_dict_pub_letter_nocase
  ON dictionary_words (is_published, first_letter, word COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS idx_dict_pub_word_nocase
  ON dictionary_words (is_published, word COLLATE NOCASE);

CREATE INDEX IF NOT EXISTS idx_dict_pub_slug_upd
  ON dictionary_words (is_published, slug, updated_at);

CREATE INDEX IF NOT EXISTS idx_dict_pub_letter_day
  ON dictionary_words (is_published, first_letter, day_group, word);

-- Refresh SQLite query planner statistics so D1 always picks the new covering indexes
PRAGMA optimize;
