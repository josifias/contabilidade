// Cliente Supabase compartilhado por todo o app.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../config/env.js";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
