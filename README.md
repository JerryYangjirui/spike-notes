# SpikeNotes尖峰笔记

A subject‑focused study platform for international curricula, featuring a built‑in AI tutor, spaced‑repetition vocabulary training with etymology breakdowns, and a structured knowledge base with 824 knowledge points and 4,748 practice questions.

一个面向国际课程的学科学习平台，内置 AI 助教、带词根词缀解析的间隔复习词汇训练，以及包含 824 个知识点和 4,748 道练习题的结构化知识库。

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

As a student entering Grade 10 at an international high school, I faced two challenges when transferring from the Chinese domestic education system to an international‑curriculum school. First, there was the language barrier of studying science subjects in English. Second, there were gaps between content I had already learned under the domestic curriculum and the requirements of the IGCSE syllabus. Existing learning apps are general‑purpose vocabulary‑memorisation tools; none connect IGCSE content with the prior knowledge I gained from the domestic Chinese curriculum.
I built SpikeNotes to solve that problem for myself and for other students making the same transition.

### What It Does

SpikeNotes combines three things in one place:

1. A structured knowledge base covering CAIE 2025‑2026 IGCSE Mathematics (0580), Physics (0625), and Chemistry (0620). Each knowledge point includes definitions, exam tips, common pitfalls, worked examples, and cross‑references to the Chinese national‑curriculum system.
2. An AI tutor named Spike that students can ask questions to at any time.
3. A spaced-repetition vocabulary trainer with etymology (root/affix) breakdowns that runs entirely in the browser, so students' learning data never leaves their device.

### Challenges

- Managing proper usage of AI agents during development and auditing for technical and security vulnerabilities
- Securely configuring API interfaces for website integration
- Batch-processing 1,904 vocabulary words through an LLM to backfill etymology breakdowns (concurrency, rate-limit backoff, resumable pipeline)

---

## Features

- Knowledge base with 824 granular knowledge points across Math, Physics, and Chemistry
- Each knowledge point includes: definition, Chinese-curriculum cross-reference, exam tips, common pitfalls, worked examples, and an AI tutor prompt
- Practice bank with 4,748 questions, filterable by subject and topic, with revealable answers
- Spaced-repetition vocabulary trainer with instant wrong-answer explanations, an etymology card (root/affix breakdown) for every term, and a mistake book that exports to PDF — all stored locally in the browser
- Onboarding tutorial: a 3-step first-visit guide (Browse / Vocab / Spike), skippable and re-openable anytime from the navbar
- AI tutor Spike available as a global floating chat window
- In-browser interactive experiment simulations (PhET) and function-graph visualizations
- Anonymous, PII-free analytics dashboard backed by Cloudflare D1
- Contact form on the Help page: messages are stored in Cloudflare KV and pushed to the owner's WeCom (WeChat Work) in real time

---

## Tech Stack

React, TypeScript, Vite, MUI, Tailwind CSS, React Router, Cloudflare Pages/Workers (D1 + KV), Python, Node.js.

---

## Usage

- Knowledge Points: Navigate to a subject from the Courses page. Each topic lists knowledge points with definitions, Chinese-curriculum cross-references, exam tips, and worked examples.
- Practice: Go to the Practice page, filter by subject and topic, and reveal answers at your own pace.
- Vocab: Open the Vocab page (requires consent on first visit). Wrong answers reveal the explanation immediately; an etymology card breaks the word into roots and affixes; mistakes go into a mistake book you can export as PDF. Progress is stored only in your browser.
- Spike: Click the Spike button in the corner of any page to ask questions, get explanations, or take quizzes.
- Onboarding: First-time visitors get a 3-step tutorial. Skipping it is fine — reopen it anytime from the "教程" button in the navbar.
- Help / Contact: Leave a message on the Help page (name + optional email/WeChat). It is stored on the server and pushed to the owner's WeCom in real time.

---

## Project Structure

```
SpikeNotes/
|-- knowledge/                 Raw knowledge text files (10-field format)
|-- data/                      Parsed knowledge JSON
|-- docs/                      Derived datasets (vocab_etymology_match.json / .txt)
|-- scripts/                   Data pipeline scripts (Python + Node.js)
|-- cloudflare/                Cloudflare deployment (spike-worker + DEPLOY.md)
|-- fc/                        Legacy Aliyun FC deployment (domestic backup)
|-- web/                       Frontend (Vite + React)
|   |-- src/                   React application
|   |   |-- data/              Bundled datasets (knowledge, vocab, etymology)
|   |-- api/                   Legacy Vercel serverless functions (superseded by Cloudflare Worker)
|   `-- package.json
`-- README.md
```

---

## What I Learned

This was my first full-stack project, and I learned a lot along the way:

- How to build a secure API proxy.
- How to design with privacy in mind, especially for products used by minors.
- How to effectively manage and use AI agents to assist with code development.
- How to batch-process thousands of records through an LLM reliably.

---

## Roadmap

- Extend to A-level, IBDP, and AP curricula
- Add Computer Science and Biology subjects
- Integrate RAG so Spike answers based on the knowledge base with source citations
- Message inbox page (password-protected) and email forwarding for contact messages
- Expand interactive simulations and subject-specific visualizers across more topics

---

## Credits

- Knowledge base content was written based on the CAIE 2025‑2026 syllabi (0580, 0625, 0620).
- In‑browser experiment simulations use PhET Interactive Simulations from the University of Colorado Boulder, available under the CC BY 4.0 license.
- Built with React, TypeScript, Vite, MUI, Tailwind CSS, and Cloudflare — thanks to the open‑source communities behind these projects.
- WeCom (WeChat Work) group bots deliver contact-form notifications.
- AI coding tools were used as a programming aid during development. All product design, architecture decisions, knowledge‑base structure, and content review were done by the author.

---

## Privacy

This project is designed for minor users (high school students) and follows these principles:

- No personally identifiable information is collected by default. The single exception is messages you voluntarily submit via the Help contact form (name + contact) — used only to reply to you.
- Analytics records only anonymous events; IP addresses are never used for identification or tracking. The contact form reads an IP solely for rate-limiting spam.
- A consent gate appears on first visit. Refusing consent disables only analytics and vocabulary features; knowledge browsing remains available.
- Vocabulary learning records are stored only in the user's browser and are never uploaded to a server.
- Contact messages are stored in server-side KV for 90 days and may be delivered via a third-party notification service (WeCom).
- See the Privacy page in the app for the full policy.

---

## License

Source code and original knowledge content are copyright ©2025-2026 SpikeNotes. All rights reserved.

---

# 中文说明

## 项目简介

### 开发动机

作为一名开学高一于国际高中就读的学生，我从国内体制内课程体系转入国际高中时，同时遇到了两个困难：一是用英文学习理科的语言障碍，二是体制内课程体系已学内容与 IGCSE 考纲要求之间的差距。市面上的学习应用都是通用的背单词工具，没有一个能把 IGCSE 内容与我已掌握的体制内课程知识联系起来。

我开发 SpikeNotes 是为了解决自己的问题，也希望帮助其他经历同样转变的同学。

### 项目功能

SpikeNotes 将三个核心功能整合在一个平台上：

1. 结构化知识库，覆盖 CAIE 2025-2026 IGCSE 数学（0580）、物理（0625）、化学（0620），每个知识点包含定义、考点、易错点和例题，与体制内对照。
2. AI 助教 Spike，学生可随时提问。
3. 间隔复习词汇训练（含词根词缀拆解），完全在浏览器中运行，学习数据不离开用户设备。

### 开发挑战

- 制作时管理 AI Agent 的正确使用，并检查技术和安全漏洞
- 安全地设置 API 接口与网站进行对接
- 通过 LLM 批量补齐 1,904 个单词的词根词缀解析（并发、限流退避、断点续传管线）

---

## 功能特性

- 824 个知识点，覆盖数学、物理、化学三科
- 每个知识点包含：定义、国内课程对照、考点、易错点、例题、AI 助教提示词
- 4,748 道练习题，按学科和知识点筛选，答案可揭示
- 间隔复习词汇训练：答错立即显示解析、词根词缀卡片、错词本可导出 PDF，数据全部存储在浏览器本地
- 新手教程：首次访问的三步引导（查资料 / 背单词 / Spike），可跳过、可随时从导航栏「教程」重开
- AI 助教 Spike 全局浮窗
- 浏览器内交互式实验仿真（PhET）与函数图像可视化
- 匿名统计看板，不含任何个人身份信息，基于 Cloudflare D1
- 帮助页留言：留言存入 Cloudflare KV 并实时推送到站长企业微信

---

## 技术栈

React、TypeScript、Vite、MUI、Tailwind CSS、React Router、Cloudflare Pages/Workers（D1 + KV）、Python、Node.js。

---

## 使用说明

- 知识点：从课程页面进入学科，每个主题下列出知识点，包含定义、国内课程对照、考点和例题。
- 练习题：进入练习页面，按学科和主题筛选，按自己的节奏揭示答案。
- 词汇训练：打开词汇页面（首次访问需同意），答错立即弹解析，词根词缀帮你记，错词本可导出 PDF，进度仅存储在浏览器中。
- Spike：点击任意页面角落的 Spike 按钮提问、获取解释或进行测验。
- 新手教程：首次访问自动弹出三步引导；跳过也没关系，随时点右上角「教程」重新打开。
- 留言：在帮助页留下称呼和联系方式（可选），留言会存入服务器并实时推送到站长企业微信。

---

## 项目结构

```
SpikeNotes/
|-- knowledge/                 知识点原始文本文件（10 字段格式）
|-- data/                      解析后的知识点 JSON
|-- docs/                      衍生数据集（vocab_etymology_match.json / .txt）
|-- scripts/                   数据管线脚本（Python + Node.js）
|-- cloudflare/                Cloudflare 部署（spike-worker + DEPLOY.md）
|-- fc/                        阿里云 FC 备线部署
|-- web/                       前端（Vite + React）
|   |-- src/                   React 应用
|   |   |-- data/              前端打包数据（知识点、词汇、词根词缀）
|   |-- api/                   Vercel Serverless 历史实现（已被 Cloudflare Worker 取代）
|   `-- package.json
`-- README.md
```

---

## 我学到了什么

这是我的第一个全栈项目，过程中学到了很多：

- 如何构建安全的 API 代理。
- 如何在产品设计中贯彻隐私优先原则，尤其是面向未成年人的产品。
- 学会了高效管理和使用 AI Agent 辅助代码开发。
- 如何可靠地通过 LLM 批量处理数千条记录。

---

## 路线图

- 扩展至 A-level、IBDP、AP 课程体系
- 增加计算机科学和生物科目
- 接入 RAG，使 Spike 基于知识库作答并引用来源
- 留言收件箱页面（口令保护）与邮件转发
- 扩展更多主题的交互式仿真与学科专属可视化

---

## 致谢

- 知识库内容依据 CAIE 2025‑2026 考纲（0580、0625、0620）编写。
- 浏览器端实验仿真使用科罗拉多大学博尔德分校提供的 PhET 交互式仿真资源，遵循 CC BY 4.0 许可协议。
- 本项目基于 React、TypeScript、Vite、MUI、Tailwind CSS 以及 Cloudflare 构建，在此感谢以上项目背后的开源社区。
- 留言通知使用企业微信群机器人推送。
- 开发过程中将 AI 编码工具作为编程辅助手段；所有产品设计、架构方案、知识库结构设计以及内容审核工作均由作者独立完成。

---

## 隐私

本项目面向未成年用户（高中生），遵循以下原则：

- 默认不收集任何个人身份信息。唯一例外是你在帮助页主动提交的留言（称呼 + 联系方式），仅用于回复你。
- 统计仅记录匿名事件；IP 地址绝不用于识别或追踪个人，留言接口读取 IP 仅用于防刷限流。
- 首次访问显示同意门控。拒绝同意仅禁用统计和词汇功能，知识点浏览不受影响。
- 词汇学习记录仅存储在用户浏览器中，不上传服务器。
- 留言存储于服务器 KV（保留 90 天），可能通过第三方通知服务（企业微信）送达站长。
- 完整政策见应用内隐私页面。

---

## 许可证

源码和原创知识内容版权所有 ©2025-2026 SpikeNotes。保留所有权利。