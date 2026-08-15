'use client';

import { useState, useEffect, useTransition, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers';
import Image from 'next/image';
import Link from 'next/link';
import {
  Users, ShieldAlert, Loader2, Check, X, FileCheck, Search,
  ChevronDown, ChevronUp, MessageSquare, ShieldCheck, UserCheck,
  BarChart3, Mail, Flag, Trash2, Eye, TrendingUp, BookOpen,
  FolderOpen, AlertTriangle, Send, RefreshCw, Ban, Star, ExternalLink
} from 'lucide-react';
import { cn } from '@/lib/utils';

type AdminTab = 'dashboard' | 'basvurular' | 'kullanicilar' | 'raporlar' | 'email';

// ─── Küçük yardımcı bileşenler ───────────────────────────────────────────────

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) {
  return (
    <div className={`relative bg-card border border-border rounded-2xl p-5 overflow-hidden group hover:shadow-lg transition-all duration-300`}>
      <div className={`absolute top-0 left-0 right-0 h-0.5 ${color}`} />
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-1">{label}</p>
          <p className="text-3xl font-black text-foreground">{value}</p>
        </div>
        <div className={`p-3 rounded-xl bg-secondary/60 ${color.replace('bg-', 'text-')}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-1.5">
      {children}
    </h2>
  );
}

// ─── Ana Bileşen ─────────────────────────────────────────────────────────────

export default function AdminPaneliPage() {
  const router = useRouter();
  const { firebaseUser, dbUser, isLoading, isAuthenticated } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // ── Data states ──
  const [stats, setStats] = useState<Record<string, any> | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  const [applications, setApplications] = useState<Record<string, any>[]>([]);
  const [appsLoading, setAppsLoading] = useState(false);

  const [users, setUsers] = useState<Record<string, any>[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);

  const [reports, setReports] = useState<Record<string, any>[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsFilter, setReportsFilter] = useState<'pending' | 'resolved' | 'dismissed'>('pending');
  const [reportsTypeFilter, setReportsTypeFilter] = useState<string>('all');

  // ── Email states ──
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailResult, setEmailResult] = useState<string | null>(null);

  // ── UI states ──
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [reviewerNotes, setReviewerNotes] = useState<Record<string, string>>({});

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // ── Ban modal states ──
  const [selectedUserForBan, setSelectedUserForBan] = useState<Record<string, any> | null>(null);
  const [banReason, setBanReason] = useState<string>('uygunsuz_icerik');
  const [banDuration, setBanDuration] = useState<string>('7d');
  const [banDescription, setBanDescription] = useState('');
  const [banSubmitting, setBanSubmitting] = useState(false);

  const openBanModal = (u: Record<string, any>) => {
    setSelectedUserForBan(u);
    setBanReason('uygunsuz_icerik');
    setBanDuration('7d');
    setBanDescription(u.ban_description ?? '');
  };

  const handleBanSubmit = async (action: 'ban' | 'unban' = 'ban') => {
    if (!selectedUserForBan) return;
    const token = await getToken();
    if (!token) return;

    setBanSubmitting(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/admin/users/ban', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          userId: selectedUserForBan.id,
          reason: banReason,
          duration: banDuration,
          description: banDescription,
          action,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess(data.message || 'Kullanıcı durumu güncellendi.');
        setSelectedUserForBan(null);
        fetchUsers();
      } else {
        setError(data.error || 'İşlem gerçekleştirilemedi.');
      }
    } catch (e) {
      setError('Sunucu bağlantı hatası oluştu.');
    } finally {
      setBanSubmitting(false);
    }
  };

  const getUserStatus = (u: Record<string, any>): { key: 'active' | 'suspended' | 'banned'; label: string } => {
    const rawStatus = u.status || u.account_status;
    if (rawStatus === 'banned') return { key: 'banned', label: 'Banlı' };
    if (rawStatus === 'suspended') {
      const untilStr = u.banned_until || u.suspended_until;
      if (untilStr && new Date(untilStr) < new Date()) {
        return { key: 'active', label: 'Aktif' };
      }
      return { key: 'suspended', label: 'Askıda' };
    }
    return { key: 'active', label: 'Aktif' };
  };

  // ── Access Control ──
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !dbUser) { router.replace('/giris-yap'); return; }
    const isAdmin = dbUser.role === 'admin';
    if (!isAdmin) { router.replace('/'); return; }
  }, [dbUser, isAuthenticated, isLoading, router]);

  // ── Fetch helpers ──
  const getToken = useCallback(async () => {
    if (!firebaseUser) return null;
    return firebaseUser.idToken;
  }, [firebaseUser]);

  const fetchStats = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    setStatsLoading(true);
    try {
      const res = await fetch('/api/admin/stats', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) setStats(await res.json());
    } catch (e) { console.error(e); }
    finally { setStatsLoading(false); }
  }, [getToken]);

  const fetchApplications = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    setAppsLoading(true);
    try {
      const res = await fetch('/api/admin/applications', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { const d = await res.json(); setApplications(d.applications ?? []); }
    } catch (e) { console.error(e); }
    finally { setAppsLoading(false); }
  }, [getToken]);

  const fetchUsers = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    setUsersLoading(true);
    try {
      const res = await fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { const d = await res.json(); setUsers(d.users ?? []); }
    } catch (e) { console.error(e); }
    finally { setUsersLoading(false); }
  }, [getToken]);

  const fetchReports = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    setReportsLoading(true);
    try {
      const typeParam = reportsTypeFilter !== 'all' ? `&type=${reportsTypeFilter}` : '';
      const res = await fetch(`/api/admin/reports?status=${reportsFilter}${typeParam}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { const d = await res.json(); setReports(d.reports ?? []); }
    } catch (e) { console.error(e); }
    finally { setReportsLoading(false); }
  }, [getToken, reportsFilter, reportsTypeFilter]);

  // Load stats on mount
  useEffect(() => { fetchStats(); }, [fetchStats]);

  // Load tab-specific data when tab changes
  useEffect(() => {
    if (activeTab === 'basvurular') fetchApplications();
    if (activeTab === 'kullanicilar') fetchUsers();
    if (activeTab === 'raporlar') fetchReports();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'raporlar') fetchReports();
  }, [reportsFilter, reportsTypeFilter]);

  // ── Application actions ──
  const handleApplication = async (id: string, action: 'approve' | 'reject', role: string = 'yazar') => {
    const token = await getToken();
    if (!token) return;
    setError(''); setSuccess('');
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/applications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            applicationId: id,
            status: action === 'approve' ? 'approved' : 'rejected',
            action,
            role,
            reviewNotes: reviewerNotes[id] ?? '',
            reviewerNote: reviewerNotes[id] ?? ''
          })
        });
        const data = await res.json();
        if (res.ok) {
          setSuccess(action === 'approve' ? 'Başvuru onaylandı!' : 'Başvuru reddedildi.');
          setApplications(prev => prev.filter(a => a.id !== id));
        } else {
          setError(data.error ?? 'İşlem başarısız.');
        }
      } catch (e) { setError('Sunucu hatası.'); }
    });
  };

  // ── Role change ──
  const handleRoleChange = async (userId: string, newRole: string) => {
    const token = await getToken();
    if (!token) return;
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ userId, role: newRole })
        });
        if (res.ok) {
          setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
          setSuccess('Rol güncellendi.');
        }
      } catch (e) { setError('Rol güncellenemedi.'); }
    });
  };

  // ── Report actions ──
  const handleReport = async (reportId: string, action: 'resolve' | 'dismiss') => {
    const token = await getToken();
    if (!token) return;
    startTransition(async () => {
      try {
        const res = await fetch('/api/admin/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ reportId, action })
        });
        if (res.ok) {
          setReports(prev => prev.filter(r => r.id !== reportId));
          setSuccess(action === 'resolve' ? 'Şikayet çözümlendi.' : 'Şikayet reddedildi.');
        }
      } catch (e) { setError('İşlem başarısız.'); }
    });
  };

  // ── Email blast ──
  const handleSendEmail = async () => {
    const token = await getToken();
    if (!token || !emailSubject.trim() || !emailBody.trim()) return;
    setEmailSending(true); setEmailResult(null);
    try {
      const res = await fetch('/api/admin/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ subject: emailSubject.trim(), body: emailBody.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setEmailResult(`✅ ${data.sentCount ?? '?'} kullanıcıya e-posta gönderildi.`);
        setEmailSubject(''); setEmailBody('');
      } else {
        setEmailResult(`❌ Hata: ${data.error ?? 'Gönderim başarısız.'}`);
      }
    } catch (e) { setEmailResult('❌ Sunucu hatası.'); }
    finally { setEmailSending(false); }
  };

  // ── Filtered users ──
  const filteredUsers = users.filter(u =>
    u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const TABS: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'basvurular', label: 'Başvurular', icon: <FileCheck className="w-4 h-4" /> },
    { id: 'kullanicilar', label: 'Kullanıcılar', icon: <Users className="w-4 h-4" /> },
    { id: 'raporlar', label: 'Şikayetler', icon: <Flag className="w-4 h-4" /> },
    { id: 'email', label: 'Toplu E-Posta', icon: <Mail className="w-4 h-4" /> },
  ];

  const REASON_LABELS: Record<string, string> = {
    hate_speech: 'Nefret Söylemi',
    spam: 'Spam',
    harassment: 'Taciz/Zorbalık',
    inappropriate: 'Müstehcenlik',
    violence: 'Şiddet/Tehdit',
    other: 'Diğer',
  };

  if (!isMounted || isLoading || !dbUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ── */}
      <div className="border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-brand-primary flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-white" />
              </div>
              <div>
                <h1 className="font-black text-sm text-foreground">Admin Paneli</h1>
                <p className="text-[10px] text-muted-foreground">ideora Yönetim Merkezi</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground hidden sm:block">
                {dbUser.display_name ?? dbUser.username} — <span className="text-brand-primary font-bold">{dbUser.role}</span>
              </span>
              <button onClick={fetchStats} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all" title="Yenile">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ── Status Bar ── */}
        {(error || success) && (
          <div className={cn(
            'mb-4 px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2',
            error ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-green-500/10 text-green-400 border border-green-500/20'
          )}>
            {error ? <AlertTriangle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            {error || success}
            <button onClick={() => { setError(''); setSuccess(''); }} className="ml-auto text-xs opacity-60 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex gap-6">
          {/* ── Sidebar ── */}
          <aside className="hidden lg:flex flex-col w-52 flex-shrink-0 gap-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 text-left',
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all shadow-md shadow-brand-primary/20'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}
              >
                {tab.icon}
                {tab.label}
                {tab.id === 'basvurular' && Boolean(stats?.pendingApplications) && (
                  <span className="ml-auto bg-brand-accent text-neutral-900 text-[10px] font-black rounded-full px-1.5 py-0.5">
                    {stats?.pendingApplications}
                  </span>
                )}
                {tab.id === 'raporlar' && Boolean(stats?.pendingReports) && (
                  <span className="ml-auto bg-destructive text-white text-[10px] font-black rounded-full px-1.5 py-0.5">
                    {stats?.pendingReports}
                  </span>
                )}
              </button>
            ))}
          </aside>

          {/* ── Mobile Tab Strip ── */}
          <div className="flex lg:hidden gap-1 mb-4 overflow-x-auto pb-1 flex-shrink-0 w-full">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap',
                  activeTab === tab.id ? 'bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#991B1B] !text-white shadow-glow-premium border border-white/10 hover:shadow-glow-brand hover:scale-[1.02] active:scale-95 transition-all' : 'bg-secondary text-muted-foreground'
                )}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* ── Main Content ── */}
          <main className="flex-1 min-w-0 space-y-6">

            {/* ══ DASHBOARD ══ */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-black text-foreground mb-1">Genel Bakış</h2>
                  <p className="text-sm text-muted-foreground">Platform istatistikleri ve özet bilgiler</p>
                </div>

                {statsLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-primary" /></div>
                ) : stats ? (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <StatCard icon={<Users className="w-5 h-5" />} label="Toplam Kullanıcı" value={stats.totalUsers ?? 0} color="bg-brand-primary" />
                      <StatCard icon={<BookOpen className="w-5 h-5" />} label="Makaleler" value={stats.totalArticles ?? 0} color="bg-blue-500" />
                      <StatCard icon={<MessageSquare className="w-5 h-5" />} label="Yorumlar" value={stats.totalComments ?? 0} color="bg-green-500" />
                      <StatCard icon={<FolderOpen className="w-5 h-5" />} label="Projeler / Gönderiler" value={stats.totalPosts ?? 0} color="bg-purple-500" />
                      <StatCard icon={<FileCheck className="w-5 h-5" />} label="Bekleyen Başvurular" value={stats.pendingApplications ?? 0} color="bg-brand-accent" />
                      <StatCard icon={<Flag className="w-5 h-5" />} label="Bekleyen Şikayetler" value={stats.pendingReports ?? 0} color="bg-destructive" />
                    </div>

                    {/* Quick actions */}
                    <div className="bg-card border border-border rounded-2xl p-5">
                      <SectionTitle><TrendingUp className="w-3.5 h-3.5" /> Hızlı Aksiyonlar</SectionTitle>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <button
                          onClick={() => setActiveTab('basvurular')}
                          className="flex items-center gap-3 p-4 bg-secondary/40 rounded-xl hover:bg-secondary transition-all text-left group"
                        >
                          <FileCheck className="w-5 h-5 text-brand-accent group-hover:scale-110 transition-transform" />
                          <div>
                            <p className="text-sm font-bold text-foreground">{stats.pendingApplications ?? 0} Başvuru</p>
                            <p className="text-[10px] text-muted-foreground">inceleme bekliyor</p>
                          </div>
                        </button>
                        <button
                          onClick={() => setActiveTab('raporlar')}
                          className="flex items-center gap-3 p-4 bg-secondary/40 rounded-xl hover:bg-secondary transition-all text-left group"
                        >
                          <Flag className="w-5 h-5 text-destructive group-hover:scale-110 transition-transform" />
                          <div>
                            <p className="text-sm font-bold text-foreground">{stats.pendingReports ?? 0} Şikayet</p>
                            <p className="text-[10px] text-muted-foreground">değerlendirme bekliyor</p>
                          </div>
                        </button>
                        <button
                          onClick={() => setActiveTab('email')}
                          className="flex items-center gap-3 p-4 bg-secondary/40 rounded-xl hover:bg-secondary transition-all text-left group"
                        >
                          <Mail className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
                          <div>
                            <p className="text-sm font-bold text-foreground">Duyuru Gönder</p>
                            <p className="text-[10px] text-muted-foreground">tüm kullanıcılara</p>
                          </div>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">İstatistikler yüklenemedi.</div>
                )}
              </div>
            )}

            {/* ══ BAŞVURULAR ══ */}
            {activeTab === 'basvurular' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-black text-foreground">Yazar Başvuruları</h2>
                  <button onClick={fetchApplications} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all">
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {appsLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-primary" /></div>
                ) : applications.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-2xl">
                    <FileCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">Bekleyen başvuru bulunmuyor.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {applications.map(app => (
                      <div key={app.id} className="bg-card border border-border rounded-2xl overflow-hidden">
                        <button
                          onClick={() => setExpandedAppId(expandedAppId === app.id ? null : app.id)}
                          className="w-full flex items-center justify-between p-4 hover:bg-secondary/30 transition-all"
                        >
                          <div className="flex items-center gap-3">
                            {app.kullanici?.avatar_url ? (
                              <Image src={app.kullanici.avatar_url} alt="" width={36} height={36} className="rounded-full border border-border" />
                            ) : (
                              <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs">
                                {(app.kullanici?.display_name ?? '?')[0].toUpperCase()}
                              </div>
                            )}
                            <div className="text-left">
                              <p className="font-bold text-sm text-foreground">{app.kullanici?.display_name ?? app.kullanici?.username}</p>
                              <p className="text-[10px] text-muted-foreground">@{app.kullanici?.username} • {app.kullanici?.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] bg-brand-accent/20 text-brand-accent rounded-full px-2 py-0.5 font-bold">Bekliyor</span>
                            {expandedAppId === app.id ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                          </div>
                        </button>

                        {expandedAppId === app.id && (
                          <div className="px-4 pb-4 border-t border-border/50 pt-4 space-y-3">
                            {app.motivation && (
                              <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1">Motivasyon</p>
                                <p className="text-sm text-foreground bg-secondary/30 p-3 rounded-xl leading-relaxed">{app.motivation}</p>
                              </div>
                            )}
                            {app.experience && (
                              <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1">Deneyim</p>
                                <p className="text-sm text-foreground bg-secondary/30 p-3 rounded-xl leading-relaxed">{app.experience}</p>
                              </div>
                            )}
                            <div>
                              <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1">Gözlemci Notu (İsteğe Bağlı)</p>
                              <textarea
                                value={reviewerNotes[app.id] ?? ''}
                                onChange={e => setReviewerNotes(prev => ({ ...prev, [app.id]: e.target.value }))}
                                className="w-full px-3 py-2 bg-secondary border border-border text-xs rounded-xl focus:outline-none focus:border-brand-primary"
                                rows={2}
                                placeholder="Bu başvuruya not ekleyin..."
                              />
                            </div>
                            <div className="flex gap-2 justify-end pt-1">
                              <button
                                onClick={() => handleApplication(app.id, 'reject')}
                                disabled={isPending}
                                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-full bg-secondary hover:bg-destructive/20 text-muted-foreground hover:text-destructive transition-all"
                              >
                                <X className="w-3 h-3" /> Reddet
                              </button>
                              <button
                                onClick={() => handleApplication(app.id, 'approve')}
                                disabled={isPending}
                                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white transition-all"
                              >
                                <Check className="w-3 h-3" /> Onayla
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ══ KULLANICILAR ══ */}
            {activeTab === 'kullanicilar' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-xl font-black text-foreground">Kullanıcı Yönetimi</h2>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Kullanıcı ara..."
                      className="pl-8 pr-3 py-2 text-xs bg-card border border-border rounded-xl focus:outline-none focus:border-brand-primary w-56"
                    />
                  </div>
                </div>

                {usersLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-primary" /></div>
                ) : (
                  <div className="bg-card border border-border rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border bg-secondary/30">
                            <th className="text-left p-3 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Kullanıcı</th>
                            <th className="text-left p-3 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground hidden sm:table-cell">E-Posta</th>
                            <th className="text-left p-3 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Rol</th>
                            <th className="text-left p-3 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Durum</th>
                            {dbUser?.role === 'admin' && (
                              <th className="text-left p-3 text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">Aksiyon</th>
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/30">
                          {filteredUsers.map(u => {
                            const statusInfo = getUserStatus(u);
                            return (
                              <tr key={u.id} className="hover:bg-secondary/20 transition-colors">
                                <td className="p-3">
                                  <div className="flex items-center gap-2">
                                    {u.avatar_url ? (
                                      <Image src={u.avatar_url} alt="" width={28} height={28} className="rounded-full border border-border" />
                                    ) : (
                                      <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center font-bold text-[10px] text-muted-foreground">
                                        {(u.display_name ?? '?')[0].toUpperCase()}
                                      </div>
                                    )}
                                    <div>
                                      <Link href={`/${u.username}`} className="font-bold text-foreground hover:text-brand-primary transition-colors">{u.display_name ?? u.username}</Link>
                                      <p className="text-[10px] text-muted-foreground">@{u.username}</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-3 text-muted-foreground hidden sm:table-cell">{u.email}</td>
                                <td className="p-3">
                                  <span className={cn(
                                    'px-2 py-0.5 rounded-full text-[10px] font-bold',
                                    u.role === 'admin' ? 'bg-brand-primary/20 text-brand-primary' :
                                    u.role === 'editor' ? 'bg-blue-500/20 text-blue-400' :
                                    'bg-secondary text-muted-foreground'
                                  )}>
                                    {u.role ?? 'user'}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <span className={cn(
                                    'px-2 py-0.5 rounded-full text-[10px] font-bold border',
                                    statusInfo.key === 'active' ? 'bg-green-500/15 text-green-400 border-green-500/20' :
                                    statusInfo.key === 'suspended' ? 'bg-amber-500/15 text-amber-400 border-amber-500/20' :
                                    'bg-red-500/15 text-red-400 border-red-500/20'
                                  )}>
                                    {statusInfo.label}
                                  </span>
                                </td>
                                {dbUser?.role === 'admin' && (
                                  <td className="p-3">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <select
                                        value={u.role ?? 'user'}
                                        onChange={e => handleRoleChange(u.id, e.target.value)}
                                        className="text-[10px] bg-secondary border border-border rounded-lg px-2 py-1 focus:outline-none focus:border-brand-primary"
                                        disabled={u.id === dbUser?.id}
                                      >
                                        <option value="user">user</option>
                                        <option value="editor">editor</option>
                                        <option value="admin">admin</option>
                                      </select>
                                      <button
                                        onClick={() => openBanModal(u)}
                                        disabled={u.id === dbUser?.id}
                                        className="flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg bg-destructive/15 text-destructive hover:bg-destructive/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                                        title="Askıya Al / Banla"
                                      >
                                        <Ban className="w-3 h-3" />
                                        Askıya Al / Banla
                                      </button>
                                    </div>
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {filteredUsers.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground text-sm">Kullanıcı bulunamadı.</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ══ RAPORLAR / ŞİKAYETLER ══ */}
            {activeTab === 'raporlar' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-xl font-black text-foreground">Şikayet Yönetimi</h2>
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={reportsTypeFilter}
                      onChange={e => setReportsTypeFilter(e.target.value)}
                      className="px-3 py-1.5 text-xs font-bold bg-card border border-border rounded-xl focus:outline-none focus:border-brand-primary cursor-pointer"
                    >
                      <option value="all">Tüm İçerik Tipleri</option>
                      <option value="comment">💬 Yorumlar</option>
                      <option value="article">📄 Makaleler</option>
                      <option value="project">🚀 Projeler</option>
                      <option value="gonderi">📌 Gönderiler</option>
                      <option value="forum_entry">💬 Forum</option>
                    </select>

                    <div className="flex gap-1 bg-secondary/40 rounded-xl p-1">
                      {(['pending', 'resolved', 'dismissed'] as const).map(f => (
                        <button
                          key={f}
                          onClick={() => setReportsFilter(f)}
                          className={cn(
                            'px-3 py-1.5 text-xs font-bold rounded-lg transition-all',
                            reportsFilter === f ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {f === 'pending' ? '⏳ Bekliyor' : f === 'resolved' ? '✅ Çözümlendi' : '❌ Reddedildi'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {reportsLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand-primary" /></div>
                ) : reports.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-2xl">
                    <Flag className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium">Bu filtrede şikayet bulunamadı.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reports.map(report => (
                      <div key={report.id} className="bg-card border border-border rounded-2xl p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="text-[10px] bg-destructive/15 text-destructive rounded-full px-2 py-0.5 font-bold">
                                {REASON_LABELS[report.reason] ?? report.reason}
                              </span>
                              <span className="text-[10px] bg-secondary text-muted-foreground rounded-full px-2 py-0.5 font-bold uppercase">
                                {report.content_type}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {new Date(report.created_at).toLocaleDateString('tr-TR')}
                              </span>
                            </div>

                            {report.description && (
                              <p className="text-xs text-muted-foreground italic mb-2">"{report.description}"</p>
                            )}

                            {(report.contentDetails || report.content_snippet) && (
                              <div className="p-3 bg-secondary/30 rounded-xl border border-border/40 space-y-1.5">
                                {report.contentDetails?.title && (
                                  <p className="text-xs font-bold text-foreground">{report.contentDetails.title}</p>
                                )}
                                <p className="text-xs text-foreground/90 line-clamp-3">
                                  {report.contentDetails?.text || report.content_snippet}
                                </p>
                                {report.reportedAuthor && (
                                  <p className="text-[10px] text-muted-foreground">
                                    İçerik Sahibi: <strong className="text-foreground">@{report.reportedAuthor.username ?? report.reportedAuthor.display_name}</strong>
                                  </p>
                                )}
                                {report.contentDetails?.url && (
                                  <a
                                    href={report.contentDetails.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-primary hover:underline pt-1"
                                  >
                                    İçeriği / Yorumu Gör <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>

                          {report.status === 'pending' && (
                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              <button
                                onClick={() => handleReport(report.id, 'dismiss')}
                                disabled={isPending}
                                title="Şikayeti Reddet"
                                className="px-2.5 py-1.5 rounded-lg bg-secondary hover:bg-secondary/70 text-muted-foreground text-xs font-semibold flex items-center gap-1 transition-all"
                              >
                                <X className="w-3.5 h-3.5" /> Reddet
                              </button>
                              <button
                                onClick={() => handleReport(report.id, 'resolve')}
                                disabled={isPending}
                                title="İçeriği / Yorumu Sil ve Çözümle"
                                className="px-2.5 py-1.5 rounded-lg bg-destructive/15 hover:bg-destructive/25 text-destructive text-xs font-bold flex items-center gap-1 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Sil ve Çözümle
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="text-[10px] text-muted-foreground border-t border-border/40 pt-2 flex gap-3">
                          <span>Şikayet eden: <strong className="text-foreground">@{report.reporter?.username ?? '?'}</strong></span>
                          <span>İçerik ID: <code className="font-mono text-brand-primary">{report.content_id?.slice(0, 8)}…</code></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ══ TOPLU E-POSTA ══ */}
            {activeTab === 'email' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-xl font-black text-foreground">Toplu E-Posta Gönder</h2>
                  <p className="text-sm text-muted-foreground mt-0.5">Tüm aktif kullanıcılara duyuru e-postası gönder</p>
                </div>

                <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">E-Posta Konusu</label>
                    <input
                      type="text"
                      value={emailSubject}
                      onChange={e => setEmailSubject(e.target.value)}
                      placeholder="Örn: Platformumuzda yeni özellikler!"
                      className="w-full px-4 py-2.5 bg-secondary border border-border text-sm rounded-xl focus:outline-none focus:border-brand-primary transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground">E-Posta İçeriği</label>
                    <textarea
                      value={emailBody}
                      onChange={e => setEmailBody(e.target.value)}
                      placeholder="Kullanıcılara iletmek istediğiniz duyuru metnini buraya yazın. HTML formatı desteklenmektedir."
                      rows={8}
                      className="w-full px-4 py-3 bg-secondary border border-border text-sm rounded-xl focus:outline-none focus:border-brand-primary transition-all font-mono"
                    />
                  </div>

                  <div className="p-4 bg-brand-accent/5 border border-brand-accent/20 rounded-xl text-xs text-brand-accent flex gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>
                      Bu e-posta <strong>platformdaki tüm aktif kullanıcılara</strong> gönderilecektir. Gönderim geri alınamaz. Lütfen içeriği dikkatlice kontrol edin.
                    </div>
                  </div>

                  {emailResult && (
                    <div className={cn(
                      'px-4 py-3 rounded-xl text-sm font-semibold',
                      emailResult.startsWith('✅') ? 'bg-green-500/10 text-green-400 border border-green-500/20' : 'bg-destructive/10 text-destructive border border-destructive/20'
                    )}>
                      {emailResult}
                    </div>
                  )}

                  <div className="flex justify-end pt-2">
                    <button
                      onClick={handleSendEmail}
                      disabled={emailSending || !emailSubject.trim() || !emailBody.trim()}
                      className="flex items-center gap-2 px-6 py-2.5 text-sm font-bold rounded-full bg-brand-primary hover:bg-brand-primary-hover text-white transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {emailSending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {emailSending ? 'Gönderiliyor...' : 'Tüm Kullanıcılara Gönder'}
                    </button>
                  </div>
                </div>
              </div>
            )}

          </main>
        </div>
      </div>
      {/* ══ BAN MODAL ══ */}
      {selectedUserForBan && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-destructive font-black text-sm">
                <Ban className="w-4 h-4" />
                Kullanıcıyı Askıya Al / Banla
              </div>
              <button
                onClick={() => setSelectedUserForBan(null)}
                className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-secondary/40 p-3 rounded-xl flex items-center gap-3 border border-border/50">
              {selectedUserForBan.avatar_url ? (
                <Image src={selectedUserForBan.avatar_url} alt="" width={36} height={36} className="rounded-full border border-border" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs">
                  {(selectedUserForBan.display_name ?? '?')[0].toUpperCase()}
                </div>
              )}
              <div className="text-xs min-w-0 flex-1">
                <p className="font-bold text-foreground truncate">{selectedUserForBan.display_name ?? selectedUserForBan.username}</p>
                <p className="text-[10px] text-muted-foreground truncate">@{selectedUserForBan.username} • {selectedUserForBan.email}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1.5">
                  Gerekçe / Sebep
                </label>
                <select
                  value={banReason}
                  onChange={e => setBanReason(e.target.value)}
                  className="w-full bg-secondary border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-brand-primary"
                >
                  <option value="uygunsuz_icerik">Uygunsuz İçerik</option>
                  <option value="hakaret_taciz">Hakaret / Taciz</option>
                  <option value="spam">Spam</option>
                  <option value="telif_ihlali">Telif İhlali</option>
                  <option value="diger">Diğer</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1.5">
                  Süre Seçimi
                </label>
                <select
                  value={banDuration}
                  onChange={e => setBanDuration(e.target.value)}
                  className="w-full bg-secondary border border-border rounded-xl px-3 py-2 text-xs font-semibold focus:outline-none focus:border-brand-primary"
                >
                  <option value="7d">7 Gün (Askıya Al)</option>
                  <option value="30d">30 Gün (Askıya Al)</option>
                  <option value="permanent">Kalıcı (Banla)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1.5">
                  Açıklama (Serbest Metin)
                </label>
                <textarea
                  value={banDescription}
                  onChange={e => setBanDescription(e.target.value)}
                  placeholder="Kullanıcıya veya sistem kayıtlarına düşülecek açıklama metni..."
                  rows={3}
                  className="w-full bg-secondary border border-border rounded-xl p-3 text-xs focus:outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
              {getUserStatus(selectedUserForBan).key !== 'active' ? (
                <button
                  onClick={() => handleBanSubmit('unban')}
                  disabled={banSubmitting}
                  className="px-3 py-2 text-xs font-bold rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-all disabled:opacity-50"
                >
                  Askı / Ban Kaldır
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSelectedUserForBan(null)}
                  disabled={banSubmitting}
                  className="px-4 py-2 text-xs font-bold rounded-xl bg-secondary text-muted-foreground hover:text-foreground transition-all"
                >
                  İptal
                </button>
                <button
                  onClick={() => handleBanSubmit('ban')}
                  disabled={banSubmitting}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-destructive text-white hover:bg-destructive/90 transition-all disabled:opacity-50"
                >
                  {banSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  İşlemi Uygula
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
