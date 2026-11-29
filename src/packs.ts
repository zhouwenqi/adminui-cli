import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { PackageManager } from './types';


export function runCmd(pm: PackageManager, args: string[], cwd: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(pm, args, {
      cwd,
      stdio: 'inherit',
      shell: process.platform === 'win32',
    });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${pm} ${args.join(' ')} 退出码异常: ${code ?? -1}`));
    });
  });
}

/** 读取目标项目 package.json 中已声明的依赖名 */
async function getDeclaredPackages(targetDir: string): Promise<Set<string>> {
  const pkgPath = path.join(targetDir, 'package.json');
  const raw = await fs.readFile(pkgPath, 'utf8');
  const pkg = JSON.parse(raw) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
  };

  return new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
    ...Object.keys(pkg.peerDependencies ?? {}),
  ]);
}

/** 根据包管理器拼接安装新增包的命令参数 */
function getAddArgs(pm: PackageManager, packages: string[]): string[] {
  switch (pm) {
    case 'npm':
      return ['install', ...packages];
    case 'yarn':
      return ['add', ...packages];
    case 'pnpm':
    case 'bun':
    default:
      return ['add', ...packages];
  }
}

/** 安装基础依赖 + 动态配置依赖（如 iconLibrary） */
export async function installProjectDependencies(
  pm: PackageManager,
  targetDir: string,
  extraPackages: string[]
): Promise<void> {
  // 1. 先安装模板自带依赖
  await runCmd(pm, ['install','--yes'], targetDir);

  // 2. 过滤出尚未声明在 package.json 中的动态依赖（去重、去空）
  const declared = await getDeclaredPackages(targetDir);
  const missing = Array.from(new Set(extraPackages.filter(Boolean))).filter(
    (name) => !declared.has(name)
  );

  if (missing.length > 0) {
    await runCmd(pm, getAddArgs(pm, missing), targetDir);
  }
}
