"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.copyTemplate = copyTemplate;
exports.normalizeMenuTree = normalizeMenuTree;
exports.collectUsedIcons = collectUsedIcons;
exports.generateLayoutFiles = generateLayoutFiles;
exports.generateRoutesAndPages = generateRoutesAndPages;
exports.replaceIconItemInFile = replaceIconItemInFile;
exports.replaceComponentsFile = replaceComponentsFile;
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = require("node:fs");
const types_1 = require("./types");
const common_1 = require("./common");
const ICON_PLACEHOLDER_RE = /"__ADMINUI_ICON_START__(.+?)__ADMINUI_ICON_END__"/g;
function getErrorMessage(err) {
    return err instanceof Error ? err.message : String(err);
}
/** 3. 模板复制 */
async function copyTemplate(templateName, targetDir, force) {
    const templateDir = node_path_1.default.resolve(__dirname, '../templates', templateName);
    try {
        await promises_1.default.access(templateDir);
    }
    catch (err) {
        throw (0, common_1.toCliError)('TEMPLATE_NOT_FOUND', `Template "${templateName}" does not exist in directory: ${templateDir}`, err);
    }
    try {
        await promises_1.default.mkdir(targetDir, { recursive: true });
        const existing = await promises_1.default.readdir(targetDir);
        if (existing.length > 0 && !force) {
            throw new types_1.CliError('TARGET_DIR_NOT_EMPTY', `Target directory "${targetDir}" is not empty. Pass --force to overwrite.`);
        }
        await promises_1.default.cp(templateDir, targetDir, {
            recursive: true,
            force: true,
            filter: (src) => {
                const base = node_path_1.default.basename(src);
                return base !== 'node_modules' && base !== '.git';
            },
        });
    }
    catch (err) {
        const dir = targetDir;
        throw (0, common_1.toCliError)('TEMPLATE_COPY_FAILED', `Failed to copy template "${templateName}" to "${dir}": ${getErrorMessage(err)}`, err);
    }
}
/** 路径拼接与国际化 Key 转换 */
function joinFullPath(parentFullPath, currentPath) {
    if (!parentFullPath) {
        return currentPath.startsWith('/') ? currentPath : `/${currentPath}`;
    }
    const base = parentFullPath === '/' ? '' : parentFullPath.replace(/\/+$/, '');
    const seg = currentPath.replace(/^\/+/, '');
    return `${base}/${seg}` || '/';
}
function normalizeMenuTree(nodes, parentFullPath = null) {
    return nodes.map((node) => {
        const fullPath = joinFullPath(parentFullPath, node.path);
        const item = {
            path: node.path,
            name: node.path,
            fullPath,
            icon: node.icon,
            selectedIcon: node.selectedIcon,
            label: node.label,
        };
        if (node.children?.length) {
            item.children = normalizeMenuTree(node.children, fullPath);
        }
        return item;
    });
}
function collectUsedIcons(tree) {
    const set = new Set();
    const walk = (nodes) => {
        for (const n of nodes) {
            if (n.icon)
                set.add(n.icon);
            if (n.selectedIcon)
                set.add(n.selectedIcon);
            if (n.children?.length)
                walk(n.children);
        }
    };
    walk(tree);
    return Array.from(set);
}
/** 5. 替换生成 src/layouts/menuData.tsx 与 src/layouts/layout.config.tsx */
function resolveMenuLabel(node, fallbackName) {
    if (typeof node.label === 'string') {
        return node.label;
    }
    if (node.label && typeof node.label === 'object') {
        return node.label['en-US'] ?? Object.values(node.label)[0] ?? fallbackName;
    }
    return fallbackName;
}
function serializeMenuNodeBrute(node, indent = 2) {
    const pad = ' '.repeat(indent);
    const inner = ' '.repeat(indent + 2);
    const name = node.path.indexOf('/') <= -1 ? node.path : '';
    const label = resolveMenuLabel(node, name);
    const lines = [
        `${pad}{`,
        `${inner}path: ${JSON.stringify(node.path)},`,
        `${inner}name: ${JSON.stringify(name)},`,
        `${inner}label: ${JSON.stringify(label)},`,
    ];
    if (node.icon) {
        lines.push(`${inner}icon: "__ADMINUI_ICON_START__${node.icon}__ADMINUI_ICON_END__",`);
    }
    if (node.selectedIcon) {
        lines.push(`${inner}selectedIcon: "__ADMINUI_ICON_START__${node.selectedIcon}__ADMINUI_ICON_END__",`);
    }
    if (node.children?.length) {
        const childrenStr = node.children
            .map((child) => serializeMenuNodeBrute(child, indent + 2))
            .join(',\n');
        lines.push(`${inner}children: [\n${childrenStr}\n${inner}],`);
    }
    lines.push(`${pad}}`);
    return lines.join('\n');
}
async function generateLayoutFiles(config, tree, targetDir) {
    try {
        const layoutsDir = node_path_1.default.join(targetDir, 'src/layouts');
        await promises_1.default.mkdir(layoutsDir, { recursive: true });
        const icons = collectUsedIcons(tree);
        const iconLib = config.toolchain?.iconLibrary ?? '@ant-design/icons';
        const importBlock = icons.length > 0
            ? `import { ${icons.join(', ')} } from ${JSON.stringify(iconLib)};\n`
            : '';
        const menuData = tree.map((n) => serializeMenuNodeBrute(n, 2)).join(',\n');
        const rawMenuBlock = `import type { MenuData } from "@adminui-dev/antd-layout";\nexport const menuData: MenuData = \n${menuData}\n;\n`;
        const finalMenuCode = importBlock +
            rawMenuBlock.replace(ICON_PLACEHOLDER_RE, (_, iconName) => `<${iconName} />`);
        await promises_1.default.writeFile(node_path_1.default.join(layoutsDir, 'menuData.tsx'), finalMenuCode, 'utf8');
        const locale = config.i18n ? (config.i18n.defaultLocale ?? config.i18n.locales[0]) : undefined;
        const brandInfo = config.brandInfo ?? {
            name: 'adminui.dev',
            title: '@adminui-dev/antd-layout',
        };
        const layoutConfigCode = `import type { LayoutConfig } from "@adminui-dev/antd-layout";\nexport const layoutConfig: LayoutConfig = ${JSON.stringify({
            ...config.layout,
            locale,
            brandInfo: {
                ...brandInfo,
                logo: '/vite.svg',
            },
            userInfo: {
                uid: 'AdminUI',
                title: 'zhouwenqi@me.com',
                avatar: 'https://api.dicebear.com/9.x/miniavs/svg?seed=8',
            },
        }, null, 2)};\n`;
        await promises_1.default.writeFile(node_path_1.default.join(layoutsDir, 'layout.config.tsx'), layoutConfigCode, 'utf8');
    }
    catch (err) {
        const dir = targetDir;
        throw (0, common_1.toCliError)('LAYOUT_GENERATE_FAILED', `Failed to generate layout files in "${dir}": ${getErrorMessage(err)}`, err);
    }
}
function toPascalCase(raw) {
    const cleaned = raw
        .replace(/^\/+|\/+$/g, '')
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean);
    if (cleaned.length === 0)
        return 'Home';
    return cleaned
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join('');
}
function findFirstLeafFullPath(nodes) {
    for (const node of nodes) {
        if (!node.children || node.children.length === 0) {
            return node.fullPath;
        }
        const nested = findFirstLeafFullPath(node.children);
        if (nested)
            return nested;
    }
    return undefined;
}
/** 生成 src/routes.ts 及叶子节点对应的页面组件（包含 <Container /> 组件） */
async function generateRoutesAndPages(options) {
    try {
        const { targetDir, menu } = options;
        const usedVarNames = new Set(['DashboardLayout', 'LoginPage']);
        const lazyEntries = [];
        const allocPageVarName = (fullPath) => {
            const base = fullPath === '/' ? 'DashboardHomePage' : `${toPascalCase(fullPath)}Page`;
            let candidate = base;
            let idx = 2;
            while (usedVarNames.has(candidate)) {
                candidate = `${base}${idx++}`;
            }
            usedVarNames.add(candidate);
            return candidate;
        };
        const buildRouteNodes = (nodes, isRootLevel) => {
            const items = [];
            for (const node of nodes) {
                const hasChildren = Boolean(node.children && node.children.length > 0);
                const relPath = isRootLevel
                    ? node.path.replace(/^\/+/, '')
                    : node.path.replace(/^\/+|\/+$/g, '');
                if (hasChildren) {
                    const childRouteLines = buildRouteNodes(node.children, false);
                    const firstLeaf = findFirstLeafFullPath(node.children);
                    const allChildrenLines = firstLeaf
                        ? [
                            `{ index: true, loader: () => redirect(${JSON.stringify(firstLeaf)}) }`,
                            ...childRouteLines,
                        ]
                        : childRouteLines;
                    if (isRootLevel && node.fullPath === '/') {
                        items.push(`{\n  path: "/",\n  Component: DashboardLayout,\n  children: [\n    ${allChildrenLines.join(',\n    ')}\n  ]\n}`);
                    }
                    else {
                        items.push(`{\n  path: ${JSON.stringify(relPath)},\n  children: [\n    ${allChildrenLines.join(',\n    ')}\n  ]\n}`);
                    }
                }
                else {
                    const varName = allocPageVarName(node.fullPath);
                    const slug = node.fullPath === '/' ? 'home' : node.fullPath.replace(/^\/+|\/+$/g, '');
                    const importPath = `./pages/${slug}`;
                    const pageFilePath = node_path_1.default.join(targetDir, 'src', 'pages', slug, 'index.tsx');
                    const headingText = `Page - ${node.name}`;
                    lazyEntries.push({
                        varName,
                        importPath,
                        pageFilePath,
                        headingText,
                    });
                    if (isRootLevel && node.fullPath === '/') {
                        items.push(`{\n  path: "/",\n  Component: DashboardLayout,\n  children: [\n    { index: true, Component: ${varName} }\n  ]\n}`);
                    }
                    else if (relPath === '') {
                        items.push(`{ index: true, Component: ${varName} }`);
                    }
                    else {
                        items.push(`{ path: ${JSON.stringify(relPath)}, Component: ${varName} }`);
                    }
                }
            }
            return items;
        };
        const hasExplicitRoot = menu.some((n) => n.fullPath === '/');
        let routerBodyItems;
        if (hasExplicitRoot) {
            routerBodyItems = buildRouteNodes(menu, true);
        }
        else {
            const childLines = buildRouteNodes(menu, false);
            const firstLeaf = findFirstLeafFullPath(menu);
            const wrappedChildren = firstLeaf
                ? [
                    `{ index: true, loader: () => redirect(${JSON.stringify(firstLeaf)}) },`,
                    ...childLines,
                ]
                : childLines;
            routerBodyItems = [
                `{\n  path: "/",\n  Component: DashboardLayout,\n  children: [\n    ${wrappedChildren.join('\n    ')}\n  ]\n}`,
            ];
        }
        const hasLogin = lazyEntries.some((e) => e.importPath === './pages/login');
        if (!hasLogin) {
            const loginPageFile = node_path_1.default.join(targetDir, 'src', 'pages', 'login', 'index.tsx');
            lazyEntries.unshift({
                varName: 'LoginPage',
                importPath: './pages/login',
                pageFilePath: loginPageFile,
                headingText: 'Login',
            });
            routerBodyItems.push(`{ path: "/login", Component: LoginPage }`);
        }
        for (const entry of lazyEntries) {
            await promises_1.default.mkdir(node_path_1.default.dirname(entry.pageFilePath), { recursive: true });
            const pageContent = `import { Container } from "@adminui-dev/antd-layout";
export default function Page() {
    return (
      <Container mode="panel">
        <div>${entry.headingText}</div>
      </Container>
    );
}\n`;
            await promises_1.default.writeFile(entry.pageFilePath, pageContent, 'utf8');
        }
        const uniqueDeclarations = Array.from(new Set([
            `const DashboardLayout = LazyPage(() => import("./layouts"));`,
            ...lazyEntries.map((e) => `const ${e.varName} = LazyPage(() => import(${JSON.stringify(e.importPath)}));`),
        ]));
        const routesFileContent = [
            `import { LazyPage } from "@adminui-dev/antd-layout";`,
            `import { createBrowserRouter, redirect } from "react-router";`,
            ``,
            ...uniqueDeclarations,
            ``,
            `/**`,
            ` * global router data`,
            ` * standard react-router solution`,
            ` * reference: https://reactrouter.com/start/data/routing`,
            ` */`,
            `const routers = createBrowserRouter([`,
            `  ${routerBodyItems.join(',\n  ')}`,
            `]);`,
            ``,
            `export { routers };`,
            ``,
        ].join('\n');
        const routesOutPath = node_path_1.default.join(targetDir, 'src', 'routes.ts');
        await promises_1.default.mkdir(node_path_1.default.dirname(routesOutPath), { recursive: true });
        await promises_1.default.writeFile(routesOutPath, routesFileContent, 'utf8');
    }
    catch (err) {
        throw (0, common_1.toCliError)('ROUTES_GENERATE_FAILED', `Failed to generate routes and pages in "${options.targetDir}": ${getErrorMessage(err)}`, err);
    }
}
function libraryToString(lib) {
    if (typeof lib === 'string')
        return lib;
    if (typeof lib === 'number')
        return String(lib);
    if (lib && typeof lib === 'object' && 'name' in lib) {
        return String(lib.name);
    }
    return String(lib);
}
function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
function buildSizeAttr(sizes) {
    if (!sizes || sizes.length === 0)
        return null;
    if (sizes.length === 1)
        return `size={${sizes[0]}}`;
    // 长度 >= 2 按 width/height 取前两个
    return `width={${sizes[0]}} height={${sizes[1]}}`;
}
function replaceIconItemInFile(filePath, a, b, sizes) {
    if (!(0, node_fs_1.existsSync)(filePath)) {
        throw new Error(`文件不存在: ${filePath}`);
    }
    let content = (0, node_fs_1.readFileSync)(filePath, 'utf-8');
    // 1. library 直接替换
    const aLib = libraryToString(a.library);
    const bLib = libraryToString(b.library);
    if (aLib) {
        content = content.replace(new RegExp(escapeRegExp(aLib), 'g'), bLib);
    }
    const sizeAttr = buildSizeAttr(sizes);
    a.names.forEach((item, index) => {
        const newItem = b.names[index] ?? item;
        const escItem = escapeRegExp(item);
        if (sizeAttr) {
            // 有尺寸属性：整个标签强换成 <NewItem ...尺寸属性... />
            const tagReg = new RegExp(`<${escItem}(?=[\\s/>])(?:[^>]*?)(?:\\/>|>[\\s\\S]*?<\\/${escItem}>|>)`, 'g');
            content = content.replace(tagReg, `<${newItem} ${sizeAttr} />`);
        }
        else {
            // 没有尺寸：只换标签名，属性原样保留
            content = content.replace(new RegExp(`<(${escItem})(?=[\\s/>])`, 'g'), `<${newItem}`);
            content = content.replace(new RegExp(`<\\/${escItem}>`, 'g'), `</${newItem}>`);
        }
        // 非标签出现：后跟 , } 或空白
        content = content.replace(new RegExp(`${escItem}(?=[,}\\s])`, 'g'), newItem);
    });
    (0, node_fs_1.writeFileSync)(filePath, content, 'utf-8');
}
/**
 * 根据不同的图标库替换组件文件
 * @param rootDir 项目路径
 * @param templateType 模板类型
 * @param library 图标库
 */
async function replaceComponentsFile(rootDir, templateType, library) {
    const fileDir = node_path_1.default.join(rootDir, 'src/components');
    try {
        const AntdIconMap = {
            library: '@ant-design/icons',
            names: ['UserOutlined', 'AlertOutlined', 'GroupOutlined', 'ClearOutlined', 'ExclamationCircleOutlined', 'ThunderboltOutlined', 'LogoutOutlined', 'CheckOutlined', 'PlusOutlined', 'SunOutlined', 'MoonOutlined', 'LaptopOutlined', 'TranslationOutlined']
        };
        const LucideIconMap = {
            library: 'lucide-react',
            names: ['ContactRound', 'Siren', 'CircleUserRound', 'BrushCleaning', 'CircleAlert', 'Crown', 'LogOut', 'Check', 'Plus', 'Sun', 'Moon', 'SunMoon', 'Languages'],
        };
        const TablerIconMap = {
            library: '@tabler/icons-react',
            names: ['IconUser', 'IconUrgent', 'IconBotId', 'IconEraser', 'IconInfoCircle', 'IconBolt', 'IconLogout', 'IconCheck', 'IconPlus', 'IconSun', 'IconMoon', 'IconSunMoon', 'IconLanguage']
        };
        const IconoirIconMap = {
            library: 'iconoir-react',
            names: ['User', 'WateringSoil', 'UserScan', 'Erase', 'ChatBubbleWarning', 'Flash', 'LogOut', 'Check', 'Plus', 'SunLight', 'HalfMoon', 'MoonSat', 'Translate']
        };
        if (library !== '@ant-design/icons') {
            let targetIconMap = LucideIconMap;
            let sizes = [[14], [16]];
            switch (library) {
                case "@tabler/icons-react":
                    sizes = [[16], [18]];
                    targetIconMap = TablerIconMap;
                    break;
                case "iconoir-react":
                    sizes = [[16, 16], [16, 16]];
                    targetIconMap = IconoirIconMap;
                    break;
                default:
                    sizes = [[14], [16]];
                    targetIconMap = LucideIconMap;
                    break;
            }
            if (templateType === 'config-locale') {
                await replaceIconItemInFile(node_path_1.default.join(fileDir, 'LanguageButton.tsx'), AntdIconMap, targetIconMap, sizes[1]);
            }
            await replaceIconItemInFile(node_path_1.default.join(fileDir, 'PopoverPanel.tsx'), AntdIconMap, targetIconMap, sizes[0]);
            await replaceIconItemInFile(node_path_1.default.join(fileDir, 'ThemeButton.tsx'), AntdIconMap, targetIconMap, sizes[1]);
        }
    }
    catch (err) {
        throw (0, common_1.toCliError)('COMPONENT_REPLACE_FAILED', `Failed to replace component files in "${fileDir}": ${getErrorMessage(err)}`, err);
    }
}
