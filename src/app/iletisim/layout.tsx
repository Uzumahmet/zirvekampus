import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'İletişim | ideora',
  description: 'ideora ekibiyle iletişime geçin. Öneri, şikâyet ve sorularınız için bize ulaşın.',
};

export default function IletisimLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
