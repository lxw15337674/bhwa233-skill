# bhwa233-skill

给编码 agent 用的 skill 集合。跨仓通用，不含任何单个项目的路径、包名或命令。

通过 [`skills`](https://skills.sh) CLI 安装，支持 Claude Code、Codex、Cursor、
OpenCode 等 70 多个 agent。

## 安装

```bash
# 交互式：选 skill、选 agent、选安装范围
npx skills add lxw15337674/bhwa233-skill

# 全局装到 Claude Code，非交互
npx skills add lxw15337674/bhwa233-skill -s engineering-defaults -a claude-code -g -y

# 装到所有已检测到的 agent
npx skills add lxw15337674/bhwa233-skill --all
```

**Windows 用户加 `--copy`。** CLI 默认在规范副本和各 agent 目录之间建软链；
Windows 未开启开发者模式时创建软链会失败。

```bash
npx skills add lxw15337674/bhwa233-skill -s engineering-defaults -a claude-code -g --copy -y
```

先看看里面有什么，不安装：

```bash
npx skills add lxw15337674/bhwa233-skill --list
```

## Skill 一览

| Skill | 什么时候加载 | 包含 |
| --- | --- | --- |
| `engineering-defaults` | 加依赖前、手写通用控件或工具函数前、新增/修改/删除任何测试前——包括 agent 自己主动想加的测试 | 复用优先的五级决策梯、值得写测试的四种情形、必须避开的十三类测试写法、不写测试时什么才算验证过 |

### engineering-defaults

两条默认值，方向都是**少造**：复用优先于新建；测试必须挣得自己的位置。

四份 reference，按决策时机加载：

| 文件 | 内容 |
| --- | --- |
| `references/reuse-before-build.md` | 五级决策梯、「成熟且在维护」的核对项、手写时的注释义务、十条别手搓的行为、第三方封装边界 |
| `references/tests-earn-their-place.md` | 六道闸门、值得写测试的四种情形、最低层原则、分支代表制、规模信号、删除测试 |
| `references/do-not-test.md` | 十三类反模式，每条三段：写法 / 为什么看着合理 / 它实际漏掉什么 |
| `references/verification-gates.md` | gate 就是验证、结构化 checker 优于文本断言、挑最小 gate、汇报纪律 |

正文不写任何仓库路径、包名或命令。SKILL.md 末尾的「项目接线」一节列出了
每个仓库需要自己补的东西（gate 命令、已装依赖清单位置、测试 runner 约定）。
项目自带的 skill 比本 skill 更具体时，以项目 skill 为准。

## 仓库布局

```
skills/
  <skill-name>/
    SKILL.md          # 必需，frontmatter 需要字符串型 name 与 description
    references/*.md   # 可选，安装时会一起复制
```

`skills/` 是 `skills` CLI 的优先扫描目录，允许三层深度。
`SKILL.md` 的 `name` 必须与所在目录名一致。

## 校验

```bash
node scripts/validate-skills.mjs
```

检查每个 SKILL.md 的 frontmatter 字段类型、`name` 与目录名是否一致、
以及正文里引用到的 `references/` 文件是否存在。CI 在 push 和 PR 时跑同一个脚本。

## License

MIT
