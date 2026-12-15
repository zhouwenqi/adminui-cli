import fs from 'node:fs/promises';
import path from 'node:path';
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import {
  RawMenuNode,
  CliConfig,
  NormalizedMenuNode,
  IconLibrary,
  TemplateType,
  CliError
} from './types';
import { toCliError } from './common'
import def from 'ajv/dist/vocabularies/discriminator';


const ICON_PLACEHOLDER_RE = /"__ADMINUI_ICON_START__(.+?)__ADMINUI_ICON_END__"/g;
function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/** 3. 模板复制 */
export async function copyTemplate(
  templateName: string,
  targetDir: string,
  force: boolean
): Promise<void> {
  const templateDir = path.resolve(__dirname, '../templates', templateName);

  try {
    await fs.access(templateDir);
  } catch (err) {
    throw toCliError(
      'TEMPLATE_NOT_FOUND',
      `Template "${templateName}" does not exist in directory: ${templateDir}`,
      err
    );
  }

  try {
    await fs.mkdir(targetDir, { recursive: true });
    const existing = await fs.readdir(targetDir);
    if (existing.length > 0 && !force) {
      throw new CliError(
        'TARGET_DIR_NOT_EMPTY',
        `Target directory "${targetDir}" is not empty. Pass --force to overwrite.`
      );
    }

    await fs.cp(templateDir, targetDir, {
      recursive: true,
      force: true,
      filter: (src:string) => {
        const base = path.basename(src);
        return base !== 'node_modules' && base !== '.git';
      },
    });
  } catch (err) {  
    const dir = targetDir;  
    throw toCliError(
      'TEMPLATE_COPY_FAILED',
      `Failed to copy template "${templateName}" to "${dir}": ${getErrorMessage(err)}`,
      err
    );
  }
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
      selectedIcon: node.selectedIcon,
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
      if (n.selectedIcon) set.add(n.selectedIcon);
      if (n.children?.length) walk(n.children);
    }
  };
  walk(tree);
  return Array.from(set);
}

/** 5. 替换生成 src/layouts/menuData.tsx 与 src/layouts/layout.config.tsx */
function resolveMenuLabel(node: RawMenuNode, fallbackName: string): string {
  if (typeof node.label === 'string') {
    return node.label;
  }
  if (node.label && typeof node.label === 'object') {
    return node.label['en-US'] ?? Object.values(node.label)[0] ?? fallbackName;
  }
  return fallbackName;
}

function serializeMenuNodeBrute(node: RawMenuNode, indent = 2): string {
  const pad = ' '.repeat(indent);
  const inner = ' '.repeat(indent + 2);
  const name = node.path.indexOf('/') <= -1 ? node.path : '';
  const label = resolveMenuLabel(node, name);

  const lines: string[] = [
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

export async function generateLayoutFiles(
  config: CliConfig,
  tree: NormalizedMenuNode[],
  targetDir: string
): Promise<void> {
  try {
    const layoutsDir = path.join(targetDir, 'src/layouts');
    await fs.mkdir(layoutsDir, { recursive: true });

    const icons = collectUsedIcons(tree);
    const iconLib: IconLibrary = config.toolchain?.iconLibrary ?? '@ant-design/icons';
    const importBlock =
      icons.length > 0
        ? `import { ${icons.join(', ')} } from ${JSON.stringify(iconLib)};\n`
        : '';

    const menuData = tree.map((n) => serializeMenuNodeBrute(n, 2)).join(',\n');

    const rawMenuBlock = `import type { MenuData } from "@adminui-dev/antd-layout";\nexport const menuData: MenuData = \n${menuData}\n;\n`;

    const finalMenuCode =
      importBlock +
      rawMenuBlock.replace(ICON_PLACEHOLDER_RE, (_, iconName: string) => `<${iconName} />`);

    await fs.writeFile(path.join(layoutsDir, 'menuData.tsx'), finalMenuCode, 'utf8');

    const locale = config.i18n ? (config.i18n.defaultLocale ?? config.i18n.locales[0]) : undefined;
    const brandInfo = config.brandInfo ?? {
      name: 'adminui.dev',
      title: '@adminui-dev/antd-layout',
    };

    const layoutConfigCode = `import type { LayoutConfig } from "@adminui-dev/antd-layout";\nexport const layoutConfig: LayoutConfig = ${JSON.stringify(
      {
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
      },
      null,
      2
    )};\n`;

    await fs.writeFile(path.join(layoutsDir, 'layout.config.tsx'), layoutConfigCode, 'utf8');
  } catch (err) {
    const dir = targetDir;
    throw toCliError(
      'LAYOUT_GENERATE_FAILED',
      `Failed to generate layout files in "${dir}": ${getErrorMessage(err)}`,
      err
    );
  }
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

/** 生成 src/routes.ts 及叶子节点对应的页面组件（包含 <Container /> 组件） */
export async function generateRoutesAndPages(options: RoutePageGenOptions): Promise<void> {
  try {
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
      <Container mode="panel">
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

    const routesOutPath = path.join(targetDir, 'src', 'routes.ts');
    await fs.mkdir(path.dirname(routesOutPath), { recursive: true });
    await fs.writeFile(routesOutPath, routesFileContent, 'utf8');
  } catch (err) {    
    throw toCliError(
      'ROUTES_GENERATE_FAILED',
      `Failed to generate routes and pages in "${options.targetDir}": ${getErrorMessage(err)}`,
      err
    );
  }
}


interface IconItem {
  library: IconLibrary;
  names: string[];
}

function libraryToString(lib: unknown): string {
  if (typeof lib === 'string') return lib;
  if (typeof lib === 'number') return String(lib);
  if (lib && typeof lib === 'object' && 'name' in lib) {
    return String((lib as { name: unknown }).name);
  }
  return String(lib);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildSizeAttr(sizes?: number[]): string | null {
  if (!sizes || sizes.length === 0) return null;
  if (sizes.length === 1) return `size={${sizes[0]}}`;
  // 长度 >= 2 按 width/height 取前两个
  return `width={${sizes[0]}} height={${sizes[1]}}`;
}

export function replaceIconItemInFile(
  filePath: string,
  a: IconItem,
  b: IconItem,
  sizes?: number[]
): void {
  if (!existsSync(filePath)) {
    throw new Error(`文件不存在: ${filePath}`);
  }

  let content = readFileSync(filePath, 'utf-8');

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
      const tagReg = new RegExp(
        `<${escItem}(?=[\\s/>])(?:[^>]*?)(?:\\/>|>[\\s\\S]*?<\\/${escItem}>|>)`,
        'g'
      );
      content = content.replace(tagReg, `<${newItem} ${sizeAttr} />`);
    } else {
      // 没有尺寸：只换标签名，属性原样保留
      content = content.replace(
        new RegExp(`<(${escItem})(?=[\\s/>])`, 'g'),
        `<${newItem}`
      );
      content = content.replace(
        new RegExp(`<\\/${escItem}>`, 'g'),
        `</${newItem}>`
      );
    }

    // 非标签出现：后跟 , } 或空白
    content = content.replace(
      new RegExp(`${escItem}(?=[,}\\s])`, 'g'),
      newItem
    );
  });
  writeFileSync(filePath, content, 'utf-8');
  
}

/**
 * 根据不同的图标库替换组件文件
 * @param rootDir 项目路径
 * @param templateType 模板类型
 * @param library 图标库
 */
export async function replaceComponentsFile(
  rootDir: string,
  templateType: TemplateType,
  library?: IconLibrary
): Promise<void> {
  const fileDir = path.join(rootDir, 'src/components');

  try {

    const AntdIconMap:IconItem = {
      library: '@ant-design/icons',
      names:['UserOutlined', 'AlertOutlined', 'GroupOutlined','ClearOutlined','ExclamationCircleOutlined','ThunderboltOutlined','LogoutOutlined','CheckOutlined','PlusOutlined','SunOutlined','MoonOutlined','LaptopOutlined','TranslationOutlined']
    }
    const LucideIconMap:IconItem = {
      library: 'lucide-react',
      names:['ContactRound','Siren','CircleUserRound','BrushCleaning','CircleAlert','Crown','LogOut','Check','Plus','Sun','Moon','SunMoon','Languages'],      
    }
    
    const TablerIconMap:IconItem = {
      library: '@tabler/icons-react',
      names:['IconUser', 'IconUrgent', 'IconBotId','IconEraser','IconInfoCircle','IconBolt','IconLogout','IconCheck','IconPlus','IconSun','IconMoon','IconSunMoon','IconLanguage']
    }

    const IconoirIconMap:IconItem = {
      library: 'iconoir-react',
      names:['User', 'WateringSoil', 'UserScan','Erase','ChatBubbleWarning','Flash','LogOut','Check','Plus','SunLight','HalfMoon','MoonSat','Translate']
    }


    

    if (library !== '@ant-design/icons') {  
      let targetIconMap = LucideIconMap 
      let sizes = [[14],[16]]
      switch(library){
        case "@tabler/icons-react":
          sizes = [[16],[18]]
          targetIconMap = TablerIconMap
          break
        case "iconoir-react":
          sizes = [[16,16],[16,16]]
          targetIconMap = IconoirIconMap
          break
        default:
          sizes = [[14],[16]]
          targetIconMap = LucideIconMap 
          break

      }
      if(templateType === 'config-locale'){
        await replaceIconItemInFile(path.join(fileDir, 'LanguageButton.tsx'),AntdIconMap,targetIconMap,sizes[1]);
      }       
      await replaceIconItemInFile(path.join(fileDir, 'PopoverPanel.tsx'),AntdIconMap,targetIconMap,sizes[0]);
      await replaceIconItemInFile(path.join(fileDir, 'ThemeButton.tsx'),AntdIconMap,targetIconMap,sizes[1]);
      
    }
  } catch (err) {
    throw toCliError(
      'COMPONENT_REPLACE_FAILED',
      `Failed to replace component files in "${fileDir}": ${getErrorMessage(err)}`,
      err
    );
  }
}