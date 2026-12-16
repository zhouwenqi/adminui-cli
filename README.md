# AdminUI CLI

`adminui-cli` is a project initialization and configuration tool designed for [`@adminui-dev/antd-layout`](https://www.npmjs.com/package/@adminui-dev/antd-layout). It provides a structured configuration interface optimized for use by AI agents and large language models (LLMs).

It consolidates tasks—such as project creation, layout parameters, menu structures, internationalization, and dependency installation—into a single JSON configuration file. AI can generate this configuration, which is then passed to the CLI via a file or standard input for execution. The tool also supports rapid project creation using templates and allows for the addition of system themes to existing projects. Furthermore, developers can perform common operations directly via command-line arguments.

* Layout component documentation: [https://adminui.dev](https://adminui.dev)
* Configuration Schema: [`adminui-cli.v3.schema.json`](https://adminui.dev/schemas/adminui-cli.v3.schema.json)
* npm package: [`adminui-cli`](https://www.npmjs.com/package/adminui-cli)

> This tool is built specifically for `@adminui-dev/antd-layout`. It is not a general-purpose React project scaffold; the generated output and available configuration options depend on the specific version of the CLI and the templates being used.

## Features

* Create front-end projects based on `@adminui-dev/antd-layout`.
* Initialize projects—including toolchains, internationalization, layouts, and recursive menu structures—using a JSON configuration.
* Add layout-related features or "skins" to existing projects.
* Accept configurations via `--file` or `--stdin`, facilitating automated execution by AI agents.
* Supports features such as preview mode, forced overwriting, skipping dependency installation, and JSON-formatted output.
* Uses JSON Schema (Draft 2020-12) to define and validate the configuration structure. ## Installation
* You can add system theme skins to projects that have already been created.

```bash
npm install -g adminui-cli
```

Alternatively, you can use `npx` without a global installation:

```bash
npx adminui-cli --help
```

## Command Overview

```bash
adminui-cli [options]
```

| Option | Description |
| :--- | :--- |
| `--dry-run` | Preview and validate configuration parameters without performing any actual operations. |
| `--no-install` | Skip the installation of dependencies. |
| `--force` | Force overwrite existing files at the target location (where overwriting is permitted). |
| `--json` | Output execution results in JSON format—suitable for parsing by scripts or agents. |
| `--schema` | Enable validation based on a configuration schema. |
| `-s, --stdin` | Read JSON configuration from standard input (stdin). |
| `-n, --new` | Create a new project using configuration parameters. |
| `-a, --add` | Add features (e.g., a skin/theme) to an existing project. |
| `-t, --template <template-name>` | Create a new project based on a specified template. |
| `-f, --file <file>` | Read configuration from a specified JSON file. |
| `--project <project-name>` | Specify the project name. |
| `--skin <name>` | Specify the name of the skin to be added. |
|`-l, --list`|Obtain a list of names for the content to be added—for example, a list of skin names.|

Both `--new` and `--template` are used to initialize a new project. The `--new` option allows for more granular project creation via a configuration file (which must be provided using `--file <file>`), whereas `--template` creates a project based on a specific template (requiring both a `<template-name>` and a `--project <project-name>`). The `--add` option, by contrast, is used to incorporate additional content into an existing project; it requires specifying the name of the skin to be added. The specific combination of parameters is subject to the validation rules of the current version of the CLI.

## Creating a Project

### Creating from a Template

```bash
adminui-cli --template adminui-simple --project my-admin
```

To skip dependency installation:

```bash
adminui-cli --template adminui-simple --project my-admin --no-install
```

### Using a JSON Configuration File

For projects that include menus, internationalization (i18n), and layout options, using a JSON configuration file is recommended. This avoids passing a large number of parameters via the command line and makes it easier to save, review, and reuse configurations. Create `adminui.config.json`:

```json
{ 
    "$schema": "https://adminui.dev/schemas/adminui-cli.v3.schema.json", 
    "configVersion": 3, 
    "project": { 
        "name": "my-admin", 
        "directory": "./my-admin" 
    }, 
    "brandInfo": { 
        "name": "adminui.dev", 
        "title": "@adminui-dev/antd-layout", 
        "url": "https://adminui.dev" 
    }, 
        "toolchain": { 
        "packageManager": "pnpm", 
        "iconLibrary": "lucide-react", 
        "settingsDrawer": false 
    }, 
    "i18n": { 
        "locales": [ 
            "en-US", 
            "zh-CN" 
        ], 
        "defaultLocale": "zh-CN" 
    }, 
    "layout": { 
        "theme": "light", 
        "primaryColor": "#1677ff", 
        "layoutType": "leftMenu", 
        "skinName": "parkWavesLight", 
        "splitMenu": false, 
        "largeBrand": false, 
        "asideMenuInline": true 
    }, 
    "menu": [ 
        { 
            "path": "/", 
            "icon": "Gauge", 
            "label": { 
                "en-US": "Dashboard", 
                "zh-CN": "仪表盘" 
            } 
        }, 
        { 
            "path": "/system", 
            "icon": "Settings", 
            "label": { 
                "en-US": "System", 
                "zh-CN": "系统管理" 
            }, 
            "children": [ 
                { 
                "path": "users", 
                "icon": "UsersRound", 
                    "label": { 
                    "en-US": "Users", 
                    "zh-CN": "用户管理" 
                    } 
                }, 
                { 
                "path": "roles", 
                "icon": "ShieldCheck", 
                    "label": { 
                    "en-US": "Roles", 
                    "zh-CN": "角色管理"
                    }
                }
            ]
        }
    ]
}
```

Execute configuration:

```bash
adminui-cli --new --file ./adminui.config.json
```

Preview the execution plan:

```bash
adminui-cli --new --file ./adminui.config.json --dry-run
```

Output results in JSON format:

```bash
adminui-cli --new --file ./adminui.config.json --json
```

## Reading Configuration from Standard Input

The `--stdin` flag serves as an entry point for configuration, designed for automated processes and AI agents. Instead of creating a temporary JSON file on disk, the caller can pass the JSON content directly to the CLI via standard input.

```bash
cat adminui.config.json | adminui-cli --new --stdin
```

Alternatively, JSON can be generated by another program and passed via a pipe:

```bash
generate-admin-config | adminui-cli --new --stdin
```

In an AI agent workflow, the following steps are recommended:

1. Generate a JSON configuration that adheres to the schema based on user requirements.
2. Validate required fields, enumerated values, menu structure, and paths before execution.
3. Pass the JSON to the CLI using either `--stdin` or `--file`.
4. Use `--dry-run` if changes need to be verified before they are applied.
5. Use `--json` to obtain structured execution results, which the agent can then use to determine subsequent steps. For example:

```bash
cat <<'JSON' | adminui-cli --new --stdin --dry-run --json
{
    "$schema": "https://adminui.dev/schemas/adminui-cli.v3.schema.json",
    "configVersion": 3,
    "project": {
        "name": "my-admin",
        "directory": "./my-admin"
    },
    "i18n": {
        "locales": ["en-US", "zh-CN"],
        "defaultLocale": "zh-CN"
    },
    "menu": [
        {
        "path": "/",
        "label": {
            "en-US": "Dashboard",
            "zh-CN": "仪表盘"
            }
        }
    ]
}
JSON
```

> `--file` and `--stdin` are two methods for providing configuration input. Use one or the other; do not pass the JSON configuration as a standard positional argument.

## Adding a Skin to an Existing Project

Use `--add` to perform an addition operation on an existing project. Specify the skin name using the `--skin` flag:

```bash
adminui-cli --add --skin parkWavesLight
```

If your current CLI version requires commands to be executed from within the project directory, navigate to the target project directory first:

```bash
cd my-admin
adminui-cli --add --skin parkWavesLight
```

`--list` Get a list of skin names
```bash
adminui-cli --add --list --json
```

## Configuration File Details

The configuration file uses the JSON format; the current version is `configVersion: 3`. It is recommended to declare the `$schema` within the file to enable features such as auto-completion, structural validation, and support from AI tools and JSON Schema validators.

Schema URL:

```text
https://adminui.dev/schemas/adminui-cli.v3.schema.json
```

Schema Specification: JSON Schema Draft 2020-12.

### Top-Level Fields

| Field | Type | Description |
|-------|------|-------------|
| `$schema` | `string` | The JSON Schema address; it is recommended to use the official Schema URL. |
| `configVersion` | `integer` | The configuration version; currently, this must be `3`. |
| `project` | `object` | Project name and target directory. |
| `brandInfo` | `object` | Project brand name, title, and website URL. |
| `toolchain` | `object` | Package manager, icon library, and settings drawer options. |
| `i18n` | `object` | Internationalization (i18n) languages ​​and the default language. |
| `layout` | `object` | Settings for layout theme, primary color, layout type, skin, etc. |
| `menu` | `array` | A recursive menu tree. |

Do not add any fields other than those explicitly permitted by the Schema (objects use `additionalProperties: false`).

### `project`

| Field | Type | Description |
| - | - | - |
| `name` | `string` | Required. The project package name; must consist of lowercase letters, numbers, and hyphens, with a minimum length of 2 characters. |
| `directory` | `string` | Optional. The project output directory. |

### `brandInfo`

| Field | Type | Description |
| - | - | - |
| `name` | `string` | Brand identifier; defaults to `adminui.dev`. |
| `title` | `string` | Brand title; defaults to `@adminui-dev/antd-layout`. |
| `logo` | `string` | URL for the brand logo; defaults to the icon provided with the template. |
| `url` | `string` | Brand website URL; defaults to `https://adminui.dev`. |

If `brandInfo` is provided, both `name` and `title` are mandatory. The `logo` must be a publicly accessible URL; alternatively, you may leave it blank and add it after the project has been created. ### `toolchain`

| Field | Type | Allowed Values ​​/ Default | Description |
| - | - | - | - |
| `packageManager` | `string` | `pnpm` (default), `npm`, `yarn`, `bun` | The package manager used for installing dependencies. |
| `iconLibrary` | `string` | `@ant-design/icons` (default), `lucide-react`, `@tabler/icons-react`, `iconoir-react` | The icon library used in the project. |
| `settingsDrawer` | `boolean` | `false` | Whether to enable the layout settings drawer. |

### `i18n`

| Field | Type | Description |
| - | - | - |
| `locales` | `string[]` | Required; must include at least one language, with no duplicates. |
| `defaultLocale` | `string` | The default active language. |

Language codes currently supported by the schema:

`en-US`, `zh-CN`, `zh-HK`, `ja-JP`, `ko-KR`, `fr-FR`, `fa-IR`, `ru-RU`, `de-DE`, `vi-VN`.

`locales` is used to specify the internationalization (i18n) language files to be generated. `defaultLocale` must be a language already declared in `locales`.

### `layout`

| Field | Type | Allowed Values ​​| Description |
| - | - | - | - |
| `theme` | `string` | `light`, `dark`, `system` | The color theme mode. |
| `primaryColor` | `string` | `#RGB`, `#RRGGBB`, or `#RRGGBBAA` | The primary brand color. |
| `layoutType` | `string` | `leftMenu`, `headMenu` | Whether the main menu is displayed on the left or at the top. | |
|`skinName`|`string`|`parkWavesLight`, `parkWavesDark`, `parkWavesNone`, `parkWavesSider`, `blueSkyDark`, `blueSkyLight`|Built-in skins for `antd-layout`.|
|`splitMenu`|`boolean`|—|Whether to split the top menu and the side menu.|
|`largeBrand`|`boolean`|—|Whether to enlarge the brand logo.|
|`asideMenuInline`|`boolean`|—|Whether side submenus should expand inline.| |

Detailed explanation of layout parameters:
- `layoutType` set to `leftMenu`: the main menu is positioned on the left.
- `layoutType` set to `headMenu`: the main menu is positioned at the top.
- `splitMenu` set to `true`: the menu is split between the top and the left side, with the top-level menu items displayed in the position specified by `layoutType`.

Available Skins
- `parkWavesLight` - Light theme, featuring a purple color palette and a background of flowing, ribbon-like waves;
- `parkWavesDark` - Dark theme, featuring a purple color palette and a background of flowing, ribbon-like waves;
- `parkWavesNone` - Dark theme, featuring a black color palette and a sidebar layout;
- `parkWavesSider` - Dark theme, featuring a purple color palette, a background of flowing, ribbon-like waves, and a sidebar layout;
- `blueSkyDark` - Dark theme, featuring a blue color palette and a background of clouds in the sky;
- `blueSkyLight` - Light theme, featuring a blue color palette and a background of clouds in the sky;
- `redWavesLight` - Light theme, featuring a red color palette and a background of snowflake-patterned light waves;
- `greenWoodsLight` - Light theme, featuring a deep green color palette, with moonlight and a stag;
- `pinkBlossomLight`  - Light theme, minimalist style with pink blossoms;
- `pinkRomance`  - Light theme, featuring a pink, romantic, glass-like aesthetic;
- `vintageBrown` - Light theme, featuring a vintage, brown-toned, glass-like aesthetic;
- `springVitality`  - Light theme, inspired by the vibrancy of spring;
- `coolSummer`  - Light theme, Refreshing sky-blue lagoon ripples, sailboat, sea coral & ice-crystal theme;
- `autumnMaple`  - Light theme, Crisp autumn maple leaves, golden ginkgo, wheat & acorns theme;
- `winterFrost`  - Light theme, Crisp arctic snowflakes, alpine snow-capped peaks & frosted pine theme;
- `crimsonOrbit`  - Dark theme, Deep-space obsidian void, colossal rising crimson Mars horizon, falling meteor streaks & rocky ridge explorer dark theme;
- `midnightOwl`  - Dark theme, Starry midnight sky, glowing harvest-amber moon, horned owl & bare winter branches dark theme;
- `smokyPurple` - Light theme, Misty smoky-purple mountain valley, pine forest silhouettes & glowing moon orb theme;

### `menu`

The configuration data for the `menu` must contain only one node at the top level (depth 1):
```json
[
    {
        "path": "/",
        "label": {
            "en-US": "Dashboard",
            "zh-CN": "仪表盘"
        },
        "children": [
            {
            "path":"welcome",
            "label": {
                "en-US": "Welcome",
                "zh-CN": "欢迎页"
                }
            }
        ]
    }
]
```

It cannot be structured like this:

```json
[
    {
        "path": "/",
        "label": {
            "en-US": "Dashboard", 
            "zh-CN": "仪表盘"
        }
    },
    {
        "path":"/welcome",
        "label": {
            "en-US": "Welcome",
            "zh-CN": "欢迎页"
        }
    }
]
```

The menu is structured as a recursive tree. Each node supports the following fields:

| Field | Type | Description |
| - | - | - |
| `path` | `string` | Required. A route segment or the root path `/`. |
| `icon` | `string` | Optional. The export name of an icon component (in PascalCase, e.g., `CameraOutlined`, `BulbOutlined`). |
| `selectedIcon` | `string` | Optional. The export name of an icon component for the selected menu item (in PascalCase, e.g., `CameraFilled`, `BulbFilled`). |
| `label` | `string \| object` | Required. The menu title; can be a plain string or an object organized by language code. |
| `children` | `MenuNode[]` | Optional. Child menu nodes, following the same structure as the parent node. |

Example of an internationalized menu title:

```json
{
    "path": "/users",
    "icon": "UsersRound",
    "label": {
        "en-US": "Users",
        "zh-CN": "用户管理"
    }
}
```

When using an object for the `label`, the keys should correspond to the language codes supported by the schema, and the values ​​should be the strings for the respective languages. The `path` of a menu node is used to construct the route hierarchy; the CLI derives the full path based on the menu tree and sets the `name` property of the runtime menu object to the corresponding `path`. Internationalization data for the menu is used to generate the project's language resources, while runtime menu titles are processed by the CLI according to its specific generation rules.

The `icon` field should contain the export name of an icon component—not JSX, a component instance, or a file path. For example:

```json
{
    "icon": "Gauge"
}
```

Do not use:

```json
{
    "icon": "<Gauge />"
}
```

The same rules apply to `selectedIcon`, which is used to replace the `icon` when a menu item is selected. For example:
```json
{
    "icon": "CameraOutlined",
    "selectedIcon": "CameraFilled"
}
```

## Integration Recommendations for AI Agents

If you are enabling AI Agents to generate projects using `@adminui-dev/antd-layout`, it is recommended to use the CLI as the actual execution layer, rather than having the model manually assemble files or execute a series of shell commands.

Recommended division of responsibilities:

* **Model / Agent**: Understands user requirements and generates the project configuration in JSON format.
* **JSON Schema**: Defines constraints for configuration fields, types, enumerated values, and the recursive menu structure.
* **adminui-cli**: Validates input and performs project creation or addition operations.
* **`@adminui-dev/antd-layout`**: Provides the layout components required for the project to run.

Using the `--stdin` flag is recommended, as it allows an Agent to pass the generated JSON directly to the CLI. Use the `--file` flag when you need to persist the configuration, allow for human review, or facilitate repeated executions.

It is advised that the Agent performs a "dry run" before executing any actual operations:

```bash
adminui-cli --new --stdin --dry-run --json
```

The Agent should then evaluate the structured output from the CLI to determine whether to proceed with the actual operation. Please note that the extent to which `--dry-run` covers file system modifications and installation side effects depends on the specific implementation in the current version of the CLI.

## Versioning and Compatibility

* Configuration files use a `configVersion` field to identify their structural version.
* Current Schema version: `3`.
* The official release files serve as the definitive source for Schema fields, constraints, and enumerated values.
* If any incompatible changes are made to the configuration structure, a new configuration version must be released, and both the Schema and this documentation must be updated accordingly. ## Related Links

* [AdminUI Official Website](https://adminui.dev)
* [@adminui-dev/antd-layout](https://www.npmjs.com/package/@adminui-dev/antd-layout)
* [@adminui-dev/antd-router](https://github.com/zhouwenqi/adminui-antd-router)
* [adminui-cli (npm)](https://www.npmjs.com/package/adminui-cli)
* [Configuration Schema v3](https://adminui.dev/schemas/adminui-cli.v3.schema.json)

## License

Please refer to the actual LICENSE file published in this repository.
