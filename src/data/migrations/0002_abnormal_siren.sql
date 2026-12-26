-- Custom SQL migration file, put your code below! --
-- Data migration (ADR-011): only INSERT and UPDATE.
INSERT INTO `memberships` (`team_id`, `player_id`, `is_active`) SELECT `team_id`, `id`, `is_active` FROM `players`;
