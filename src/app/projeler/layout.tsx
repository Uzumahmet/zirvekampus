import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Projeler | ideora',
  description: 'Kampüs öğrencilerinin proje vitrinini keşfet. Projelere göz at, beğen ve katkıda bulun.',
};

export default function ProjeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
