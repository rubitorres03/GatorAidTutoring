-- =====================================================================
-- Adds the gamification counters and levels to ACCOUNT so an existing
-- database matches db/schema.sql without being rebuilt.
-- Run once against the target database, for example:
--   mysql -u <user> -p team_app_test < db/migrations/add_account_game_stats.sql
-- Existing rows get 0 in each new column.
-- =====================================================================

ALTER TABLE ACCOUNT
    ADD COLUMN num_sessions  INT UNSIGNED  NOT NULL DEFAULT 0 AFTER account_bio,
    ADD COLUMN num_hour      INT UNSIGNED  NOT NULL DEFAULT 0 AFTER num_sessions,
    ADD COLUMN session_lvl   INT UNSIGNED  NOT NULL DEFAULT 0 AFTER num_hour,
    ADD COLUMN time_lvl      INT UNSIGNED  NOT NULL DEFAULT 0 AFTER session_lvl;
