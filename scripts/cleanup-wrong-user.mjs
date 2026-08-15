import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lgntnqhgimnqmgxgoqca.supabase.co';
const supabaseServiceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxnbnRucWhnaW1ucW1neGdvcWNhIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjE5NjkzNiwiZXhwIjoyMDk3NzcyOTM2fQ.tISLVyP6C36tzdnYVq5EI5EllFwKaZnTUX_saYlSBqE';

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function cleanup() {
  console.log('🔍 Yanlış kayıtlar aranıyor...\n');

  // 1. kullanicilar tablosundaki yanlış kaydı göster
  const { data: users, error: fetchError } = await supabase
    .from('kullanicilar')
    .select('*')
    .or('email.ilike.%+ahmetuzum%,username.ilike.%2TzRKk%,username.eq.ahmetcanuzum1453+ahmetuzum_2TzRKk');

  if (fetchError) {
    console.error('❌ Kullanıcı arama hatası:', fetchError);
    return;
  }

  console.log('📋 Bulunan yanlış kayıtlar:', users);

  if (!users || users.length === 0) {
    console.log('✅ Yanlış kayıt bulunamadı, temizlenecek bir şey yok.');
  } else {
    for (const user of users) {
      console.log(`\n🗑️  Siliniyor: id=${user.id}, email=${user.email}, username=${user.username}`);

      const { error: deleteError } = await supabase
        .from('kullanicilar')
        .delete()
        .eq('id', user.id);

      if (deleteError) {
        console.error('❌ Silme hatası:', deleteError);
      } else {
        console.log('✅ Kullanıcı Supabase\'den silindi.');
      }
    }
  }

  // 2. dogrulama_kodlari temizle
  console.log('\n🔍 Doğrulama kodları temizleniyor...');
  const { error: codeDeleteError } = await supabase
    .from('dogrulama_kodlari')
    .delete()
    .or('email.ilike.%ahmetcanuzum1453%');

  if (codeDeleteError) {
    console.error('❌ Kod silme hatası:', codeDeleteError);
  } else {
    console.log('✅ Doğrulama kodları temizlendi.');
  }

  // 3. Tüm kullanıcıları göster (kontrol için)
  console.log('\n📋 Mevcut kullanıcılar (kontrol):');
  const { data: allUsers } = await supabase
    .from('kullanicilar')
    .select('id, email, username, base_email, created_at')
    .order('created_at', { ascending: false })
    .limit(10);
  console.table(allUsers);

  console.log('\n✅ Temizleme tamamlandı! Artık tekrar kayıt olabilirsiniz.');
}

cleanup();
