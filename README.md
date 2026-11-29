# AdminUI CLI

`adminui-cli` is a project initialization and configuration tool designed for [`@adminui-dev/antd-layout`](https://www.npmjs.com/package/@adminui-dev/antd-layout). It provides a structured configuration interface suitable for use by AI agents and large language models (LLMs).

The tool consolidates tasks—such as project creation, layout parameter definition, menu tree construction, internationalization (i18n), and dependency installation—into a single JSON configuration file. AI agents can generate this configuration and pass it to the CLI via a file or standard input (stdin). Developers can also perform common operations directly using command-line arguments.

* Layout component documentation: [https://adminui.dev](https://adminui.dev)
* Configuration Schema: [`adminui-cli.v2.schema.json`](https://adminui.dev/schemas/adminui-cli.v2.schema.json)
* npm package: [`adminui-cli`](https://www.npmjs.com/package/adminui-cli)

> This tool is built specifically for `@adminui-dev/antd-layout`. It is not a general-purpose React project scaffold; the generated output and available configuration options depend on the specific version of the CLI and the templates being used.

## Features

* Create front-end projects based on `@adminui-dev/antd-layout`.
* Initialize projects—including toolchains, internationalization, layouts, and recursive menu structures—using a JSON configuration.
* Add layout-related features or "skins" to existing projects.
* Accept configurations via `--file` or `--stdin`, facilitating automated execution by AI agents.
* Supports features such as preview-only execution, forced overwriting, skipping dependency installation, and JSON-formatted output.
* Uses JSON Schema Draft 2020-12 to define and validate the configuration structure. ## Installation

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
| `-t, --template <template-name>` | Create a new project using a specified template. |
| `-f, --file <file>` | Read configuration from a specified JSON file. |
| `--project <project-name>` | Specify the project name. |
| `--skin <name>` | Specify the name of the skin to be added. |

`--new` and `--add` represent two distinct operating modes. Creating a project typically requires specifying a template, while adding content to an existing project usually requires specifying a skin. Please refer to the parameter validation rules in the current version of the CLI for specific valid combinations.

## Creating a Project

### Using a Template

```bash
adminui-cli --template adminui-simple --project my-admin
```

Skipping dependency installation:

```bash
adminui-cli --template adminui-simple --project my-admin --no-install
```

### Using a JSON Configuration File

For projects that include menus, internationalization (i18n), or layout options, using a JSON configuration file is recommended. This avoids passing a large number of arguments via the command line, and also makes it easier to save, review, and reuse configurations. Create `adminui.config.json`:

```json
{ 
    "$schema": "https://adminui.dev/schemas/adminui-cli.v2.schema.json", 
    "configVersion": 2, 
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
                "zh-CN": "Dashboard" 
            },
            "children":[             
                { 
                    "path": "/system", 
                    "icon": "Settings", 
                    "label": { 
                        "en-US": "System", 
                        "zh-CN": "System Management" 
                    }, 
                    "children": [ 
                        { 
                            "path": "users", 
                            "icon": "UsersRound", 
                            "label": { 
                                "en-US": "Users", 
                                "zh-CN": "User Management" 
                            } 
                        }, 
                        { 
                            "path": "roles", 
                            "icon": "ShieldCheck", 
                            "label": { 
                                "en-US": "Roles", 
                                "zh-CN": "Role Management"
                            }
                        }
                    ]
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
    "$schema": "https://adminui.dev/schemas/adminui-cli.v2.schema.json",
    "configVersion": 2,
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

## Configuration File Details

The configuration file uses the JSON format; the current version is `configVersion: 2`. It is recommended to declare the `$schema` in the file to enable features such as auto-completion, structural validation, and support from AI tools or JSON Schema validators.

Schema URL:

```text
https://adminui.dev/schemas/adminui-cli.v2.schema.json
```

Schema Specification: JSON Schema Draft 2020-12.

### Top-Level Fields

| Field | Type | Description |
|-------|------|-------------|
| `$schema` | `string` | The JSON Schema URL; it is recommended to use the official schema URL. | |
|`configVersion`|`integer`|Configuration version; must currently be `2`.|
|`project`|`object`|Project name and target directory.|
|`bran`| `info` | `object` | Project brand name, title, and site URL. |
| `toolchain` | `object` | Package manager, icon library, and settings drawer options. |
| `i18n` | `object` | Internationalization (i18n) languages ​​and the default language. |
| `layout` | `object` | Settings such as layout theme, primary color, layout type, and skin. |
| `menu` | `array` | A recursive menu tree. |

No additional fields should be added beyond those explicitly permitted by the schema (objects use `additionalProperties: false`).

### `project`

| Field | Type | Description |
| - | - | - |
| `name` | `string` | Required; the project package name. Must consist of lowercase letters, numbers, and hyphens, with a minimum length of 2 characters. |
| `directory` | `string` | Optional; the project output directory. |

### `brandInfo`

| Field | Type | Description |
| - | - | - |
| `name` | `string` | Brand identifier; defaults to `adminui.dev`. |
| `title` | `string` | Brand title; defaults to `@adminui-dev/antd-layout`. |
| `url` | `string` | Brand URL; defaults to `https://adminui.dev`. |

If `brandInfo` is provided, both `name` and `title` are required fields.

### `toolchain`

| Field | Type | Allowed Values ​​/ Default | Description |
| - | - | - | - |
| `packageManager` | `string` | `pnpm` (default), `npm`, `yarn`, `bun` | The package manager used for installing dependencies. |
| `iconLibrary` | `string` | `@ant-design/icons` (default), `lucide-react` | The icon library used in the project. |
| `settingsDrawer` | `boolean` | `false` | Whether to enable the layout settings drawer. |

### `i18n`

| Field | Type | Description |
| - | - | - |
| `locales` | `string[]` | Required; must contain at least one language, with no duplicates. |
| `defaultLocale` | `string` | The default active language. |

Supported language codes:

`en-US`, `zh-CN`, `zh-HK`, `ja-JP`, `ko-KR`, `fr-FR`, `fa-IR`, `ru-RU`, `de-DE`, `vi-VN`.

`locales` is used to specify the internationalization (i18n) language files to be generated. `defaultLocale` must be a language already declared in `locales`.

### `layout`

| Field | Type | Allowed Values ​​| Description |
| - | - | - | - |
| `theme` | `string` | `light`, `dark`, `system` | The color theme mode. | |
|`primaryColor`|`string`|`#RGB`, `#RRGGBB`, or `#RRGGBBAA`|The primary brand color.|
|`layoutType`|`string`|`leftMenu`, `headMenu`|Determines whether the main menu is displayed on the left or at the top.|
|`skinName`|`string`|`parkWavesLight`, `parkWavesDark`, `parkWavesNone`, `parkWavesSider`|Built-in skins for `antd-layout`.|
|`splitMenu`|`boolean`|—|Whether to split the top menu and the side menu.|
|`largeBrand`|`boolean`|—|Whether to enlarge the brand logo.|
|`asideMenuInline`|`boolean`|—|Whether side submenus should expand in an inline fashion.|

Detailed explanation of layout parameters:
- `layoutType` set to `leftMenu`: The main menu is positioned on the left.
- `layoutType` set to `headMenu`: The main menu is positioned at the top.
- `splitMenu` set to `true`: The menu is split between the top and the left side, with top-level menu items displayed in the location specified by `layoutType`.
- `skinName` set to `parkWavesLight`: A light theme featuring a purple color palette and a background with ribbon-like waves.
- `skinName` set to `parkWavesDark`: A dark theme featuring a purple color palette and a background with ribbon-like waves.
- `skinName` set to `parkWavesNone`: A dark theme with a black color palette, styled after the sidebar layout found in shadcn/ui.
- `skinName` set to `parkWavesSider`: A dark theme featuring a purple color palette and a background with ribbon-like waves, styled after the sidebar layout found in shadcn/ui.
- `skinName` set to `blueSkyDark`: A dark theme featuring a blue color palette and a background with sky and clouds.
- `skinName` set to `blueSkyLight`: A light theme featuring a blue color palette and a background with sky and clouds.

### `menu`

At the first level of the `menu` configuration data, there can be only one node:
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

Cannot be:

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

The menu follows a recursive tree structure. Each node supports the following fields:

|Field|Type|Description|
|-|-|-|
|`path`|`string`|Required; a route segment or the root path `/`.|
|`icon`|`string`|Optional; the export name of an icon component (in PascalCase, e.g., `Gauge`, `UsersRound`).|
|`label`|`string \| object`|Required; the menu title. Can be a plain string or an object organized by language code.|
|`children`|`MenuNode[]`|Optional; submenu nodes, which follow the same structure as the parent node.|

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

When using an object for `label`, the keys should correspond to the language codes supported by the schema, and the values ​​should be the strings for the respective languages. The `path` property of a menu node is used to construct the routing hierarchy. The CLI derives the full path based on the menu tree and assigns the `path` value to the `name` property of the runtime menu object. Internationalization (i18n) data for menus is used to generate the project's language resources, while runtime menu titles are processed by the CLI according to its internal generation rules.

The `icon` field should specify the exported name of an icon component—not JSX, a component instance, or a file path. For example:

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

## Recommendations for AI Agent Integration

If you are enabling an AI Agent to generate projects using `@adminui-dev/antd-layout`, it is recommended to use the CLI as the actual execution layer, rather than having the model manually assemble files or execute a series of shell commands.

Suggested division of responsibilities:

* **Model / Agent**: Understands user requirements and generates the project configuration in JSON format.
* **JSON Schema**: Defines constraints for configuration fields, types, enumerated values, and the recursive menu structure.
* **AdminUI CLI**: Validates input and performs project creation or addition tasks.
* **`@adminui-dev/antd-layout`**: Provides the layout components required for the project to run.

It is recommended to prioritize the `--stdin` flag, as it allows the Agent to pass the generated JSON directly to the CLI. Use the `--file` flag when you need to persist the configuration, allow for human review, or facilitate repeated executions.

Before proceeding with actual execution, it is advised that the Agent first run:

```bash
adminui-cli --new --stdin --dry-run --json
```

The Agent should then evaluate the structured output from the CLI to determine whether to proceed with the actual operation. Please note that the extent to which `--dry-run` covers file system modifications and installation side effects depends on the specific implementation in the current version of the CLI.

## Versioning and Compatibility

* The configuration file uses `configVersion` to identify its structural version.
* Current Schema version: `2`.
* The official published schema file serves as the definitive reference for fields, constraints, and enumerated values.
* If incompatible changes are made to the configuration structure, a new configuration version must be released, and both the Schema and this documentation must be updated accordingly. ## Related Links

* [AdminUI Official Website](https://adminui.dev)
* [@adminui-dev/antd-layout](https://www.npmjs.com/package/@adminui-dev/antd-layout)
* [adminui-cli (npm)](https://www.npmjs.com/package/adminui-cli)
* [Configuration Schema v2](https://adminui.dev/schemas/adminui-cli.v2.schema.json)

## License

Please refer to the actual LICENSE file published in this repository.