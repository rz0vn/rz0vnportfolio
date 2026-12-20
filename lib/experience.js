import { getSql } from "./db.js";

export const INITIAL_EXPERIENCE = [
  {
    id: "toybox", title: "TOYBOX", status: "current", category: "MODERATION",
    orgUrl: "https://discord.gg/toyboxofficial",
    description: "I am currently working for ToyBox and My resposibility is to help moderate their discord server and support players in-game whenever it is needed.",
    period: "12/09/2026 – Present", role: "Discord Moderation & In-Game Support",
    imageKey: "toybox", imagePath: "/toyboxwork1.webp", sortOrder: 1
  },
  {
    id: "rise", title: "Rise", status: "current", category: "MODERATION",
    orgUrl: "https://www.xrise.org/",
    description: "I am currently working for this website as a moderator. My job is to help moderate their website whenever it is necessary.",
    period: "12/02/2026 – Present", role: "Website Moderation",
    imageKey: "rise", imagePath: "/images/risework1.webp", sortOrder: 2
  },
  {
    id: "takla-studios", title: "Takla Studios", status: "current", category: "MODERATION & QA",
    orgUrl: "https://discord.gg/F6C2BFqKn6",
    description: "I am currently working for this server as a moderator and QA Tester. My job is to help moderate their server and test their upcoming updates whenever it is necessary.",
    period: "Estimated for about 1-2 years – Present", role: "Discord Moderation & QA Testing",
    imageKey: "takla-studios", imagePath: "/taklastudioswork1.webp", sortOrder: 3
  },
  {
    id: "takla-production", title: "Takla Production", status: "current", category: "MODERATION & QA",
    orgUrl: "https://discord.gg/rHjTSMrmt8",
    description: "I am currently working for this server as a moderator and QA Tester. My job is to help moderate their server and test their upcoming updates whenever it is necessary.",
    period: "Estimated for about 1-2 years – Present", role: "Discord Moderation & QA Testing",
    imageKey: "takla-production", imagePath: "/taklaproductionswork1.webp", sortOrder: 4
  },
  {
    id: "sailor-piece", title: "Sailor Piece", status: "past", category: "MANAGEMENT & MODERATION",
    orgUrl: "https://discord.gg/sailorpiece",
    description: "Before I retired from Sailor Piece, The roles I held was Art Manager & Senior Moderator. As an Art Manager, My job was to manage the artists and review art applications. If they passed, I was to accept them. As a Senior Moderator, My job was to moderate their discord server.",
    period: "7-8 Months", role: "Management & Discord Moderation",
    imageKey: "sailor-piece", imagePath: "/sailorpiecework1.png", sortOrder: 1
  },
  {
    id: "atlantic-studios", title: "Atlantic Studios", status: "past", category: "QA TESTING",
    orgUrl: "", description: "Before I retired from Atlantic Studio's, The role I held was QA Tester. As a QA Tester, My job was to test any of their games whenever it was necessary.",
    period: "1-2 Months", role: "QA Testing",
    imageKey: "atlantic-studios", imagePath: "/atlantic-studios.jpg", sortOrder: 2
  },
  {
    id: "hood-modded", title: "Hood Modded", status: "past", category: "QA TESTING",
    orgUrl: "https://discord.gg/hoodmodded",
    description: "Before I retired from Hood Modded, The role I held was QA Tester. As a QA Tester, My job was to test their upcoming updates for their game.",
    period: "1-2 Months", role: "QA Testing",
    imageKey: "hood-modded", imagePath: "/hoodmoddedwork1.webp", sortOrder: 3
  }
];

export async function ensureExperienceTable(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS portfolio_experience (
      id TEXT PRIMARY KEY,
      title VARCHAR(100) NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('current', 'past')),
      category VARCHAR(120) NOT NULL DEFAULT '',
      org_url TEXT NOT NULL DEFAULT '',
      description VARCHAR(2000) NOT NULL DEFAULT '',
      case_study_overview VARCHAR(2000) NOT NULL DEFAULT '',
      case_study_responsibilities VARCHAR(2000) NOT NULL DEFAULT '',
      case_study_outcomes VARCHAR(2000) NOT NULL DEFAULT '',
      period VARCHAR(120) NOT NULL DEFAULT '',
      role VARCHAR(160) NOT NULL DEFAULT '',
      image_key VARCHAR(80) NOT NULL DEFAULT '',
      image_path VARCHAR(500) NOT NULL DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`ALTER TABLE portfolio_experience ADD COLUMN IF NOT EXISTS case_study_overview VARCHAR(2000) NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE portfolio_experience ADD COLUMN IF NOT EXISTS case_study_responsibilities VARCHAR(2000) NOT NULL DEFAULT ''`;
  await sql`ALTER TABLE portfolio_experience ADD COLUMN IF NOT EXISTS case_study_outcomes VARCHAR(2000) NOT NULL DEFAULT ''`;

  await sql`
    CREATE TABLE IF NOT EXISTS portfolio_experience_meta (
      key TEXT PRIMARY KEY,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  const [seed] = await sql`
    SELECT key FROM portfolio_experience_meta WHERE key = 'initial_seed_v1'
  `;
  if (!seed) {
    for (const item of INITIAL_EXPERIENCE) {
      await sql`
        INSERT INTO portfolio_experience
          (id, title, status, category, org_url, description, period, role, image_key, image_path, sort_order)
        VALUES
          (${item.id}, ${item.title}, ${item.status}, ${item.category}, ${item.orgUrl},
           ${item.description}, ${item.period}, ${item.role}, ${item.imageKey},
           ${item.imagePath}, ${item.sortOrder})
        ON CONFLICT (id) DO NOTHING
      `;
    }
    await sql`
      INSERT INTO portfolio_experience_meta (key)
      VALUES ('initial_seed_v1')
      ON CONFLICT (key) DO NOTHING
    `;
  }
}

export const EXPERIENCE_SELECT = sql => sql`
  SELECT id, title, status, category, org_url AS "orgUrl",
         description, case_study_overview AS "caseStudyOverview",
         case_study_responsibilities AS "caseStudyResponsibilities",
         case_study_outcomes AS "caseStudyOutcomes", period, role, image_key AS "imageKey",
         image_path AS "imagePath", sort_order AS "sortOrder"
  FROM portfolio_experience
`;
