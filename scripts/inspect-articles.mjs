import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function inspectArticles() {
  const { data, error } = await supabase
    .from('articles')
    .select('id, title, slug, content, summary, status, created_at')
    .order('created_at', { ascending: false })
    .limit(5);

  if (error) {
    console.error('Error fetching articles:', error);
    return;
  }

  console.log(`Found ${data.length} articles:`);
  data.forEach((art, index) => {
    console.log(`\n--- Article #${index + 1} ---`);
    console.log(`ID: ${art.id}`);
    console.log(`Title: ${art.title}`);
    console.log(`Slug: ${art.slug}`);
    console.log(`Status: ${art.status}`);
    console.log(`Summary: ${art.summary}`);
    console.log(`Content Length: ${art.content ? art.content.length : 0}`);
    console.log(`Content Exact Value: ${JSON.stringify(art.content)}`);
  });
}

inspectArticles();
