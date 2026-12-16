#!/usr/bin/env node
import path from 'node:path';
import chalk from 'chalk';
import { program } from 'commander';
import { CliConfig, SkinName, TemplateType, IconLibrary,CommandName,CliJsonOutput,CliError, SKIN_NAMES } from './types';
import { installProjectDependencies, runCmd } from './packs';
import { readConfigInput, loadSchema, validateConfig } from './initconfig';
import { updateIndexHtmlTitle } from './pages';
import {
  copyTemplate,
  generateLayoutFiles,
  normalizeMenuTree,
  collectUsedIcons,
  generateRoutesAndPages,
  replaceComponentsFile,

} from './generate';
import { generateLocaleMessages, applyLayoutI18n } from './locale';


function resolveCommand(opts: Record<string, unknown>): CommandName {
  if (opts.new || opts.stdin) return 'new';
  if (opts.template) return 'template';
  if (opts.add) return 'add';
  return 'unknown';
}

function reportSuccess<T extends Record<string, unknown>>(
  jsonMode: boolean,
  command: CommandName,
  data: T,
  humanMessage: string,
  dryRun = false
): void {
  if (jsonMode) {
    const payload: CliJsonOutput<T> = {
      ok: true,
      command,
      ...(dryRun ? { dryRun: true } : {}),
      data,
    };
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(humanMessage);
  }
}

function reportError(
  jsonMode: boolean,
  command: CommandName,
  err: CliError
): void {
  if (jsonMode) {
    const payload: CliJsonOutput = {
      ok: false,
      command,
      error: {
        code: err.code,
        message: err.message,
        ...(err.issues?.length ? { issues: err.issues } : {}),
      },
    };
    console.error(JSON.stringify(payload, null, 2));
  } else {
    console.error(chalk.redBright(`[${err.code}] ${err.message}`));
    if (err.issues?.length) {
      for (const item of err.issues) {
        console.error(`  - [${item.stage}] ${item.path}: ${item.message}`);
      }
    }
  }
  process.exitCode = err.exitCode;
}

export async function applyAntdSkin(
  skinName: SkinName | undefined,
  targetDir: string
): Promise<void> {
  if (!skinName) return;
  await runCmd('npx', ['create-antd-skin@latest', skinName], targetDir);
}

async function runCommand(opts: Record<string, any>, command: CommandName): Promise<void> {
  const jsonMode = Boolean(opts.json);
  const dryRun = Boolean(opts.dryRun);

  if (command === 'unknown') {
    throw new CliError(
      'MISSING_COMMAND',
      'One of --new, --stdin, --template, or --add is required.'
    );
  }

  if (command === 'new') {
    let parsed: unknown;
    try {
      const rawText = await readConfigInput(opts);
      parsed = JSON.parse(rawText);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new CliError('CONFIG_PARSE_ERROR', message, {
        issues:[{ stage: 'parse', path: '/', message },]});
    }

    const schema = await loadSchema(opts);
    const issues = validateConfig(parsed, schema);
    if (issues.length > 0) {
      throw new CliError(
        'CONFIG_VALIDATION_FAILED',
        'Configuration validation failed.',
        {issues}
      );
    }

    const config = parsed as CliConfig;
    const targetDir = path.resolve(process.cwd(), config.project.directory);
    const normalizedTree = normalizeMenuTree(config.menu);
    const usedIcons = collectUsedIcons(normalizedTree);

    if (dryRun) {
      reportSuccess(
        jsonMode,
        command,
        {
          targetDir,
          locales: config.i18n?.locales ?? [],
          usedIcons,
        },
        `Dry-run passed. Target directory: ${targetDir}`,
        true
      );
      return;
    }

    const configTemplateDir: TemplateType = config.i18n ? 'config-locale' : 'config-simple';
    await copyTemplate(configTemplateDir, targetDir, Boolean(opts.force));

    if (config.i18n) {
      await generateLocaleMessages(normalizedTree, config.i18n.locales, targetDir);
      await applyLayoutI18n(targetDir, config.i18n.locales);
    }

    await generateLayoutFiles(config, normalizedTree, targetDir);
    await generateRoutesAndPages({ targetDir, menu: normalizedTree });

    const homeTitle = config.brandInfo?.name ?? config.project.name;
    await updateIndexHtmlTitle(targetDir, homeTitle);

    if (opts.install && config.toolchain?.iconLibrary) {
      await installProjectDependencies(
        config.toolchain.packageManager,
        targetDir,
        [config.toolchain.iconLibrary]
      );
    }

    const iconLibrary: IconLibrary = config.toolchain?.iconLibrary ?? '@ant-design/icons';
    await replaceComponentsFile(targetDir, configTemplateDir, iconLibrary);

    if (config.layout?.skinName) {
      await applyAntdSkin(config.layout.skinName, targetDir);
    }

    reportSuccess(
      jsonMode,
      command,
      { targetDir, locales: config.i18n?.locales ?? [], usedIcons },
      `${chalk.greenBright('✓')} Project initialization complete: ${targetDir}`
    );
    return;
  }

  if (command === 'template') {
    const TEMPLATE_NAMES = ['adminui-max', 'adminui-simple', 'adminui-router']
    if (!opts.project) {
      throw new CliError('MISSING_PROJECT_NAME', '--template requires --project <name>.');
    }
    if (!/^[a-zA-Z0-9_-]{2,18}$/.test(opts.project)) {
      throw new CliError(
        'INVALID_PROJECT_NAME',
        'Project name must match /^[a-zA-Z0-9_-]{2,18}$/.'
      );
    }
    if (!TEMPLATE_NAMES.includes(opts.template)) {
      throw new CliError(
        'INVALID_TEMPLATE',
        'Template must be one of: adminui-max, adminui-simple.'
      );
    }

    const targetDir = path.resolve(process.cwd(), opts.project);
    if (dryRun) {
      reportSuccess(
        jsonMode,
        command,
        { targetDir, template: opts.template },
        `Dry-run passed. Target directory: ${targetDir}`,
        true
      );
      return;
    }

    await copyTemplate(opts.template, targetDir, Boolean(opts.force));
    if (opts.install) {
      await installProjectDependencies('pnpm', targetDir, []);
    }

    reportSuccess(
      jsonMode,
      command,
      { targetDir, template: opts.template },
      `${chalk.greenBright('✓')} Project initialization complete: ${targetDir}`
    );
    return;
  }

  if (command === 'add') {
    if (opts.list) {
      reportSuccess(
        jsonMode,
        command,
        { 'skinNames':SKIN_NAMES },
        `skin names: ${SKIN_NAMES.join(",")}`,
        true
      );
      return;
    }
    if (!opts.skin) {
      throw new CliError('MISSING_SKIN_NAME', '--add requires --skin <name>.');
    }
    const targetDir = path.resolve(process.cwd());
    if (dryRun) {
      reportSuccess(
        jsonMode,
        command,
        { targetDir, skin: opts.skin },
        `Dry-run passed. Target directory: ${targetDir}`,
        true
      );
      return;
    }

    await applyAntdSkin(opts.skin, targetDir);
    reportSuccess(
      jsonMode,
      command,
      { targetDir, skin: opts.skin },
      `${chalk.greenBright('✓')} Applied skin "${opts.skin}" to ${targetDir}`
    );
  }
}

async function main() {
  program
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

  const opts = program.opts();
  const command = resolveCommand(opts);

  try {
    await runCommand(opts, command);
  } catch (err) {
    const cliErr =
      err instanceof CliError
        ? err
        : new CliError(
            'EXECUTION_ERROR',
            err instanceof Error ? err.message : String(err)
          );
    reportError(Boolean(opts.json), command, cliErr);
  }
}

main();
