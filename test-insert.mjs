import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testInsert() {
  console.log("Attempting to insert a dummy certificate...");
  const newCert = {
    owner_id: '11db61ec-16d4-41af-8b4f-e73516c2edae', // Just a placeholder UUID (Alice's ID from earlier)
    title: 'Test',
    issued_by: 'Test',
    date: '2026-01-01',
    status: 'PENDING'
  };

  const { data, error } = await supabase.from('certificates').insert([newCert]).select();
  if (error) {
    console.error("Supabase Error:", error);
  } else {
    console.log("Success! Inserted:", data);
  }
}

testInsert();
