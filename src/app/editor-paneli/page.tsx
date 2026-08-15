'use client';

import { useState, useEffect, useTransition, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/providers';
import Image from 'next/image';
import Link from 'next/link';
import {
  Users, Loader2, Check, X, FileCheck, Search,
  ChevronDown, ChevronUp, MessageSquare, ShieldCheck,
  BarChart3, Flag, AlertTriangle, RefreshCw, BookOpen,
  FolderOpen, Trash2, ExternalLink
} from 'lucide-react';
import { cn } from '@/lib/utils';

type EditorTab = 'dashboard' | 'basvurular' | 'kullanicilar' | 'raporlar';

function StatCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number | string; color: string }) {
  return (
    <div className="relative bg-card border border-border rounded-2xl p-5 overflow-hidden group hover:shadow-lg transition-all duration-300">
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

export default function EditorPaneliPage() {
  const router = useRouter();
  const { firebaseUser, dbUser, isLoading, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<EditorTab>('dashboard');

  // Data states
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

  // UI states
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [reviewerNotes, setReviewerNotes] = useState<Record<string, string>>({});

  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Access Control Guard
  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated || !dbUser) {
      router.replace('/giris-yap');
      return;
    }
    const isEditorOrAdmin = ['editor', 'admin'].includes(dbUser.role);
    if (!isEditorOrAdmin) {
      router.replace('/');
      return;
    }
  }, [dbUser, isAuthenticated, isLoading, router]);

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
    } catch (e) {
      console.error(e);
    } finally {
      setStatsLoading(false);
    }
  }, [getToken]);

  const fetchApplications = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    setAppsLoading(true);
    try {
      const res = await fetch('/api/admin/applications', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const d = await res.json();
        setApplications(d.applications ?? []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAppsLoading(false);
    }
  }, [getToken]);

  const fetchUsers = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    setUsersLoading(true);
    try {
      const res = await fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const d = await res.json();
        setUsers(d.users ?? []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUsersLoading(false);
    }
  }, [getToken]);

  const fetchReports = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    setReportsLoading(true);
    try {
      const typeParam = reportsTypeFilter !== 'all' ? `&type=${reportsTypeFilter}` : '';
      const res = await fetch(`/api/admin/reports?status=${reportsFilter}${typeParam}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const d = await res.json();
        setReports(d.reports ?? []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setReportsLoading(false);
    }
  }, [getToken, reportsFilter, reportsTypeFilter]);

  // Load stats on mount
  useEffect(() => {
    if (dbUser && ['editor', 'admin'].includes(dbUser.role)) {
      fetchStats();
    }
  }, [fetchStats, dbUser]);

  // Load tab-specific data when tab changes
  useEffect(() => {
    if (!dbUser || !['editor', 'admin'].includes(dbUser.role)) return;
    if (activeTab === 'basvurular') fetchApplications();
    if (activeTab === 'kullanicilar') fetchUsers();
    if (activeTab === 'raporlar') fetchReports();
  }, [activeTab, dbUser, fetchApplications, fetchUsers, fetchReports]);

  useEffect(() => {
    if (!dbUser || !['editor', 'admin'].includes(dbUser.role)) return;
    if (activeTab === 'raporlar') fetchReports();
  }, [reportsFilter, reportsTypeFilter, activeTab, dbUser, fetchReports]);

  // Application actions
  const handleApplication = async (id: string, action: 'approve' | 'reject', role: string = 'yazar') => {
    const token = await getToken();
    if (!token) return;
    setError('');
    setSuccess('');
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
      } catch (e) {
        setError('Sunucu hatası.');
      }
    });
  };

  // Report actions
  const handleReport = async (reportId: string, action: 'resolve' | 'dismiss') => {
    const token = await getToken();
    if (!token) return;
    setError('');
    setSuccess('');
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
        } else {
          const data = await res.json();
          setError(data.error ?? 'İşlem başarısız.');
        }
      } catch (e) {
        setError('İşlem başarısız.');
      }
    });
  };

  // Filtered users
  const filteredUsers = users.filter(u =>
    u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const TABS: { id: EditorTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Genel Bakış', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'basvurular', label: 'Başvurular', icon: <FileCheck className="w-4 h-4" /> },
    { id: 'kullanicilar', label: 'Kullanıcılar', icon: <Users className="w-4 h-4" /> },
    { id: 'raporlar', label: 'Şikayetler', icon: <Flag className="w-4 h-4" /> },
  ];

  const REASON_LABELS: Record<string, string> = {
    hate_speech: 'Nefret Söylemi',
    spam: 'Spam',
    harassment: 'Taciz/Zorbalık',
    inappropriate: 'Müstehcenlik',
    violence: 'Şiddet/Tehdit',
    other: 'Diğer',
  };

  if (isLoading || !dbUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      {/* Header */}
      <div className="border-b border-border bg-card/85 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <h1 className="font-black text-sm text-foreground">Editör Paneli</h1>
                <p className="text-[10px] text-muted-foreground">İçerik ve Başvuru Denetleme</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground hidden sm:block">
                {dbUser.display_name ?? dbUser.username} — <span className="text-blue-400 font-bold">{dbUser.role}</span>
              </span>
              <button onClick={fetchStats} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all" title="Yenile">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Status Messages */}
        {(error || success) && (
          <div className={cn(
            'mb-4 px-4 py-3 rounded-xl text-xs font-semibold flex items-center gap-2 border',
            error ? 'bg-destructive/10 text-destructive border-destructive/20' : 'bg-green-500/10 text-green-400 border-green-500/20'
          )}>
            {error ? <AlertTriangle className="w-4 h-4" /> : <Check className="w-4 h-4" />}
            {error || success}
            <button onClick={() => { setError(''); setSuccess(''); }} className="ml-auto text-xs opacity-60 hover:opacity-100">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:flex flex-col w-52 flex-shrink-0 gap-1.5">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-bold transition-all duration-200 text-left border',
                  activeTab === tab.id
                    ? 'bg-blue-500/10 border-blue-500/25 text-blue-400 shadow-xs'
                    : 'text-muted-foreground border-transparent hover:text-foreground hover:bg-secondary/40'
                )}
              >
                {tab.icon}
                {tab.label}
                {tab.id === 'basvurular' && Boolean(stats?.pendingApplications) && (
                  <span className="ml-auto bg-blue-500 text-white text-[9px] font-black rounded-full px-1.5 py-0.5">
                    {stats?.pendingApplications}
                  </span>
                )}
                {tab.id === 'raporlar' && Boolean(stats?.pendingReports) && (
                  <span className="ml-auto bg-destructive text-white text-[9px] font-black rounded-full px-1.5 py-0.5">
                    {stats?.pendingReports}
                  </span>
                )}
              </button>
            ))}
          </aside>

          {/* Mobile Tab strip */}
          <div className="flex lg:hidden gap-1.5 mb-4 overflow-x-auto pb-1 flex-shrink-0 w-full">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap border',
                  activeTab === tab.id ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-secondary/40 border-border/60 text-muted-foreground'
                )}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {/* Main Content Area */}
          <main className="flex-1 min-w-0 space-y-6">
            
            {/* ══ DASHBOARD ══ */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-lg font-black text-foreground mb-0.5">Genel Bakış</h2>
                  <p className="text-xs text-muted-foreground">Platform istatistikleri ve denetim özetleri</p>
                </div>

                {statsLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-400" /></div>
                ) : stats ? (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <StatCard icon={<Users className="w-5 h-5" />} label="Kullanıcı Sayısı" value={stats.totalUsers ?? 0} color="bg-blue-500" />
                      <StatCard icon={<BookOpen className="w-5 h-5" />} label="Makaleler" value={stats.totalArticles ?? 0} color="bg-emerald-500" />
                      <StatCard icon={<FolderOpen className="w-5 h-5" />} label="Projeler / Gönderiler" value={stats.totalPosts ?? 0} color="bg-purple-500" />
                      <StatCard icon={<FileCheck className="w-5 h-5" />} label="Bekleyen Başvurular" value={stats.pendingApplications ?? 0} color="bg-blue-400" />
                      <StatCard icon={<Flag className="w-5 h-5" />} label="Bekleyen Şikayetler" value={stats.pendingReports ?? 0} color="bg-destructive" />
                    </div>

                    {/* Quick actions panel */}
                    <div className="bg-card border border-border rounded-2xl p-5">
                      <SectionTitle>Hızlı Aksiyonlar</SectionTitle>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          onClick={() => setActiveTab('basvurular')}
                          className="flex items-center gap-3 p-4 bg-secondary/30 border border-border hover:border-blue-500/30 rounded-xl transition-all text-left group"
                        >
                          <FileCheck className="w-5 h-5 text-blue-400 group-hover:scale-105 transition-transform" />
                          <div>
                            <p className="text-xs font-bold text-foreground">{stats.pendingApplications ?? 0} Başvuru</p>
                            <p className="text-[9px] text-muted-foreground">onay veya red bekliyor</p>
                          </div>
                        </button>
                        <button
                          onClick={() => setActiveTab('raporlar')}
                          className="flex items-center gap-3 p-4 bg-secondary/30 border border-border hover:border-destructive/30 rounded-xl transition-all text-left group"
                        >
                          <Flag className="w-5 h-5 text-destructive group-hover:scale-105 transition-transform" />
                          <div>
                            <p className="text-xs font-bold text-foreground">{stats.pendingReports ?? 0} Şikayet</p>
                            <p className="text-[9px] text-muted-foreground">değerlendirme bekliyor</p>
                          </div>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-12 text-muted-foreground text-xs font-medium">Veriler yüklenemedi.</div>
                )}
              </div>
            )}

            {/* ══ APPLICATIONS ══ */}
            {activeTab === 'basvurular' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-black text-foreground">Başvurular</h2>
                  <button onClick={fetchApplications} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-all">
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {appsLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-400" /></div>
                ) : applications.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-2xl">
                    <FileCheck className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium text-xs">Bekleyen başvuru bulunmamaktadır.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {applications.map(app => (
                      <div key={app.id} className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
                        <button
                          onClick={() => setExpandedAppId(expandedAppId === app.id ? null : app.id)}
                          className="w-full flex items-center justify-between p-4 hover:bg-secondary/20 transition-all text-left"
                        >
                          <div className="flex items-center gap-3">
                            {app.kullanici?.avatar_url ? (
                              <Image src={app.kullanici.avatar_url} alt="" width={32} height={32} className="rounded-full border border-border" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center font-bold text-muted-foreground text-xs">
                                {(app.kullanici?.display_name ?? '?')[0].toUpperCase()}
                              </div>
                            )}
                            <div>
                              <p className="font-bold text-xs text-foreground">{app.kullanici?.display_name ?? app.kullanici?.username}</p>
                              <p className="text-[9px] text-muted-foreground">@{app.kullanici?.username} • {app.kullanici?.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] bg-blue-500/10 text-blue-400 rounded-full px-2 py-0.5 font-bold">Bekliyor</span>
                            {expandedAppId === app.id ? <ChevronUp className="w-3.5 h-3.5 text-muted-foreground" /> : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
                          </div>
                        </button>

                        {expandedAppId === app.id && (
                          <div className="px-4 pb-4 border-t border-border/50 pt-4 space-y-3">
                            {app.motivation && (
                              <div>
                                <p className="text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1">Motivasyon</p>
                                <p className="text-xs text-foreground bg-secondary/30 p-3 rounded-xl leading-relaxed">{app.motivation}</p>
                              </div>
                            )}
                            {app.experience && (
                              <div>
                                <p className="text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1">Deneyim</p>
                                <p className="text-xs text-foreground bg-secondary/30 p-3 rounded-xl leading-relaxed">{app.experience}</p>
                              </div>
                            )}
                            <div>
                              <p className="text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground mb-1">Not Ekle (İsteğe Bağlı)</p>
                              <textarea
                                value={reviewerNotes[app.id] ?? ''}
                                onChange={e => setReviewerNotes(prev => ({ ...prev, [app.id]: e.target.value }))}
                                className="w-full px-3 py-2 bg-secondary border border-border text-xs rounded-xl focus:outline-none focus:border-blue-450"
                                rows={2}
                                placeholder="Başvuru notları..."
                              />
                            </div>
                            <div className="flex gap-2 justify-end pt-1">
                              <button
                                onClick={() => handleApplication(app.id, 'reject')}
                                disabled={isPending}
                                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-secondary hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all border border-border"
                              >
                                <X className="w-3 h-3" /> Reddet
                              </button>
                              <button
                                onClick={() => handleApplication(app.id, 'approve')}
                                disabled={isPending}
                                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-blue-500 hover:bg-blue-600 text-white transition-all shadow-xs"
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

            {/* ══ USERS LIST (READ ONLY) ══ */}
            {activeTab === 'kullanicilar' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-lg font-black text-foreground">Kullanıcı Listesi</h2>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Kullanıcı ara..."
                      className="pl-8 pr-3 py-2 text-xs bg-card border border-border rounded-xl focus:outline-none focus:border-blue-450 w-52"
                    />
                  </div>
                </div>

                {usersLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-400" /></div>
                ) : (
                  <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border bg-secondary/30">
                            <th className="text-left p-3 text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground">Kullanıcı</th>
                            <th className="text-left p-3 text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground hidden sm:table-cell">E-Posta</th>
                            <th className="text-left p-3 text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground">Rol</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/30">
                          {filteredUsers.map(u => (
                            <tr key={u.id} className="hover:bg-secondary/15 transition-colors">
                              <td className="p-3">
                                <div className="flex items-center gap-2">
                                  {u.avatar_url ? (
                                    <Image src={u.avatar_url} alt="" width={24} height={24} className="rounded-full border border-border" />
                                  ) : (
                                    <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center font-bold text-[9px] text-muted-foreground">
                                      {(u.display_name ?? '?')[0].toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <Link href={`/${u.username}`} className="font-bold text-foreground hover:text-blue-400 transition-colors">{u.display_name ?? u.username}</Link>
                                    <p className="text-[9px] text-muted-foreground">@{u.username}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3 text-muted-foreground hidden sm:table-cell">{u.email}</td>
                              <td className="p-3">
                                <span className={cn(
                                  'px-2 py-0.5 rounded-full text-[9px] font-bold border',
                                  u.role === 'admin' ? 'bg-red-500/10 border-red-500/20 text-red-500' :
                                  u.role === 'editor' ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' :
                                  'bg-secondary/60 border-border text-muted-foreground'
                                )}>
                                  {u.role ?? 'user'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {filteredUsers.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground text-xs">Kullanıcı bulunamadı.</div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ══ COMPLAINTS / REPORTS ══ */}
            {activeTab === 'raporlar' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h2 className="text-lg font-black text-foreground">Şikayet Yönetimi</h2>
                  <div className="flex items-center gap-2 flex-wrap">
                    <select
                      value={reportsTypeFilter}
                      onChange={e => setReportsTypeFilter(e.target.value)}
                      className="px-3 py-1.5 text-xs font-bold bg-card border border-border rounded-xl focus:outline-none focus:border-blue-450 cursor-pointer"
                    >
                      <option value="all">Tüm İçerik Tipleri</option>
                      <option value="comment">💬 Yorumlar</option>
                      <option value="article">📄 Makaleler</option>
                      <option value="project">🚀 Projeler</option>
                      <option value="gonderi">📌 Gönderiler</option>
                      <option value="forum_entry">💬 Forum</option>
                    </select>

                    <div className="flex gap-1 bg-secondary/30 rounded-xl p-1 border border-border">
                      {(['pending', 'resolved', 'dismissed'] as const).map(f => (
                        <button
                          key={f}
                          onClick={() => setReportsFilter(f)}
                          className={cn(
                            'px-3 py-1.5 text-xs font-bold rounded-lg transition-all',
                            reportsFilter === f ? 'bg-card text-foreground shadow-xs border border-border/60' : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {f === 'pending' ? '⏳ Bekliyor' : f === 'resolved' ? '✅ Çözümlendi' : '❌ Reddedildi'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {reportsLoading ? (
                  <div className="py-12 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-blue-400" /></div>
                ) : reports.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground bg-card border border-border rounded-2xl">
                    <Flag className="w-10 h-10 mx-auto mb-3 opacity-30" />
                    <p className="font-medium text-xs">Bu kategoride şikayet bulunmamaktadır.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reports.map(report => (
                      <div key={report.id} className="bg-card border border-border rounded-2xl p-4 space-y-3 shadow-xs">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                              <span className="text-[9px] bg-destructive/15 text-destructive rounded-full px-2 py-0.5 font-bold border border-destructive/20">
                                {REASON_LABELS[report.reason] ?? report.reason}
                              </span>
                              <span className="text-[9px] bg-secondary text-muted-foreground rounded-full px-2 py-0.5 font-bold uppercase">
                                {report.content_type}
                              </span>
                              <span className="text-[9px] text-muted-foreground">
                                {new Date(report.created_at).toLocaleDateString('tr-TR')}
                              </span>
                            </div>

                            {report.description && (
                              <p className="text-xs text-muted-foreground italic mb-2">"{report.description}"</p>
                            )}

                            {(report.contentDetails || report.content_snippet) && (
                              <div className="p-3 bg-secondary/35 rounded-xl border border-border/40 space-y-1.5">
                                {report.contentDetails?.title && (
                                  <p className="text-xs font-bold text-foreground">{report.contentDetails.title}</p>
                                )}
                                <p className="text-xs text-foreground/90 line-clamp-3">
                                  {report.contentDetails?.text || report.content_snippet}
                                </p>
                                {report.reportedAuthor && (
                                  <p className="text-[9px] text-muted-foreground">
                                    İçerik Sahibi: <strong className="text-foreground">@{report.reportedAuthor.username ?? report.reportedAuthor.display_name}</strong>
                                  </p>
                                )}
                                {report.contentDetails?.url && (
                                  <a
                                    href={report.contentDetails.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-400 hover:underline pt-1"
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
                                className="px-2.5 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-muted-foreground text-xs font-semibold flex items-center gap-1 transition-all"
                              >
                                <X className="w-3.5 h-3.5" /> Reddet
                              </button>
                              <button
                                onClick={() => handleReport(report.id, 'resolve')}
                                disabled={isPending}
                                title="İçeriği / Yorumu Sil ve Çözümle"
                                className="px-2.5 py-1.5 rounded-xl bg-destructive/15 hover:bg-destructive/25 border border-destructive/25 text-destructive text-xs font-bold flex items-center gap-1 transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Sil ve Çözümle
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="text-[9px] text-muted-foreground border-t border-border/40 pt-2 flex gap-3">
                          <span>Şikayetçi: <strong className="text-foreground">@{report.reporter?.username ?? '?'}</strong></span>
                          <span>İçerik ID: <code className="font-mono text-blue-400">{report.content_id?.slice(0, 8)}…</code></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

          </main>
        </div>
      </div>
    </div>
  );
}
