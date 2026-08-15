-- 0001_drop_legacy_schema.sql
-- Drop old Turkish legacy tables, views, and types safely

DROP TABLE IF EXISTS "kullanicilar" CASCADE;
DROP TABLE IF EXISTS "yazar_basvurulari" CASCADE;
DROP TABLE IF EXISTS "sikayetler" CASCADE;
DROP TABLE IF EXISTS "makaleler" CASCADE;
DROP TABLE IF EXISTS "projeler" CASCADE;
DROP TABLE IF EXISTS "gonderiler" CASCADE;
DROP TABLE IF EXISTS "proje_yorumlar" CASCADE;
DROP TABLE IF EXISTS "gonderi_yorumlar" CASCADE;
DROP TABLE IF EXISTS "proje_guncelleme_yorumlar" CASCADE;
DROP TABLE IF EXISTS "proje_begeniler" CASCADE;
DROP TABLE IF EXISTS "gonderi_begeniler" CASCADE;
DROP TABLE IF EXISTS "proje_guncelleme_begeniler" CASCADE;
DROP TABLE IF EXISTS "proje_guncellemeler" CASCADE;
DROP TABLE IF EXISTS "projeler_likes" CASCADE;
DROP TABLE IF EXISTS "projeler_comments" CASCADE;
DROP TABLE IF EXISTS "kaydedilen_projeler" CASCADE;
DROP TABLE IF EXISTS "kaydedilen_makaleler" CASCADE;
DROP TABLE IF EXISTS "kaydedilen_forumlar" CASCADE;
DROP TABLE IF EXISTS "kaydedilen_gonderiler" CASCADE;
DROP TABLE IF EXISTS "yazar_takip" CASCADE;
DROP TABLE IF EXISTS "yazar_begeni" CASCADE;
DROP TABLE IF EXISTS "yazar_konulari" CASCADE;
DROP TABLE IF EXISTS "makale_konulari" CASCADE;
DROP TABLE IF EXISTS "konular" CASCADE;
DROP TABLE IF EXISTS "makale_begeni" CASCADE;
DROP TABLE IF EXISTS "koleksiyonlar" CASCADE;
DROP TABLE IF EXISTS "koleksiyon_ogeleri" CASCADE;
DROP TABLE IF EXISTS "forum_basliklari" CASCADE;
DROP TABLE IF EXISTS "forum_entryleri" CASCADE;
DROP TABLE IF EXISTS "proje_ekip_ilanlari" CASCADE;
DROP TABLE IF EXISTS "proje_ekip_basvurulari" CASCADE;
DROP TABLE IF EXISTS "proje_devir_talepleri" CASCADE;
DROP TABLE IF EXISTS "bildirim_okuma_durumu" CASCADE;

DROP TYPE IF EXISTS "user_role_tr" CASCADE;
DROP TYPE IF EXISTS "article_status_tr" CASCADE;
DROP TYPE IF EXISTS "application_status_tr" CASCADE;
