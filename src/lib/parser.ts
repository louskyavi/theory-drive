import * as cheerio from 'cheerio';

export interface RawGovRecord {
  _id?: number | string;
  id?: number | string;
  gov_id?: string;
  title2?: string;
  description4?: string;
  title?: string;
  category?: string;
  subject?: string;
  license_type?: string;
  [key: string]: any;
}

export interface ParsedQuestion {
  gov_id: string;
  category: string;
  question_text: string;
  options: string[];
  correct_index: number;
  image_url: string | null;
}

export function mapCategory(rawCat: string | undefined): string {
  if (!rawCat) return 'חוקי תנועה';
  const cat = rawCat.trim();
  if (cat.includes('תמרור') || cat.includes('שלט')) return 'תמרורים';
  if (cat.includes('בטיחות')) return 'בטיחות';
  if (cat.includes('רכב') || cat.includes('מכאני') || cat.includes('מנוע')) return 'הכרת הרכב';
  return 'חוקי תנועה';
}

export function parseGovQuestion(record: RawGovRecord): ParsedQuestion | null {
  try {
    const govId = String(record.gov_id || record._id || record.id || '').trim();
    if (!govId) return null;

    const htmlContent = [
      record.title2,
      record.description4,
      record.title,
      record.question_text,
    ]
      .filter(Boolean)
      .join(' ');

    if (!htmlContent) return null;

    const $ = cheerio.load(htmlContent);

    // Extract image URL if present
    let imageUrl: string | null = null;
    const imgElement = $('img');
    if (imgElement.length > 0) {
      const src = imgElement.attr('src');
      if (src) {
        imageUrl = src.startsWith('http') ? src : `https://data.gov.il${src.startsWith('/') ? '' : '/'}${src}`;
      }
    }

    // Clean image tags from HTML before text processing
    $('img').remove();

    // Extract Question Text
    let questionText = '';
    const qTextElem = $('.question-title, h2, h3, .title, p.question').first();
    if (qTextElem.length > 0) {
      questionText = qTextElem.text().trim();
    } else {
      // Fallback to top text before options
      questionText = $.text().split(/\n|1\.|2\.|3\.|4\./)[0].trim();
    }

    if (!questionText) {
      questionText = $.text().trim().slice(0, 200);
    }

    // Extract 4 Options & Correct Answer Index
    const options: string[] = [];
    let correctIndex = 0;

    // Check for explicit option elements or lists
    const optionElements = $('.option, li, .ans, .answer, [class*="ans"]');
    if (optionElements.length >= 4) {
      optionElements.slice(0, 4).each((idx, elem) => {
        const text = $(elem).text().replace(/^[1-4][\.\)]\s*/, '').trim();
        options.push(text);
        if ($(elem).hasClass('correct') || $(elem).find('.correct').length > 0 || $(elem).attr('id')?.includes('correct')) {
          correctIndex = idx;
        }
      });
    }

    // Fallback parsing if options array has less than 4 items
    if (options.length < 4) {
      const fullText = $.text();
      const matches = fullText.split(/(?:^|\n|\s)[1-4][\.\)]\s*/);
      if (matches.length >= 5) {
        for (let i = 1; i <= 4; i++) {
          options.push(matches[i]?.trim() || `אפשרות ${i}`);
        }
      }
    }

    // Ensure strictly 4 options
    while (options.length < 4) {
      options.push(`תשובה ${options.length + 1}`);
    }
    const finalOptions = options.slice(0, 4);

    // Detect correct index from record fields if present
    if (typeof record.correctAnswer === 'number') {
      correctIndex = record.correctAnswer;
    } else if (typeof record.correct_ans === 'string') {
      const parsedNum = parseInt(record.correct_ans, 10);
      if (!isNaN(parsedNum) && parsedNum >= 0 && parsedNum <= 3) {
        correctIndex = parsedNum;
      }
    }

    const category = mapCategory(record.category || record.subject);

    return {
      gov_id: govId,
      category,
      question_text: questionText,
      options: finalOptions,
      correct_index: Math.min(Math.max(0, correctIndex), 3),
      image_url: imageUrl,
    };
  } catch (err) {
    console.error('Error parsing question record:', err);
    return null;
  }
}
