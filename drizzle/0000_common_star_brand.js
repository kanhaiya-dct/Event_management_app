export default `CREATE TABLE \`events\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`title\` text NOT NULL,
	\`description\` text NOT NULL,
	\`date\` text NOT NULL,
	\`location\` text NOT NULL,
	\`type\` text DEFAULT 'Other' NOT NULL,
	\`image_url\` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE \`registrations\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`user_id\` integer NOT NULL,
	\`event_id\` integer NOT NULL,
	\`status\` text DEFAULT 'pending' NOT NULL,
	\`linkedin_profile\` text,
	\`github_profile\` text,
	\`qr_code_data\` text,
	\`created_at\` text DEFAULT '2026-04-27T10:41:30.409Z' NOT NULL,
	FOREIGN KEY (\`user_id\`) REFERENCES \`users\`(\`id\`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (\`event_id\`) REFERENCES \`events\`(\`id\`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE \`users\` (
	\`id\` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	\`name\` text NOT NULL,
	\`email\` text NOT NULL,
	\`phone\` text NOT NULL,
	\`password\` text NOT NULL,
	\`role\` text DEFAULT 'user' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX \`users_email_unique\` ON \`users\` (\`email\`);`;
