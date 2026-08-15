'use client'

import React, { useState } from 'react'

interface TableGridSelectorProps {
  onSelect: (rows: number, cols: number) => void
  onClose: () => void
}

export default function TableGridSelector({ onSelect, onClose }: TableGridSelectorProps) {
  const [hoveredRow, setHoveredRow] = useState(0)
  const [hoveredCol, setHoveredCol] = useState(0)

  const rows = 6
  const cols = 6

  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: rows }).map((_, r) =>
          Array.from({ length: cols }).map((_, c) => {
            const isHovered = r <= hoveredRow && c <= hoveredCol
            return (
              <button
                type="button"
                key={`${r}-${c}`}
                className={`w-5 h-5 rounded-sm border transition-colors ${
                  isHovered
                    ? 'bg-[#8b2635]/20 border-[#8b2635] dark:bg-[#8b2635]/30 dark:border-[#8b2635]'
                    : 'bg-card border-border hover:border-[#8b2635]/50'
                }`}
                onMouseEnter={() => {
                  setHoveredRow(r)
                  setHoveredCol(c)
                }}
                onClick={() => {
                  onSelect(r + 1, c + 1)
                  onClose()
                }}
              />
            )
          })
        )}
      </div>
      <div className="text-center text-sm font-medium text-muted-foreground mt-1">
        {hoveredRow + 1} x {hoveredCol + 1} Tablo
      </div>
    </div>
  )
}
