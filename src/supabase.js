
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://ygsvedhsomwtkvoabdnj.supabase.co';
const supabasePublishableKey = 'sb_publishable_5-E34TYpKpvCXS_nxnUUiw_em0hvwIC';

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey
);
