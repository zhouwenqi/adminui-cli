"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPlan = createPlan;
function createPlan(project) {
    return {
        targetDirectory: project.directory,
        template: project.template,
        files: [
            {
                source: 'templates/simple',
                destination: project.directory
            }
        ],
        dependencies: project.dependencies,
        packageManager: project.packageManager
    };
}
