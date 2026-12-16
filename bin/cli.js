#!/usr/bin/env node
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyAntdSkin = applyAntdSkin;
const node_path_1 = __importDefault(require("node:path"));
const chalk_1 = __importDefault(require("chalk"));
const commander_1 = require("commander");
const types_1 = require("./types");
const packs_1 = require("./packs");
const initconfig_1 = require("./initconfig");
const pages_1 = require("./pages");
const generate_1 = require("./generate");
const locale_1 = require("./locale");
function resolveCommand(opts) {
    if (opts.new || opts.stdin)
        return 'new';
    if (opts.template)
        return 'template';
    if (opts.add)
        return 'add';
    return 'unknown';
}
function reportSuccess(jsonMode, command, data, humanMessage, dryRun = false) {
    if (jsonMode) {
        const payload = {
            ok: true,
            command,
            ...(dryRun ? { dryRun: true } : {}),
            data,
        };
        console.log(JSON.stringify(payload, null, 2));
    }
    else {
        console.log(humanMessage);
    }
}
function reportError(jsonMode, command, err) {
    if (jsonMode) {
        const payload = {
            ok: false,
            command,
            error: {
                code: err.code,
                message: err.message,
                ...(err.issues?.length ? { issues: err.issues } : {}),
            },
        };
        console.error(JSON.stringify(payload, null, 2));
    }
    else {
        console.error(chalk_1.default.redBright(`[${err.code}] ${err.message}`));
        if (err.issues?.length) {
            for (const item of err.issues) {
                console.error(`  - [${item.stage}] ${item.path}: ${item.message}`);
            }
        }
    }
    process.exitCode = err.exitCode;
}
async function applyAntdSkin(skinName, targetDir) {
    if (!skinName)
        return;
    await (0, packs_1.runCmd)('npx', ['create-antd-skin@latest', skinName], targetDir);
}
async function runCommand(opts, command) {
    const jsonMode = Boolean(opts.json);
    const dryRun = Boolean(opts.dryRun);
    if (command === 'unknown') {
        throw new types_1.CliError('MISSING_COMMAND', 'One of --new, --stdin, --template, or --add is required.');
    }
    if (command === 'new') {
        let parsed;
        try {
            const rawText = await (0, initconfig_1.readConfigInput)(opts);
            parsed = JSON.parse(rawText);
        }
        catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            throw new types_1.CliError('CONFIG_PARSE_ERROR', message, {
                issues: [{ stage: 'parse', path: '/', message },]
            });
        }
        const schema = await (0, initconfig_1.loadSchema)(opts);
        const issues = (0, initconfig_1.validateConfig)(parsed, schema);
        if (issues.length > 0) {
            throw new types_1.CliError('CONFIG_VALIDATION_FAILED', 'Configuration validation failed.', { issues });
        }
        const config = parsed;
        const targetDir = node_path_1.default.resolve(process.cwd(), config.project.directory);
        const normalizedTree = (0, generate_1.normalizeMenuTree)(config.menu);
        const usedIcons = (0, generate_1.collectUsedIcons)(normalizedTree);
        if (dryRun) {
            reportSuccess(jsonMode, command, {
                targetDir,
                locales: config.i18n?.locales ?? [],
                usedIcons,
            }, `Dry-run passed. Target directory: ${targetDir}`, true);
            return;
        }
        const configTemplateDir = config.i18n ? 'config-locale' : 'config-simple';
        await (0, generate_1.copyTemplate)(configTemplateDir, targetDir, Boolean(opts.force));
        if (config.i18n) {
            await (0, locale_1.generateLocaleMessages)(normalizedTree, config.i18n.locales, targetDir);
            await (0, locale_1.applyLayoutI18n)(targetDir, config.i18n.locales);
        }
        await (0, generate_1.generateLayoutFiles)(config, normalizedTree, targetDir);
        await (0, generate_1.generateRoutesAndPages)({ targetDir, menu: normalizedTree });
        const homeTitle = config.brandInfo?.name ?? config.project.name;
        await (0, pages_1.updateIndexHtmlTitle)(targetDir, homeTitle);
        if (opts.install && config.toolchain?.iconLibrary) {
            await (0, packs_1.installProjectDependencies)(config.toolchain.packageManager, targetDir, [config.toolchain.iconLibrary]);
        }
        const iconLibrary = config.toolchain?.iconLibrary ?? '@ant-design/icons';
        await (0, generate_1.replaceComponentsFile)(targetDir, configTemplateDir, iconLibrary);
        if (config.layout?.skinName) {
            await applyAntdSkin(config.layout.skinName, targetDir);
        }
        reportSuccess(jsonMode, command, { targetDir, locales: config.i18n?.locales ?? [], usedIcons }, `${chalk_1.default.greenBright('✓')} Project initialization complete: ${targetDir}`);
        return;
    }
    if (command === 'template') {
        const TEMPLATE_NAMES = ['adminui-max', 'adminui-simple', 'adminui-router'];
        if (!opts.project) {
            throw new types_1.CliError('MISSING_PROJECT_NAME', '--template requires --project <name>.');
        }
        if (!/^[a-zA-Z0-9_-]{2,18}$/.test(opts.project)) {
            throw new types_1.CliError('INVALID_PROJECT_NAME', 'Project name must match /^[a-zA-Z0-9_-]{2,18}$/.');
        }
        if (!TEMPLATE_NAMES.includes(opts.template)) {
            throw new types_1.CliError('INVALID_TEMPLATE', 'Template must be one of: adminui-max, adminui-simple.');
        }
        const targetDir = node_path_1.default.resolve(process.cwd(), opts.project);
        if (dryRun) {
            reportSuccess(jsonMode, command, { targetDir, template: opts.template }, `Dry-run passed. Target directory: ${targetDir}`, true);
            return;
        }
        await (0, generate_1.copyTemplate)(opts.template, targetDir, Boolean(opts.force));
        if (opts.install) {
            await (0, packs_1.installProjectDependencies)('pnpm', targetDir, []);
        }
        reportSuccess(jsonMode, command, { targetDir, template: opts.template }, `${chalk_1.default.greenBright('✓')} Project initialization complete: ${targetDir}`);
        return;
    }
    if (command === 'add') {
        if (opts.list) {
            reportSuccess(jsonMode, command, { 'skinNames': types_1.SKIN_NAMES }, `skin names: ${types_1.SKIN_NAMES.join(",")}`, true);
            return;
        }
        if (!opts.skin) {
            throw new types_1.CliError('MISSING_SKIN_NAME', '--add requires --skin <name>.');
        }
        const targetDir = node_path_1.default.resolve(process.cwd());
        if (dryRun) {
            reportSuccess(jsonMode, command, { targetDir, skin: opts.skin }, `Dry-run passed. Target directory: ${targetDir}`, true);
            return;
        }
        await applyAntdSkin(opts.skin, targetDir);
        reportSuccess(jsonMode, command, { targetDir, skin: opts.skin }, `${chalk_1.default.greenBright('✓')} Applied skin "${opts.skin}" to ${targetDir}`);
    }
}
async function main() {
    commander_1.program
        .name('adminui-cli')
        .description('Quickly create a project using the @adminui-dev/antd-layout component')
        .option('--dry-run', 'preview without executing')
        .option('--no-install', 'skip dependency installation')
        .option('--force', 'force overwrite')
        .option('--json', 'Output data in JSON format')
        .option('--schema', 'Constrain the `config.schema.json` specification file')
        .option('-s,--stdin', 'Receive JSON data in the response')
        .option('-n,--new', 'Create a project based on a JSON configuration file')
        .option('-a,--add', 'add to an existing project')
        .option('-t,--template <template-name>', 'Create a project using a template')
        .option('-f,--file <file>', 'Specify the config.json configuration file for --new')
        .option('--project <project-name>', 'Specify the template name for --template')
        .option('--skin <name>', 'Specify the system skin name for --add')
        .option('-l,--list', 'Get a list of skin names for --add')
        .allowExcessArguments(false)
        .parse(process.argv);
    const opts = commander_1.program.opts();
    const command = resolveCommand(opts);
    try {
        await runCommand(opts, command);
    }
    catch (err) {
        const cliErr = err instanceof types_1.CliError
            ? err
            : new types_1.CliError('EXECUTION_ERROR', err instanceof Error ? err.message : String(err));
        reportError(Boolean(opts.json), command, cliErr);
    }
}
main();
