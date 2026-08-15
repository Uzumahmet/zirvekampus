'use client';

import React from 'react';
import { ReelsVideoEditor, type VideoEditorOutput } from './reels-video-editor';

interface VideoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (output?: VideoEditorOutput) => void;
  defaultVideoType?: 'spot' | 'project';
  projectId?: string;
}

export const VideoUploadModal: React.FC<VideoUploadModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  defaultVideoType = 'spot',
  projectId,
}) => {
  if (!isOpen) return null;

  return (
    <ReelsVideoEditor
      onClose={onClose}
      onSuccess={onSuccess}
      defaultVideoType={defaultVideoType}
      projectId={projectId}
    />
  );
};
