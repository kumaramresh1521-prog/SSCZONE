-- SSCZone English Studio & Dictionary Schema (Cloudflare D1 / SQLite)
-- Completely isolated from Supabase core SSCZone tables.

CREATE TABLE IF NOT EXISTS dictionary_words (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  word TEXT NOT NULL,
  first_letter TEXT NOT NULL,
  pos TEXT NOT NULL DEFAULT 'Noun',
  pronunciation_hi TEXT NOT NULL DEFAULT '',
  ipa TEXT NOT NULL DEFAULT '',
  hindi_meaning TEXT NOT NULL DEFAULT '',
  definition TEXT NOT NULL DEFAULT '',
  hinglish_trick TEXT NOT NULL DEFAULT '',
  synonyms_json TEXT NOT NULL DEFAULT '[]',
  antonyms_json TEXT NOT NULL DEFAULT '[]',
  example TEXT NOT NULL DEFAULT '',
  examples_bilingual_json TEXT NOT NULL DEFAULT '[]',
  usage_note TEXT NOT NULL DEFAULT '',
  word_family_json TEXT NOT NULL DEFAULT '[]',
  image_url TEXT NOT NULL DEFAULT '',
  audio_url TEXT NOT NULL DEFAULT '',
  exam_tag TEXT NOT NULL DEFAULT 'SSC CGL / CHSL',
  category TEXT NOT NULL DEFAULT 'daily',
  day_group INTEGER NOT NULL DEFAULT 0,
  date_label TEXT NOT NULL DEFAULT '',
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_dict_day_pub
  ON dictionary_words (is_published, day_group, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_dict_cat_pub
  ON dictionary_words (category, is_published, word);

-- Optimized covering indexes (prevents full-table scans on D1 Free Tier):
-- 1. prev/next word lookup on /words/:slug (1 row instead of ~1,570)
CREATE INDEX IF NOT EXISTS idx_dict_pub_word_lower
  ON dictionary_words (is_published, lower(word), slug, word);

-- 2. /words?letter=X browsing + GROUP BY first_letter + COUNT(*) covering index
CREATE INDEX IF NOT EXISTS idx_dict_pub_letter_nocase
  ON dictionary_words (is_published, first_letter, word COLLATE NOCASE);

-- 3. /words (ALL) alphabetical browsing without full-table sort
CREATE INDEX IF NOT EXISTS idx_dict_pub_word_nocase
  ON dictionary_words (is_published, word COLLATE NOCASE);

-- 4. /sitemap-slugs & linkedSlugs covering index (zero table lookups)
CREATE INDEX IF NOT EXISTS idx_dict_pub_slug_upd
  ON dictionary_words (is_published, slug, updated_at);

-- 5. Related words by first_letter (8 rows instead of 61+)
CREATE INDEX IF NOT EXISTS idx_dict_pub_letter_day
  ON dictionary_words (is_published, first_letter, day_group, word);

CREATE TABLE IF NOT EXISTS editorial_passages (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Economy & Tech',
  level TEXT NOT NULL DEFAULT 'Moderate',
  exam_fit TEXT NOT NULL DEFAULT 'SSC CGL Tier 2 · IBPS PO',
  read_time TEXT NOT NULL DEFAULT '3 min read',
  date_label TEXT NOT NULL DEFAULT '',
  paragraphs_json TEXT NOT NULL DEFAULT '[]',
  hindi_summary TEXT NOT NULL DEFAULT '',
  vocab_json TEXT NOT NULL DEFAULT '[]',
  questions_json TEXT NOT NULL DEFAULT '[]',
  is_published INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_passages_pub_sort
  ON editorial_passages (is_published, sort_order, created_at DESC);

CREATE TABLE IF NOT EXISTS english_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS english_questions (
  id TEXT PRIMARY KEY,
  topic_title TEXT NOT NULL,
  topic_slug TEXT NOT NULL DEFAULT 'ssc-synonym',
  question_text TEXT NOT NULL,
  options_json TEXT NOT NULL DEFAULT '[]',
  correct_index INTEGER NOT NULL DEFAULT 0,
  explanation TEXT NOT NULL DEFAULT '',
  exam_tag TEXT NOT NULL DEFAULT 'SSC CGL Practice',
  difficulty TEXT NOT NULL DEFAULT 'medium',
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_eng_q_pub_created
  ON english_questions (is_published, created_at DESC);

CREATE TABLE IF NOT EXISTS english_lists (
  id TEXT PRIMARY KEY,
  list_type TEXT NOT NULL,
  title TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_eng_lists_type_pub
  ON english_lists (list_type, is_published, sort_order, title);
