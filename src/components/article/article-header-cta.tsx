'use client';

import Link from 'next/link';
import { PenTool, LayoutDashboard } from 'lucide-react';
import { useAuth } from '@/app/providers';

export default function ArticleHeaderCTA() {
  const { dbUser } = useAuth();

  const isStaffOrAuthor = dbUser && ['author', 'editor', 'admin'].includes(dbUser.role);

  if (isStaffOrAuthor) {
    return (
      <Link
        href="/yazar-paneli"
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white font-semibold text-xs transition-all shadow-md shadow-brand-primary/20 shrink-0"
      >
        <LayoutDashboard className="w-4 h-4" />
        <span>Yazar Paneli</span>
      </Link>
    );
  }

  return (
    <Link
      href="/basvuru"
      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-primary to-brand-primary-hover hover:from-brand-primary-hover hover:to-brand-primary-700 text-white font-semibold text-xs transition-all shadow-md shadow-brand-primary/20 shrink-0"
    >
      <PenTool className="w-4 h-4" />
      <span>Yazar Olarak Başvur</span>
    </Link>
  );
}
