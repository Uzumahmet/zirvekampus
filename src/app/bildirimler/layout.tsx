import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bildirimler | ideora',
  description: 'Takip, beğeni, yorum ve mention bildirimlerini görüntüle.',
};

export default function BildirimlerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
