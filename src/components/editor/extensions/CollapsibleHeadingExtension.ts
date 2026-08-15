import Heading, { HeadingOptions } from '@tiptap/extension-heading';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

export interface CollapsibleHeadingOptions extends HeadingOptions {
  levels: Array<1 | 2 | 3 | 4 | 5 | 6>;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    collapsibleHeading: {
      /**
       * Toggle fold/collapse on all headings in the document
       */
      toggleAllHeadingsCollapse: (collapse?: boolean) => ReturnType;
    };
  }
}

export const CollapsibleHeadingExtension = Heading.extend<CollapsibleHeadingOptions>({
  name: 'heading',

  addOptions() {
    return {
      ...this.parent?.(),
      levels: [1, 2, 3, 4, 5, 6],
      HTMLAttributes: {},
    };
  },

  addAttributes() {
    return {
      ...this.parent?.(),
      collapsed: {
        default: false,
        parseHTML: (element) => element.getAttribute('data-collapsed') === 'true',
        renderHTML: (attributes) => {
          if (!attributes.collapsed) return {};
          return {
            'data-collapsed': 'true',
            class: 'is-collapsed-heading',
          };
        },
      },
    };
  },

  addCommands() {
    return {
      ...this.parent?.(),
      toggleAllHeadingsCollapse:
        (collapseTarget?: boolean) =>
        ({ tr, dispatch, state }) => {
          if (dispatch) {
            let hasChanges = false;
            let shouldCollapse = collapseTarget;

            if (shouldCollapse === undefined) {
              // Check if any heading is currently expanded
              let anyExpanded = false;
              state.doc.descendants((node) => {
                if (node.type.name === 'heading' && !node.attrs.collapsed) {
                  anyExpanded = true;
                }
              });
              shouldCollapse = anyExpanded;
            }

            state.doc.descendants((node, pos) => {
              if (node.type.name === 'heading') {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  collapsed: shouldCollapse,
                });
                hasChanges = true;
              }
            });
            if (hasChanges) {
              dispatch(tr);
              return true;
            }
          }
          return false;
        },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('collapsible-heading-decorations'),
        props: {
          decorations(state) {
            const decorations: Decoration[] = [];
            const doc = state.doc;

            let activeCollapsedLevel: number | null = null;
            let currentCollapsedHeadingPos: number | null = null;
            let currentCollapsedHeadingSize = 0;
            let currentCollapsedCount = 0;

            doc.descendants((node, pos) => {
              if (node.type.name === 'heading') {
                const level = (node.attrs.level as number) || 1;
                const isCollapsed = !!node.attrs.collapsed;

                // Check if this heading is of equal or higher priority (level <= activeCollapsedLevel),
                // terminating the previous heading's collapse boundary.
                if (activeCollapsedLevel !== null && level <= activeCollapsedLevel) {
                  if (currentCollapsedHeadingPos !== null && currentCollapsedCount > 0) {
                    const count = currentCollapsedCount;
                    const badgePos = currentCollapsedHeadingPos + currentCollapsedHeadingSize - 1;
                    decorations.push(
                      Decoration.widget(
                        badgePos,
                        () => {
                          const badge = document.createElement('span');
                          badge.className = 'collapsible-heading-badge';
                          badge.textContent = `(${count} öğe katlandı)`;
                          return badge;
                        },
                        { side: 1 }
                      )
                    );
                  }
                  activeCollapsedLevel = null;
                  currentCollapsedHeadingPos = null;
                  currentCollapsedCount = 0;
                }

                // Is this heading itself inside an active parent collapse zone?
                const isThisNodeHidden = activeCollapsedLevel !== null;

                if (isThisNodeHidden) {
                  currentCollapsedCount++;
                  decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      class: 'collapsible-node-hidden',
                    })
                  );
                }

                // If this heading has collapsed=true and isn't hidden by a parent heading
                if (isCollapsed && activeCollapsedLevel === null) {
                  activeCollapsedLevel = level;
                  currentCollapsedHeadingPos = pos;
                  currentCollapsedHeadingSize = node.nodeSize;
                  currentCollapsedCount = 0;
                }

                // Insert the collapse toggle button (chevron) at the start of the heading
                decorations.push(
                  Decoration.widget(
                    pos + 1,
                    (view) => {
                      const btn = document.createElement('button');
                      btn.type = 'button';
                      btn.contentEditable = 'false';
                      btn.className = `heading-collapse-btn ${isCollapsed ? 'is-collapsed' : 'is-expanded'}`;
                      btn.title = isCollapsed ? 'Başlık altını göster (genişlet)' : 'Başlık altını gizle (katla)';
                      btn.setAttribute('aria-label', isCollapsed ? 'Genişlet' : 'Katla');

                      btn.innerHTML = `<svg class="heading-collapse-arrow ${isCollapsed ? '-rotate-90' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>`;

                      btn.addEventListener('mousedown', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      });

                      btn.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();

                        const tr = view.state.tr.setNodeMarkup(pos, undefined, {
                          ...node.attrs,
                          collapsed: !isCollapsed,
                        });
                        view.dispatch(tr);
                      });

                      return btn;
                    },
                    { side: -1 }
                  )
                );
              } else {
                // Non-heading block node
                if (activeCollapsedLevel !== null) {
                  currentCollapsedCount++;
                  decorations.push(
                    Decoration.node(pos, pos + node.nodeSize, {
                      class: 'collapsible-node-hidden',
                    })
                  );
                }
              }
            });

            // Handle badge for trailing collapsed heading if document ends inside a collapsed section
            if (activeCollapsedLevel !== null && currentCollapsedHeadingPos !== null && currentCollapsedCount > 0) {
              const count = currentCollapsedCount;
              const badgePos = currentCollapsedHeadingPos + currentCollapsedHeadingSize - 1;
              decorations.push(
                Decoration.widget(
                  badgePos,
                  () => {
                    const badge = document.createElement('span');
                    badge.className = 'collapsible-heading-badge';
                    badge.textContent = `(${count} öğe katlandı)`;
                    return badge;
                  },
                  { side: 1 }
                )
              );
            }

            return DecorationSet.create(doc, decorations);
          },
        },
      }),
    ];
  },
});
