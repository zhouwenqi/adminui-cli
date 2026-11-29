#!/usr/bin/env node
import path from 'node:path';
import chalk from 'chalk';
import { ValidationIssue,CliConfig,SkinName, TemplateType, IconLibrary } from './types';
import { installProjectDependencies, runCmd } from './packs';
import { readConfigInput, loadSchema, validateConfig } from './initconfig';
import { updateIndexHtmlTitle } from './pages'
import { copyTemplate, generateLayoutFiles, normalizeMenuTree, collectUsedIcons, generateRoutesAndPages, replaceComponentsFile } from './generate';
import { generateLocaleMessages,applyLayoutI18n } from './locale'
import { program } from 'commander';

/** Apply built-in skins in the target project when layout.skinName exists */
export async function applyAntdSkin(
  skinName: SkinName | undefined,
  targetDir: string
): Promise<void> {
  if (!skinName) return;
  await runCmd('npx', ['create-antd-skin@latest', skinName], targetDir);
}

async function main() {
  program
    .name('adminui-cli')
    .description('Adminui-cli quickly builds projects')
    .option('--dry-run', 'preview without executing')
    .option('--no-install', 'skip dependency installation')
    .option('--force', 'force overwrite')
    .option('--json', 'output json data')
    .option('--schema','Config-schema. json verification file')
    .option('-s,--stdin','config data for json')
    .option('-n,--new', 'create a new project')
    .option('-a,--add', 'add to an existing project')
    .option('-t,--template <template-name>', 'template for create project')
    .option('-f,--file <file>', 'config.json for --new')
    .option('--project <project-name>', 'project name --template')
    .option('--skin <name>', 'skin for --add')
    .allowExcessArguments(false)
    .parse(process.argv);

  const opts = program.opts();

  let parsed: unknown;
  if (opts.new || opts.stdin) {
    try {
      const rawText = await readConfigInput(opts);
      parsed = JSON.parse(rawText);
    } catch (err) {
      const issue: ValidationIssue = {
        stage: 'parse',
        path: '/',
        message: err instanceof Error ? err.message : String(err),
      };
      if (opts.json) {
        console.error(JSON.stringify({ ok: false, issues: [issue] }, null, 2));
      } else {
        console.error(`[parse error] ${issue.message}`);
      }
      process.exit(1);
    }

    const schema = await loadSchema(opts);
    const issues = validateConfig(parsed, schema);

    if (issues.length > 0) {
      if (opts.json) {
        console.error(JSON.stringify({ ok: false, issues }, null, 2));
      } else {
        console.error(chalk.bgRedBright('Configuration verification failed:'));
        for (const item of issues) {
          console.error(`- [${item.stage}] ${item.path}: ${item.message}`);
        }
      }
      process.exit(1);
    }

    const config = parsed as CliConfig;
    const targetDir = path.resolve(process.cwd(), config.project.directory);
    const normalizedTree = normalizeMenuTree(config.menu);

    if (opts.dryRun) {
      const result = {
        ok: true,
        dryRun: true,
        targetDir,
        locales: config.i18n?.locales,
        usedIcons: collectUsedIcons(normalizedTree),
      };
      console.log(JSON.stringify(result, null, 2));
      return;
    }

    const configTemplateDir:TemplateType = config.i18n ? "config-locale" : "config-simple";

    await copyTemplate(configTemplateDir, targetDir, opts.force);
    if (config.i18n) {
      await generateLocaleMessages(normalizedTree, config.i18n.locales, targetDir);

      await applyLayoutI18n(targetDir, config.i18n?.locales);
    }
    await generateLayoutFiles(config, normalizedTree, targetDir);

    await generateRoutesAndPages({ "targetDir": targetDir, menu: normalizedTree });

    const homeTitle = config.brandInfo ? config.brandInfo.name : config.project.name
    await updateIndexHtmlTitle(targetDir, homeTitle);

    if (opts.install) {
      if (config.toolchain?.iconLibrary) {
        await installProjectDependencies(config.toolchain.packageManager, targetDir, [config.toolchain.iconLibrary]);
      }
    }

    const iconLibrary:IconLibrary = config.toolchain.iconLibrary ?? "@ant-design/icons"
    await replaceComponentsFile(targetDir, configTemplateDir, iconLibrary);

    if (config.layout.skinName) {
      await applyAntdSkin(config.layout.skinName, targetDir);
    }

    if (opts.json) {
      console.log(JSON.stringify({ ok: true, targetDir }, null, 2));
    } else {
      console.log(chalk.greenBright(`✓`)+` Project initialization complete : ${targetDir}`);
    }

  } else if (opts.template) {
    if (!opts.project) {
      console.error('Error: --template requires either --porject <name>.');
      process.exit(1);
    }
    if (!/^[a-zA-Z0-9_-]{2,18}$/.test(opts.project)) {
      console.error(`Error: The project name can only consist of 18 [a-zA-Z-_].`);
      process.exit(1);
    }
    const targetDir = path.resolve(process.cwd(), opts.project);
    if (['adminui-max', 'adminui-simple'].includes(opts.template)) {
      await copyTemplate(opts.template, targetDir, opts.force);
      if (opts.install) {
        await installProjectDependencies("pnpm", targetDir, []);
      }
      if (opts.json) {
        console.log(JSON.stringify({ ok: true, targetDir }, null, 2));
      } else {
        console.log(chalk.greenBright(`✓`)+` Project initialization complete : ${targetDir}`);
      }
    } else {
      console.error(`Error: You can only select from the following templates: ["adminui-max", "adminui-simple"]`);
      process.exit(1);
    }
  } else if (opts.add && opts.skin) {
    if (!opts.skin) {
      console.error('Error: --add requires either --skin <name>.');
      process.exit(1);
    }
    await applyAntdSkin(opts.skin, path.resolve(process.cwd()));
  }

  if (!opts.new && !opts.add && !opts.template && !opts.stdin) {
    console.error('Error: one of --new or --add or --template or --stdin is required.');
    process.exit(1);
  }

}

main().catch((err) => {
  console.error(chalk.redBright(err instanceof Error ? err.message : String(err)));
  process.exit(1);
});
