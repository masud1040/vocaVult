import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ubyufjqrouuaurfdbvfe.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVieXVmanFyb3V1YXVyZmRidmZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA3MzUzNjgsImV4cCI6MjA4NjMxMTM2OH0.LeOAFJpxtSulVMkpy0htpjMaENDtGnYegEHRepDIIXI';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);