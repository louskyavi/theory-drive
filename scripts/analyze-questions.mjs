import fs from 'fs';
import path from 'path';

const questionsPath = path.resolve('src/data/questions.json');
const guidesPath = path.resolve('src/data/study-guides.ts');

const allQuestions = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));
const target = allQuestions.filter((q) => q.category !== 'תמרורים');

// Helper: clean question stem (strip license footer & duplicated options when possible)
function extractStem(q) {
  let raw = String(q.question_text || '');
  const footerIdx = raw.indexOf('הצג תשובה נכונה');
  if (footerIdx !== -1) raw = raw.slice(0, footerIdx);
  // Strip leading question number e.g. "1759. "
  raw = raw.replace(/^\s*\d+\.?\s*/, '');
  // If options[0] appears inside raw, cut before it to isolate the question itself
  if (Array.isArray(q.options) && q.options[0] && q.options[0].length > 5) {
    const optIdx = raw.indexOf(q.options[0]);
    if (optIdx > 10) raw = raw.slice(0, optIdx);
  }
  return raw.replace(/\s+/g, ' ').trim();
}

// Helper: detect license tags (note: gov.il uses Cyrillic В U+0412 in addition to Latin B!)
function getLicenseTags(q) {
  const txt = String(q.question_text || '');
  const matches = [...txt.matchAll(/«([^»]+)»/g)].map((m) => m[1].trim());
  const norm = matches.map((t) => (t === 'В' || t === 'Β' ? 'B' : t)); // Cyrillic/Greek B -> Latin B
  return [...new Set(norm)];
}

// 1. Data quality overview
const byCat = {};
const byCorrectIdx = {};
let shortTextCount = 0;
let catBCount = 0;
let otherOnlyCount = 0;
let noTagCount = 0;
const licenseCounts = {};

const enriched = target.map((q) => {
  const stem = extractStem(q);
  const fullText = `${stem} ${Array.isArray(q.options) ? q.options.join(' ') : ''}`;
  const tags = getLicenseTags(q);
  const isCatB = tags.includes('B');
  const isShort = stem.length < 10;

  byCat[q.category] = (byCat[q.category] || 0) + 1;
  byCorrectIdx[q.correct_index] = (byCorrectIdx[q.correct_index] || 0) + 1;
  if (isShort) shortTextCount++;
  if (isCatB) catBCount++;
  else if (tags.length > 0) otherOnlyCount++;
  else noTagCount++;
  for (const t of tags) licenseCounts[t] = (licenseCounts[t] || 0) + 1;

  return { ...q, stem, fullText, tags, isCatB, isShort };
});

// 2. Granular Hebrew sub-topic definitions per category
// Priority-ordered regex rules matching stem first (weight), falling back to fullText.
const SUBTOPICS = {
  'חוקי תנועה': [
    { name: 'חניה, עצירה והעמדה (כולל מרחקים)', regex: /חני(ה|יה|ית)|להחנות|לחנות|עמיד(ה|ת)|העמד(ה|ת)|אבני שפה|מדרכה|ברז כיבוי|כחול-לבן|אדום-לבן|אדום-צהוב/i, guideMatch: 'מרחקי עצירה, העמדה וחניה אסורים' },
    { name: 'עקיפה ומעבר מימין', regex: /עקיפ(ה|ת)|לעקוף|עוקף|נעקף|מעבר מימין/i, guideMatch: 'כללי עקיפה ועבירות אסורות בעקיפה' },
    { name: 'זכות קדימה וצמתים', regex: /זכות קדימה|צומת|צמתים|מעגל תנועה|כיכר|מדרג הציות|דרך צרה|שיפוע/i, guideMatch: 'מדרג הציות וזכות קדימה בצמתים' },
    { name: 'פניות, פרסה ונתיבים', regex: /פני(ה|יה|ית)\s*(ימינה|שמאלה|פרסה)|לפנות|פרסה|בחירת נתיב|נתיב|חד-סטרי|דו-סטרי|השתלבות|סיבוב|נסיעה לאחור|רוורס|רברס/i, guideMatch: 'פניות, בחירת נתיבים ופניית פרסה' },
    { name: 'מהירות מותרת וסוגי דרכים', regex: /מהירות|קמ"ש|דרך מהירה|דרך עירונית|דרך שאינה עירונית|שטח הפרדה|מיתון תנועה|רחוב משולב/i, guideMatch: 'מהירויות מותרות לפי סוג דרך' },
    { name: 'מפגש מסילת ברזל ורכבת', regex: /מסילת ברזל|רכבת|מחסום/i, guideMatch: 'מפגש מסילת ברזל ורכבת מקומית' },
    { name: 'נהג חדש, צעיר ומלווה', regex: /נהג חדש|מלווה|נהג צעיר|דרגות רישיון|רישיון נהיגה|ליווי|הגבלת נוסעים|פסילת רישיון|נקודות/i, guideMatch: 'נהג חדש, נהג צעיר וחובת מלווה' },
    { name: 'חובות נהיגה בתחבורה ציבורית (אוטובוס/מונית - לרוב D)', regex: /אוטובוס|נוסע(ים)? באוטובוס|כרטיסן|מונית|קווי? שירות|נתיב.{0,8}תחבורה ציבורית|נת"צ|מסיע/i, guideMatch: null },
    { name: 'רכב משא, מטען, גרירה ומשקלים (לרוב C/C1)', regex: /רכב משא|מטען|משקל כולל|סרן|גרור|גריר(ה|ת)|גורר|עומס|קשירת מטען|ממדי|אורך רכב|גובה רכב|רוחב רכב|טכוגרף|רמפה/i, guideMatch: null },
    { name: 'שעות נהיגה ומנוחה (נהגים מקצועיים)', regex: /שעות נהיגה|מנוחה|נהיגה רצופה|הפסקה.{0,12}נהיגה/i, guideMatch: null },
    { name: 'תאורה, אורות ואיתות (חוקים)', regex: /אורות|פנסי|אור מעבר|אור דרך|אור ערפל|איתות|לאותת|זמן תאורה|1 בנובמבר|31 במרץ/i, guideMatch: 'מערכת התאורה, מגבים ושדה ראייה' },
    { name: 'רכב ביטחון, משטרה וציות להוראות', regex: /רכב ביטחון|משטרה|שוטר|אמבולנס|כיבוי אש|מכבי אש|פקח|הוראת שוטר/i, guideMatch: 'מדרג הציות וזכות קדימה בצמתים' },
    { name: 'רישוי רכב, ביטוח ומסמכים / מבנה', regex: /ביטוח|טסט|רישיון רכב|רישוי|מסמכי|לוחית רישוי|שינוי מבנה|דוח|עבירה|הודעה|בדיקת תקינות|מכון/i, guideMatch: 'ציוד בטיחות חובה ומסמכי רכב' },
    { name: 'אופנועים, טרקטור ואופניים חשמליים (תקנות ייעודיות)', regex: /אופנוע|רכב דו-גלגלי|קסדה|טרקטור|מכונה ניידת|קלנועית|קורקינט|אופניים חשמליים|אופנוע.{0,6}נוסע/i, guideMatch: null },
    { name: 'חגורות, ילדים, שימוש בטלפון ואלכוהול (תקנות)', regex: /חגור(ה|ות)|מושב בטיחות|בוסטר|טלפון|נייד|דיבורית|אלכוהול|שיכור|שכרות|סמים|משקפי|משקה משכר|אוזניות/i, guideMatch: 'חגורות בטיחות, כריות אוויר וריסון ילדים' },
    { name: 'תאונות דרכים, עזרה והתנהגות באירוע חירום', regex: /תאונ(ה|ות)|נפגע|פצוע|אפוד זוהר|משולש אזהרה|שול(יים)?|הצלה|עצור.{0,10}תקלה|תקלה ברכב|חילוץ/i, guideMatch: 'התנהגות בתקלת רכב, עצירת חירום ותאונות' },
    { name: 'שמירת מרחק ומהירות תגובה (בחוק)', regex: /שמירת מרחק|מרחק בטוח|ריווח|רווח|שניות|בלימה|עצירה|האטה/i, guideMatch: 'שמירת מרחק, זמן תגובה ומרחק עצירה' },
    { name: 'צמיגים, בלמים ותקינות מכאנית (תקנות)', regex: /בלם|בלמים|בלימה|לחץ אוויר|צמיג|חריצי|הגה|עשן|מגבים|מראות|לוח מחוונים|צופר|רעש/i, guideMatch: 'צמיגים, לחץ אוויר וגלגלים' },
    { name: 'מושגי יסוד והגדרות בפקודת התעבורה', regex: /מהו|מהי|הגדר(ה|ת)|פירוש|מה כולל|איזה רכב הוא|נחשב|דרך|כביש|שביל|מדרכה|רחוב|שטח|עובר דרך/i, guideMatch: null },
    { name: 'מנהרות, כבישי אגרה ומזג אוויר', regex: /מנהרה|אגרה|גשם|ערפל|שלג|הצפה|ראות|אבק|רוח/i, guideMatch: 'נהיגה בגשם, ערפל, לילה וחורף' },
    { name: 'הולכי רגל, בעלי חיים ועגלות', regex: /הולך רגל|הולכי רגל|מעבר חצייה|חציה|חצייה|בעלי חיים|סוס|עגל(ה|ת)/i, guideMatch: 'הולכי רגל, רוכבי אופניים, קורקינטים ואופנועים' },
    { name: 'עזרים, ציוד בטיחות וכיבוי אש', regex: /מטפה|ארגז עזרה|עזרה ראשונה|ערכת|גלגל חליפי|מגבה|ציוד/i, guideMatch: 'ציוד בטיחות חובה ומסמכי רכב' },
  ],
  'בטיחות': [
    { name: 'אופנועים ורכיבה דו-גלגלית (לרוב A/A1/A2)', regex: /אופנוע|רכיבה|רוכב אופנוע|קסדה|בגדי מגן|שמירה על שיווי משקל|הטיה|ברקס קדמי|ידית|רגלית|משקף/i, guideMatch: null },
    { name: 'רכב משא, גרירה, מטען ואוטובוס (בטיחות כבדה)', regex: /רכב משא|משאית|אוטובוס|גורר|גרור|מטען|כבדים|כבד|מרכז כובד|גובה הרכב|סחורה|רמפה|מדרגה|דלתות.{0,8}אוטובוס|נוסעי אוטובוס/i, guideMatch: null },
    { name: 'מזג אוויר (גשם, ציפה, ערפל, רוח, חורף, לילה)', regex: /גשם|ערפל|חורף|כביש רטוב|החלקה|ציפה|אקווהפלנינג|שלולית|שלג|קרח|חושך|לילה|סנוור|סינוור|שמש|חום|רוח|ראות/i, guideMatch: 'נהיגה בגשם, ערפל, לילה וחורף' },
    { name: 'שמירת מרחק, זמן תגובה ומרחק עצירה/בלימה', regex: /שמירת מרחק|מרחק|זמן תגובה|מרחק תגובה|מרחק בלימה|מרחק עצירה|שניות|צמוד|נצמד|עצירת חירום|בלימת חירום|דוושת הבלם/i, guideMatch: 'שמירת מרחק, זמן תגובה ומרחק עצירה' },
    { name: 'עייפות, הסחות דעת, טלפון ולחץ/זעם בכביש', regex: /עייפ(ות)?|שינה|נמנום|הסחת דעת|ריכוז|ערנות|טלפון|נייד|סלולרי|דיבורית|לחץ|עצבני|אגרסיב|כעס|מתח|מחשבות|שעמום/i, guideMatch: 'עייפות, הסחות דעת ונהיגה מתגוננת' },
    { name: 'אלכוהול, סמים ותרופות', regex: /אלכוהול|שיכור|שכרות|סם|סמים|תרופ(ה|ות)|משקה|שתיית/i, guideMatch: 'אלכוהול, סמים ותרופות בנהיגה' },
    { name: 'הולכי רגל, ילדים, קשישים ורוכבי אופניים', regex: /הולך רגל|הולכי רגל|ילד(ים)?|קשיש|זקן|מבוגר|אופניים|רוכב|מעבר חצייה|בית ספר|פגיע|חצייה|קורקינט/i, guideMatch: 'הולכי רגל, רוכבי אופניים, קורקינטים ואופנועים' },
    { name: 'חגורות בטיחות, כריות אוויר, משענת ראש וילדים ברכב', regex: /חגור(ה|ות)|כרית אוויר|כריות אוויר|משענת ראש|צליפת שוט|מושב בטיחות|בוסטר|תינוק|ריסון/i, guideMatch: 'חגורות בטיחות, כריות אוויר וריסון ילדים' },
    { name: 'מראות, שדה ראייה, שטח מת ונהיגה מתגוננת', regex: /שטח מת|שטחים מתים|שדה ראייה|מראה|מראות|ראות|צפי(ת|ה)|מתגוננת|להבחין|נראות|לראות ולהיראות|פוקוס|מבט/i, guideMatch: 'עייפות, הסחות דעת ונהיגה מתגוננת' },
    { name: 'צמתים, עקיפה, פניות ומהירות (היבטי בטיחות)', regex: /צומת|עקיפ(ה|ת)|לעקוף|מהירות|סיבוב|עקומה|כוח צנטריפוגלי|פנייה|פניית|האטה|שטח בנוי|דרך הררית|ירידה|עלייה|שוליים|מנהרה/i, guideMatch: 'כללי עקיפה ועבירות אסורות בעקיפה' },
    { name: 'אובדן שליטה, החלקה, התפוצצות צמיג ותקלות חירום', regex: /החלקה|להחליק|אובדן שליטה|תפוצץ|תקר|פנצ'ר|שוליים|משולש אזהרה|אפוד זוהר|תקל(ה|ות)|התהפכ|התנגש|כישלון|כשל|כיבוי מנוע|רעידות|שריפה|עשן/i, guideMatch: 'התנהגות בתקלת רכב, עצירת חירום ותאונות' },
    { name: 'תאונות דרכים, נפגעים ועזרה ראשונה', regex: /תאונ(ה|ות)|נפגע|פצוע|החייאה|דימום|עזרה ראשונה|מציל|אמבולנס|שבר|הלם|פינוי|פגיעת/i, guideMatch: 'התנהגות בתקלת רכב, עצירת חירום ותאונות' },
    { name: 'צמיגים, בלמים, תנוחת ישיבה ואחזקת הגה', regex: /צמיג|בלם|בלמים|ABS|ESP|היגוי|הגה|ישיבה|כיסא|מושב|ידיים על ההגה|פדל|דווש/i, guideMatch: 'מערכת הבלמים, ABS, ESP והיגוי' },
    { name: 'אקולוגיה, דלק, איכות סביבה ונהיגה חסכונית', regex: /סביבה|זיהום|דלק|חסכון|חסכונ|פליטה|עשן|רעש|ממיר קטליטי|CO|פחמן/i, guideMatch: null },
    { name: 'אורות ושימוש בפנסים (בטיחות)', regex: /אור|פנס|איתות|ערפל|מהבהב|גבוה/i, guideMatch: 'מערכת התאורה, מגבים ושדה ראייה' },
    { name: 'גורם אנושי, נהגים צעירים, ניסיון וסטטיסטיקה', regex: /נהג צעיר|נהג חדש|צעיר|ותק|ניסיון|טעות אנוש|אחוז|סטטיסטי|לחץ חברתי|עייף|תדירות|תרבות/i, guideMatch: 'נהג חדש, נהג צעיר וחובת מלווה' },
  ],
  'הכרת הרכב': [
    { name: 'מערכת בלימה, ABS ובלם עזר/יד (כולל פנאומטית)', regex: /בלם|בלמים|בלימה|ABS|רפידות|דיסק|תוף|נוזל בלמים|לחץ אוויר במערכת הבלימה|אוויר דחוס|מעכב|ריטרדר|בלם מנוע|בלם יד|בלם עזר/i, guideMatch: 'מערכת הבלמים, ABS, ESP והיגוי' },
    { name: 'צמיגים, גלגלים ולחץ אוויר', regex: /צמיג|גלגל|חריצ|לחץ אוויר|רזרבי|חליפי|איזון|כיוון גלגלים|סוליה|דופן|תקר|פנצ'ר|ג'ק|מגבה/i, guideMatch: 'צמיגים, לחץ אוויר וגלגלים' },
    { name: 'נורות אזהרה ולוח מחוונים', regex: /נור(ה|ית|ת)\s*(אזהרה|ביקורת|חיווי|אדומ|צהוב|כתומ)|לוח מחוונים|מד (חום|מהירות|סל"ד|דלק)|שעון|מחוון/i, guideMatch: 'נורות אזהרה בלוח המחוונים (אדום, צהוב, ירוק)' },
    { name: 'מנוע, שמן, קירור ונוזלים', regex: /מנוע|שמן|רדיאטור|קירור|תרמוסטט|מאוורר|נוזל|מי קירור|דלק|הצתה|מסנן|אוויר למנוע|התחממות|מכסה|פלאג|רצועת/i, guideMatch: 'נוזלים, מנוע ותחזוקה שוטפת' },
    { name: 'מערכת חשמל, מצבר, אלטרנטור ומתנע', regex: /מצבר|חשמל|אלטרנטור|טעינה|מתנע|סטרטר|נתיך|פיוז|זרם|מתח|וולט|קצר|כבלים/i, guideMatch: 'נוזלים, מנוע ותחזוקה שוטפת' },
    { name: 'מערכת היגוי, מתלים ובולמי זעזועים', regex: /הגה|היגוי|הגאי|מתלה|מתלים|בולם זעזועים|קפיץ|שלדה|שסי|תפוח|סרן|ייציבות|ESP|בקרת יציבות/i, guideMatch: 'מערכת הבלמים, ABS, ESP והיגוי' },
    { name: 'תמסורת, הילוכים ומצמד (קלאץ\')', regex: /מצמד|קלאץ|הילוך|הילוכים|תיבת|גיר|אוטומט|ידני|סל"ד|דיפרנציאל|גל הינע/i, guideMatch: 'מערכת הבלמים, ABS, ESP והיגוי' },
    { name: 'מערכת תאורה, מגבים וראות', regex: /אור|פנס|מגב|מגבים|וישר|שמשה|מראה|מתזים|הפשרת אדים|איתות/i, guideMatch: 'מערכת התאורה, מגבים ושדה ראייה' },
    { name: 'אגזוז, פליטה ואיכות סביבה', regex: /פליטה|אגזוז|ממיר קטליטי|עשן|רעש|זיהום|גז/i, guideMatch: 'נוזלים, מנוע ותחזוקה שוטפת' },
    { name: 'בטיחות פסיבית ברכב (כריות אוויר, חגורות, משענות)', regex: /כרית אוויר|כריות אוויר|חגור|משענת ראש|אזור קריסה|קשיחות/i, guideMatch: 'חגורות בטיחות, כריות אוויר וריסון ילדים' },
    { name: 'ציוד חובה, טכוגרף ואביזרי בטיחות', regex: /טכוגרף|מטפה|משולש|אפוד|צופר|שפתי|אבזר|ציוד|תיקון|גרירה/i, guideMatch: 'ציוד בטיחות חובה ומסמכי רכב' },
    { name: 'אופנועים / טרקטורים / רכב כבד (מכניקה)', regex: /אופנוע|שרשרת|מזלג|מכונה ניידת|טרקטור|הידראולי|פנאומטי|קראנק/i, guideMatch: null },
  ],
};

// Classify every question
const clusterResults = {};
const unclassified = {};

for (const cat of ['חוקי תנועה', 'בטיחות', 'הכרת הרכב']) {
  clusterResults[cat] = {};
  unclassified[cat] = [];
  for (const st of SUBTOPICS[cat]) {
    clusterResults[cat][st.name] = { count: 0, catB: 0, samples: [], guideMatch: st.guideMatch };
  }
}

for (const q of enriched) {
  const rules = SUBTOPICS[q.category] || [];
  let matched = null;
  // Pass 1: match stem only (highest precision)
  if (!q.isShort) {
    for (const r of rules) {
      if (r.regex.test(q.stem)) {
        matched = r;
        break;
      }
    }
    // Pass 2: match stem + options
    if (!matched) {
      for (const r of rules) {
        if (r.regex.test(q.fullText)) {
          matched = r;
          break;
        }
      }
    }
  }
  if (matched) {
    const bucket = clusterResults[q.category][matched.name];
    bucket.count++;
    if (q.isCatB) bucket.catB++;
    if (bucket.samples.length < 2 && q.stem.length >= 15) {
      bucket.samples.push(q.stem.slice(0, 95));
    }
  } else {
    unclassified[q.category].push(q);
  }
}

// 3. Extract recurring numbers, distances, speeds, times, ages, weights, percentages
const numberPatterns = [
  { label: 'מרחקים (מטרים)', regex: /(\d+(?:\.\d+)?)\s*(?:מטר(?:ים)?|מ'|מ"ר|מ"(?!מ))/g, unit: 'מטר' },
  { label: 'מהירויות (קמ"ש)', regex: /(\d+)\s*קמ"ש/g, unit: 'קמ"ש' },
  { label: 'זמנים (שניות/דקות/שעות)', regex: /(\d+(?:\.\d+)?)\s*(שני(?:ה|ות)|דק(?:ה|ות)|שע(?:ה|ות))/g, unit: 'time' },
  { label: 'תקופות (ימים/חודשים/שנים)', regex: /(\d+)\s*(ימים|יום|חודשים|חודש|שנים|שנה|שנתיים)/g, unit: 'period' },
  { label: 'גילאים', regex: /גיל\s*(\d+)|בן\s*(\d+)|עד\s*(\d+)\s*שנ/g, unit: 'age' },
  { label: 'משקל/נפח/אורך (ק"ג/טון/ס"מ/מ"מ)', regex: /(\d+(?:\.\d+)?)\s*(ק"ג|טון|טונה|ס"מ|מ"מ|מק"ג|מ"ג|ליטר|סמ"ק|קילוואט)/g, unit: 'measure' },
  { label: 'מספרים בהקשר נוסעים/אחוזים', regex: /(\d+)\s*(%|אחוז|נוסעים|נתיבים|גלגלים)/g, unit: 'other' },
];

const numFreq = {};
for (const p of numberPatterns) numFreq[p.label] = {};

for (const q of enriched) {
  if (q.isShort) continue;
  for (const p of numberPatterns) {
    const re = new RegExp(p.regex.source, p.regex.flags);
    let m;
    const seenInQ = new Set();
    while ((m = re.exec(q.fullText)) !== null) {
      let key;
      if (p.unit === 'age') key = `גיל ${m[1] || m[2] || m[3]}`;
      else if (p.unit === 'מטר') key = `${m[1]} מטר`;
      else if (p.unit === 'קמ"ש') key = `${m[1]} קמ"ש`;
      else key = `${m[1]} ${m[2]}`;
      if (seenInQ.has(key)) continue;
      seenInQ.add(key);
      numFreq[p.label][key] = (numFreq[p.label][key] || 0) + 1;
    }
  }
}

// 4. Read existing study-guides.ts titles
const guidesRaw = fs.readFileSync(guidesPath, 'utf8');
const existingGuides = [];
const cardBlocks = [...guidesRaw.matchAll(/\{\s*category: '([^']+)',[\s\S]*?title: '([^']+)'/g)];
for (const b of cardBlocks) existingGuides.push({ category: b[1], title: b[2] });

// ==================== PRINT REPORT ====================
console.log('=================================================================');
console.log('  ANALYSIS REPORT: src/data/questions.json (excl. תמרורים)');
console.log('=================================================================\n');

console.log('--- 0. DATA OVERVIEW & QUALITY FLAGS ---');
console.log(`Total questions analyzed: ${target.length}`);
console.log('By category:', byCat);
console.log(`Category B tagged (incl. Cyrillic «В»): ${catBCount} | Other-license-only: ${otherOnlyCount} | No license tag: ${noTagCount}`);
console.log('License tag counts across questions (multi-label):', licenseCounts);
console.log(`Short/truncated question_text (<10 chars, e.g. image-only IDs): ${shortTextCount}`);
console.log('correct_index distribution:', byCorrectIdx);
if (Object.keys(byCorrectIdx).length === 1 && byCorrectIdx[0] === target.length) {
  console.log('  [!] WARNING: ALL 1,411 entries have correct_index === 0 in questions.json (answer index lost during sync!).');
}

console.log('\n--- 1. CATEGORY -> SUB-TOPIC BREAKDOWN ---');
for (const cat of ['חוקי תנועה', 'בטיחות', 'הכרת הרכב']) {
  const entries = Object.entries(clusterResults[cat]).sort((a, b) => b[1].count - a[1].count);
  const totalCat = byCat[cat];
  const uncls = unclassified[cat];
  const unclsFull = uncls.filter((u) => !u.isShort);
  const unclsShort = uncls.filter((u) => u.isShort);
  console.log(`\n### ${cat} (סה"כ: ${totalCat})`);
  for (const [name, info] of entries) {
    if (info.count === 0) continue;
    const pct = ((info.count / totalCat) * 100).toFixed(1);
    const cov = info.guideMatch ? `→ [${info.guideMatch}]` : '→ [NO DEDICATED CARD]';
    console.log(`  - ${name}: ${info.count} (${pct}% | B: ${info.catB}) ${cov}`);
  }
  console.log(`  - לא מסווג (טקסט קצר/חסר/תמונה בלבד): ${unclsShort.length}`);
  console.log(`  - לא מסווג (טקסט מלא - שאר/כללי): ${unclsFull.length}`);
  if (unclsFull.length > 0) {
    console.log('    דוגמאות לא מסווגות:');
    for (const s of unclsFull.slice(0, 4)) {
      console.log(`      * (${s.tags.join(',') || '-'}) ${s.stem.slice(0, 100)}`);
    }
  }
}

console.log('\n--- 2. RECURRING NUMBERS, RULES & MEASUREMENTS ---');
for (const p of numberPatterns) {
  const top = Object.entries(numFreq[p.label])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12);
  console.log(`\n${p.label}:`);
  console.log('  ' + top.map(([k, v]) => `${k} (${v})`).join(' | '));
}

console.log('\n--- 3. COVERAGE vs CURRENT 20 CARDS IN src/data/study-guides.ts ---');
console.log(`Current cards found: ${existingGuides.length}`);
for (const g of existingGuides) {
  console.log(`  [${g.category}] ${g.title}`);
}

console.log('\n--- 4. GAP SUMMARY (MISSING / UNDERREPRESENTED) ---');
for (const cat of ['חוקי תנועה', 'בטיחות', 'הכרת הרכב']) {
  const entries = Object.entries(clusterResults[cat]).sort((a, b) => b[1].count - a[1].count);
  const missing = entries.filter(([, info]) => !info.guideMatch && info.count >= 5);
  console.log(`\n${cat} — Sub-topics without a dedicated card (count >= 5):`);
  for (const [name, info] of missing) {
    const scope = info.catB === 0 ? 'NON-B ONLY' : info.catB < info.count * 0.35 ? 'MOSTLY NON-B' : 'RELEVANT TO B';
    console.log(`  * ${name}: ${info.count} total (B: ${info.catB}) [${scope}]`);
  }
}
