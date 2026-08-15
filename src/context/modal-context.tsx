'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';
import dynamic from 'next/dynamic';

const PostDetailModal = dynamic(() => import('@/components/shared/post-detail-modal'), {
  ssr: false,
});

const CustomAlertDialog = dynamic(
  () => import('@/components/shared/custom-dialogs').then((m) => m.CustomAlertDialog),
  { ssr: false }
);

const CustomConfirmDialog = dynamic(
  () => import('@/components/shared/custom-dialogs').then((m) => m.CustomConfirmDialog),
  { ssr: false }
);

const ReportModal = dynamic(() => import('@/components/shared/report-modal'), {
  ssr: false,
});

const RepostModal = dynamic(() => import('@/components/shared/repost-modal'), {
  ssr: false,
});

interface ConfirmData {
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel?: () => void;
}

interface AlertData {
  title: string;
  message: string;
  onClose?: () => void;
}

interface ReportData {
  contentType: 'article' | 'forum_entry' | 'project' | 'gonderi' | 'comment';
  contentId: string;
}

interface RepostData {
  ogeId: string;
  ogeTipi: 'article' | 'forum' | 'project' | 'gonderi';
}

interface ModalContextType {
  openPostDetail: (postId: string) => void;
  closePostDetail: () => void;
  showConfirm: (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => void;
  showAlert: (title: string, message: string, onClose?: () => void) => void;
  closeConfirm: () => void;
  closeAlert: () => void;
  openReportModal: (contentType: 'article' | 'forum_entry' | 'project' | 'gonderi' | 'comment', contentId: string) => void;
  closeReportModal: () => void;
  openRepostModal: (ogeId: string, ogeTipi: 'article' | 'forum' | 'project' | 'gonderi') => void;
  closeRepostModal: () => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function useModals() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModals must be used within a ModalProvider');
  }
  return context;
}

export function ModalProvider({ children }: { children: ReactNode }) {
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [confirmData, setConfirmData] = useState<ConfirmData | null>(null);
  const [alertData, setAlertData] = useState<AlertData | null>(null);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [repostData, setRepostData] = useState<RepostData | null>(null);

  const openPostDetail = (postId: string) => {
    setActivePostId(postId);
  };

  const closePostDetail = () => {
    setActivePostId(null);
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void, onCancel?: () => void) => {
    setConfirmData({
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmData(null);
      },
      onCancel: () => {
        if (onCancel) onCancel();
        setConfirmData(null);
      }
    });
  };

  const showAlert = (title: string, message: string, onClose?: () => void) => {
    setAlertData({
      title,
      message,
      onClose: () => {
        if (onClose) onClose();
        setAlertData(null);
      }
    });
  };

  const closeConfirm = () => setConfirmData(null);
  const closeAlert = () => setAlertData(null);

  const openReportModal = (contentType: 'article' | 'forum_entry' | 'project' | 'gonderi' | 'comment', contentId: string) => {
    setReportData({ contentType, contentId });
  };

  const closeReportModal = () => setReportData(null);

  const openRepostModal = (ogeId: string, ogeTipi: 'article' | 'forum' | 'project' | 'gonderi') => {
    setRepostData({ ogeId, ogeTipi });
  };

  const closeRepostModal = () => setRepostData(null);

  return (
    <ModalContext.Provider
      value={{
        openPostDetail,
        closePostDetail,
        showConfirm,
        showAlert,
        closeConfirm,
        closeAlert,
        openReportModal,
        closeReportModal,
        openRepostModal,
        closeRepostModal
      }}
    >
      {children}

      {/* Global Post Detail Modal */}
      {activePostId && (
        <PostDetailModal
          postId={activePostId}
          onClose={closePostDetail}
        />
      )}

      {/* Global Custom Alert Dialog */}
      {alertData && (
        <CustomAlertDialog
          title={alertData.title}
          message={alertData.message}
          onClose={alertData.onClose}
        />
      )}

      {/* Global Custom Confirm Dialog */}
      {confirmData && (
        <CustomConfirmDialog
          title={confirmData.title}
          message={confirmData.message}
          onConfirm={confirmData.onConfirm}
          onCancel={confirmData.onCancel}
        />
      )}

      {/* Global Report Modal */}
      {reportData && (
        <ReportModal
          contentType={reportData.contentType}
          contentId={reportData.contentId}
          onClose={closeReportModal}
        />
      )}

      {/* Global Repost Modal */}
      {repostData && (
        <RepostModal
          ogeId={repostData.ogeId}
          ogeTipi={repostData.ogeTipi}
          onClose={closeRepostModal}
        />
      )}
    </ModalContext.Provider>
  );
}
