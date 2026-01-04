import { createClient } from '@supabase/supabase-js';

// Initialize database client
const supabaseUrl = 'https://pjflxadnzyymjlhgdgzk.databasepad.com';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImZiOGY2NjdmLTAxYTYtNDQ3OC04MDQ4LWIzOGU3ZTdkYjM1ZCJ9.eyJwcm9qZWN0SWQiOiJwamZseGFkbnp5eW1qbGhnZGd6ayIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzY3NTMzMjExLCJleHAiOjIwODI4OTMyMTEsImlzcyI6ImZhbW91cy5kYXRhYmFzZXBhZCIsImF1ZCI6ImZhbW91cy5jbGllbnRzIn0.wSwkxGxJjx_vyI9_mN3v7TbCPR-vpQXvaBct1i4ho-8';
const supabase = createClient(supabaseUrl, supabaseKey);

// OpenAI API Configuration
export const OPENAI_API_KEY = import.meta.env.VITE_OPENAI_API_KEY || 'YOUR_OPENAI_API_KEY_HERE';
export const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// Edge function URL for streaming
export const EDGE_FUNCTION_URL = `${supabaseUrl}/functions/v1`;
export const SUPABASE_KEY = supabaseKey;

export { supabase };
