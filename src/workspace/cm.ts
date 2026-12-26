import { basicSetup } from 'codemirror';
import { EditorView, keymap } from '@codemirror/view';
import { javascript } from '@codemirror/lang-javascript';
import { markdown } from '@codemirror/lang-markdown';
import { indentWithTab } from '@codemirror/commands';
import { openSearchPanel } from '@codemirror/search';
import { EditorState } from '@codemirror/state';
import { setDiagnostics, lintGutter } from '@codemirror/lint';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { highlightTree, tags } from '@lezer/highlight';
import type { CodeProps } from './code-editor.js';
const style = HighlightStyle.define([
  { tag: [tags.keyword, tags.bool, tags.null], class: 'rw-syntax-key' },
  { tag: [tags.string, tags.number, tags.regexp], class: 'rw-syntax-literal' },
  { tag: tags.comment, class: 'rw-syntax-note' },
]);
export function tokens(source: string, ts: boolean) {
  const tree = javascript({ typescript: ts }).language.parser.parse(source),
    list: { text: string; name: string }[] = [];
  let pos = 0;
  highlightTree(tree, style, (a, b, name) => {
    list.push({ text: source.slice(pos, a), name: '' }, { text: source.slice(a, b), name });
    pos = b;
  });
  return [...list, { text: source.slice(pos), name: '' }];
}
export function mount(parent: HTMLElement, props: CodeProps, change: (v: string) => void) {
  let syncing = false;
  const view = new EditorView({
    parent,
    doc: props.value,
    extensions: [
      basicSetup,
      lintGutter(),
      syntaxHighlighting(style),
      EditorView.contentAttributes.of({ 'aria-label': props.label }),
      EditorState.readOnly.of(!!props.readOnly),
      keymap.of([indentWithTab]),
      props.language === 'markdown'
        ? markdown()
        : props.language === 'text'
          ? []
          : javascript({ typescript: props.language !== 'javascript', jsx: true }),
      EditorView.updateListener.of(t => {
        if (t.docChanged && !syncing) change(t.state.doc.toString());
      }),
    ],
  });
  let previous: CodeProps['diagnostics'];
  function sync({ value, diagnostics }: CodeProps) {
    if (view.state.doc.toString() !== value) {
      syncing = true;
      try {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
      } finally {
        syncing = false;
      }
      previous = undefined;
    }
    if (previous !== diagnostics) {
      previous = diagnostics;
      const clamp = (v: number) => Math.min(value.length, Math.max(0, Math.trunc(v) || 0));
      view.dispatch(
        setDiagnostics(
          view.state,
          (diagnostics ?? []).map(d => ({
            ...d,
            from: clamp(d.from),
            to: Math.max(clamp(d.from), clamp(d.to)),
          })),
        ),
      );
    }
  }
  return { sync, search: () => openSearchPanel(view), destroy: () => view.destroy() };
}
