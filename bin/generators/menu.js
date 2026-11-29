"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateMenu = generateMenu;
function generateMenu(menu) {
    return `export const menuData = ${JSON.stringify(menu, null, 2)} as const;\n`;
}
