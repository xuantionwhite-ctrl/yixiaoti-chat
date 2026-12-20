# 医小题 · 五科刷题

下载仓库并解压，直接用浏览器打开 [index.html](index.html) 即可离线练习。部署时只需将这个文件放入网站根目录。答题记录和收藏保存在当前浏览器中，换设备前可在设置中导出备份。

## 修改网站

- [bank.json](bank.json) 收录网站使用的 911 道题，覆盖 5 科、66 个章节与专题。药理学按讲义选题，尚未核实为第五版。
- [template.html](template.html) 定义页面结构，[style.css](style.css) 控制样式。
- [app.js](app.js) 处理练习、判分和进度，[icons.js](icons.js) 与 [art.svg](art.svg) 提供图标和插图。

修改以上文件后，在仓库目录用 Python 3 运行 `python build.py`。它会重新生成并覆盖 `index.html`，无需安装第三方依赖。修改题库时请保留已有题目的编号，避免影响本地练习记录。

题目来源于 [ykb_copyer](https://github.com/wjixiang/ykb_copyer) 中按复习范围筛选的题库。此备份用于个人复习。
