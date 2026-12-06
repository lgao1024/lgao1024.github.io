---
title: 从本地构建到 GitHub Actions：让 Hexo 网站在云端更新
date: 2026-12-06 20:20:00
categories:
  - 技术实践
tags:
  - Hexo
  - GitHub Actions
  - GitHub Pages
description: 记录这个网站通过 GitHub Actions 实现云端构建和发布的过程。
---

以前修改 Hexo 博客时，通常需要在本地安装 Node.js 和依赖、生成静态文件，再手动部署。现在，这个网站已经迁移到 **GitHub Actions 自动部署**：直接编辑 GitHub 仓库，就能触发自动更新。

## 网站由哪些部分组成

- **Hexo**：将 Markdown 文章生成静态网页。
- **Butterfly**：负责页面设计和博客功能。
- **GitHub Actions**：在云端安装依赖、构建网站。
- **GitHub Pages**：免费托管构建后的网页。

网站源代码：[lgao1024.github.io 仓库](https://github.com/lgao1024/lgao1024.github.io)。

## 如何更新文章

1. 在 GitHub 仓库的 `source/_posts/` 目录中新建或编辑 Markdown 文件。
2. 修改文章标题、正文、分类和标签，提交到 `main` 分支。
3. GitHub Actions 自动执行依赖安装、Hexo 构建和 Pages 发布。
4. 构建成功后，网页自动更新。

如果要修改网站导航、主题样式，则编辑根目录的 `_config.butterfly.yml` 或 `source/css/custom.css`，提交后同样会自动发布。

## 为什么采用这种方式

这种方案不需要给每台设备单独安装 Hexo 环境。只要能访问 GitHub，就可以修改内容，尤其适合使用电脑和移动设备交替维护的个人网站。

未来这里会逐渐补充研究笔记、技术实践和工具使用经验。
