// Public configuration. No secrets live here: the Supabase key below is a publishable key, meant to ship in the
// page. Row level security and server functions decide what it can do.
export const SUPABASE_URL = 'https://znzfmpuzmqfcbngmtcch.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_p4AwjYmCgNsRmw6o5U6lgg_KBNLVrZc';
// (The legacy JWT anon key was removed on 2026-12-19, after the publishable key was verified on the live site.
// Supabase retires legacy keys at the end of 2026.)
// Bumped every V3 phase. The server's app_meta.min_client tells older clients to refresh (app/version.js).
export const APP_VERSION = 7;
