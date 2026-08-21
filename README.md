# SpikeNotes尖峰笔记

A subject‑focused study platform for international curricula, featuring a built‑in AI tutor, spaced‑repetition vocabulary training, and a structured knowledge base with 824 knowledge points and 4,748 practice questions.

一个面向国际课程的学科学习平台，内置 AI 助教、间隔复习词汇训练，以及包含 824 个知识点和 4,748 道练习题的结构化知识库。

---

## Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Usage](#usage)
- [Project Structure](#project-structure)
- [What I Learned](#what-i-learned)
- [Roadmap](#roadmap)
- [Credits](#credits)
- [Privacy](#privacy)
- [License](#license)
- [中文说明](#中文说明)

---

## About the Project

### Motivation

When I transitioned from the Chinese national‑curriculum system to an international high‑school program, I faced two intertwined challenges: the language barrier of studying science subjects in English, and the gaps between content I had learned under the Chinese national curriculum and the requirements set by the IGCSE syllabus. None of the study applications available on the market could connect IGCSE content with my existing knowledge from the Chinese national curriculum — most were merely generic vocabulary‑flashcard tools.

I built SpikeNotes to solve that problem for myself and for other students making the same transition.

### What It Does

SpikeNotes combines three things in one place:

1. A structured knowledge base covering CAIE 2025‑2026 IGCSE Mathematics (0580), Physics (0625), and Chemistry (0620). Each knowledge point includes definitions, exam tips, common pitfalls, worked examples, and cross‑references to the Chinese national‑curriculum system.
2. An AI tutor named Spike that students can ask questions to at any time.
3. A spaced-repetition vocabulary trainer that runs entirely in the browser, so students' learning data never leaves their device.

### Challenges

- Managing proper usage of AI agents during development and auditing for technical and security vulnerabilities
- Securely configuring API interfaces for website integration

---

## Features

- Knowledge base with 824 granular knowledge points across Math, Physics, and Chemistry
- Each knowledge point includes: definition, Chinese-curriculum cross-reference, exam tips, common pitfalls, worked examples, and an AI tutor prompt
- Practice bank with 4,748 questions, filterable by subject and topic, with revealable answers
- Spaced-repetition vocabulary trainer with learning reports, mistake book, and word list - all stored locally in the browser
- AI tutor Spike available as a global floating chat window
- In-browser interactive experiment simulations (PhET) and function-graph visualizations
- Anonymous, PII-free analytics dashboard
- Privacy-first consent flow designed for minor users
- Fully responsive design

---

## Tech Stack

React, TypeScript, Vite, MUI, Tailwind CSS, React Router, Vercel Serverless Functions, Python.

---

## Usage

- Knowledge Points: Navigate to a subject from the Courses page. Each topic lists knowledge points with definitions, Chinese-curriculum cross-references, exam tips, and worked examples.
- Practice: Go to the Practice page, filter by subject and topic, and reveal answers at your own pace.
- Vocab: Open the Vocab page (requires consent on first visit). The trainer schedules reviews based on your performance. Progress is stored only in your browser.
- Spike: Click the Spike button in the corner of any page to ask questions, get explanations, or take quizzes.

---

## Project Structure

```
SpikeNotes/
|-- knowledge/                 Raw knowledge text files (10-field format)
|-- data/                      Parsed JSON data
|-- scripts/                   Data pipeline scripts (Python)
|-- web/                       Frontend and serverless functions
|   |-- src/                   React application
|   |-- api/                   Vercel serverless functions (spike / analytics / image)
|   `-- package.json
`-- README.md
```

---

## What I Learned

This was my first full-stack project, and I learned a lot along the way:

- How to build a secure API proxy.
- How to design with privacy in mind, especially for products used by minors.
- How to effectively manage and use AI agents to assist with code development.

---

## Roadmap

- Extend to A-level, IBDP, and AP curricula
- Add Computer Science and Biology subjects
- Integrate RAG so Spike answers based on the knowledge base with source citations
- Migrate analytics to a persistent database (Vercel KV / Postgres)
- Expand interactive simulations and subject-specific visualizers across more topics

---

## Credits

- Knowledge base content was written based on the CAIE 2025‑2026 syllabi (0580, 0625, 0620).
- In‑browser experiment simulations use PhET Interactive Simulations from the University of Colorado Boulder, available under the CC BY 4.0 license.
- Built with React, TypeScript, Vite, MUI, Tailwind CSS, and Vercel - thanks to the open‑source communities behind these projects.
- AI coding tools were used as a programming aid during development. All product design, architecture decisions, knowledge‑base structure, and content review were done by the author.

---

## Privacy

This project is designed for minor users (high school students) and follows these principles:

- No personally identifiable information is collected.
- Analytics records only anonymous events; IP addresses are not saved.
- A consent gate appears on first visit. Refusing consent disables only analytics and vocabulary features; knowledge browsing remains available.
- Vocabulary learning records are stored only in the user's browser and are never uploaded to a server.
- See the Privacy page in the app for the full policy.

---

## License

Source code and original knowledge content are copyright © 2025-2026 SpikeNotes. All rights reserved.

---

# 中文说明

## 项目简介

### 开发动机

我从国内体制内课程体系转入国际高中时，同时遇到了两个困难：一是用英文学习理科的语言障碍，二是体制内课程体系已学内容与 IGCSE 考纲要求之间的差距。市面上的学习应用都是通用的背单词工具，没有一个能把 IGCSE 内容与我已掌握的体制内课程知识联系起来。

我开发 SpikeNotes 是为了解决自己的问题，也希望帮助其他经历同样转变的同学。

### 项目功能

SpikeNotes 将三个核心功能整合在一个平台上：

1. 结构化知识库，覆盖 CAIE 2025-2026 IGCSE 数学（0580）、物理（0625）、化学（0620），每个知识点包含定义、考点、易错点和例题，与体制内对照。
2. AI 助教 Spike，学生可随时提问。
3. 间隔复习词汇训练，完全在浏览器中运行，学习数据不离开用户设备。

### 开发挑战

- 制作时管理 AI Agent 的正确使用，并检查技术和安全漏洞
- 安全地设置 API 接口与网站进行对接

---

## 功能特性

- 824 个知识点，覆盖数学、物理、化学三科
- 每个知识点包含：定义、国内课程对照、考点、易错点、例题、AI 助教提示词
- 4,748 道练习题，按学科和知识点筛选，答案可揭示
- 间隔复习词汇训练，含学习报告、错词本、生词本，数据全部存储在浏览器本地
- AI 助教 Spike 全局浮窗
- 浏览器内交互式实验仿真（PhET）与函数图像可视化
- 匿名统计看板，不含任何个人身份信息
- 面向未成年用户的隐私优先同意流程
- 完全响应式设计

---

## 技术栈

React、TypeScript、Vite、MUI、Tailwind CSS、React Router、Vercel Serverless Functions、Python。

---

## 使用说明

- 知识点：从课程页面进入学科，每个主题下列出知识点，包含定义、国内课程对照、考点和例题。
- 练习题：进入练习页面，按学科和主题筛选，按自己的节奏揭示答案。
- 词汇训练：打开词汇页面（首次访问需同意），训练器根据你的表现安排复习，进度仅存储在浏览器中。
- Spike：点击任意页面角落的 Spike 按钮提问、获取解释或进行测验。

---

## 项目结构

```
SpikeNotes/
|-- knowledge/                 知识点原始文本文件（10 字段格式）
|-- data/                      解析后的 JSON 数据
|-- scripts/                   数据管线脚本（Python）
|-- web/                       前端和 Serverless 函数
|   |-- src/                   React 应用
|   |-- api/                   Vercel Serverless 函数（spike / analytics / image）
|   `-- package.json
`-- README.md
```

---

## 我学到了什么

这是我的第一个全栈项目，过程中学到了很多：

- 如何构建安全的 API 代理。
- 如何在产品设计中贯彻隐私优先原则，尤其是面向未成年人的产品。
- 学会了高效管理和使用 AI Agent 辅助代码开发。

---

## 路线图

- 扩展至 A-level、IBDP、AP 课程体系
- 增加计算机科学和生物科目
- 接入 RAG，使 Spike 基于知识库作答并引用来源
- 将统计迁移至持久数据库（Vercel KV / Postgres）
- 扩展更多主题的交互式仿真与学科专属可视化

---

## 致谢

- 知识库内容依据 CAIE 2025‑2026 考纲（0580、0625、0620）编写。
- 浏览器端实验仿真使用科罗拉多大学博尔德分校提供的 PhET 交互式仿真资源，遵循 CC BY 4.0 许可协议。
- 本项目基于 React、TypeScript、Vite、MUI、Tailwind CSS 以及 Vercel 构建，在此感谢以上项目背后的开源社区。
- 开发过程中将 AI 编码工具作为编程辅助手段；所有产品设计、架构方案、知识库结构设计以及内容审核工作均由作者独立完成。

---

## 隐私

本项目面向未成年用户（高中生），遵循以下原则：

- 不收集任何个人身份信息。
- 统计仅记录匿名事件，不保存 IP 地址。
- 首次访问显示同意门控。拒绝同意仅禁用统计和词汇功能，知识点浏览不受影响。
- 词汇学习记录仅存储在用户浏览器中，不上传服务器。
- 完整政策见应用内隐私页面。

---

## 许可证

源码和原创知识内容版权所有 (c) 2025-2026 SpikeNotes。保留所有权利。

注意：Spike 吉祥物视觉形象来源于经典动画角色，商用前需获取授权或替换为原创形象。

---

## Spike AI 后端（静态站也可接真实 LLM / Dify）

纯静态平台（Webify / Pages / Gitee Pages 等）不含 Serverless Functions，Spike 会退化为离线 Mock。前端通过环境变量 `VITE_SPIKE_API_URL` 指向后端 HTTP 地址；未配置则回退 `/api/spike`（Vercel / 本地 dev）。两种后端可选：

**① Cloudflare Pages + Workers（当前推荐 · 免实名免备案）**
- Pages 托管前端（直接上传 `web/dist/`，`_redirects` 已配 SPA 回退），Workers 跑 Spike 后端
- Worker 代码：`cloudflare/spike-worker/index.js`（与 `web/api/spike.ts` 等价，自带 CORS）
- 部署步骤：[cloudflare/DEPLOY.md](cloudflare/DEPLOY.md)
- 免费：Pages 无限站点 / 500 次构建每月，Workers 10 万请求/天

**② 阿里云 FC + OSS（需实名，可作国内备线）**
- 函数代码：`fc/spike/index.js`（HTTP 触发器入口，自带 CORS）
- 部署步骤：[fc/DEPLOY.md](fc/DEPLOY.md)
- ⚠️ OSS 默认域名强制下载 HTML（安全策略），必须绑定已备案自定义域名才能渲染；FC/OSS 均需实名认证
- 免费：FC 每月 100 万次调用 + 40 万 CU·秒，OSS 按量极低
