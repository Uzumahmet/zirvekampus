import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kulüpler | ideora',
  description: 'Kampüs öğrenci kulüplerini keşfet, kulüplere katıl ve etkinliklere başvur.',
};

export default function KuluplerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
