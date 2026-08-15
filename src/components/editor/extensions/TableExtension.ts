import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableCell from '@tiptap/extension-table-cell'
import TableHeader from '@tiptap/extension-table-header'

export const TableExtension = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      noBorders: {
        default: false,
        parseHTML: element => element.getAttribute('data-no-borders') === 'true',
        renderHTML: attributes => {
          if (!attributes.noBorders) {
            return {}
          }
          return {
            'data-no-borders': 'true',
            class: 'no-borders',
          }
        },
      },
      striped: {
        default: false,
        parseHTML: element => element.getAttribute('data-striped') === 'true',
        renderHTML: attributes => {
          if (!attributes.striped) {
            return {}
          }
          return {
            'data-striped': 'true',
            class: 'striped-table',
          }
        },
      },
      alignment: {
        default: 'center',
        parseHTML: element => element.getAttribute('data-alignment') || 'center',
        renderHTML: attributes => {
          const align = attributes.alignment || 'center';
          return {
            'data-alignment': align,
            class: `table-align-${align}`,
          }
        },
      },
      tableWidth: {
        default: '100%',
        parseHTML: element => element.style.width || element.getAttribute('data-width') || '100%',
        renderHTML: attributes => {
          const w = attributes.tableWidth || '100%';
          return {
            'data-width': w,
            style: `width: ${w}`,
          }
        },
      },
    }
  },
}).configure({
  resizable: true,
  cellMinWidth: 60,
  handleWidth: 6,
  HTMLAttributes: {
    class: 'editor-table',
  },
})

export const TableRowExtension = TableRow

export const TableCellExtension = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: element => element.style.backgroundColor || null,
        renderHTML: attributes => {
          if (!attributes.backgroundColor) {
            return {}
          }
          return {
            style: `background-color: ${attributes.backgroundColor}`,
          }
        },
      },
    }
  },
})

export const TableHeaderExtension = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: element => element.style.backgroundColor || null,
        renderHTML: attributes => {
          if (!attributes.backgroundColor) {
            return {}
          }
          return {
            style: `background-color: ${attributes.backgroundColor}`,
          }
        },
      },
    }
  },
})

