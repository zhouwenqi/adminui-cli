"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CliError = void 0;
class CliError extends Error {
    constructor(code, message, options) {
        super(message);
        this.code = code;
        this.name = 'CliError';
        this.issues = options?.issues;
        this.details = options?.details;
        this.exitCode = options?.exitCode ?? 1;
        Object.setPrototypeOf(this, new.target.prototype);
    }
}
exports.CliError = CliError;
