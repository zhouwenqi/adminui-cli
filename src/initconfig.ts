import fs from 'node:fs/promises';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { OptionValues } from 'commander';
import { ValidationIssue, RawMenuNode, CliConfig } from './types';
import { toCliError } from './common'

/** 1. 读取配置（支持 -f <file> 或 --stdin） */
export async function readConfigInput(opts: OptionValues): Promise<string> {
  if (opts.stdin || !process.stdin.isTTY) {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    const raw = Buffer.concat(chunks).toString('utf8').trim();
    if (!raw) {
      throw toCliError(
        'REQUIRE_CONFIG_JSON',
        `'Standard input (std in) is empty, please pass in JSON configuration or use - f <config.json>'`,
        Error
      );
    }
    return raw;
  } else if (opts.file) {
    return fs.readFile(path.resolve(process.cwd(), opts.file), 'utf8');
  }

  throw toCliError(
      'REQUIRE_CONFIG_JSON',
      `'Please specify the configuration file through - f<config. json>, or pass in JSON through -- stdin'`,
      Error
    );
}

/** 加载 JSON Schema 文件 */
export async function loadSchema(opts: OptionValues): Promise<Record<string, unknown>> {
  const schemaPath = opts.schema ?? path.resolve(__dirname, '../schemas/adminui-cli.v3.schema.json');
  const content = await fs.readFile(schemaPath, 'utf8');
  return JSON.parse(content) as Record<string, unknown>;
}

/** 2. Schema 校验 + 语义校验 */
export function validateConfig(
  rawData: unknown,
  schema: Record<string, unknown>
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);

  const validate = ajv.compile(schema);
  const valid = validate(rawData);

  if (!valid && validate.errors) {
    for (const err of validate.errors) {
      issues.push({
        stage: 'schema',
        path: err.instancePath || '/',
        message: err.message ?? 'Schema validation failed',
      });
    }
    return issues;
  }

  const cfg = rawData as CliConfig;

  // 语义检查 1：defaultLocale 必须在 locales 中
  if (cfg.i18n) {
    if (cfg.i18n.defaultLocale && !cfg.i18n.locales.includes(cfg.i18n.defaultLocale)) {
      issues.push({
        stage: 'semantic',
        path: '/i18n/defaultLocale',
        message: `defaultLocale "${cfg.i18n.defaultLocale}" is not included in locals: [${cfg.i18n.locales.join(', ')}] 中`,
      });
    }
  }

  // 语义检查 2：递归检查菜单 label 语言键完整性与同级 path 唯一性
  function checkMenu(nodes: RawMenuNode[], jsonPtr: string) {
    const seenPaths = new Set<string>();
    nodes.forEach((node, idx) => {
      const nodePtr = `${jsonPtr}/${idx}`;
      if (seenPaths.has(node.path)) {
        issues.push({
          stage: 'semantic',
          path: `${nodePtr}/path`,
          message: `Duplicate same level menu (path: "${node.path}")`,
        });
      }
      seenPaths.add(node.path);

      if (cfg.i18n) {
        for (const locale of cfg.i18n.locales) {
          if (typeof node.label !== "object" || (!node.label[locale] || !node.label[locale].trim())) {
            issues.push({
              stage: 'semantic',
              path: `${nodePtr}/label/${locale}`,
              message: `Menu '${node. path}' is missing a valid label for language '${locale}'`,
            });
          }
        }
      }

      if (node.children?.length) {
        checkMenu(node.children, `${nodePtr}/children`);
      }
    });
  }

  checkMenu(cfg.menu, '/menu');
  return issues;
}
