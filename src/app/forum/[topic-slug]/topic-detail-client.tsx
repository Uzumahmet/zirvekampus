'use client';

import { useState } from 'react';
import type { ForumEntryWithAuthor } from '@/types';
import EntryList from '@/components/forum/entry-list';
import EntryForm from '@/components/forum/entry-form';

interface TopicDetailClientProps {
  topicId: string;
  initialEntries: ForumEntryWithAuthor[];
}

export default function TopicDetailClient({ topicId, initialEntries }: TopicDetailClientProps) {
  const [entries, setEntries] = useState<ForumEntryWithAuthor[]>(initialEntries);

  const handleEntryCreated = (newEntry: ForumEntryWithAuthor) => {
    setEntries((prev) => [...prev, newEntry]);
  };

  const handleEntryUpdated = (entryId: string, newContent: string) => {
    setEntries((prev) =>
      prev.map((item) =>
        item.id === entryId
          ? { ...item, content: newContent, updated_at: new Date().toISOString() }
          : item
      )
    );
  };

  const handleEntryDeleted = (entryId: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== entryId));
  };

  return (
    <>
      {/* Entry Listesi */}
      <EntryList
        entries={entries}
        onEntryUpdated={handleEntryUpdated}
        onEntryDeleted={handleEntryDeleted}
      />

      {/* Entry Yazma Formu */}
      <div className="mt-10 pt-8 border-t border-border">
        <EntryForm topicId={topicId} onEntryCreated={handleEntryCreated} />
      </div>
    </>
  );
}
