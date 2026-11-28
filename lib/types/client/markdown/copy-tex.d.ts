/**
 * Copy-as-TeX for math. KaTeX paints each formula twice: `.katex-mathml` is the
 * MathML arm with the authored source in an
 * `<annotation encoding="application/x-tex">`, `.katex-html` is the visible
 * arm. Chromium copies both, and MathML's block boxes serialize one `<mi>` per
 * line, so copying `让 x 收敛` produced `让 \nx\n 收敛`, plus the visible arm's
 * glyphs. Replacing each selected formula with `$…$` (or `$$…$$` for display
 * math) before the clipboard is written keeps the answer's plain text whole.
 */
/**
 * Rewrite a copied reader selection so each formula becomes its TeX source.
 * @param event - the browser copy event; left untouched when the selection
 * holds no math, so the browser's own serialization still owns every other
 * copy (including the inline-code chips this sheet keeps inline-level).
 * @param root - this renderer's root element, the only area the rewrite owns.
 */
export declare function copySelectionWithTex(event: ClipboardEvent, root: HTMLElement): void;
//# sourceMappingURL=copy-tex.d.ts.map