import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kampüs Spot | Zirve Kampüs',
  description: 'Kampüs Spot ile kısa videolar izle ve paylaş. Kampüsün en eğlenceli anlarını keşfet.',
};

export default function KampusSpotLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
