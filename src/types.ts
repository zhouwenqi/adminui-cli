export type PackageManager = 'pnpm' | 'npm' | 'yarn' | 'bun' | 'npx';
export type IconLibrary = '@ant-design/icons' | 'lucide-react';
export type TemplateType = 'config-locale' | 'config-simple';
export type SkinName =
  | 'parkWavesLight'
  | 'parkWavesDark'
  | 'parkWavesNone'
  | 'parkWavesSider'
  | 'blueSkyDark'
  | 'blueSkyLight';

export interface RawMenuNode {
  path: string;
  icon?: string;
  label: Record<string, string> | string;
  children?: RawMenuNode[];
}

export interface NormalizedMenuNode {
  path: string;
  name: string;
  fullPath: string;
  icon?: string;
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
