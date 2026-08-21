import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * 轻量富文本渲染：
 *  1. 识别 GLM-4-Flash 输出的四种 LaTeX 公式语法并用 KaTeX 渲染
 *  2. 解析 简易 Markdown inline（**bold** / *italic* / `code` / 换行）
 *
 * 设计取舍：不引入完整 markdown-it（~100KB），项目里只需要 inline 级别。
 * 数学块优先匹配，避免 LaTeX 内的 * / _ 被 markdown 误伤。
 */
interface Part {
  type: 'text' | 'math';
  raw: string;
  html: string;
}

export default function FormulaText({ content }: { content: string }) {
  const parts = useMemo(() => splitAndRender(content), [content]);
  return (
    <>
      {parts.map((p, i) => (
        <span
          key={i}
          style={p.type === 'math' ? { display: isDisplay(p.raw) ? 'block' : 'inline', margin: isDisplay(p.raw) ? '0.4em 0' : undefined } : undefined}
          dangerouslySetInnerHTML={{ __html: p.html }}
        />
      ))}
    </>
  );
}

function isDisplay(raw: string): boolean {
  return raw.startsWith('$$') || raw.startsWith('\\[');
}

function splitAndRender(src: string): Part[] {
  const parts: Part[] = [];
  const display = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\])/;
  const inline = /(\$[^$\n]+?\$|\\\([\s\S]+?\\\))/;

  let rest = src;
  while (rest.length) {
    const dm = display.exec(rest);
    const im = inline.exec(rest);
    let m: RegExpExecArray | null = null;
    let kind: 'display' | 'inline' | null = null;
    if (dm && (!im || dm.index <= im.index)) {
      m = dm; kind = 'display';
    } else if (im) {
      m = im; kind = 'inline';
    }
    if (!m) {
      parts.push(textPart(rest));
      break;
    }
    if (m.index > 0) parts.push(textPart(rest.slice(0, m.index)));
    parts.push(mathPart(m[0], kind!));
    rest = rest.slice(m.index + m[0].length);
  }
  return parts;
}

function textPart(s: string): Part {
  return { type: 'text', raw: s, html: renderInlineMd(s) };
}

function mathPart(raw: string, kind: 'display' | 'inline'): Part {
  let tex: string;
  if (raw.startsWith('$$')) tex = raw.slice(2, -2);
  else if (raw.startsWith('\\[')) tex = raw.slice(2, -2);
  else if (raw.startsWith('$')) tex = raw.slice(1, -1);
  else tex = raw.slice(2, -2);
  try {
    const html = katex.renderToString(tex, {
      throwOnError: false,
      displayMode: kind === 'display',
      output: 'html',
      strict: false,
    });
    return { type: 'math', raw, html };
  } catch {
    return { type: 'text', raw, html: renderInlineMd(raw) };
  }
}

/* 轻量 Markdown inline 渲染
   顺序：escape → code → bold → italic → 换行
*/
function renderInlineMd(src: string): string {
  let s = src
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  s = s.replace(/`([^`\n]+?)`/g, (_, code) =>
    '<code style="background:rgba(31,26,46,0.07);padding:1px 5px;border-radius:3px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:0.92em">' + code + '</code>'
  );
  s = s.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\u4e00-\u9fa5])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
  s = s.replace(/\n/g, '<br/>');
  return s;
}
