import { Editor } from '@tiptap/react';

export interface CopiedFormat {
  marks: {
    name: string;
    attrs?: Record<string, any>;
  }[];
  nodeType?: string;
  nodeAttrs?: Record<string, any>;
}

/**
 * Extracts and copies all text formatting marks and block attributes from the current selection.
 */
export function extractSelectionFormat(editor: Editor): CopiedFormat {
  const { state } = editor;
  const { selection } = state;
  const { $from } = selection;

  // Extract text marks at selection start
  const marks = $from.marks().map((mark) => ({
    name: mark.type.name,
    attrs: mark.attrs ? { ...mark.attrs } : undefined,
  }));

  // Extract parent node type and attributes (heading level, alignment)
  const parentNode = $from.parent;
  const nodeType = parentNode.type.name;
  const nodeAttrs = parentNode.attrs ? { ...parentNode.attrs } : undefined;

  return {
    marks,
    nodeType,
    nodeAttrs,
  };
}

/**
 * Applies a stored CopiedFormat to the current selection in the editor.
 */
export function applyFormatToSelection(editor: Editor, format: CopiedFormat) {
  if (!format || editor.state.selection.empty) return;

  const chain = editor.chain().focus();

  // 1. Clear existing marks on selection
  chain.unsetAllMarks();

  // 2. Re-apply copied marks
  let hasBold = false;
  let hasItalic = false;
  let hasUnderline = false;
  let hasStrike = false;

  format.marks.forEach((mark) => {
    if (mark.name === 'bold') hasBold = true;
    if (mark.name === 'italic') hasItalic = true;
    if (mark.name === 'underline') hasUnderline = true;
    if (mark.name === 'strike') hasStrike = true;

    if (mark.name === 'textStyle') {
      if (mark.attrs?.color) chain.setColor(mark.attrs.color);
      if (mark.attrs?.fontFamily) chain.setFontFamily(mark.attrs.fontFamily);
      if (mark.attrs?.fontSize) {
        (chain as any).setFontSize(mark.attrs.fontSize);
      }
    } else if (mark.name === 'highlight') {
      if (mark.attrs?.color) {
        chain.setHighlight({ color: mark.attrs.color });
      }
    } else if (mark.name === 'link' && mark.attrs?.href) {
      chain.setLink({ href: mark.attrs.href });
    }
  });

  if (hasBold) chain.setBold();
  if (hasItalic) chain.setItalic();
  if (hasUnderline) chain.setUnderline();
  if (hasStrike) chain.setStrike();

  // 3. Apply node attributes (Heading / Paragraph & Alignment)
  if (format.nodeType === 'heading' && format.nodeAttrs?.level) {
    chain.setNode('heading', { level: format.nodeAttrs.level });
  } else if (format.nodeType === 'paragraph') {
    chain.setNode('paragraph');
  }

  if (format.nodeAttrs?.textAlign) {
    chain.setTextAlign(format.nodeAttrs.textAlign);
  }

  chain.run();
}
