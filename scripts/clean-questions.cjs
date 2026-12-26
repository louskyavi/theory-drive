const fs = require('fs');
const path = require('path');

const filePath = path.join('src', 'data', 'questions.json');
const backupPath = path.join('src', 'data', 'questions.backup.json');

const raw = fs.readFileSync(filePath, 'utf8');
const questions = JSON.parse(raw);

// Save a safety backup first
fs.writeFileSync(backupPath, raw, 'utf8');

let cleanedCount = 0;

const cleaned = questions.map((q) => {
  if (!q.question_text) return q;

  let text = q.question_text;

  // 1. Remove everything from "הצג תשובה נכונה" onwards
  if (text.includes('הצג תשובה נכונה')) {
    text = text.split('הצג תשובה נכונה')[0];
  }

  // 2. Remove the leading question number (e.g., "1759. ")
  text = text.replace(/^\s*\d+\.\s*/, '');

  // 3. Remove each embedded option text if present at the end of the question
  if (Array.isArray(q.options)) {
    for (const opt of q.options) {
      const cleanOpt = (opt || '').trim();
      if (cleanOpt && text.includes(cleanOpt)) {
        text = text.replace(cleanOpt, '');
      }
    }
  }

  // 4. Extra safeguard: if there's a question mark followed by trailing junk, trim to the last '?'
  // (Only if the trimmed question is reasonably long)
  const lastQ = text.lastIndexOf('?');
  if (lastQ > 10 && lastQ < text.length - 1) {
    text = text.slice(0, lastQ + 1);
  }

  // Clean up extra whitespace
  text = text.replace(/\s+/g, ' ').trim();

  if (text !== q.question_text) cleanedCount++;

  return {
    ...q,
    question_text: text,
  };
});

fs.writeFileSync(filePath, JSON.stringify(cleaned, null, 2), 'utf8');

console.log(`Done! Backed up original to ${backupPath}`);
console.log(`Cleaned ${cleanedCount} / ${questions.length} questions.`);
console.log('\nSample result (first 3):');
cleaned.slice(0, 3).forEach((q, i) => {
  console.log(`${i + 1}. [${q.category}] ${q.question_text}`);
});
