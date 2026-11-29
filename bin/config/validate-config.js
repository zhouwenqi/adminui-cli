"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateConfig = validateConfig;
const ajv_1 = __importDefault(require("ajv"));
const ajv_formats_1 = __importDefault(require("ajv-formats"));
const adminui_cli_v1_schema_json_1 = __importDefault(require("../../schemas/adminui-cli.v1.schema.json"));
const ajv = new ajv_1.default({
    allErrors: true,
    strict: true
});
(0, ajv_formats_1.default)(ajv);
const validate = ajv.compile(adminui_cli_v1_schema_json_1.default);
function validateConfig(config) {
    if (!validate(config)) {
        const errors = validate.errors
            ?.map(error => {
            const field = error.instancePath || '/';
            return `${field}: ${error.message}`;
        })
            .join('\n');
        throw new Error(`Configuration validation failed:\n${errors}`);
    }
    return config;
}
