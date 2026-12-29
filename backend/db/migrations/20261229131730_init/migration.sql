-- IF NOT EXISTS was added by hand: databases made before migrations were used
-- already have these tables, and must keep them and their data.
CREATE TABLE IF NOT EXISTS `attendance` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`child_id` integer NOT NULL,
	`date` text NOT NULL,
	`status` text NOT NULL,
	CONSTRAINT `fk_attendance_child_id_children_id_fk` FOREIGN KEY (`child_id`) REFERENCES `children`(`id`) ON DELETE CASCADE,
	CONSTRAINT `attendance_child_date_unique` UNIQUE(`child_id`,`date`),
	CONSTRAINT "attendance_date_format" CHECK("date" GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
	CONSTRAINT "attendance_status_allowed" CHECK("status" IN ('Present', 'Absent', 'On leave'))
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `children` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL,
	`class_id` integer NOT NULL,
	CONSTRAINT `fk_children_class_id_classes_id_fk` FOREIGN KEY (`class_id`) REFERENCES `classes`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `classes` (
	`id` integer PRIMARY KEY AUTOINCREMENT,
	`name` text NOT NULL UNIQUE,
	`teacher_name` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `idx_children_class_id` ON `children` (`class_id`);