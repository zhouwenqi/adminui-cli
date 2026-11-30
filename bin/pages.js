"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateIndexHtmlTitle = updateIndexHtmlTitle;
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const common_1 = require("./common");
function escapeHtml(text) {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}
/** 更新目标项目 src/index.html 中的 <title> 为 project.name */
async function updateIndexHtmlTitle(targetDir, projectName) {
    const htmlPath = node_path_1.default.join(targetDir, 'src', 'index.html');
    let html;
    try {
        html = await promises_1.default.readFile(htmlPath, 'utf8');
    }
    catch (err) {
        if (err.code === 'ENOENT') {
            return;
        }
        throw (0, common_1.toCliError)('UPDATE_FILE_FAILED', `'Failed to update file [src/index.html]'`, err);
    }
    const safeTitle = escapeHtml(projectName);
    const titleTag = `<title>${safeTitle}</title>`;
    const nextHtml = /<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)
        ? html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, titleTag)
        : html.includes('</head>')
            ? html.replace('</head>', `  ${titleTag}\n</head>`)
            : `${titleTag}\n${html}`;
    await promises_1.default.writeFile(htmlPath, nextHtml, 'utf8');
}
