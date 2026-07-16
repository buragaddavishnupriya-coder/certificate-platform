import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://pkrdghdbwanfjtjlrdrl.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_6tbibsOfgDxxGKOX59EAvg_I2_od5Li';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testConnection() {
  console.log("Querying users table...");
  const { data, error } = await supabase.from('users').select('*');
  
  if (error) {
    console.error("Error querying database:", error.message);
  } else {
    console.log("Success! Found", data.length, "users.");
    console.log(data);
  }
}

testConnection();
