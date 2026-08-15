'use client';

import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import Image from 'next/image';

export interface MentionItem {
  id?: string;
  name?: string;
  username?: string;
  display_name?: string;
  avatar_url?: string;
  count?: number;
  isNew?: boolean;
}

interface MentionTextareaProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement> | { target: { value: string } }) => void;
  placeholder?: string;
  className?: string;
  rows?: number;
  required?: boolean;
  as?: 'input' | 'textarea';
  type?: string;
  maxLength?: number;
}

export default function MentionTextarea({
  value,
  onChange,
  placeholder,
  className,
  rows,
  required,
  as = 'textarea',
  type = 'text',
  maxLength,
}: MentionTextareaProps) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [dropdownType, setDropdownType] = useState<'mention' | 'hashtag' | null>(null);
  const [suggestions, setSuggestions] = useState<MentionItem[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [triggerIndex, setTriggerIndex] = useState(-1);
  
  const inputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const getRef = () => {
    return as === 'input' ? inputRef : textareaRef;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    onChange(e);
  };

  useEffect(() => {
    const activeRef = getRef();
    if (!activeRef.current) return;

    const val = value;
    const cursor = activeRef.current.selectionStart || 0;

    // Find the last '@' and '#' before the cursor
    const lastAt = val.lastIndexOf('@', cursor - 1);
    const lastHash = val.lastIndexOf('#', cursor - 1);

    if (lastAt !== -1 && lastAt > lastHash) {
      const textBetween = val.slice(lastAt + 1, cursor);
      if (!/\s/.test(textBetween)) {
        setTriggerIndex(lastAt);
        setSearchQuery(textBetween);
        setDropdownType('mention');
        setShowDropdown(true);
        return;
      }
    } else if (lastHash !== -1 && lastHash > lastAt) {
      const textBetween = val.slice(lastHash + 1, cursor);
      if (!/\s/.test(textBetween)) {
        setTriggerIndex(lastHash);
        setSearchQuery(textBetween);
        setDropdownType('hashtag');
        setShowDropdown(true);
        return;
      }
    }

    setShowDropdown(false);
    setDropdownType(null);
  }, [value]);

  useEffect(() => {
    if (!showDropdown || searchQuery === undefined || !dropdownType) return;

    const controller = new AbortController();
    const fetchSuggestions = async () => {
      try {
        const url = dropdownType === 'mention'
          ? `/api/search/users?q=${encodeURIComponent(searchQuery)}`
          : `/api/search/tags?q=${encodeURIComponent(searchQuery)}`;

        const res = await fetch(url, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = await res.json();

          if (dropdownType === 'hashtag') {
            const exists = data.some((t: MentionItem) => t.name?.toLowerCase() === searchQuery.toLowerCase());
            if (searchQuery && !exists) {
              data.unshift({ name: searchQuery.toLowerCase(), count: 0, isNew: true });
            }
          }

          setSuggestions(data);
          setSelectedIndex(0);
        }
      } catch (err) {
        // Ignore abort errors
      }
    };

    const delayDebounce = setTimeout(() => {
      fetchSuggestions();
    }, 150);

    return () => {
      clearTimeout(delayDebounce);
      controller.abort();
    };
  }, [showDropdown, searchQuery, dropdownType]);

  const handleSelectUser = (username: string) => {
    const activeRef = getRef();
    const val = activeRef.current?.value || '';
    const cursor = activeRef.current?.selectionStart || 0;

    const before = val.slice(0, triggerIndex);
    const after = val.slice(cursor);

    const newContent = `${before}@${username} ${after}`;
    
    if (activeRef.current) {
      activeRef.current.value = newContent;
      
      const changeEvent = {
        target: activeRef.current,
      };
      
      onChange(changeEvent);

      // İmleci etiketleme sonrasına odakla
      setTimeout(() => {
        if (activeRef.current) {
          activeRef.current.focus();
          const newCursor = triggerIndex + username.length + 2; // @ + username + boşluk
          activeRef.current.setSelectionRange(newCursor, newCursor);
        }
      }, 10);
    }

    setShowDropdown(false);
    setDropdownType(null);
  };

  const handleSelectTag = (tagName: string) => {
    const activeRef = getRef();
    const val = activeRef.current?.value || '';
    const cursor = activeRef.current?.selectionStart || 0;

    const before = val.slice(0, triggerIndex);
    const after = val.slice(cursor);

    const newContent = `${before}#${tagName} ${after}`;
    
    if (activeRef.current) {
      activeRef.current.value = newContent;
      
      const changeEvent = {
        target: activeRef.current,
      };
      
      onChange(changeEvent);

      // İmleci etiketleme sonrasına odakla
      setTimeout(() => {
        if (activeRef.current) {
          activeRef.current.focus();
          const newCursor = triggerIndex + tagName.length + 2; // # + tagName + boşluk
          activeRef.current.setSelectionRange(newCursor, newCursor);
        }
      }, 10);
    }

    setShowDropdown(false);
    setDropdownType(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = suggestions[selectedIndex];
      if (current) {
        if (dropdownType === 'mention' && current.username) {
          handleSelectUser(current.username);
        } else if (dropdownType === 'hashtag' && current.name) {
          handleSelectTag(current.name);
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setShowDropdown(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full">
      {as === 'input' ? (
        <input
          ref={inputRef}
          type={type}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          required={required}
          maxLength={maxLength}
          className={className}
        />
      ) : (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={rows}
          required={required}
          maxLength={maxLength}
          className={className}
        />
      )}

      {showDropdown && suggestions.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 top-full mt-1 w-64 rounded-xl border border-border bg-card p-1 shadow-2xl max-h-48 overflow-y-auto"
        >
          {dropdownType === 'mention' ? (
            suggestions.map((user, idx) => (
              <button
                type="button"
                key={user.id || user.username || idx}
                onClick={() => user.username && handleSelectUser(user.username)}
                className={cn(
                  "w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-left transition-colors",
                  idx === selectedIndex ? "bg-secondary text-primary" : "text-foreground hover:bg-secondary/50"
                )}
              >
                <div className="relative w-6 h-6 rounded-full overflow-hidden border border-border flex-shrink-0 bg-secondary flex items-center justify-center font-bold text-[9px] uppercase">
                  {user.avatar_url ? (
                    <Image src={user.avatar_url} alt={user.username || ''} fill className="object-cover" />
                  ) : (
                    (user.username || '').slice(0, 2)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-xs font-bold leading-tight">{user.display_name ?? user.username}</p>
                  <p className="text-[10px] text-muted-foreground truncate">@{user.username}</p>
                </div>
              </button>
            ))
          ) : (
            suggestions.map((tag, idx) => (
              <button
                type="button"
                key={tag.name || idx}
                onClick={() => tag.name && handleSelectTag(tag.name)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-left transition-colors",
                  idx === selectedIndex ? "bg-secondary text-primary" : "text-foreground hover:bg-secondary/50"
                )}
              >
                <div className="flex flex-col min-w-0 text-left">
                  <span className="font-bold text-xs text-foreground">#{tag.name}</span>
                  {tag.isNew ? (
                    <span className="text-[10px] text-emerald-500 font-semibold mt-0.5">Yeni etiket oluştur</span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground mt-0.5">{tag.count} gönderi</span>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
