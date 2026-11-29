| `brandInfo` | `object` | Project brand name, title, and site URL. |
| `toolchain` | `object` | Package manager, icon library, and settings drawer options. |
| `i18n` | `object` | Internationalization (i18n) languages ​​and the default language. |
| `layout` | `object` | Settings for layout theme, primary color, layout type, skin, etc. |
| `menu` | `array` | A recursive menu tree. |

No additional fields should be added beyond those explicitly permitted by the schema (objects use `additionalProperties: false`).

### `project`

| Field | Type | Description |
|-|-|-|
| `name` | `string` | Required. The project package name; must consist of lowercase letters, numbers, and hyphens, with a minimum length of 2 characters. |
| `directory` | `string` | Optional. The project output directory. |

### `brandInfo`

| Field | Type | Description |
|-|-|-|
| `name` | `string` | Brand identifier; defaults to `adminui.dev`. |
| `title` | `string` | Brand title; defaults to `@adminui-dev/antd-layout`. |
| `url` | `string` | Brand URL; defaults to `https://adminui.dev`. |

If `brandInfo` is provided, both `name` and `title` are required fields.

### `toolchain`

| Field | Type | Allowed Values ​​/ Default | Description |
|-|-|-|-|
| `packageManager` | `string` | `pnpm` (default), `npm`, `yarn`, `bun` | The package manager used for installing dependencies. |
| `iconLibrary` | `string` | `@ant-design/icons` (default), `lucide-react` | The icon library used in the project. |
| `settingsDrawer` | `boolean` | `false` | Whether to enable the layout settings drawer. | |

### `i18n`

|Field|Type|Description|
|-|-|-|
|`locales`|`string[]`|Required; must contain at least one language, with no duplicates.|
|`defaultLocale`|`string`|The default active language.|

Language codes currently supported by the schema:

`en-US`, `zh-CN`, `zh-HK`, `ja-JP`, `ko-KR`, `fr-FR`, `fa-IR`, `ru-RU`, `de-DE`, `vi-VN`.

`locales` is used to specify the internationalization (i18n) files to be generated. `defaultLocale` must be a language already declared in `locales`.

### `layout`

|Field|Type|Allowed Values|Description|
|-|-|-|-|
|`theme`|`string`|`light`, `dark`, `system`|Color theme mode.|
|`primaryColor`|`string`|`#RGB`, `#RRGGBB`, or `#RRGGBBAA`|Primary brand color.|
|`layoutType`|`string`|`leftMenu`, `headMenu`|Position of the main menu (left side or top).|
|`skinName`|`string`|`parkWavesLight`, `parkWavesDark`, `parkWavesNone`, `parkWavesSider`|Built-in skin for `antd-layout`.|
|`splitMenu`|`boolean`|—|Whether to split the top menu and the side menu.|
|`largeBrand`|`boolean`|—|Whether to enlarge the brand logo/identifier.|
|`asideMenuInline`|`boolean`|—|Whether side submenus should expand inline.|

### `menu`

The menu follows a recursive tree structure. Each node supports the following fields:

| Field | Type | Description |
| - | - | - |
| `path` | `string` | Required; a route segment or the root path `/`. |
| `icon` | `string` | Optional; the export name of an icon component (in PascalCase, e.g., `Gauge`, `UsersRound`). |
| `label` | `string \| object` | Required; the menu title. Can be a plain string or an object organized by language code. |
| `children` | `MenuNode[]` | Optional; sub-menu nodes, following the same structure as the parent node. |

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

When using an object for `label`, the keys should correspond to the language codes supported by the schema, and the values ​​should be the strings for those respective languages. The `path` of a menu node is used to construct the route hierarchy; the CLI derives the full path from the menu tree and sets the `name` property of the runtime menu object to the corresponding `path`. Menu internationalization data is used to generate the project's language resources, while runtime menu titles are processed by the CLI according to its own generation rules.

The `icon` field should contain the export name of an icon component—not JSX, a component instance, or a file path. For example:

```json
{
"icon": "Gauge"
}
```

Do not provide:

```json
{
"icon": "<Gauge />"
}
```

## Recommendations for AI Agent Integration

If you are enabling AI Agents to generate projects using `@adminui-dev/antd-layout`, it is recommended to use the CLI as the actual execution layer, rather than having the model manually assemble files or execute a large number of shell commands.

Recommended division of responsibilities:

* **Model / Agent**: Understands user requirements and generates the project configuration JSON.
* **JSON Schema**: Defines constraints for configuration fields, types, enum values, and the recursive menu structure.
* **AdminUI CLI**: Validates the input and performs the project creation or addition operations. * **`@adminui-dev/antd-layout`**: Provides the layout components required for the project to run.

It is recommended to use `--stdin` as the primary method, as it allows an Agent to pass generated JSON directly to the CLI. Use `--file` when you need to persist configurations, facilitate human review, or enable repeatable execution.

Agents are advised to perform a "dry run" before executing any actual operations by running:

```bash
adminui-cli --new --stdin --dry-run --json
```

Based on the structured output from the CLI, the Agent can then decide whether to proceed with the actual operation. Please note that the extent to which `--dry-run` covers file system modifications and installation side effects depends on the specific implementation in the current version of the CLI.

## Versioning and Compatibility

* Configuration files use the `configVersion` field to identify their structural version.
* Current schema version: `2`.
* The fields, constraints, and enumeration values ​​defined in the schema are governed by the officially published schema file.
* If any incompatible changes are made to the configuration structure, a new configuration version must be released, and both the schema and this documentation must be updated accordingly.

## Related Links

* [AdminUI Official Website](https://adminui.dev)
* [@adminui-dev/antd-layout](https://www.npmjs.com/package/@adminui-dev/antd-layout)
* [adminui-cli on npm](https://www.npmjs.com/package/adminui-cli)
* [Configuration Schema v2](https://adminui.dev/schemas/adminui-cli.v2.schema.json)

## License

Please refer to the actual LICENSE file published in this repository.
