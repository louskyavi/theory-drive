import { Question } from '@/types';
import { createClient as createBrowserClient } from '@/lib/supabase/client';

export const FALLBACK_QUESTIONS: Question[] = [
  {
    id: 'b101',
    gov_id: '101',
    category: 'תמרורים',
    question_text: 'מה משמעות תמרור "איסור כניסה לכל רכב מנועי"?',
    options: [
      'אסורה הכניסה לכל רכב מנועי פרט לאופנוע בלי רכב צדי',
      'אסורה הכניסה לכל כלי הרכב כולל אופניים',
      'חובה לפנות ימינה בלבד',
      'מתחם חנייה לרכב מנועי'
    ],
    correct_index: 0,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  },
  {
    id: 'b102',
    gov_id: '102',
    category: 'חוקי תנועה',
    question_text: 'מהי מהירות הנסיעה המרבית המותרת בדרך עירונית לרכב פרטי, אם אין תמרור המורה אחרת?',
    options: ['40 קמ"ש', '50 קמ"ש', '60 קמ"ש', '70 קמ"ש'],
    correct_index: 1,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  },
  {
    id: 'b103',
    gov_id: '103',
    category: 'בטיחות',
    question_text: 'מה משפיע לרעה על זמן התגובה של הנהג?',
    options: [
      'עייפות, אלכוהול ושימוש בטלפון נייד',
      'נסיעה במהירות נמוכה',
      'מזג אוויר נאה וראות טובה',
      'הקפדה על שמירת מרחק'
    ],
    correct_index: 0,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  },
  {
    id: 'b104',
    gov_id: '104',
    category: 'הכרת הרכב',
    question_text: 'כיצד יש לפעול כאשר נורית אזהרה אדומה של לחץ שמן מנוע נדלקת תוך כדי נסיעה?',
    options: [
      'להמשיך בנסיעה עד למוסך הקרוב',
      'לעצור מיד במקום בטוח, לכבות את המנוע ולבדוק מפלס שמן',
      'להגביר את המהירות כדי לקרר את המנוע',
      'להדליק אורות מצוקה ולהמשיך כרגיל'
    ],
    correct_index: 1,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  },
  {
    id: 'b105',
    gov_id: '105',
    category: 'חוקי תנועה',
    question_text: 'למי ניתנת זכות הקדימה בצומת לא מתומרר?',
    options: [
      'לרכב הבא משמאל',
      'לרכב הבא מימין',
      'לרכב הנוסע במהירות גבוהה יותר',
      'לרכב הכבד יותר'
    ],
    correct_index: 1,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  },
  {
    id: 'b106',
    gov_id: '106',
    category: 'תמרורים',
    question_text: 'מה מסמל תמרור מתן זכות קדימה (משולש הפוך)?',
    options: [
      'תן זכות קדימה לתנועה בדרך החוצה',
      'עצור בחרטום הרכב לפני קו העצירה',
      'המשך בנסיעה ללא האטה',
      'הדרך שלפניך היא דרך חצי-עירונית'
    ],
    correct_index: 0,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  },
  {
    id: 'b107',
    gov_id: '107',
    category: 'בטיחות',
    question_text: 'מהו חוק "שמר מרחק 2 שניות"?',
    options: [
      'עצירה מוחלטת כל שתי שניות',
      'שמירת רווח של לפחות 2 שניות מהרכב שנוסע לפניך',
      'זמן האיתות לפני פנייה',
      'זמן הבדיקה של המראות'
    ],
    correct_index: 1,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  },
  {
    id: 'b108',
    gov_id: '108',
    category: 'הכרת הרכב',
    question_text: 'מה תפקידו של מערכת ה-ABS ברכב?',
    options: [
      'למנוע נעילת גלגלים בזמן בלימת חירום ולאפשר היגוי',
      'להגדיל את עוצמת האורות בלילה',
      'לחסוך בדלק בעת עמידה ברמזור',
      'לקרר את בלמי הרכב באופן אוטומטי'
    ],
    correct_index: 0,
    image_url: null,
    is_active: true,
    updated_at: new Date().toISOString()
  }
];

export async function getQuestions(category?: string): Promise<Question[]> {
  try {
    const supabase = createBrowserClient();
    let query = supabase.from('questions').select('*').eq('is_active', true);

    if (category && category !== 'כל הנושאים') {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      if (category && category !== 'כל הנושאים') {
        return FALLBACK_QUESTIONS.filter((q) => q.category === category);
      }
      return FALLBACK_QUESTIONS;
    }

    return data as Question[];
  } catch (err) {
    return FALLBACK_QUESTIONS;
  }
}
