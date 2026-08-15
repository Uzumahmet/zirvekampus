import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

const articleContent = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Veri Bilimi ve Python: Giriş' }]
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Veri bilimi, ham verilerden anlamlı içgörüler ve bilgi elde etmek için istatistik, matematik, bilgisayar bilimleri ve alan bilgisini birleştiren disiplinler arası bir alandır. Günümüz dünyasında üretilen veri miktarı katlanarak artarken, veri analizi ve yapay zeka uygulamaları tüm sektörlerin odağı haline gelmiştir.'
        }
      ]
    },
    {
      type: 'heading',
      attrs: { level: 3 },
      content: [{ type: 'text', text: 'Neden Python Tercih Edilir?' }]
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Python, veri bilimi ve yapay zeka ekosisteminde en çok tercih edilen programlama dilidir. Bunun başlıca nedenleri şunlardır:'
        }
      ]
    },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Sade ve Okunabilir Sözdizimi: ' },
                { type: 'text', text: 'Öğrenmesi kolay yapısı sayesinde karmaşık veri algoritmalarını hızla geliştirebilirsiniz.' }
              ]
            }
          ]
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Zengin Kütüphane Desteği: ' },
                { type: 'text', text: 'NumPy, Pandas, Matplotlib, Seaborn ve Scikit-Learn gibi gelişmiş kütüphaneler sunar.' }
              ]
            }
          ]
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Geniş Topluluk: ' },
                { type: 'text', text: 'Dünya çapında milyonlarca geliştirici ve açık kaynak katkıcısı bulunmaktadır.' }
              ]
            }
          ]
        }
      ]
    },
    {
      type: 'heading',
      attrs: { level: 3 },
      content: [{ type: 'text', text: 'Temel Veri Bilimi Kütüphaneleri' }]
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Veri analizi sürecinde en çok kullanılan temel paketler şunlardır:'
        }
      ]
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          marks: [{ type: 'bold' }],
          text: '1. NumPy: '
        },
        {
          type: 'text',
          text: 'Çok boyutlu diziler ve matris işlemleri için yüksek performanslı matematiksel fonksiyonlar sağlar.'
        }
      ]
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          marks: [{ type: 'bold' }],
          text: '2. Pandas: '
        },
        {
          type: 'text',
          text: 'Tablosal veri yapıları (DataFrame) ile veri temizleme, dönüştürme ve analiz işlemlerini kolaylaştırır.'
        }
      ]
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          marks: [{ type: 'bold' }],
          text: '3. Matplotlib & Seaborn: '
        },
        {
          type: 'text',
          text: 'Verileri görselleştirmek, grafikler ve ısı haritaları oluşturmak için kullanılır.'
        }
      ]
    },
    {
      type: 'heading',
      attrs: { level: 3 },
      content: [{ type: 'text', text: 'Sonuç' }]
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Veri bilimine başlarken önce Python temelini sağlamlaştırmak, ardından Pandas ve NumPy ile veri işleme pratikleri yapmak en etkili yoldur. Küçük projeler geliştirerek ve gerçek veri setleri üzerinde çalışarak yeteneklerinizi hızla geliştirebilirsiniz.'
        }
      ]
    }
  ]
};

async function updateArticle() {
  const contentJson = JSON.stringify(articleContent);

  const { data, error } = await supabase
    .from('articles')
    .update({
      content: contentJson,
      summary: 'Veri bilimi süreçlerini ve Python\'un bu alandaki kullanımını ele alan kapsamlı bir makale.',
      updated_at: new Date().toISOString()
    })
    .eq('id', '4946228f-7671-4e51-8c7e-73c37c45109a')
    .select();

  if (error) {
    console.error('Update Error:', error);
  } else {
    console.log('Successfully updated article content in Supabase!');
    console.log('Updated Article:', data[0]?.title);
  }
}

updateArticle();
