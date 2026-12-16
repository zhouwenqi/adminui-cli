# AdminUI CLI

`adminui-cli` 是面向 [`@adminui-dev/antd-layout`](https://www.npmjs.com/package/@adminui-dev/antd-layout) 的项目初始化与配置工具，同时提供适合 AI Agent / 大语言模型调用的结构化配置入口。

它把项目创建、布局参数、菜单树、国际化和依赖安装等操作收敛到一份 JSON 配置中。AI 可以先生成配置，再通过文件或标准输入交给 CLI 执行，也支持指定模版快速创建项目，同时可以在已创建好的项目中添加系统主题皮肤；开发者也可以直接使用命令行参数完成常见操作。

* 布局组件文档：[https://adminui.dev](https://adminui.dev)
* 配置 Schema：[`adminui-cli.v3.schema.json`](https://adminui.dev/schemas/adminui-cli.v3.schema.json)
* npm 包：[`adminui-cli`](https://www.npmjs.com/package/adminui-cli)

> 本工具围绕 `@adminui-dev/antd-layout` 工作。它不是通用 React 项目脚手架，生成结果及可用配置以当前 CLI 版本和对应模板为准。

## 功能

* 创建基于 `@adminui-dev/antd-layout` 的前端项目。
* 使用 JSON 配置创建初始化项目、工具链、国际化、布局和递归菜单。
* 向已有项目添加布局相关能力或 Skin。
* 通过 `--file` 或 `--stdin` 接收配置，适合 AI Agent 自动化调用。
* 支持预览执行、强制覆盖、跳过依赖安装和 JSON 格式输出。
* 使用 JSON Schema Draft 2020-12 描述并校验配置结构。
* 可向已创建好的项目添加系统主题皮肤。

## 安装

```bash
npm install -g adminui-cli
```

也可以不全局安装，使用 `npx`：

```bash
npx adminui-cli --help
```

## 命令概览

```bash
adminui-cli [options]
```

|参数|说明|
|-|-|
|`--dry-run`|仅预览校验配置文件参数，不实际执行操作。|
|`--no-install`|跳过依赖安装。|
|`--force`|强制覆盖目标位置中允许覆盖的文件。|
|`--json`|使用 JSON 格式输出执行结果，适合脚本和 Agent 解析。|
|`--schema`|启用配置 Schema 相关校验。|
|`-s, --stdin`|从标准输入读取 JSON 配置。|
|`-n, --new`|创建新项目，通过配置文件参数。|
|`-a, --add`|向已有项目添加功能（例如：添加皮肤主题）。|
|`-t, --template <template-name>`|创建新项目，通过指定新项目模板。|
|`-f, --file <file>`|从指定 JSON 文件读取配置。|
|`--project <project-name>`|指定项目名称。|
|`--skin <name>`|指定要添加的 Skin名称。|
|`-l, --list`|获取要添加内容的名称列表，例如：皮肤名称列表|

`--new` 与 `--template` 都是创建初始化项目，前者需要通过配置文件更细致的创建项目，需要提供 `--file <file>`配置文件， `--template` 则是通过指定模版创建，需要指定 `<template-name>` 与 `--project <project-name>`, 而 `--add` 与前者都不同，它是向已有项目添加内容时，需要指定皮肤名称 `<name>`。具体参数组合以 CLI 当前版本的参数校验为准

## 创建项目

### 使用模版创建

```bash
adminui-cli --template adminui-simple --project my-admin
```

跳过依赖安装：

```bash
adminui-cli --template adminui-simple --project my-admin --no-install
```

### 使用 JSON 配置文件

对于包含菜单、国际化和布局选项的项目，推荐使用 JSON 配置文件。这样可以避免在命令行中传递大量参数，也方便保存、审查和重复使用配置。

创建 `adminui.config.json`：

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

执行配置：

```bash
adminui-cli --new --file ./adminui.config.json
```

预览配置执行计划：

```bash
adminui-cli --new --file ./adminui.config.json --dry-run
```

以 JSON 格式输出结果：

```bash
adminui-cli --new --file ./adminui.config.json --json
```

## 从标准输入读取配置

`--stdin` 是为自动化流程和 AI Agent 提供的配置入口。调用方不必先在磁盘上创建临时 JSON 文件，可以直接把 JSON 内容通过标准输入传给 CLI。

```bash
cat adminui.config.json | adminui-cli --new --stdin
```

也可以由其他程序生成 JSON 后通过管道传入：

```bash
generate-admin-config | adminui-cli --new --stdin
```

在 AI Agent 工作流中，建议采用以下步骤：

1. 根据用户需求生成符合 Schema 的 JSON 配置。
2. 在执行前检查必填字段、枚举值、菜单结构和路径。
3. 将 JSON 通过 `--stdin` 或 `--file` 传给 CLI。
4. 需要先确认变更时，使用 `--dry-run`。
5. 使用 `--json` 获取结构化执行结果，供 Agent 判断后续步骤。

例如：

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

> `--file` 和 `--stdin` 是两种配置输入方式。使用其中一种即可；不要把 JSON 配置作为普通的位置参数传递。

## 向已有项目添加 Skin

`--add` 用于对已有项目执行添加操作。通过 `--skin` 指定 Skin 名称：

```bash
adminui-cli --add --skin parkWavesLight
```

如果当前 CLI 版本要求从项目目录执行，请先切换到目标项目目录：

```bash
cd my-admin
adminui-cli --add --skin parkWavesLight
```

`--list` 获取皮肤名称列表
```bash
adminui-cli --add --list --json
```

## 配置文件说明

配置文件采用 JSON 格式，当前版本为 `configVersion: 3`。建议在文件中声明 `$schema`，以便编辑器、AI 工具和 JSON Schema 校验器提供自动补全与结构检查。

Schema 地址：

```text
https://adminui.dev/schemas/adminui-cli.v3.schema.json
```

Schema 规范：JSON Schema Draft 2020-12。

### 顶层字段

|字段|类型|说明|
|-|-|-|
|`$schema`|`string`|JSON Schema 地址，建议填写官方 Schema URL。|
|`configVersion`|`integer`|配置版本，当前必须为 `3`。|
|`project`|`object`|项目名称和目标目录。|
|`brandInfo`|`object`|项目品牌名称、标题和站点地址。|
|`toolchain`|`object`|包管理器、图标库和设置抽屉选项。|
|`i18n`|`object`|国际化语言和默认语言。|
|`layout`|`object`|布局主题、主色、布局类型和 Skin 等设置。|
|`menu`|`array`|递归菜单树。|

除 Schema 明确允许的字段外，不应添加额外字段（对象使用 `additionalProperties: false`）。

### `project`

|字段|类型|说明|
|-|-|-|
|`name`|`string`|必填，项目包名，使用小写字母、数字和连字符，至少 2 个字符。|
|`directory`|`string`|可选，项目输出目录。|

### `brandInfo`

|字段|类型|说明|
|-|-|-|
|`name`|`string`|品牌标识，默认值为 `adminui.dev`。|
|`title`|`string`|品牌标题，默认值为 `@adminui-dev/antd-layout`。|
|`logo`|`string`|品牌Logo地址(URL)，默认值为模版自带的图标。|
|`url`|`string`|品牌网址，默认值为 `https://adminui.dev`。|

如果提供 `brandInfo`，其中 `name` 和 `title` 为必填字段，`logo`必须是公网可访问的 `URL` 地址，或者不填写等项目创建完之后再进行补充。

### `toolchain`

|字段|类型|可选值 / 默认值|说明|
|-|-|-|-|
|`packageManager`|`string`|`pnpm`（默认）、`npm`、`yarn`、`bun`|依赖安装使用的包管理器。|
|`iconLibrary`|`string`|`@ant-design/icons`（默认）、`lucide-react`、`@tabler/icons-react`、`iconoir-react`|项目使用的图标库。|
|`settingsDrawer`|`boolean`|`false`|是否启用布局设置抽屉。|

### `i18n`

|字段|类型|说明|
|-|-|-|
|`locales`|`string\[]`|必填，至少包含一种语言，且不能重复。|
|`defaultLocale`|`string`|默认激活语言。|

Schema 当前允许的语言代码：

`en-US`、`zh-CN`、`zh-HK`、`ja-JP`、`ko-KR`、`fr-FR`、`fa-IR`、`ru-RU`、`de-DE`、`vi-VN`。

`locales` 用于指定生成的国际化语言文件。`defaultLocale` 应选择 `locales` 中已经声明的语言。

### `layout`

|字段|类型|可选值|说明|
|-|-|-|-|
|`theme`|`string`|`light`、`dark`、`system`|颜色主题模式。|
|`primaryColor`|`string`|`#RGB`、`#RRGGBB` 或 `#RRGGBBAA`|品牌主色。|
|`layoutType`|`string`|`leftMenu`、`headMenu`|主菜单显示在左侧或顶部。|
|`skinName`|`string`|`parkWavesLight`、`parkWavesDark`、`parkWavesNone`、`parkWavesSider`、`blueSkyDark`、`blueSkyLight`|`antd-layout` 内置 Skin。|
|`splitMenu`|`boolean`|—|是否拆分顶部菜单和侧边菜单。|
|`largeBrand`|`boolean`|—|是否放大品牌标识。|
|`asideMenuInline`|`boolean`|—|侧边子菜单是否以内联方式展开。|

布局参数细致说明：
- 布局类型 `layoutType` 为 `leftMenu` - 主菜单在左侧；
- 布局类型 `layoutType` 为 `headMenu` - 主菜单在顶部；
- 分隔菜单 `splitMenu` 为 `true` - 菜单会进行分隔显示在顶部和左侧都，1级菜单显示在 `layoutType` 指定的位置;

系统皮肤列表：
- `parkWavesLight` - 明亮主题，整体色彩是紫色、彩带波纹背景；
- `parkWavesDark` - 暗色主题，整体色彩是紫色、彩带波纹背景；
- `parkWavesNone` - 暗色主题，整体色彩是黑色，sidebar布局；
- `parkWavesSider` - 暗色主题，整体色彩是紫色、彩带波纹背景，sidebar布局；
- `blueSkyDark`  - 暗色主题，整体色彩是蓝色、天空云层背景；
- `blueSkyLight`  - 明亮主题，整体色彩是蓝色、天空云层背景；
- `redWavesLight`  - 明亮主题，整体色彩是红色、雪花光波背景；
- `greenWoodsLight` - 明亮主题，整体色彩是深绿色、有月光和雄鹿；
- `pinkBlossomLight`  - 明亮主题，粉色花朵简约风格；
- `pinkRomance`  - 明亮主题，粉色浪费玻璃质量效果；
- `coolSummer` — 浅色主题，呈现清爽的蔚蓝泻湖涟漪、帆船、海洋珊瑚与冰晶元素；
- `autumnMaple` — 浅色主题，呈现秋日枫叶、金黄银杏、麦穗与橡果元素；
- `winterFrost` — 浅色主题，呈现北极雪花、高山雪峰与挂满冰霜的松树元素；
- `crimsonOrbit` —— 深色主题：以深邃的太空虚空为背景，呈现出巨大的红色火星地平线，点缀着流星划过的轨迹与岩石山脊；
- `midnightOwl` —— 深色主题：以星光熠熠的午夜天空为背景，映衬着散发光芒的琥珀色满月，画面中还有一只角鸮栖息在冬日枯枝之上；
- `smokyPurple` —— 明亮主题，描绘了烟雾缭绕的紫调山谷、松林剪影以及一轮明月；

### `menu`

`menu` 项的配置数据深度第1级只能有一个节点:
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

不能是：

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

菜单是递归树结构。每个节点支持以下字段：

|字段|类型|说明|
|-|-|-|
|`path`|`string`|必填，路由片段或根路径 `/`。|
|`icon`|`string`|可选，图标组件导出名称，使用 PascalCase，例如 `CameraOutlined`、`BulbOutlined`。|
|`selectedIcon`|`string`|可选，选中菜单项图标组件导出名称，使用 PascalCase，例如 `CameraFilled`、`BulbFilled`。|
|`label`|`string \| object`|必填，菜单标题；可以是普通字符串，也可以是按语言代码组织的对象。|
|`children`|`MenuNode\[]`|可选，子菜单节点，结构与父节点相同。|

国际化菜单标题示例：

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

如果使用对象形式的 `label`，键应使用 Schema 支持的语言代码，值为对应语言的字符串。菜单节点的 `path` 用于构建路由层级；CLI 会根据菜单树派生完整路径，并将运行时菜单对象的 `name` 设置为对应的 `path`。菜单国际化信息用于生成项目的语言资源，运行时菜单标题则由 CLI 按其生成规则处理。

`icon` 填写的是图标组件的导出名称，而不是 JSX、组件实例或文件路径。例如：

```json
{
  "icon": "Gauge"
}
```

不要填写：

```json
{
  "icon": "<Gauge />"
}
```

`selectedIcon` 与 `icon` 一样的规则，用于菜单项选中替换 `icon` 显示。例如：
```json
{
  "icon": "CameraOutlined",
  "selectedIcon": "CameraFilled"
}
```

## AI Agent 集成建议

如果你正在为 AI Agent 提供 `@adminui-dev/antd-layout` 项目生成能力，推荐将 CLI 作为实际执行层，而不是让模型直接拼接文件或自行执行大量 shell 命令。

推荐职责划分：

* **模型 / Agent**：理解用户需求，生成项目配置 JSON。
* **JSON Schema**：约束配置字段、类型、枚举值和递归菜单结构。
* **adminui-cli**：校验输入并执行项目创建或添加操作。
* **`@adminui-dev/antd-layout`**：提供项目运行所需的布局组件能力。

推荐优先使用 `--stdin`，因为它适合 Agent 将生成的 JSON 直接传递给 CLI；需要保留配置、人工审查或重复执行时，使用 `--file`。

建议 Agent 在真正执行前先调用：

```bash
adminui-cli --new --stdin --dry-run --json
```

然后根据 CLI 的结构化结果决定是否执行正式操作。请注意，`--dry-run` 是否覆盖所有文件系统和安装副作用，应以 CLI 当前版本的实现为准。

## 版本与兼容性

* 配置文件通过 `configVersion` 标识结构版本。
* 当前 Schema 版本：`3`。
* Schema 的字段、约束和枚举值以官方发布文件为准。
* 当配置结构发生不兼容变化时，应发布新的配置版本，并同步更新 Schema 和本文档。

## 相关链接

* [AdminUI 官方网站](https://adminui.dev)
* [@adminui-dev/antd-layout](https://www.npmjs.com/package/@adminui-dev/antd-layout)
* [@adminui-dev/antd-router](https://github.com/zhouwenqi/adminui-antd-router)
* [adminui-cli npm](https://www.npmjs.com/package/adminui-cli)
* [配置 Schema v3](https://adminui.dev/schemas/adminui-cli.v3.schema.json)

## License

请以本仓库实际发布的 LICENSE 文件为准。
