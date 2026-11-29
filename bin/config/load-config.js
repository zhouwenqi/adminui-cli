"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConfig = loadConfig;
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
async function loadConfig(configPath) {
    const absolutePath = node_path_1.default.resolve(configPath);
    let content;
    try {
        content = await promises_1.default.readFile(absolutePath, 'utf-8');
    }
    catch {
        throw new Error(`Configuration file not found: ${absolutePath}`);
    }
    try {
        return JSON.parse(content);
    }
    catch (error) {
        throw new Error(`Invalid JSON: ${error.message}`);
    }
}
