# hcopen

`hcopen` 是 `open.topxtopx.com` 的第一版 CLI。  
这一版先做两个命令：

- `hcopen roadmap`：学习路径和小颗粒最佳实践
- `hcopen icon`：图标资源库

## 现在能做什么

- `hcopen roadmap list`
- `hcopen roadmap show <id>`
- `hcopen roadmap search <keyword>`
- `hcopen roadmap export <id> [--out <file>]`
- `hcopen icon list`
- `hcopen icon show <id>`
- `hcopen icon search <keyword>`
- `hcopen icon download <id> [--out <file-or-dir>]`
- `hcopen icon export <id> [--out <file>]`

## 安装

```bash
npm install -g github:huaweicloud-mate/hcopen-cli
```

如果已经发布到 npm，也可以直接：

```bash
npm install -g @huaweicloud-mate/hcopen-cli
```

## 运行方式

```bash
hcopen
hcopen roadmap list --json
hcopen icon show open-capability --json
hcopen icon download open-capability
hcopen icon export open-capability --out open-capability.json
```

如果还没全局安装，也可以直接跑：

```bash
node bin/hcopen.js
node bin/hcopen.js roadmap list --json
node bin/hcopen.js icon show open-capability --json
node bin/hcopen.js icon download open-capability
```

安装后命令名就是 `hcopen`。

## 数据来源

第一稿先用仓库里的本地 manifest：

- `data/roadmap/index.json`
- `data/roadmap/ai-agent-roadmap.json`
- `data/icons/index.json`
- `data/icons/open-capability.json`
- `data/icons/learning-path.json`

图标文件在：

- `assets/icons/open-capability.svg`
- `assets/icons/learning-path.svg`

## 输出格式

JSON 输出会带上这些字段：

- `schema_version`
- `content_version`
- `generated_at`
- `source`
- `command`

`roadmap list` / `icon list` 返回 `items`。  
`show` / `export` 返回 `item`。  
`download` 返回 `download`。

`download` 不要求你先写目录，默认落到当前目录并自动命名。  
`export` 默认输出到 stdout，传 `--out` 才写文件。

## 设计取向

这版不是把网页直接搬进 CLI。  
它只做两件事：

1. 把学习路径变成机器能直接消费的结构化对象
2. 把图标库变成可检索、可下载、可引用的资源对象

后续如果要接真实站点，只需要把这些 manifest 从本地文件换成站点发布的稳定 JSON。
