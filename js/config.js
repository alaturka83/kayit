/* =========================================================================
   MODULE: YAPILANDIRMA (Supabase bağlantı bilgileri)
   -------------------------------------------------------------------------
   Buraya kendi Supabase projenizin bilgilerini yazın.
   Supabase panelinde:  Project Settings > API  ekranından alınır.

     • SUPABASE_URL       ->  "Project URL"
     • SUPABASE_ANON_KEY  ->  "Project API keys" altındaki "anon / public" anahtar

   NOT: "anon" anahtarı gizli değildir; tarayıcıda görünmesi normaldir ve
   güvenlidir. Verilerinizi asıl koruyan şey Supabase üzerindeki RLS
   (Row Level Security) kurallarıdır — yani sadece GİRİŞ YAPMIŞ kullanıcılar
   öğrenci verisini görebilir. "service_role" anahtarını ASLA buraya yazmayın.
   ========================================================================= */
const CONFIG = {
  SUPABASE_URL: 'https://njybqnuwumdlpurvjcqy.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5qeWJxbnV3dW1kbHB1cnZqY3F5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU4NTczMDQsImV4cCI6MjEwMTQzMzMwNH0.6dQI7OOV_FavcWAup5eexiPzTaryIk6uNXBcBCtn7-U'
};
