CREATE TABLE `results` (
	`course` text NOT NULL,
	`nickname` text NOT NULL,
	`time` integer NOT NULL,
	`run` text NOT NULL,
	PRIMARY KEY(`course`, `nickname`)
);
