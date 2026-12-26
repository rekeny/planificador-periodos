CREATE TABLE `memberships` (
	`team_id` integer NOT NULL,
	`player_id` integer NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	PRIMARY KEY(`team_id`, `player_id`),
	FOREIGN KEY (`team_id`) REFERENCES `teams`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `memberships_player_id_idx` ON `memberships` (`player_id`);