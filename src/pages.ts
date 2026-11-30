import fs from 'node:fs/promises';
import path from 'node:path';
import { toCliError } from './common'

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** 更新目标项目 src/index.html 中的 <title> 为 project.name */
export async function updateIndexHtmlTitle(
  targetDir: string,
  projectName: string
): Promise<void> {
  const htmlPath = path.join(targetDir, 'src', 'index.html');
  let html: string;

  try {
    html = await fs.readFile(htmlPath, 'utf8');
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return;
    }
    throw toCliError(
      'UPDATE_FILE_FAILED',
      `'Failed to update file [src/index.html]'`,
      err
    );
  }

  const safeTitle = escapeHtml(projectName);
  const titleTag = `<title>${safeTitle}</title>`;

  const nextHtml = /<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)
    ? html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, titleTag)
    : html.includes('</head>')
      ? html.replace('</head>', `  ${titleTag}\n</head>`)
      : `${titleTag}\n${html}`;

  await fs.writeFile(htmlPath, nextHtml, 'utf8');
}
