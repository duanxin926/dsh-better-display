// Ported from the Harness MarkdownText this renderer forks (MIT). The official
// sheet rewrites a copied selection so every KaTeX formula becomes its TeX
// source; the reader fork never carried that handler, so copying math out of
// the reading view kept KaTeX's two arms verbatim.
/**
 * Copy-as-TeX for math. KaTeX paints each formula twice: `.katex-mathml` is the
 * MathML arm with the authored source in an
 * `<annotation encoding="application/x-tex">`, `.katex-html` is the visible
 * arm. Chromium copies both, and MathML's block boxes serialize one `<mi>` per
 * line, so copying `让 x 收敛` produced `让 \nx\n 收敛`, plus the visible arm's
 * glyphs. Replacing each selected formula with `$…$` (or `$$…$$` for display
 * math) before the clipboard is written keeps the answer's plain text whole.
 */
const TEX_ANNOTATION = 'annotation[encoding="application/x-tex"]';
/** The KaTeX wrapper one selection endpoint belongs to, display math included. */
function formulaAt(node) {
    const element = node instanceof Element ? node : node.parentElement;
    return element?.closest('.katex-display') ?? element?.closest('.katex') ?? null;
}
/**
 * Rewrite a copied reader selection so each formula becomes its TeX source.
 * @param event - the browser copy event; left untouched when the selection
 * holds no math, so the browser's own serialization still owns every other
 * copy (including the inline-code chips this sheet keeps inline-level).
 * @param root - this renderer's root element, the only area the rewrite owns.
 */
export function copySelectionWithTex(event, root) {
    const clipboard = event.clipboardData;
    const selection = root.ownerDocument.getSelection();
    if (event.defaultPrevented || clipboard === null || selection === null
        || selection.rangeCount !== 1 || selection.isCollapsed)
        return;
    const range = selection.getRangeAt(0).cloneRange();
    if (!root.contains(range.commonAncestorContainer))
        return;
    // A selection that starts or ends inside a formula still carries the whole
    // formula in the copied text: a half-selected `x^2` would read as `x`.
    const start = formulaAt(range.startContainer);
    if (start !== null)
        range.setStartBefore(start);
    const end = formulaAt(range.endContainer);
    if (end !== null)
        range.setEndAfter(end);
    const fragment = range.cloneContents();
    const formulas = [...fragment.querySelectorAll('.katex')];
    if (formulas.length === 0)
        return;
    for (const formula of formulas) {
        const tex = formula.querySelector(TEX_ANNOTATION)?.textContent?.trim();
        if (tex === undefined)
            continue;
        const display = formula.closest('.katex-display') !== null;
        formula.replaceWith(`${display ? '$$' : '$'}${tex}${display ? '$$' : '$'}`);
    }
    // innerText rather than textContent: block boundaries collapse to the
    // paragraph separation the reader shows, instead of one newline per element.
    const host = root.ownerDocument.createElement('div');
    host.style.cssText = 'position:fixed;top:0;left:-100000px;pointer-events:none';
    host.append(fragment);
    root.append(host);
    try {
        clipboard.setData('text/plain', host.innerText);
        clipboard.setData('text/html', host.innerHTML);
    }
    finally {
        host.remove();
    }
    event.preventDefault();
}
//# sourceMappingURL=copy-tex.js.map