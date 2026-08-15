import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase/server';

export async function GET() {
  try {
    const { data: etiketler, error } = await supabaseAdmin
      .from('topics')
      .select('id, name, slug')
      .order('name', { ascending: true });

    if (error) {
      return NextResponse.json({ error: 'Etiketler çekilemedi.' }, { status: 500 });
    }

    return NextResponse.json(etiketler);
  } catch (error) {
    console.error('Etiketler GET hatası:', error);
    return NextResponse.json({ error: 'Sunucu hatası' }, { status: 500 });
  }
}
