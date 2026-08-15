import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import MermaidNodeView from '../nodes/MermaidNodeView';

export interface MermaidOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mermaidDiagram: {
      /**
       * Add a Mermaid diagram node
       */
      setMermaidDiagram: (options?: { code?: string; activeTab?: 'edit' | 'preview' }) => ReturnType;
    };
  }
}

export const MermaidExtension = Node.create<MermaidOptions>({
  name: 'mermaidDiagram',

  group: 'block',

  draggable: true,

  selectable: true,

  addAttributes() {
    return {
      code: {
        default: `graph TD\n  A[Kullanıcı İstek Gönderir] --> B{Giriş Yapıldı mı?}\n  B -- Evet --> C[İçerik Editörünü Aç]\n  B -- Hayır --> D[Giriş Sayfasına Yönlendir]\n  C --> E[Firebase & TipTap Render]`,
      },
      activeTab: {
        default: 'preview',
      },
      title: {
        default: 'Şema / Akış Diyagramı',
      },
      alignment: {
        default: 'center',
      },
      width: {
        default: '100%',
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'div[data-type="mermaid-diagram"]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes({ 'data-type': 'mermaid-diagram' }, HTMLAttributes),
      ['pre', { class: 'mermaid' }, HTMLAttributes.code],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(MermaidNodeView);
  },

  addCommands() {
    return {
      setMermaidDiagram:
        (options) =>
        ({ commands, editor }) => {
          const { selection } = editor.state;
          const { $from } = selection;
          const isParentEmpty = $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0;
          const nodeJSON = {
            type: this.name,
            attrs: options,
          };

          if (isParentEmpty) {
            const pos = $from.before($from.depth);
            return commands.insertContentAt({ from: pos, to: pos + $from.parent.nodeSize }, nodeJSON);
          }

          return commands.insertContent(nodeJSON);
        },
    };
  },
});
