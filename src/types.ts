export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun' | 'npx';
export type IconLibrary = '@ant-design/icons' | 'lucide-react' | '@tabler/icons-react' | 'iconoir-react';
export type TemplateType = 'config-locale' | 'config-simple';
export const SKIN_NAMES = [
    'parkWavesLight',
    'parkWavesDark', 
    'parkWavesNone', 
    'parkWavesSider',
    'blueSkyDark', 
    'blueSkyLight',
    'redWavesLight',
    'greenWoodsLight',
    'pinkBlossomLight',
    'pinkRomance',
    'springVitality',
    'vintageBrown',
    'coolSummer',
    'autumnMaple',
    'winterFrost',
    'smokyPurple',
    'crimsonOrbit',
    'midnightOwl',
] as const;
export type SkinName = (typeof SKIN_NAMES)[number]

export interface RawMenuNode {
  path: string;
  icon?: string;
  selectedIcon?:string;
  label: Record<string, string> | string;
  children?: RawMenuNode[];
}

export interface NormalizedMenuNode {
  path: string;
  name: string;
  fullPath: string;
  icon?: string;
  selectedIcon?:string;
  label: Record<string, string> | string;
  children?: NormalizedMenuNode[];
}

export interface CliConfig {
  $schema?: string;
  configVersion: 1;
  project: {
    name: string;
    directory: string;
  };
  brandInfo?: {
    name: string;
    title: string;
    logo?: string;
    url?: string;
  }
  toolchain: {
    packageManager: PackageManager;
    iconLibrary?: IconLibrary;
    settingsDrawer?: boolean;
  };
  i18n?: {
    locales: string[];
    defaultLocale?: string;
  };
  layout: {
    theme: 'light' | 'dark' | 'system';
    primaryColor?: string;
    layoutType?: 'leftMenu' | 'headMenu';
    largeBrand?: boolean;
    asideMenuInline?: boolean;
    splitMenu?: boolean;
    skinName?: SkinName;
  };
  menu: RawMenuNode[];
}

export interface ValidationIssue {
  stage: 'parse' | 'schema' | 'semantic';
  path: string;
  message: string;
}

export interface LocaleMeta {
  varPrefix: string;
  antdImportName: string;
  antdLocalePath: string;
  messagesImportPath: string;
  name: string;
  flag: string;
}

export type CommandName = 'new' | 'template' | 'add' | 'schema' | 'unknown';

export interface CliErrorPayload {
  code: string;
  message: string;
  issues?: ValidationIssue[];
}

export interface CliJsonOutput<T = Record<string, unknown>> {
  ok: boolean;
  command: CommandName;
  dryRun?: boolean;
  data?: T;
  error?: CliErrorPayload;
}

export class CliError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    options?: {
      issues?: ValidationIssue[];
      details?: ErrorDetail[];
      exitCode?: number;
    }
  ) {
    super(message);
    this.name = 'CliError';
    this.issues = options?.issues;
    this.details = options?.details;
    this.exitCode = options?.exitCode ?? 1;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  public readonly issues?: ValidationIssue[];
  public readonly details?: ErrorDetail[];
  public readonly exitCode: number;
}

export interface ErrorDetail {
  target?: string;
  reason?: string;
  suggestion?: string;
}
