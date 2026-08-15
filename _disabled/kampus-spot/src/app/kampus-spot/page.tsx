'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function KampüsSpotPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/');
  }, [router]);

  return null;
}
