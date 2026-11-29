"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLocaleMessages = generateLocaleMessages;
exports.applyLayoutI18n = applyLayoutI18n;
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const KNOWN_LOCALE_META = {
    'en-US': { name: 'English', flag: '🇺🇸' },
    'zh-CN': { name: '简体中文', flag: '🇨🇳' },
    'zh-HK': { name: '繁体中文', flag: '🇭🇰' },
    'ja-JP': { name: '日本語', flag: '🇯🇵' },
    'ko-KR': { name: '한국어', flag: '🇰🇷' },
    'fr-FR': { name: 'français', flag: '🇫🇷' },
    'fa-IR': { name: 'فارسی', flag: '🇮🇷' },
    'ru-RU': { name: 'русский язык', flag: '🇷🇺' },
    'de-DE': { name: 'German', flag: '🇩🇪' },
    'vi-VN': { name: 'Tiếng Việt', flag: '🇻🇳' },
};
function toMenuMessageKey(fullPath) {
    return `menu${fullPath.replaceAll('/', '.')}`;
}
function capitalizeName(rawName) {
    const clean = rawName.replace(/^\/+/, '');
    if (!clean)
        return 'Home';
    return clean.charAt(0).toUpperCase() + clean.slice(1);
}
/**  生成 src/locales/*.ts */
async function generateLocaleMessages(tree, locales, targetDir) {
    const localesRootDir = node_path_1.default.join(targetDir, 'src/locales');
    const dicts = {};
    for (const locale of locales) {
        dicts[locale] = {};
    }
    const walk = (nodes) => {
        for (const node of nodes) {
            if (typeof node.label != "object") {
                break;
            }
            const key = toMenuMessageKey(node.fullPath);
            const englishFallback = node.label["en-US"] ?? capitalizeName(node.name);
            for (const locale of locales) {
                if (locale === 'en-US') {
                    dicts[locale][key] = englishFallback;
                }
                else {
                    dicts[locale][key] = node.label[locale] ?? englishFallback;
                }
            }
            if (node.children?.length) {
                walk(node.children);
            }
        }
    };
    walk(tree);
    for (const locale of locales) {
        const localeDir = node_path_1.default.join(localesRootDir, locale);
        const menuContent = `export default ${JSON.stringify(dicts[locale], null, 2)};\n`;
        await promises_1.default.writeFile(node_path_1.default.join(localeDir, `menus.ts`), menuContent, 'utf8');
    }
    const REMODE_KEY = Object.keys(KNOWN_LOCALE_META).filter(p => !locales.includes(p));
    REMODE_KEY.forEach(k => {
        promises_1.default.unlink(node_path_1.default.join(localesRootDir, `${k}.ts`));
        promises_1.default.rm(node_path_1.default.join(localesRootDir, k), { recursive: true });
    });
}
function toCamelIdentifier(locale) {
    const parts = locale.split(/[^a-zA-Z0-9]+/).filter(Boolean);
    if (parts.length === 0)
        return 'locale';
    return parts
        .map((part, idx) => {
        const lower = part.toLowerCase();
        if (idx === 0)
            return lower;
        return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
        .join('');
}
function toPascalIdentifier(locale) {
    const camel = toCamelIdentifier(locale);
    return camel.charAt(0).toUpperCase() + camel.slice(1);
}
function buildLocaleMeta(locale) {
    const varPrefix = toCamelIdentifier(locale);
    const pascal = toPascalIdentifier(locale);
    const antdTag = locale.replaceAll('-', '_');
    const known = KNOWN_LOCALE_META[locale];
    return {
        varPrefix,
        antdImportName: `antd${pascal}`,
        antdLocalePath: `antd/locale/${antdTag}`,
        messagesImportPath: `@/locales/${locale}`,
        name: known?.name ?? locale,
        flag: known?.flag ?? '🌐',
    };
}
/**
 * 根据 i18n.locales 更新 src/layouts/index.tsx 的国际化导入、localeMessages 与工具栏按钮
 */
async function applyLayoutI18n(targetDir, locales) {
    const metas = locales.map(buildLocaleMeta);
    // 1. 生成 import 语句
    const importLines = [
        ...metas.map((m) => `import ${m.antdImportName} from '${m.antdLocalePath}';`),
        ...metas.map((m) => `import ${m.varPrefix} from "${m.messagesImportPath}";`),
        `import type { LocaleMessage } from "@adminui-dev/antd-layout";`,
    ];
    // 2. 生成 localeMessages 对象
    const mapEntries = metas
        .map((m) => `  ${JSON.stringify(locales[metas.indexOf(m)])}: {\n` +
        `    locale: ${m.antdImportName}.locale,\n` +
        `    name: ${JSON.stringify(m.name)},\n` +
        `    flag: ${JSON.stringify(m.flag)},\n` +
        `    messages: ${m.varPrefix},\n` +
        `    antdLocale: ${m.antdImportName},\n` +
        `  },`)
        .join('\n');
    const content = `${importLines.join("\n")}\nexport const localeMessages: Record<string, LocaleMessage> = {\n${mapEntries}\n};\n`;
    const localeMsgFile = node_path_1.default.join(targetDir, "src/layouts", "localeMessages.ts");
    await promises_1.default.writeFile(localeMsgFile, content, 'utf8');
}
