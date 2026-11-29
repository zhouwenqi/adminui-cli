"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveConfig = resolveConfig;
function resolveConfig(config) {
    const dependencies = [
        '@adminui-dev/antd-layout'
    ];
    if (config.iconLibrary.id === 'lucide-react') {
        dependencies.push('lucide-react');
    }
    else if (config.iconLibrary.id === 'ant-design/icons') {
        dependencies.push('@ant-design/icons');
    }
    if (config.settings) {
        dependencies.push('@adminui-dev/layout-settings');
    }
    return {
        name: config.project.name,
        directory: config.project.directory,
        template: config.template.id,
        packageManager: config.packageManager,
        dependencies,
        locales: config.locales,
        layout: config.layoutConfig,
        iconLibrary: config.iconLibrary.id,
        menu: config.menu,
        settingsEnabled: config.settings
    };
}
