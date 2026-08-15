import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Yazarlık Başvurusu | ideora',
  description: 'ideora yazarı olmak için başvur. Makalelerini yaz, fikirlerini paylaş ve kampüs topluluğuna katkıda bulun.',
};

export default function BasvuruLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
