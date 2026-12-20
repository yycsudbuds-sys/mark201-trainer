// Public configuration. No secrets live here: the Supabase key below is a publishable key, meant to ship in the
// page. Row level security and server functions decide what it can do.
export const SUPABASE_URL = 'https://znzfmpuzmqfcbngmtcch.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_p4AwjYmCgNsRmw6o5U6lgg_KBNLVrZc';
// Legacy JWT anon key. Supabase retires these at the end of 2026. Kept for one release as a fallback while the
// publishable key is verified on the live site; app/sync.js only uses it if the publishable key is refused.
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpuemZtcHV6bXFmY2JuZ210Y2NoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMyMTQ0OTQsImV4cCI6MjEwODc5MDQ5NH0.90_vVNu0GDlD80CqxvZlwR5b5Mmymzlja7ntcUTgB4U';
// Bumped every V3 phase. The server's app_meta.min_client tells older clients to refresh (app/version.js).
export const APP_VERSION = 3;
