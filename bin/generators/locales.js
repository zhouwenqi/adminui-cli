"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLocales = generateLocales;
function generateLocales(locales) {
    return locales
        .map(locale => `import ${locale.replace('-', '')} from './${locale}';`)
        .join('\n');
}
