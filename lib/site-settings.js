export const DEFAULT_SITE_SETTINGS = {
  availability: "available",
  availabilityLabel: "MANAGEMENT • MODERATION • QA TESTING",
  heroDescription: "focused on helping online communities run smoothly, supporting their members, and testing game experiences with care.",
  aboutLead: "They’re built through communication, trust, quality, and responsibility.",
  announcementEnabled: false,
  announcement: ""
};

export async function ensureSiteSettings(sql) {
  await sql`
    CREATE TABLE IF NOT EXISTS portfolio_site_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available', 'limited', 'unavailable')),
      availability_label VARCHAR(120) NOT NULL DEFAULT 'Currently available for opportunities',
      hero_description VARCHAR(500) NOT NULL,
      about_lead VARCHAR(300) NOT NULL,
      announcement_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      announcement VARCHAR(500) NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`
    INSERT INTO portfolio_site_settings
      (id, availability, availability_label, hero_description, about_lead, announcement_enabled, announcement)
    VALUES
      (1, ${DEFAULT_SITE_SETTINGS.availability}, ${DEFAULT_SITE_SETTINGS.availabilityLabel},
       ${DEFAULT_SITE_SETTINGS.heroDescription}, ${DEFAULT_SITE_SETTINGS.aboutLead}, FALSE, '')
    ON CONFLICT (id) DO NOTHING
  `;
  // Upgrade the original seed copy without overwriting owner-customized text.
  await sql`
    UPDATE portfolio_site_settings
    SET hero_description = ${DEFAULT_SITE_SETTINGS.heroDescription}
    WHERE id = 1
      AND hero_description = ${"I’m rz0vn — focused on helping online communities run smoothly, supporting their members, and testing game experiences with care."}
  `;
}

export async function readSiteSettings(sql) {
  const [row] = await sql`
    SELECT availability, availability_label AS "availabilityLabel",
           hero_description AS "heroDescription", about_lead AS "aboutLead",
           announcement_enabled AS "announcementEnabled", announcement
    FROM portfolio_site_settings WHERE id = 1
  `;
  return row || DEFAULT_SITE_SETTINGS;
}
