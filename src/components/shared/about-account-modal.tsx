'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, MapPin, BadgeCheck, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface AboutAccountModalProps {
  user: {
    id?: string;
    username?: string;
    display_name?: string | null;
    avatar_url?: string | null;
    created_at?: string;
    location?: string | null;
    verified_at?: string;
    is_verified?: boolean;
    role?: string;
    unvan?: string | null;
    faculty?: string | null;
  } | null;
  onClose: () => void;
}

export default function AboutAccountModal({ user, onClose }: AboutAccountModalProps) {
  if (!user) return null;

  const joinDateFormatted = user.created_at
    ? new Date(user.created_at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
    : 'Eylül 2022';

  const verifiedDateFormatted = user.verified_at
    ? new Date(user.verified_at).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })
    : 'Mayıs 2023';

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="w-full max-w-md bg-[#1c1d21] border border-border/60 text-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        >
          {/* HEADER */}
          <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between text-center relative">
            <h3 className="w-full font-bold text-sm text-gray-100">Bu hesap hakkında</h3>
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 p-1.5 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* SCROLLABLE BODY */}
          <div className="p-6 overflow-y-auto space-y-6 text-sm">
            {/* AVATAR & USERNAME SECTION */}
            <div className="flex flex-col items-center text-center space-y-2">
              <div className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-primary/50 shadow-lg">
                {user.avatar_url ? (
                  <Image
                    src={user.avatar_url}
                    alt={user.display_name || user.username || 'Kullanıcı'}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-secondary flex items-center justify-center text-xl font-bold text-gray-300 uppercase">
                    {(user.display_name || user.username || 'U')[0]}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 justify-center">
                <span className="font-bold text-base text-white">
                  {user.username || 'kullanici'}
                </span>
                {(user.is_verified || user.role === 'author' || user.role === 'admin') && (
                  <span title="Doğrulanmış Rozet">
                    <BadgeCheck className="w-5 h-5 text-blue-500 fill-blue-500/20" />
                  </span>
                )}
              </div>

              <p className="text-xs text-gray-400 max-w-xs leading-relaxed">
                Topluluğumuzun gerçek kalmasına yardımcı olmak için ideora'daki profiller hakkında bilgiler gösteriyoruz.{' '}
                <span className="text-blue-400 hover:underline cursor-pointer">
                  Bu bilginin neden önemli olduğunu gör.
                </span>
              </p>
            </div>

            {/* DETAILS LIST */}
            <div className="space-y-4 pt-2 border-t border-white/10">
              {/* Katılma tarihi */}
              <div className="flex items-start gap-3.5">
                <Calendar className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-0.5">
                  <p className="font-bold text-xs text-gray-200">Katılma tarihi</p>
                  <p className="text-xs text-gray-400">{joinDateFormatted}</p>
                </div>
              </div>

              {/* Hesabın bulunduğu konum */}
              <div className="flex items-start gap-3.5">
                <MapPin className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-0.5">
                  <p className="font-bold text-xs text-gray-200">Hesabın bulunduğu konum</p>
                  <p className="text-xs text-gray-400">
                    {user.location || user.faculty || 'Türkiye'}
                  </p>
                </div>
              </div>

              {/* Doğrulanmış */}
              <div className="flex items-start gap-3.5">
                <BadgeCheck className="w-5 h-5 text-gray-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-0.5">
                  <p className="font-bold text-xs text-gray-200">Doğrulanmış</p>
                  <p className="text-xs text-gray-400">
                    {user.is_verified ? verifiedDateFormatted : 'ideora Doğrulanmış Üyelik'}
                  </p>
                </div>
              </div>
            </div>

            {/* EXPLANATORY DISCLAIMER TEXT */}
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs text-gray-300 space-y-2 leading-relaxed">
              <p>
                Doğrulanmış rozeti, bir hesabın ürünlerimizdeki hareketlerine ve sağladığı bilgi veya belgelere dayalı olarak doğrulandığı anlamına gelir. Bazı doğrulanmış hesaplar önemli bir kişi, marka veya kuruluşa aitken bazı hesaplar ideora Verified abonesidir.
              </p>
              <p className="text-[11px] text-gray-400">
                Meta Verified aboneliğiyle bir doğrulanmış rozetine, proaktif hesap korumasına ve doğrudan desteğe erişebilirsin.{' '}
                <span className="text-blue-400 font-semibold hover:underline cursor-pointer">
                  Daha fazla bilgi al
                </span>
              </p>
            </div>

            {/* ACTION BUTTONS */}
            <div className="space-y-2.5 pt-2">
              <Link
                href="/basvuru"
                onClick={onClose}
                className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center transition-colors shadow-lg"
              >
                Doğrulanmış rozeti al
              </Link>
            </div>
          </div>

          {/* FOOTER CLOSE BUTTON */}
          <div className="p-4 border-t border-white/10 bg-[#16171a] flex justify-center">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-bold text-gray-300 hover:text-white transition-colors"
            >
              Kapat
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
