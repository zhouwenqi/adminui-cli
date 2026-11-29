#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyAntdSkin = applyAntdSkin;
const node_path_1 = __importDefault(require("node:path"));
const chalk_1 = __importDefault(require("chalk"));
const packs_1 = require("./packs");
const initconfig_1 = require("./initconfig");
const pages_1 = require("./pages");
const generate_1 = require("./generate");
const locale_1 = require("./locale");
const commander_1 = require("commander");
/** Apply built-in skins in the target project when layout.skinName exists */
async function applyAntdSkin(skinName, targetDir) {
    if (!skinName)
        return;
    await (0, packs_1.runCmd)('npx', ['create-antd-skin@latest', skinName], targetDir);
}
async function main() {
    commander_1.program
        .name('adminui-cli')
        .description('Adminui-cli quickly builds projects')
        .option('--dry-run', 'preview without executing')
        .option('--no-install', 'skip dependency installation')
        .option('--force', 'force overwrite')
        .option('--json', 'output json data')
        .option('--schema', 'Config-schema. json verification file')
        .option('-s,--stdin', 'config data for json')
        .option('-n,--new', 'create a new project')
        .option('-a,--add', 'add to an existing project')
        .option('-t,--template <template-name>', 'template for create project')
        .option('-f,--file <file>', 'config.json for --new')
        .option('--project <project-name>', 'project name --template')
        .option('--skin <name>', 'skin for --add')
        .allowExcessArguments(false)
        .parse(process.argv);
    const opts = commander_1.program.opts();
    let parsed;
    if (opts.new || opts.stdin) {
        try {
            const rawText = await (0, initconfig_1.readConfigInput)(opts);
            parsed = JSON.parse(rawText);
        }
        catch (err) {
            const issue = {
                stage: 'parse',
                path: '/',
                message: err instanceof Error ? err.message : String(err),
            };
            if (opts.json) {
                console.error(JSON.stringify({ ok: false, issues: [issue] }, null, 2));
            }
            else {
                console.error(`[parse error] ${issue.message}`);
            }
            process.exit(1);
        }
        const schema = await (0, initconfig_1.loadSchema)(opts);
        const issues = (0, initconfig_1.validateConfig)(parsed, schema);
        if (issues.length > 0) {
            if (opts.json) {
                console.error(JSON.stringify({ ok: false, issues }, null, 2));
            }
            else {
                console.error(chalk_1.default.bgRedBright('Configuration verification failed:'));
                for (const item of issues) {
                    console.error(`- [${item.stage}] ${item.path}: ${item.message}`);
                }
            }
            process.exit(1);
        }
        const config = parsed;
        const targetDir = node_path_1.default.resolve(process.cwd(), config.project.directory);
        const normalizedTree = (0, generate_1.normalizeMenuTree)(config.menu);
        if (opts.dryRun) {
            const result = {
                ok: true,
                dryRun: true,
                targetDir,
                locales: config.i18n?.locales,
                usedIcons: (0, generate_1.collectUsedIcons)(normalizedTree),
            };
            console.log(JSON.stringify(result, null, 2));
            return;
        }
        const configTemplateDir = config.i18n ? "config-locale" : "config-simple";
        await (0, generate_1.copyTemplate)(configTemplateDir, targetDir, opts.force);
        if (config.i18n) {
            await (0, locale_1.generateLocaleMessages)(normalizedTree, config.i18n.locales, targetDir);
            await (0, locale_1.applyLayoutI18n)(targetDir, config.i18n?.locales);
        }
        await (0, generate_1.generateLayoutFiles)(config, normalizedTree, targetDir);
        await (0, generate_1.generateRoutesAndPages)({ "targetDir": targetDir, menu: normalizedTree });
        const homeTitle = config.brandInfo ? config.brandInfo.name : config.project.name;
        await (0, pages_1.updateIndexHtmlTitle)(targetDir, homeTitle);
        if (opts.install) {
            if (config.toolchain?.iconLibrary) {
                await (0, packs_1.installProjectDependencies)(config.toolchain.packageManager, targetDir, [config.toolchain.iconLibrary]);
            }
        }
        const iconLibrary = config.toolchain.iconLibrary ?? "@ant-design/icons";
        await (0, generate_1.replaceComponentsFile)(targetDir, configTemplateDir, iconLibrary);
        if (config.layout.skinName) {
            await applyAntdSkin(config.layout.skinName, targetDir);
        }
        if (opts.json) {
            console.log(JSON.stringify({ ok: true, targetDir }, null, 2));
        }
        else {
            console.log(chalk_1.default.greenBright(`✓`) + ` Project initialization complete : ${targetDir}`);
        }
    }
    else if (opts.template) {
        if (!opts.project) {
            console.error('Error: --template requires either --porject <name>.');
            process.exit(1);
        }
        if (!/^[a-zA-Z0-9_-]{2,18}$/.test(opts.project)) {
            console.error(`Error: The project name can only consist of 18 [a-zA-Z-_].`);
            process.exit(1);
        }
        const targetDir = node_path_1.default.resolve(process.cwd(), opts.project);
        if (['adminui-max', 'adminui-simple'].includes(opts.template)) {
            await (0, generate_1.copyTemplate)(opts.template, targetDir, opts.force);
            if (opts.install) {
                await (0, packs_1.installProjectDependencies)("pnpm", targetDir, []);
            }
            if (opts.json) {
                console.log(JSON.stringify({ ok: true, targetDir }, null, 2));
            }
            else {
                console.log(chalk_1.default.greenBright(`✓`) + ` Project initialization complete : ${targetDir}`);
            }
        }
        else {
            console.error(`Error: You can only select from the following templates: ["adminui-max", "adminui-simple"]`);
            process.exit(1);
        }
    }
    else if (opts.add && opts.skin) {
        if (!opts.skin) {
            console.error('Error: --add requires either --skin <name>.');
            process.exit(1);
        }
        await applyAntdSkin(opts.skin, node_path_1.default.resolve(process.cwd()));
    }
    if (!opts.new && !opts.add && !opts.template && !opts.stdin) {
        console.error('Error: one of --new or --add or --template or --stdin is required.');
        process.exit(1);
    }
}
main().catch((err) => {
    console.error(chalk_1.default.redBright(err instanceof Error ? err.message : String(err)));
    process.exit(1);
});
