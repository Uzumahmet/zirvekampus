import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyFirebaseToken } from '@/lib/firebase/admin';
import { supabaseAdmin } from '@/lib/supabase/server';
import { extractBearerToken } from '@/lib/utils';

export const runtime = 'nodejs';

interface Params {
  params: { id: string };
}

// POST /api/projects/[id]/recruitment
// Proje için "Eleman / Ekip Arkadaşı Arıyoruz" ilanını anasayfa akışına gönder
export async function POST(request: NextRequest, { params }: Params) {
  const projectId = params.id;
  const token = extractBearerToken(request.headers.get('Authorization'));

  if (!token) {
    return NextResponse.json({ error: 'Yetkisiz erişim' }, { status: 401 });
  }

  try {
    const decoded = await verifyFirebaseToken(token);
    const userId = decoded.uid;

    const body = await request.json();
    const { position, requirements, contactInfo } = body as {
      position: string;
      requirements: string;
      contactInfo?: string;
    };

    if (!position?.trim() || !requirements?.trim()) {
      return NextResponse.json({ error: 'Pozisyon adı ve aranan nitelikler zorunludur.' }, { status: 400 });
    }

    // 1. Proje bilgilerini çek
    const { data: project } = await supabaseAdmin
      .from('projects')
      .select('id, title, author_id, contributors')
      .eq('id', projectId)
      .single();

    if (!project) {
      return NextResponse.json({ error: 'Proje bulunamadı' }, { status: 404 });
    }

    const isOwner = project.author_id === userId;
    const isContributor = project.contributors && project.contributors.includes(userId);

    const { data: userProfile } = await supabaseAdmin
      .from('users')
      .select('role')
      .eq('id', userId)
      .single();

    const isAdminOrEditor = ['admin', 'editor'].includes(userProfile?.role || '');

    if (!isOwner && !isContributor && !isAdminOrEditor) {
      return NextResponse.json({ error: 'Bu projede ilan paylaşma yetkiniz yok.' }, { status: 403 });
    }

    // 2. İlan gönderi metnini oluştur
    const postDescription = `🚀 **PROJE EKİP ARKADAŞI ARIYORUZ!** 🚀\n\n📌 **Proje:** ${project.title}\n🎯 **Aranan Pozisyon:** ${position.trim()}\n\n📝 **Nitelikler & Detaylar:**\n${requirements.trim()}${contactInfo?.trim() ? `\n\n📬 **Başvuru / İletişim:** ${contactInfo.trim()}` : ''}\n\n👉 Proje detayları için projemizi inceleyebilirsiniz: /projeler/${projectId}`;

    // 3. gonderiler tablosuna ilan olarak ekle
    const { data: newPost, error: insertError } = await supabaseAdmin
      .from('posts')
      .insert({
        author_id: userId,
        description: postDescription,
        fakulte: 'proje_ilani', // Özel fakülte etiketi
        image_urls: [],
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      message: 'Ekip arkadaşı arayış ilanınız anasayfa akışında ve bildirimlerde yayınlandı!',
      post: newPost,
    });
  } catch (err) {
    console.error('[Project Recruitment POST Error]', err);
    return NextResponse.json({ error: 'İlan yayınlanırken bir hata oluştu.' }, { status: 500 });
  }
}
