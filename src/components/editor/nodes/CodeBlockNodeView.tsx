'use client'

import React, { useState, useRef } from 'react'
import { NodeViewWrapper, NodeViewContent } from '@tiptap/react'
import {
  Copy,
  Check,
  Download,
  Code2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  GripVertical,
  Trash2,
  Hash,
  CornerDownLeft,
  FileCode,
  Sparkles,
} from 'lucide-react'

const languages = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'json', label: 'JSON' },
  { value: 'bash', label: 'Bash / Shell' },
  { value: 'sql', label: 'SQL' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'csharp', label: 'C#' },
  { value: 'php', label: 'PHP' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'markdown', label: 'Markdown' },
  { value: 'yaml', label: 'YAML' },
  { value: 'dockerfile', label: 'Dockerfile' },
  { value: 'plaintext', label: 'Düz Metin (Plaintext)' },
]

import { NodeViewProps } from '@tiptap/react';

export default function CodeBlockNodeView({
  node,
  updateAttributes,
  deleteNode,
  getPos,
  editor,
}: NodeViewProps) {
  const [copied, setCopied] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const {
    alignment = 'center',
    width = '100%',
    language = 'javascript',
    showLineNumbers = true,
    title = '',
  } = node.attrs

  const lineCount = Math.max(1, (node.textContent || '').split('\n').length)

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation()
    const text = node.textContent
    navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation()
    const text = node.textContent
    const lang = language || 'txt'

    const extMap: Record<string, string> = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      html: 'html',
      css: 'css',
      json: 'json',
      bash: 'sh',
      sql: 'sql',
      java: 'java',
      cpp: 'cpp',
      csharp: 'cs',
      php: 'php',
      go: 'go',
      rust: 'rs',
      markdown: 'md',
      yaml: 'yaml',
      dockerfile: 'dockerfile',
      plaintext: 'txt',
    }

    const ext = extMap[lang] || 'txt'
    const fileName = title.trim() || `kod.${ext}`
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleInsertParagraphAfter = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    if (editor && typeof getPos === 'function') {
      const pos = getPos() + node.nodeSize
      editor.chain().focus().insertContentAt(pos, { type: 'paragraph' }).run()
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Ctrl+Enter or Cmd+Enter to cleanly exit code block into a new paragraph
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault()
      handleInsertParagraphAfter()
    }
  }

  const alignmentClass =
    alignment === 'left' ? 'mr-auto' : alignment === 'right' ? 'ml-auto' : 'mx-auto'

  return (
    <NodeViewWrapper
      ref={containerRef}
      style={{ width: width || '100%', maxWidth: '100%' }}
      className={`code-block-wrapper my-6 rounded-xl overflow-hidden shadow-xl border border-neutral-800 bg-[#1e1e1e] group relative transition-all ${alignmentClass}`}
      data-language={language}
      onKeyDown={handleKeyDown}
    >
      {/* HEADER TOPBAR */}
      <div
        className="flex items-center justify-between px-3.5 py-2 bg-[#252526] border-b border-neutral-800 text-neutral-400 text-xs select-none gap-2 flex-wrap"
        contentEditable={false}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Left Side: Drag, Icon, Language & Title */}
        <div className="flex items-center gap-2 flex-wrap">
          <div
            data-drag-handle
            className="cursor-grab active:cursor-grabbing text-neutral-500 hover:text-amber-400 p-1 rounded transition-colors"
            title="Kod Bloğunu Tut ve Taşı"
          >
            <GripVertical size={15} />
          </div>

          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#1e1e1e] border border-neutral-700/60 text-neutral-300">
            <Code2 size={14} className="text-blue-400" />
            <select
              className="bg-transparent border-none outline-none text-xs text-neutral-200 cursor-pointer focus:ring-0 font-medium"
              value={language}
              onChange={(e) => updateAttributes({ language: e.target.value })}
            >
              <option value="" className="bg-[#1e1e1e] text-neutral-400">
                Dili Seçin
              </option>
              {languages.map((lang) => (
                <option key={lang.value} value={lang.value} className="bg-[#1e1e1e] text-neutral-200">
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Title Input */}
          <div className="flex items-center gap-1 bg-[#1e1e1e] px-2 py-0.5 rounded border border-neutral-700/60 text-neutral-300">
            <FileCode size={13} className="text-emerald-400" />
            <input
              type="text"
              placeholder="Dosya adı (örn: App.tsx)"
              value={title}
              onChange={(e) => updateAttributes({ title: e.target.value })}
              className="bg-transparent border-none outline-none text-xs text-neutral-300 placeholder:text-neutral-600 w-32 focus:w-44 transition-all"
            />
          </div>
        </div>

        {/* Right Side: Line numbers, Width, Alignment, Actions */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {/* Line Numbers Toggle */}
          <button
            type="button"
            onClick={() => updateAttributes({ showLineNumbers: !showLineNumbers })}
            className={`p-1.5 rounded transition-colors ${
              showLineNumbers
                ? 'bg-blue-500/20 text-blue-400 font-semibold border border-blue-500/30'
                : 'hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300'
            }`}
            title={showLineNumbers ? 'Satır Numaralarını Gizle' : 'Satır Numaralarını Göster'}
          >
            <Hash size={14} />
          </button>

          <div className="w-px h-4 bg-neutral-700 mx-0.5" />

          {/* Quick Width Selector */}
          <div className="flex items-center p-0.5 rounded bg-neutral-900 border border-neutral-800 text-[11px]">
            <button
              type="button"
              onClick={() => updateAttributes({ width: '100%' })}
              className={`px-1.5 py-0.5 rounded transition-colors ${
                width === '100%' ? 'bg-neutral-700 text-white font-medium' : 'text-neutral-400 hover:text-white'
              }`}
              title="Tam Genişlik (%100)"
            >
              100%
            </button>
            <button
              type="button"
              onClick={() => updateAttributes({ width: '75%' })}
              className={`px-1.5 py-0.5 rounded transition-colors ${
                width === '75%' ? 'bg-neutral-700 text-white font-medium' : 'text-neutral-400 hover:text-white'
              }`}
              title="Orta (%75)"
            >
              75%
            </button>
            <button
              type="button"
              onClick={() => updateAttributes({ width: '50%' })}
              className={`px-1.5 py-0.5 rounded transition-colors ${
                width === '50%' ? 'bg-neutral-700 text-white font-medium' : 'text-neutral-400 hover:text-white'
              }`}
              title="Dar (%50)"
            >
              50%
            </button>
          </div>

          {/* Alignment controls */}
          <div className="flex items-center p-0.5 rounded bg-neutral-900 border border-neutral-800">
            <button
              type="button"
              onClick={() => updateAttributes({ alignment: 'left' })}
              className={`p-1 rounded hover:text-white transition-colors ${
                alignment === 'left' ? 'text-blue-400 font-bold bg-neutral-800' : 'text-neutral-400'
              }`}
              title="Sola Hizala"
            >
              <AlignLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => updateAttributes({ alignment: 'center' })}
              className={`p-1 rounded hover:text-white transition-colors ${
                alignment === 'center' ? 'text-blue-400 font-bold bg-neutral-800' : 'text-neutral-400'
              }`}
              title="Ortala"
            >
              <AlignCenter size={13} />
            </button>
            <button
              type="button"
              onClick={() => updateAttributes({ alignment: 'right' })}
              className={`p-1 rounded hover:text-white transition-colors ${
                alignment === 'right' ? 'text-blue-400 font-bold bg-neutral-800' : 'text-neutral-400'
              }`}
              title="Sağa Hizala"
            >
              <AlignRight size={13} />
            </button>
          </div>

          <div className="w-px h-4 bg-neutral-700 mx-0.5" />

          {/* Copy Button */}
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 px-2 py-1 rounded hover:bg-neutral-800 text-neutral-300 hover:text-white transition-colors"
            title="Kopyala"
          >
            {copied ? (
              <>
                <Check size={14} className="text-green-400" />
                <span className="text-[11px] text-green-400 font-medium">Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy size={14} />
                <span className="text-[11px]">Kopyala</span>
              </>
            )}
          </button>

          {/* Download Button */}
          <button
            type="button"
            onClick={handleDownload}
            className="p-1.5 rounded hover:bg-neutral-800 text-neutral-400 hover:text-white transition-colors"
            title="Kodu İndir"
          >
            <Download size={14} />
          </button>

          {/* Delete Button */}
          {typeof deleteNode === 'function' && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                deleteNode()
              }}
              className="p-1.5 rounded hover:bg-red-500/20 text-neutral-400 hover:text-red-400 transition-colors"
              title="Kod Bloğunu Sil"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* CODE CONTENT AREA WITH OPTIONAL LINE NUMBERS */}
      <div className="flex bg-[#1e1e1e] font-mono text-sm overflow-x-auto relative code-block-content min-h-[3.5rem]">
        {showLineNumbers && (
          <div
            className="select-none py-3.5 pl-3 pr-2 text-right text-xs text-neutral-600 bg-[#191919] border-r border-neutral-800 flex flex-col font-mono min-w-[2.75rem] leading-6"
            contentEditable={false}
          >
            {Array.from({ length: lineCount }).map((_, i) => (
              <span key={i} className="h-6 leading-6 block text-neutral-600">
                {i + 1}
              </span>
            ))}
          </div>
        )}

        <div className="p-3.5 flex-1 overflow-x-auto">
          <pre className="code-block-pre !bg-transparent !m-0 !p-0 font-mono text-neutral-100 text-sm leading-6">
            <NodeViewContent
              as="code"
              className={`language-${language} block focus:outline-none min-h-[1.5rem]`}
            />
          </pre>
        </div>
      </div>

      {/* FOOTER BAR: QUICK EXIT TO NEW PARAGRAPH BUTTON */}
      <div
        className="flex items-center justify-between px-3 py-1 bg-[#181818] border-t border-neutral-800/80 text-[11px] text-neutral-500 select-none opacity-80 group-hover:opacity-100 transition-opacity"
        contentEditable={false}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1.5">
          <Sparkles size={12} className="text-amber-400" />
          <span>{lineCount} Satır</span>
          {title && <span className="text-neutral-400 font-mono">({title})</span>}
        </div>

        <button
          type="button"
          onClick={handleInsertParagraphAfter}
          className="flex items-center gap-1 px-2 py-0.5 rounded bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-all border border-neutral-700/50 shadow-sm"
          title="Kod bloğunun altına yeni paragraf ekle ve çık (Kısayol: Ctrl+Enter)"
        >
          <CornerDownLeft size={12} className="text-blue-400" />
          <span>Altına Yazı Ekle (Ctrl+Enter)</span>
        </button>
      </div>
    </NodeViewWrapper>
  )
}
