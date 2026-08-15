import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { common, createLowlight } from 'lowlight'
import CodeBlockNodeView from '../nodes/CodeBlockNodeView'

export const lowlight = createLowlight(common)

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    codeBlockLowlightCustom: {
      setCodeBlockWithLanguage: (options: { language: string }) => ReturnType
    }
  }
}

export const CodeBlockExtension = CodeBlockLowlight.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      alignment: {
        default: 'center',
        parseHTML: (element) => element.getAttribute('data-alignment') || 'center',
        renderHTML: (attributes) => ({
          'data-alignment': attributes.alignment,
        }),
      },
      width: {
        default: '100%',
        parseHTML: (element) => element.getAttribute('data-width') || '100%',
        renderHTML: (attributes) => ({
          'data-width': attributes.width,
        }),
      },
      showLineNumbers: {
        default: true,
        parseHTML: (element) => element.getAttribute('data-line-numbers') !== 'false',
        renderHTML: (attributes) => ({
          'data-line-numbers': attributes.showLineNumbers ? 'true' : 'false',
        }),
      },
      title: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-title') || '',
        renderHTML: (attributes) => ({
          'data-title': attributes.title,
        }),
      },
    }
  },
  addCommands() {
    return {
      ...this.parent?.(),
      setCodeBlockWithLanguage:
        (options) =>
        ({ commands, editor }) => {
          const { selection } = editor.state;
          const { $from } = selection;
          const isParentEmpty = $from.parent.type.name === 'paragraph' && $from.parent.content.size === 0;
          const nodeJSON = {
            type: this.name,
            attrs: { language: options.language },
          };

          if (isParentEmpty) {
            const pos = $from.before($from.depth);
            return commands.insertContentAt({ from: pos, to: pos + $from.parent.nodeSize }, nodeJSON);
          }

          return commands.insertContent(nodeJSON);
        },
    }
  },
  addNodeView() {
    return ReactNodeViewRenderer(CodeBlockNodeView)
  },
})

