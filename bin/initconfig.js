"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.readConfigInput = readConfigInput;
exports.loadSchema = loadSchema;
exports.validateConfig = validateConfig;
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const _2020_js_1 = __importDefault(require("ajv/dist/2020.js"));
const ajv_formats_1 = __importDefault(require("ajv-formats"));
const common_1 = require("./common");
/** 1. 读取配置（支持 -f <file> 或 --stdin） */
async function readConfigInput(opts) {
    if (opts.stdin || !process.stdin.isTTY) {
        const chunks = [];
        for await (const chunk of process.stdin) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
            throw (0, common_1.toCliError)('REQUIRE_CONFIG_JSON', `'Standard input (std in) is empty, please pass in JSON configuration or use - f <config.json>'`, Error);
        }
        return raw;
    }
    else if (opts.file) {
        return promises_1.default.readFile(node_path_1.default.resolve(process.cwd(), opts.file), 'utf8');
    }
    throw (0, common_1.toCliError)('REQUIRE_CONFIG_JSON', `'Please specify the configuration file through - f<config. json>, or pass in JSON through -- stdin'`, Error);
}
/** 加载 JSON Schema 文件 */
async function loadSchema(opts) {
    const schemaPath = opts.schema ?? node_path_1.default.resolve(__dirname, '../schemas/adminui-cli.v3.schema.json');
    const content = await promises_1.default.readFile(schemaPath, 'utf8');
    return JSON.parse(content);
}
/** 2. Schema 校验 + 语义校验 */
function validateConfig(rawData, schema) {
    const issues = [];
    const ajv = new _2020_js_1.default({ allErrors: true, strict: false });
    (0, ajv_formats_1.default)(ajv);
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
    const cfg = rawData;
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
    function checkMenu(nodes, jsonPtr) {
        const seenPaths = new Set();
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
                            message: `Menu '${node.path}' is missing a valid label for language '${locale}'`,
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
