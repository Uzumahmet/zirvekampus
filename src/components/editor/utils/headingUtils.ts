import { Editor } from '@tiptap/react';

/**
 * Applies a heading level (1-6) or paragraph to the current editor selection.
 * If the selection is a substring inside a paragraph, it splits the paragraph so
 * ONLY the selected text becomes the heading block, leaving preceding and succeeding
 * text intact in paragraph blocks.
 */
export function applyHeadingToSelection(
  editor: Editor | null,
  level?: 1 | 2 | 3 | 4 | 5 | 6
) {
  if (!editor || editor.isDestroyed) return;

  const { state } = editor;
  const { selection } = state;
  const { $from, $to, empty } = selection;

  if (empty) {
    // If no text selected (just cursor position), standard behavior on current paragraph/block
    if (level) {
      editor.chain().focus().toggleHeading({ level }).run();
    } else {
      editor.chain().focus().setParagraph().run();
    }
    return;
  }

  // Selection is non-empty
  const isSameBlock = $from.sameParent($to);
  const startBlock = $from.parent;

  if (isSameBlock && startBlock.isTextblock) {
    const blockStart = $from.start();
    const blockEnd = $from.end();
    const isFullBlock = $from.pos <= blockStart && $to.pos >= blockEnd;

    if (!isFullBlock) {
      // Partial selection inside a single text block
      const tr = state.tr;
      const fromPos = $from.pos;
      const toPos = $to.pos;

      // 1. Split at start of selection if not at start of block
      if (fromPos > blockStart) {
        tr.split(fromPos);
      }

      // 2. Re-map toPos & blockEnd after first split
      const mappedToPos = tr.mapping.map(toPos);
      const mappedBlockEnd = tr.mapping.map(blockEnd);

      // 3. Split at end of selection if not at end of block
      if (mappedToPos < mappedBlockEnd) {
        tr.split(mappedToPos);
      }

      // 4. Resolve position inside newly isolated block and apply block type
      const targetPos = tr.mapping.map(fromPos);
      const $target = tr.doc.resolve(targetPos);
      const targetBlockRange = $target.blockRange();

      if (targetBlockRange) {
        const headingType = level
          ? state.schema.nodes.heading
          : state.schema.nodes.paragraph;
        const attrs = level ? { level } : null;
        tr.setBlockType(targetBlockRange.start, targetBlockRange.end, headingType, attrs);
      }

      editor.view.dispatch(tr);
      editor.commands.focus();
      return;
    }
  }

  // If selection spans multiple blocks or covers full block, standard set/toggle
  if (level) {
    editor.chain().focus().toggleHeading({ level }).run();
  } else {
    editor.chain().focus().setParagraph().run();
  }
}
