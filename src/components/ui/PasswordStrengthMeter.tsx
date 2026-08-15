'use client';

import { useMemo } from 'react';
import { Check, X, ShieldAlert, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PasswordStrengthMeterProps {
  password: string;
  username?: string;
  email?: string;
  showRules?: boolean;
}

export interface RuleResult {
  id: string;
  label: string;
  isValid: boolean;
}

/**
 * Gelişmiş Şifre Güç Göstergesi ve Doğrulayıcı
 * ─────────────────────────────────────────────
 * Şifrenin karmaşıklığını anlık analiz eder, kural kontrollerini yapar
 * ve kırmızıdan yeşile dolsan dinamik bir ilerleme çubuğu gösterir.
 */
export default function PasswordStrengthMeter({
  password,
  username = '',
  email = '',
  showRules = true,
}: PasswordStrengthMeterProps) {
  const analysis = useMemo(() => {
    if (!password) {
      return {
        score: 0,
        label: '',
        colorClass: 'bg-muted',
        textColorClass: 'text-muted-foreground',
        percentage: 0,
        rules: [],
        isValidAll: false,
      };
    }

    const cleanPassword = password.toLowerCase();
    const cleanUsername = username.trim().toLowerCase();
    const emailPrefix = email.split('@')[0]?.trim().toLowerCase() || '';

    // Ardışık sayı dizileri (123, 234, 987, 012 vb.)
    const hasSequentialNumbers =
      /123|234|345|456|567|678|789|012|987|876|765|654|543|432|321|210/.test(password);

    // 3 veya daha fazla kez tekrarlayan aynı karakter (aaa, 111, ***)
    const hasRepeatedChars = /(.)\1{2,}/.test(password);

    // Kullanıcı adı / E-posta içeriyor mu? (en az 3 karakterden büyükse kontrol et)
    const containsUsername =
      (cleanUsername.length >= 3 && cleanPassword.includes(cleanUsername)) ||
      (emailPrefix.length >= 3 && cleanPassword.includes(emailPrefix));

    const rules: RuleResult[] = [
      {
        id: 'length',
        label: 'En az 6 karakter',
        isValid: password.length >= 6,
      },
      {
        id: 'uppercase',
        label: 'En az bir büyük harf (A-Z, İÖÜŞĞÇ)',
        isValid: /[A-ZİÖÜŞĞÇ]/.test(password),
      },
      {
        id: 'lowercase',
        label: 'En az bir küçük harf (a-z, ıöüşğç)',
        isValid: /[a-zıöüşğç]/.test(password),
      },
      {
        id: 'digit_or_symbol',
        label: 'Rakam (0-9) veya özel sembol (!@#$%)',
        isValid: /[0-9]/.test(password) || /[^a-zA-Z0-9ıöüşğçİÖÜŞĞÇ]/.test(password),
      },
      {
        id: 'no_username',
        label: 'Kullanıcı adı veya e-posta içeremez',
        isValid: !containsUsername,
      },
      {
        id: 'no_sequential',
        label: 'Ardışık (1234) veya tekrarlayan (1111) sayılar içeremez',
        isValid: !hasSequentialNumbers && !hasRepeatedChars,
      },
    ];

    // Geçerli kural sayısı
    const passedCount = rules.filter((r) => r.isValid).length;

    // Skor hesaplama (0-4 arası)
    let score = 0;
    if (password.length >= 6) score++;
    if (/[A-ZİÖÜŞĞÇ]/.test(password) && /[a-zıöüşğç]/.test(password)) score++;
    if (/[0-9]/.test(password) || /[^a-zA-Z0-9ıöüşğçİÖÜŞĞÇ]/.test(password)) score++;
    if (!hasSequentialNumbers && !hasRepeatedChars && !containsUsername && password.length >= 8) {
      score++;
    }

    // Skor etiketleri ve renkleri
    let label = 'Çok Zayıf';
    let colorClass = 'bg-red-500';
    let textColorClass = 'text-red-500';
    let percentage = 20;

    if (score === 1) {
      label = 'Zayıf';
      colorClass = 'bg-red-500';
      textColorClass = 'text-red-500';
      percentage = 35;
    } else if (score === 2) {
      label = 'Orta Güçte';
      colorClass = 'bg-amber-500';
      textColorClass = 'text-amber-500';
      percentage = 60;
    } else if (score === 3) {
      label = 'İyi';
      colorClass = 'bg-lime-500';
      textColorClass = 'text-lime-500';
      percentage = 80;
    } else if (score >= 4 && passedCount === rules.length) {
      label = 'Çok Güçlü & Güvenli';
      colorClass = 'bg-emerald-500';
      textColorClass = 'text-emerald-500';
      percentage = 100;
    }

    const isValidAll = rules.every((r) => r.isValid);

    return {
      score,
      label,
      colorClass,
      textColorClass,
      percentage,
      rules,
      isValidAll,
    };
  }, [password, username, email]);

  if (!password && !showRules) return null;

  return (
    <div className="w-full space-y-3 mt-2">
      {/* Güç Çubuğu ve Etiket */}
      {password && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-muted-foreground flex items-center gap-1">
              Şifre Gücü:
            </span>
            <span className={cn('transition-colors duration-300 font-bold', analysis.textColorClass)}>
              {analysis.label}
            </span>
          </div>

          {/* Dinamik İlerleme Çubuğu */}
          <div className="h-2 w-full bg-secondary rounded-full overflow-hidden p-0.5 border border-border/40">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500 ease-out shadow-sm',
                analysis.colorClass
              )}
              style={{ width: `${analysis.percentage}%` }}
            />
          </div>
        </div>
      )}

      {/* Kural Kontrol Listesi */}
      {showRules && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-xs">
          {analysis.rules.map((rule) => {
            const isChecked = !!password && rule.isValid;

            return (
              <div
                key={rule.id}
                className={cn(
                  'flex items-center gap-2 py-1 px-2.5 rounded-lg border transition-all duration-200',
                  !password
                    ? 'bg-secondary/40 border-border/30 text-muted-foreground'
                    : isChecked
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-medium'
                    : 'bg-red-500/5 border-red-500/20 text-red-500/90 dark:text-red-400/90'
                )}
              >
                {isChecked ? (
                  <Check className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                ) : (
                  <X className={cn('w-3.5 h-3.5 shrink-0', password ? 'text-red-500' : 'text-muted-foreground/50')} />
                )}
                <span className="leading-tight text-[11px]">{rule.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Şifrenin tüm kuralları karşılayıp karşılamadığını hızlıca kontrol eden yardımcı fonksiyon
 */
export function validatePasswordRules(password: string, username = '', email = ''): { isValid: boolean; error?: string } {
  if (!password || password.length < 6) {
    return { isValid: false, error: 'Şifreniz en az 6 karakter olmalıdır.' };
  }

  if (!/[A-ZİÖÜŞĞÇ]/.test(password)) {
    return { isValid: false, error: 'Şifreniz en az bir büyük harf (A-Z, İÖÜŞĞÇ) içermelidir.' };
  }

  if (!/[a-zıöüşğç]/.test(password)) {
    return { isValid: false, error: 'Şifreniz en az bir küçük harf içermelidir.' };
  }

  if (!/[0-9]/.test(password) && !/[^a-zA-Z0-9ıöüşğçİÖÜŞĞÇ]/.test(password)) {
    return { isValid: false, error: 'Şifreniz en az bir rakam (0-9) veya özel sembol içermelidir.' };
  }

  const cleanPassword = password.toLowerCase();
  const cleanUsername = username.trim().toLowerCase();
  const emailPrefix = email.split('@')[0]?.trim().toLowerCase() || '';

  if (
    (cleanUsername.length >= 3 && cleanPassword.includes(cleanUsername)) ||
    (emailPrefix.length >= 3 && cleanPassword.includes(emailPrefix))
  ) {
    return { isValid: false, error: 'Şifreniz kullanıcı adınızı veya e-postanızı içeremez.' };
  }

  const hasSequentialNumbers = /123|234|345|456|567|678|789|012|987|876|765|654|543|432|321|210/.test(password);
  const hasRepeatedChars = /(.)\1{2,}/.test(password);

  if (hasSequentialNumbers || hasRepeatedChars) {
    return { isValid: false, error: 'Şifreniz ardışık (1234) veya tekrarlayan (1111) karakterler içeremez.' };
  }

  return { isValid: true };
}
