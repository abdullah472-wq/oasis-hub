-- ==============================================================================
-- OASIS HUB / ANNOOR MADRASA — ফি ও ভর্তি নির্দেশিকা (ADMISSION INFO) DATABASE SETUP
-- ==============================================================================
-- কী সমস্যা সমাধান করবে:
--   ১. Live Supabase ডেটাবেজে 'fee_structures' ও 'admission_rules' টেবিল দুটি তৈরি না থাকায়
--      (HTTP 404 / PGRST205) অ্যাডমিন প্যানেলে আপডেট সেভ হচ্ছিল না।
--   ২. এই স্ক্রিপ্টটি টেবিল দুটি (এবং প্রয়োজনীয় কলাম) তৈরি করবে।
--   ৩. authenticated অ্যাডমিনদের জন্য SELECT, INSERT, UPDATE, DELETE — সব RLS পলিসি সক্রিয় করবে।
--      (এই পেজের "ডকুমেন্টস" বা প্রয়োজনীয় কাগজপত্রগুলো admission_rules টেবিলেই type='document'
--       হিসেবে সংরক্ষিত হয়; সাথে downloads টেবিলের অ্যাডমিন INSERT/UPDATE পলিসিও নিশ্চিত করা হয়েছে।)
--   ৪. ডিফল্ট ফি ও নিয়মের ডেটা সিড (Seed) করবে যাতে আইডি (id) মিলে আপডেট কাজ করে।
--
-- ব্যবহার নিয়ম:
--   Supabase Dashboard → SQL Editor → New query → এই ফাইলের সকল SQL পেস্ট করে "Run" ক্লিক করুন।
--   (একবার রান করলেই চলবে; পুনরায় রান করলে বিদ্যমান ডেটা মুছে যাবে না।)
-- ==============================================================================

-- ১. Fee Structures Table (ভর্তি ও বেতন কাঠামো)
CREATE TABLE IF NOT EXISTS public.fee_structures (
  id TEXT PRIMARY KEY,
  type_bn TEXT NOT NULL,
  type_en TEXT,
  amount_bn TEXT NOT NULL,
  amount_en TEXT,
  note_bn TEXT,
  note_en TEXT,
  category TEXT DEFAULT 'tuition',
  highlight BOOLEAN DEFAULT false,
  order_index INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- কোনো কলাম আগে থেকে না থাকলে যোগ করুন
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS type_bn TEXT;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS type_en TEXT;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS amount_bn TEXT;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS amount_en TEXT;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS note_bn TEXT;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS note_en TEXT;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'tuition';
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS highlight BOOLEAN DEFAULT false;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL;
ALTER TABLE public.fee_structures ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL;

-- ২. Admission Rules & Documents Table (ভর্তি নিয়মাবলী ও প্রয়োজনীয় ডকুমেন্টস)
CREATE TABLE IF NOT EXISTS public.admission_rules (
  id TEXT PRIMARY KEY,
  rule_bn TEXT NOT NULL,
  rule_en TEXT,
  type TEXT DEFAULT 'rule',
  is_required BOOLEAN DEFAULT true,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.admission_rules ADD COLUMN IF NOT EXISTS rule_bn TEXT;
ALTER TABLE public.admission_rules ADD COLUMN IF NOT EXISTS rule_en TEXT;
ALTER TABLE public.admission_rules ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'rule';
ALTER TABLE public.admission_rules ADD COLUMN IF NOT EXISTS is_required BOOLEAN DEFAULT true;
ALTER TABLE public.admission_rules ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;
ALTER TABLE public.admission_rules ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL;
ALTER TABLE public.admission_rules ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL;

-- ৩. Row Level Security (RLS) সক্রিয় করুন
ALTER TABLE public.fee_structures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_rules ENABLE ROW LEVEL SECURITY;

-- টেবিল লেভেল GRANT (RLS পলিসি কার্যকর হওয়ার জন্য GRANT থাকা আবশ্যক)
GRANT SELECT ON public.fee_structures TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.fee_structures TO authenticated;

GRANT SELECT ON public.admission_rules TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.admission_rules TO authenticated;

-- ==============================================================================
-- ৪. Fee Structures RLS Policies
-- ==============================================================================
DROP POLICY IF EXISTS "Public can view active fee structures" ON public.fee_structures;
DROP POLICY IF EXISTS "Public can view fee structures" ON public.fee_structures;
CREATE POLICY "Public can view fee structures"
  ON public.fee_structures FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert fee structures" ON public.fee_structures;
DROP POLICY IF EXISTS "Authenticated users can insert fee structures" ON public.fee_structures;
CREATE POLICY "Authenticated users can insert fee structures"
  ON public.fee_structures FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can update fee structures" ON public.fee_structures;
DROP POLICY IF EXISTS "Authenticated users can update fee structures" ON public.fee_structures;
CREATE POLICY "Authenticated users can update fee structures"
  ON public.fee_structures FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can delete fee structures" ON public.fee_structures;
DROP POLICY IF EXISTS "Authenticated users can delete fee structures" ON public.fee_structures;
CREATE POLICY "Authenticated users can delete fee structures"
  ON public.fee_structures FOR DELETE
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage fee structures" ON public.fee_structures;
CREATE POLICY "Admins can manage fee structures"
  ON public.fee_structures FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ==============================================================================
-- ৫. Admission Rules & Documents RLS Policies (type = 'rule' | 'document' | 'step')
-- ==============================================================================
DROP POLICY IF EXISTS "Public can view admission rules" ON public.admission_rules;
CREATE POLICY "Public can view admission rules"
  ON public.admission_rules FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can insert admission rules" ON public.admission_rules;
DROP POLICY IF EXISTS "Authenticated users can insert admission rules" ON public.admission_rules;
CREATE POLICY "Authenticated users can insert admission rules"
  ON public.admission_rules FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can update admission rules" ON public.admission_rules;
DROP POLICY IF EXISTS "Authenticated users can update admission rules" ON public.admission_rules;
CREATE POLICY "Authenticated users can update admission rules"
  ON public.admission_rules FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins can delete admission rules" ON public.admission_rules;
DROP POLICY IF EXISTS "Authenticated users can delete admission rules" ON public.admission_rules;
CREATE POLICY "Authenticated users can delete admission rules"
  ON public.admission_rules FOR DELETE
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins can manage admission rules" ON public.admission_rules;
CREATE POLICY "Admins can manage admission rules"
  ON public.admission_rules FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ==============================================================================
-- ৬. Downloads (ডাউনলোডেবল ডকুমেন্ট) টেবিলের অ্যাডমিন INSERT/UPDATE পলিসি নিশ্চিত করা
-- ==============================================================================
DO $$
BEGIN
  IF to_regclass('public.downloads') IS NOT NULL THEN
    EXECUTE 'GRANT SELECT ON public.downloads TO anon, authenticated';
    EXECUTE 'GRANT INSERT, UPDATE, DELETE ON public.downloads TO authenticated';
    EXECUTE 'DROP POLICY IF EXISTS "Authenticated users can insert downloads" ON public.downloads';
    EXECUTE 'CREATE POLICY "Authenticated users can insert downloads" ON public.downloads FOR INSERT TO authenticated WITH CHECK (true)';
    EXECUTE 'DROP POLICY IF EXISTS "Authenticated users can update downloads" ON public.downloads';
    EXECUTE 'CREATE POLICY "Authenticated users can update downloads" ON public.downloads FOR UPDATE TO authenticated USING (true) WITH CHECK (true)';
    EXECUTE 'DROP POLICY IF EXISTS "Admins can manage downloads" ON public.downloads';
    EXECUTE 'CREATE POLICY "Admins can manage downloads" ON public.downloads FOR ALL TO authenticated USING (true) WITH CHECK (true)';
  END IF;
END $$;

-- ==============================================================================
-- ৭. ডিফল্ট ডেটা সিড (ON CONFLICT DO NOTHING — বিদ্যমান ডেটা পরিবর্তন করবে না)
--    যেন অ্যাডমিন প্যানেলে দেখানো ডিফল্ট আইটেমগুলোর ID ডেটাবেজে থাকে এবং UPDATE মিলে যায়।
-- ==============================================================================
INSERT INTO public.fee_structures
  (id, type_bn, type_en, amount_bn, amount_en, note_bn, note_en, category, highlight, order_index, is_active)
VALUES
  ('fee-tuition-day', 'মাসিক টিউশন (অনাবাসিক)', 'Monthly Tuition (Non-residential)', '৳১,০০০ — ৳২,৫০০', '৳1,000 — ৳2,500', 'ক্লাস অনুযায়ী', 'Varies by class and grade', 'tuition', false, 1, true),
  ('fee-tuition-board', 'মাসিক টিউশন (আবাসিক)', 'Monthly Tuition (Residential / Boarding)', '৳৫,০০০ — ৳৯,০০০', '৳5,000 — ৳9,000', 'আবাসিক সুবিধাসহ', 'Includes 3 wholesome meals & boarding', 'tuition', true, 2, true),
  ('fee-admission', 'ভর্তি ফি', 'Admission Fee', '৳৩,০০০', '৳3,000', 'এককালীন', 'One-time at enrollment', 'admission', false, 3, true),
  ('fee-exam', 'পরীক্ষা ফি', 'Exam Fee', '৳৮০ — ৳৫০০', '৳80 — ৳500', 'প্রতি পরীক্ষায়, ক্লাস অনুযায়ী', 'Per exam term, varies by class', 'exam', false, 4, true),
  ('fee-other', 'অন্যান্য', 'Other Expenses', 'প্রযোজ্য', 'Applicable', 'বই, ড্রেস, পরিবহন', 'Books, uniform dress, transportation', 'other', false, 5, true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.admission_rules
  (id, rule_bn, rule_en, type, is_required, order_index)
VALUES
  ('rule-exam', 'শিক্ষার্থীকে অবশ্যই ভর্তি পরীক্ষায় উত্তীর্ণ হতে হবে', 'Student must pass the mandatory admission test', 'rule', true, 1),
  ('rule-cert', 'পূর্ববর্তী শ্রেণির সনদপত্র প্রয়োজন (যদি থাকে)', 'Previous class certificate / transfer certificate required (if available)', 'document', false, 2),
  ('rule-photo', 'শিক্ষার্থীর ২ কপি পাসপোর্ট সাইজ ছবি', '2 passport-size color photographs of the student', 'document', true, 3),
  ('rule-birth-cert', 'জন্ম নিবন্ধন সনদের কপি', 'Copy of student''s official digital birth certificate', 'document', true, 4),
  ('rule-guardian-nid', 'অভিভাবকের জাতীয় পরিচয়পত্রের কপি ও ২ কপি পাসপোর্ট সাইজ ছবি', 'Copy of guardian''s National ID (NID) and 2 passport-size photos', 'document', true, 5)
ON CONFLICT (id) DO NOTHING;

-- ৮. PostgREST স্কিমা ক্যাশ রিফ্রেশ করুন (PGRST205 "table not found in schema cache" দূর করতে)
NOTIFY pgrst, 'reload schema';

-- ৯. যাচাই: তৈরি হওয়া পলিসিগুলোর তালিকা দেখাবে
SELECT tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('fee_structures', 'admission_rules')
ORDER BY tablename, cmd, policyname;
