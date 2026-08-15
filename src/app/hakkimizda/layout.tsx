import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Hakkımızda | ideora',
  description: 'ideora hakkında bilgi edinin. Üniversite öğrencileri için oluşturulmuş sosyal kampüs platformu.',
};

export default function HakkimizdaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
