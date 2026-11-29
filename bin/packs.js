"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.runCmd = runCmd;
exports.installProjectDependencies = installProjectDependencies;
const node_child_process_1 = require("node:child_process");
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
function runCmd(pm, args, cwd) {
    return new Promise((resolve, reject) => {
        const child = (0, node_child_process_1.spawn)(pm, args, {
            cwd,
            stdio: 'inherit',
            shell: process.platform === 'win32',
        });
        child.on('error', reject);
        child.on('exit', (code) => {
            if (code === 0)
                resolve();
            else
                reject(new Error(`${pm} ${args.join(' ')} 退出码异常: ${code ?? -1}`));
        });
    });
}
/** 读取目标项目 package.json 中已声明的依赖名 */
async function getDeclaredPackages(targetDir) {
    const pkgPath = node_path_1.default.join(targetDir, 'package.json');
    const raw = await promises_1.default.readFile(pkgPath, 'utf8');
    const pkg = JSON.parse(raw);
    return new Set([
        ...Object.keys(pkg.dependencies ?? {}),
        ...Object.keys(pkg.devDependencies ?? {}),
        ...Object.keys(pkg.peerDependencies ?? {}),
    ]);
}
/** 根据包管理器拼接安装新增包的命令参数 */
function getAddArgs(pm, packages) {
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
async function installProjectDependencies(pm, targetDir, extraPackages) {
    // 1. 先安装模板自带依赖
    await runCmd(pm, ['install', '--yes'], targetDir);
    // 2. 过滤出尚未声明在 package.json 中的动态依赖（去重、去空）
    const declared = await getDeclaredPackages(targetDir);
    const missing = Array.from(new Set(extraPackages.filter(Boolean))).filter((name) => !declared.has(name));
    if (missing.length > 0) {
        await runCmd(pm, getAddArgs(pm, missing), targetDir);
    }
}
