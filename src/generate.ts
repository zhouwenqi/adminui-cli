import fs from 'node:fs/promises';
import path from 'node:path';
import { RawMenuNode, CliConfig, NormalizedMenuNode,IconLibrary,TemplateType } from './types';

const ICON_PLACEHOLDER_RE = /"__ADMINUI_ICON_START__(.+?)__ADMINUI_ICON_END__"/g;

/** 3. 模板复制 */
export async function copyTemplate(templateName: string, targetDir: string, force: boolean): Promise<void> {
  const templateDir = path.resolve(__dirname, '../templates', templateName);
  try {
    await fs.access(templateDir);
  } catch {
    throw new Error(`Template "${templateName}", Does not exist in the directory: ${templateDir}`);
  }

  await fs.mkdir(targetDir, { recursive: true });
  const existing = await fs.readdir(targetDir);
  if (existing.length > 0 && !force) {
    throw new Error(`Target directory "${targetDir}" is not empty, if you need to overwrite, please input --force`);
  }

  await fs.cp(templateDir, targetDir, {
    recursive: true,
    force: true,
    filter: (src) => {
      const base = path.basename(src);
      return base !== 'node_modules' && base !== '.git';
    },
  });
}

/** 路径拼接与国际化 Key 转换 */
function joinFullPath(parentFullPath: string | null, currentPath: string): string {
  if (!parentFullPath) {
    return currentPath.startsWith('/') ? currentPath : `/${currentPath}`;
  }
  const base = parentFullPath === '/' ? '' : parentFullPath.replace(/\/+$/, '');
  const seg = currentPath.replace(/^\/+/, '');
  return `${base}/${seg}` || '/';
}


export function normalizeMenuTree(
  nodes: RawMenuNode[],
  parentFullPath: string | null = null
): NormalizedMenuNode[] {
  return nodes.map((node) => {
    const fullPath = joinFullPath(parentFullPath, node.path);
    const item: NormalizedMenuNode = {
      path: node.path,
      name: node.path,
      fullPath,
      icon: node.icon,
      label: node.label,
    };
    if (node.children?.length) {
      item.children = normalizeMenuTree(node.children, fullPath);
    }
    return item;
  });
}

export function collectUsedIcons(tree: NormalizedMenuNode[]): string[] {
  const set = new Set<string>();
  const walk = (nodes: NormalizedMenuNode[]) => {
    for (const n of nodes) {
      if (n.icon) set.add(n.icon);
      if (n.children?.length) walk(n.children);
    }
  };
  walk(tree);
  return Array.from(set);
}



/** 5. 替换生成 src/layouts/menu.tsx 与 src/layouts/layout.config.ts */
function serializeMenuNodeBrute(node: RawMenuNode, indent = 2): string {
  const pad = ' '.repeat(indent);
  const inner = ' '.repeat(indent + 2);
  const name = node.path.indexOf("/") <= -1 ? node.path : "";
  var label = name;
  if (typeof node.label == "string") {
    label = node.label
  } else {
    label = node.label["en-US"];
  }
  const lines: string[] = [
    `${pad}{`,
    `${inner}path: ${JSON.stringify(node.path)},`,
    `${inner}name: ${JSON.stringify(name)},`,
    `${inner}label: ${JSON.stringify(label)},`
  ];

  if (node.icon) {
    lines.push(`${inner}icon: "__ADMINUI_ICON_START__${node.icon}__ADMINUI_ICON_END__",`);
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

export async function generateLayoutFiles(
  config: CliConfig,
  tree: NormalizedMenuNode[],
  targetDir: string
): Promise<void> {
  const layoutsDir = path.join(targetDir, 'src/layouts');
  await fs.mkdir(layoutsDir, { recursive: true });

  const icons = collectUsedIcons(tree);
  const importBlock =
    icons.length > 0
      ? `import { ${icons.join(', ')} } from ${JSON.stringify(config.toolchain.iconLibrary)};\n`
      : '';

  const menuData = tree
  .map((n) => serializeMenuNodeBrute(n, 2))
    .join(',\n')

  const rawMenuBlock = `import type { MenuData } from "@adminui-dev/antd-layout";
  export const menuData:MenuData = ${menuData}\n;\n`;

  const finalMenuCode =
    importBlock +
    rawMenuBlock.replace(ICON_PLACEHOLDER_RE, (_, iconName: string) => `<${iconName} />`);

  await fs.writeFile(path.join(layoutsDir, 'menuData.tsx'), finalMenuCode, 'utf8');

  const locale = config.i18n ? (config.i18n.defaultLocale ?? config.i18n.locales[0]) : undefined
  var brandInfo = config.brandInfo ? config.brandInfo : {"name":"adminui.dev","title":"@adminui-dev/antd-layout"};
  const layoutConfigCode = `import type { LayoutConfig } from "@adminui-dev/antd-layout"
export const layoutConfig:LayoutConfig = ${JSON.stringify(
  {
    ...config.layout,
    locale: locale,
    brandInfo: {
      ...brandInfo,
      logo: "/vite.svg"
    },
    userInfo:{
      uid:"AdminUI",
      title:"zhouwenqi@me.com",
      avatar:"https://api.dicebear.com/9.x/miniavs/svg?seed=8"
    }
  },
  null,
  2
)}\n`;
  await fs.writeFile(path.join(layoutsDir, 'layout.config.tsx'), layoutConfigCode, 'utf8');
}

export interface RoutePageGenOptions {
  targetDir: string;
  menu: NormalizedMenuNode[];
}

interface LazyImportEntry {
  varName: string;
  importPath: string;
  pageFilePath: string;
  headingText: string;
}

function toPascalCase(raw: string): string {
  const cleaned = raw
    .replace(/^\/+|\/+$/g, '')
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean);
  if (cleaned.length === 0) return 'Home';
  return cleaned
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function findFirstLeafFullPath(nodes: NormalizedMenuNode[]): string | undefined {
  for (const node of nodes) {
    if (!node.children || node.children.length === 0) {
      return node.fullPath;
    }
    const nested = findFirstLeafFullPath(node.children);
    if (nested) return nested;
  }
  return undefined;
}

/** 生成 src/routes.tsx 及叶子节点对应的页面组件（包含<Container />组件） */
export async function generateRoutesAndPages(options: RoutePageGenOptions): Promise<void> {
  const { targetDir, menu } = options;
  const usedVarNames = new Set<string>(['DashboardLayout', 'LoginPage']);
  const lazyEntries: LazyImportEntry[] = [];

  const allocPageVarName = (fullPath: string): string => {
    const base = fullPath === '/' ? 'DashboardHomePage' : `${toPascalCase(fullPath)}Page`;
    let candidate = base;
    let idx = 2;
    while (usedVarNames.has(candidate)) {
      candidate = `${base}${idx++}`;
    }
    usedVarNames.add(candidate);
    return candidate;
  };

  const buildRouteNodes = (nodes: NormalizedMenuNode[], isRootLevel: boolean): string[] => {
    const items: string[] = [];

    for (const node of nodes) {
      const hasChildren = Boolean(node.children && node.children.length > 0);
      const relPath = isRootLevel
        ? node.path.replace(/^\/+/, '')
        : node.path.replace(/^\/+|\/+$/g, '');

      if (hasChildren) {
        const childRouteLines = buildRouteNodes(node.children!, false);
        const firstLeaf = findFirstLeafFullPath(node.children!);
        const allChildrenLines = firstLeaf
          ? [
              `{ index: true, loader: () => redirect(${JSON.stringify(firstLeaf)}) }`,
              ...childRouteLines,
            ]
          : childRouteLines;

        if (isRootLevel && node.fullPath === '/') {
          items.push(
            `{\n  path: "/",\n  Component: DashboardLayout,\n  children: [\n    ${allChildrenLines.join(',\n    ')}\n  ]\n}`
          );
        } else {
          items.push(
            `{\n  path: ${JSON.stringify(relPath)},\n  children: [\n    ${allChildrenLines.join(',\n    ')}\n  ]\n}`
          );
        }
      } else {
        const varName = allocPageVarName(node.fullPath);
        const slug = node.fullPath === '/' ? 'home' : node.fullPath.replace(/^\/+|\/+$/g, '');
        const importPath = `./pages/${slug}`;
        const pageFilePath = path.join(targetDir, 'src', 'pages', slug, 'index.tsx');
        const headingText = `Page - ${node.name}`;

        lazyEntries.push({
          varName,
          importPath,
          pageFilePath,
          headingText,
        });

        if (isRootLevel && node.fullPath === '/') {
          items.push(
            `{\n  path: "/",\n  Component: DashboardLayout,\n  children: [\n    { index: true, Component: ${varName} }\n  ]\n}`
          );
        } else if (relPath === '') {
          items.push(`{ index: true, Component: ${varName} }`);
        } else {
          items.push(`{ path: ${JSON.stringify(relPath)}, Component: ${varName} }`);
        }
      }
    }

    return items;
  };

  const hasExplicitRoot = menu.some((n) => n.fullPath === '/');
  let routerBodyItems: string[];

  if (hasExplicitRoot) {
    routerBodyItems = buildRouteNodes(menu, true);
  } else {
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
    const loginPageFile = path.join(targetDir, 'src', 'pages', 'login', 'index.tsx');
    lazyEntries.unshift({
      varName: 'LoginPage',
      importPath: './pages/login',
      pageFilePath: loginPageFile,
      headingText: 'Login',
    });
    routerBodyItems.push(`{ path: "/login", Component: LoginPage }`);
  }

  for (const entry of lazyEntries) {
    await fs.mkdir(path.dirname(entry.pageFilePath), { recursive: true });
    const pageContent = `import { Container } from "@adminui-dev/antd-layout";
export default function Page() {
    return (
      <Container mode="box">
        <div>${entry.headingText}</div>
      </Container>
    );
}\n`;
    await fs.writeFile(entry.pageFilePath, pageContent, 'utf8');
  }

  const uniqueDeclarations = Array.from(
    new Set([
      `const DashboardLayout = LazyPage(() => import("./layouts"));`,
      ...lazyEntries.map(
        (e) => `const ${e.varName} = LazyPage(() => import(${JSON.stringify(e.importPath)}));`
      ),
    ])
  );

  const routesFileContent = [
    `import { LazyPage } from "@adminui-dev/antd-layout";`,
    `import { createBrowserRouter, redirect } from "react-router-dom";`,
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

  const routesOutPath = path.join(targetDir, 'src', 'routes.ts');
  await fs.mkdir(path.dirname(routesOutPath), { recursive: true });
  await fs.writeFile(routesOutPath, routesFileContent, 'utf8');
}

/**
 * 根据不同的图标库替换组件文件
 * @param rootDir 项目路径
 * @param library 图标库
 */
export async function replaceComponentsFile(rootDir:string,templateType:TemplateType, library?:IconLibrary,  ) {
  const fileDir = path.join(rootDir, "src/components");
  try {
    if (library === "lucide-react") {
      if (templateType === "config-locale") {
        await fs.rename(path.resolve(fileDir + "/LanguageButton-lucide.tsx"), path.resolve(fileDir + "/LanguageButton.tsx"));
      }
      await fs.rename(path.resolve(fileDir + "/PopoverPanel-lucide.tsx"), path.resolve(fileDir + "/PopoverPanel.tsx"));
      await fs.rename(path.resolve(fileDir + "/ThemeButton-lucide.tsx"), path.resolve(fileDir + "/ThemeButton.tsx"));

    }
    else {
      if (templateType === "config-locale") {
        await fs.unlink(path.resolve(fileDir + "/LanguageButton-lucide.tsx"))
      }
      await fs.unlink(path.resolve(fileDir + "/PopoverPanel-lucide.tsx"))
      await fs.unlink(path.resolve(fileDir + "/ThemeButton-lucide.tsx"))
    }
  }
  catch (error) {
    console.log(`Failed to replace component file ${error}`)
  }
}
