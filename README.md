# 老王导航（my-nav）

`https://nav.eooce.com` 的 1:1 纯静态复刻版，部署在 GitHub Pages：
**https://lileliudan666-art.github.io/my-nav/**

## 目录结构

```
.
├── index.html              页面骨架
├── assets/
│   ├── style.css           全部样式（复刻原站）
│   ├── app.js              菜单 / 搜索 / 卡片 / 友情链接逻辑
│   ├── background.webp     星空山景背景图（3840×2160）
│   ├── default-favicon.png 图标加载失败时的默认图标
│   └── favicon.png         站点小图标
├── data/
│   └── nav-data.json       ★ 全部导航数据（唯一需要修改的文件）
├── .nojekyll               让 GitHub Pages 原样发布文件
└── README.md
```

## 以后怎么增删网站 / 分类

只改 `data/nav-data.json`，然后把它重新上传到 GitHub 仓库根目录的 `data/` 下（覆盖原文件）即可，一般 1 分钟内自动生效。

- **加一个网站**：找到对应分类（或子菜单）的 `"cards": [ ... ]`，在数组里加一项：

  ```json
  {
    "id": 1001,
    "title": "网站名称",
    "url": "https://example.com",
    "logo": "https://example.com/favicon.ico",
    "desc": "一句话描述（可留空，鼠标悬停和站内搜索会用到）"
  }
  ```

  - `id` 不能和已有的重复（随便取一个没出现过的数字即可）。
  - `logo` 可以填图标地址；留空 `""` 时会自动抓取该网站根目录的 `/favicon.ico`，再失败则显示默认图标。
  - 卡片顺序就是数组顺序。

- **删一个网站**：把那一项 `{...}` 从数组中删掉（注意别留下多余的逗号）。
- **加一个主分类**：在 `"menus": [ ... ]` 里加一个对象，`order` 决定它排第几：

  ```json
  { "id": 12, "name": "新分类", "order": 9, "cards": [], "subMenus": [] }
  ```

- **加一个子菜单**：在某个主分类里给 `"subMenus": [ ... ]` 加一项：

  ```json
  { "id": 9, "name": "子菜单名", "order": 1, "cards": [ ... ] }
  ```

- **改友情链接**：改 `"friends": [ ... ]`。
- 改完保存前，可以用任意 JSON 格式检查工具确认没有语法错误（多一个逗号都会导致页面读不到数据）。

## 本地预览

在仓库根目录运行：

```bash
python3 -m http.server 8000
```

然后打开 `http://localhost:8000/my-nav/`（把本目录放在 `my-nav` 子目录下），这样路径就和 GitHub Pages 的 `/my-nav/` 一致。

## 原站信息

- 原站：https://nav.eooce.com （开源项目 [eooce/nav-item](https://github.com/eooce/Nav-Item)，Apache-2.0）
- 数据抓取时间：2026-12-20
- 主分类 8 个、子菜单 6 个、卡片 294 张、友情链接 4 个
