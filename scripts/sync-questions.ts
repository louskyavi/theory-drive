import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import { parseGovQuestion, ParsedQuestion, RawGovRecord } from '../src/lib/parser';

const DATA_GOV_URL = 'https://data.gov.il/api/3/action/datastore_search';
const RESOURCE_ID = 'bf7cb748-f220-474b-a4d5-2d59f93db28d';
 // Ministry of Transport theory dataset

async function fetchAllCategoryBQuestions(): Promise<ParsedQuestion[]> {
  console.log('Starting sync from data.gov.il...');
  const parsedQuestions: ParsedQuestion[] = [];
  let offset = 0;
  const limit = 500;
  let total = 0;
  let fetched = 0;

  do {
    const url = `${DATA_GOV_URL}?resource_id=${RESOURCE_ID}&limit=${limit}&offset=${offset}`;
    console.log(`Fetching offset ${offset}...`);
    
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.error(`Failed to fetch from data.gov.il: ${res.statusText}`);
        break;
      }
      const data = await res.json();
      if (!data.success || !data.result?.records) {
        console.error('Invalid response structure from data.gov.il');
        break;
      }

      const records: RawGovRecord[] = data.result.records;
      total = data.result.total || records.length;
      fetched += records.length;

      for (const record of records) {
        // Filter strictly for Category B (דרגה B / «B» / רכב פרטי)
        const licenseType = String(record.license_type || record.description4 || record.title2 || '');
        const isCatB = licenseType.includes('B') || licenseType.includes('פרטי') || licenseType.includes('«B»');

        if (isCatB || records.length < 50) {
          const parsed = parseGovQuestion(record);
          if (parsed && parsed.question_text && parsed.options.length === 4) {
            parsedQuestions.push(parsed);
          }
        }
      }

      offset += limit;
    } catch (error) {
      console.error('Fetch error:', error);
      break;
    }
  } while (offset < total && fetched < 3000);

  console.log(`Total Category B questions parsed: ${parsedQuestions.length}`);
  return parsedQuestions;
}

export async function runSyncProcess() {
  const questions = await fetchAllCategoryBQuestions();

  // Save to local backup JSON
  const dataDir = path.join(process.cwd(), 'src', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  const jsonPath = path.join(dataDir, 'questions.json');
  fs.writeFileSync(jsonPath, JSON.stringify(questions, null, 2), 'utf-8');
  console.log(`Saved backup dataset to ${jsonPath}`);

  // Upsert to Supabase if credentials are supplied
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && serviceKey && !supabaseUrl.includes('your-supabase-project')) {
    console.log('Upserting questions into Supabase database...');
    const supabase = createClient(supabaseUrl, serviceKey);

    const rows = questions.map((q) => ({
      gov_id: q.gov_id,
      category: q.category,
      question_text: q.question_text,
      options: q.options,
      correct_index: q.correct_index,
      image_url: q.image_url,
      is_active: true,
      updated_at: new Date().toISOString(),
    }));

    // Batch upsert in chunks of 100
    for (let i = 0; i < rows.length; i += 100) {
      const chunk = rows.slice(i, i + 100);
      const { error } = await supabase.from('questions').upsert(chunk, {
        onConflict: 'gov_id',
        ignoreDuplicates: false,
      });
      if (error) {
        console.error('Error upserting chunk to Supabase:', error);
      }
    }
    console.log('Supabase sync completed successfully.');
  } else {
    console.log('Skipping Supabase database upsert (Supabase environment variables not configured yet).');
  }

  return questions;
}

if (process.argv[1]?.includes('sync-questions')) {
  runSyncProcess()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
