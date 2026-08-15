import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer } from '@tiptap/react';
import CustomImageNodeView from '../nodes/CustomImageNodeView';

export interface CustomImageOptions {
  HTMLAttributes: Record<string, any>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    customImage: {
      /**
       * Add a custom image node with upload capability, link, badge, frame, filter, and float options
       */
      setCustomImage: (options: {
        src?: string;
        alt?: string;
        caption?: string;
        href?: string;
        emojiBadge?: string;
        borderStyle?: 'none' | 'shadow' | 'rounded' | 'border' | 'glass' | 'polaroid' | 'neon';
        isUploading?: boolean;
        uploadProgress?: number;
        storagePath?: string;
        alignment?: 'left' | 'center' | 'right' | 'float-left' | 'float-right' | 'full-bleed';
        width?: number | string;
        aspectRatioLocked?: boolean;
        rotation?: number;
        flipH?: boolean;
        flipV?: boolean;
        brightness?: number;
        contrast?: number;
        saturation?: number;
        blur?: number;
        sepia?: number;
        grayscale?: number;
        filterPreset?: string;
      }) => ReturnType;
    };
  }
}

export const CustomImageExtension = Node.create<CustomImageOptions>({
  name: 'customImage',

  group: 'inline',
  inline: true,
  atom: true,

  draggable: true,

  selectable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: '',
      },
      caption: {
        default: '',
      },
      href: {
        default: '',
      },
      emojiBadge: {
        default: '',
      },
      borderStyle: {
        default: 'rounded',
      },
      isUploading: {
        default: false,
      },
      uploadProgress: {
        default: 0,
      },
      storagePath: {
        default: null,
      },
      alignment: {
        default: 'center',
      },
      width: {
        default: '100%',
      },
      height: {
        default: null,
      },
      aspectRatioLocked: {
        default: true,
      },
      rotation: {
        default: 0,
      },
      flipH: {
        default: false,
      },
      flipV: {
        default: false,
      },
      brightness: {
        default: 100,
      },
      contrast: {
        default: 100,
      },
      saturation: {
        default: 100,
      },
      blur: {
        default: 0,
      },
      sepia: {
        default: 0,
      },
      grayscale: {
        default: 0,
      },
      filterPreset: {
        default: 'none',
      },
      captionTextColor: {
        default: '',
      },
      captionFontSize: {
        default: '12px',
      },
      captionBold: {
        default: false,
      },
      captionItalic: {
        default: true,
      },
      captionUnderline: {
        default: false,
      },
      captionStrikethrough: {
        default: false,
      },
      captionFontFamily: {
        default: 'inherit',
      },
      captionOpacity: {
        default: 100,
      },
      captionTransform: {
        default: 'none',
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: 'figure[data-type="custom-image"]',
      },
      {
        tag: 'img[src]',
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    const figcaptionStyles = [
      HTMLAttributes.captionTextColor ? `color: ${HTMLAttributes.captionTextColor}` : '',
      HTMLAttributes.captionFontSize ? `font-size: ${HTMLAttributes.captionFontSize}` : '',
      HTMLAttributes.captionBold ? `font-weight: bold` : '',
      HTMLAttributes.captionItalic !== false ? `font-style: italic` : `font-style: normal`,
      HTMLAttributes.captionUnderline ? `text-decoration: underline` : '',
      HTMLAttributes.captionStrikethrough ? `text-decoration: line-through` : '',
      HTMLAttributes.captionFontFamily && HTMLAttributes.captionFontFamily !== 'inherit' ? `font-family: ${HTMLAttributes.captionFontFamily}` : '',
      HTMLAttributes.captionOpacity !== undefined && HTMLAttributes.captionOpacity !== 100 ? `opacity: ${Number(HTMLAttributes.captionOpacity) / 100}` : '',
      HTMLAttributes.captionTransform && HTMLAttributes.captionTransform !== 'none' ? `text-transform: ${HTMLAttributes.captionTransform}` : '',
    ].filter(Boolean).join('; ');

    return [
      'figure',
      mergeAttributes({ 'data-type': 'custom-image', 'data-alignment': HTMLAttributes.alignment || 'center' }, HTMLAttributes),
      [
        'img',
        {
          src: HTMLAttributes.src,
          alt: HTMLAttributes.alt,
          'data-href': HTMLAttributes.href,
          'data-badge': HTMLAttributes.emojiBadge,
        },
      ],
      HTMLAttributes.caption ? ['figcaption', { style: figcaptionStyles }, HTMLAttributes.caption] : ['span'],
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(CustomImageNodeView);
  },

  addCommands() {
    return {
      setCustomImage:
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

