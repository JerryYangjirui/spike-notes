# SpikeNotes

An AI-powered study platform for international high-school curricula (IGCSE), with a built-in AI tutor, spaced-repetition vocabulary trainer, and a structured knowledge base of 824 knowledge points and 4,748 practice questions.

一个面向国际高中课程（IGCSE）的 AI 学习平台，内置 AI 助教、间隔复习词汇训练，以及包含 824 个知识点和 4,748 道练习题的结构化知识库。

---

## Table of Contents

- [About the Project](#about-the-project)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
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

When I transitioned from the Chinese national curriculum to an international high-school program (CAIE IGCSE), I struggled with two problems at once: the language barrier of studying subjects in English, and the gap between what I had learned in the Chinese system and what the IGCSE syllabus expected. Existing study apps were either generic flashcard tools or locked behind paywalls, and none of them connected IGCSE content back to the Chinese curriculum I already knew.

I built SpikeNotes to solve that problem for myself and for other students making the same transition.

### What It Does

SpikeNotes combines three things in one place:

1. A structured knowledge base covering CAIE 2025-2026 IGCSE Mathematics (0580), Physics (0625), and Chemistry (0620), where every knowledge point includes a definition, a cross-reference to the equivalent Chinese middle/high-school topic, exam tips, common mistakes, and worked examples.
2. An AI tutor named Spike that students can ask questions to at any time, with input guardrails and an offline fallback so it works even without an LLM API key configured.
3. A spaced-repetition vocabulary trainer that runs entirely in the browser, so students' learning data never leaves their device.

### Why These Technologies

I chose React with TypeScript for a component-based, type-safe frontend, paired with Vite for fast development. MUI and Tailwind made it easy to build a consistent, responsive interface. The backend uses Vercel Serverless Functions to keep deployment simple, and Python scripts handle the knowledge-base data pipeline.

### Challenges

- Designing a text format and parser pipeline to convert human-written study notes into structured JSON across three subjects.
- Implementing a spaced-repetition algorithm from scratch for the vocabulary trainer.
- Building an AI tutor proxy that keeps API keys secure on the server side and falls back gracefully when no LLM is available.
- Designing privacy-first analytics suitable for minor users, with no personal data collection and a consent-based flow.

---

## Features

- Knowledge base with 824 granular knowledge points across Math, Physics, and Chemistry
- Each knowledge point includes: definition, Chinese-curriculum cross-reference, exam tips, common pitfalls, worked examples, and an AI tutor prompt
- Practice bank with 4,748 questions, filterable by subject and topic, with revealable answers
- Spaced-repetition vocabulary trainer with learning reports, mistake book, and word list - all stored locally in the browser
- AI tutor Spike available as a global floating chat window, supporting OpenAI-compatible providers, with input guardrails and offline fallback
- In-browser interactive experiment simulations (PhET) and function-graph visualizations
- Anonymous, PII-free analytics dashboard (front-end event tracking is live; back-end aggregation is currently an MVP on ephemeral storage and needs a persistent database before production)
- Privacy-first consent flow designed for minor users
- Fully responsive design

---

## Tech Stack

React, TypeScript, Vite, MUI, Tailwind CSS, React Router, Vercel Serverless Functions, Python.

---

## Getting Started

### Prerequisites

- Node.js 18 or later
- npm

### Installation

```bash
git clone https://github.com/your-username/SpikeNotes.git
cd SpikeNotes/web
npm install
```

### Running Locally

```bash
npm run dev
```

Open http://localhost:5173 in your browser. Spike runs in offline demo mode by default.

### Enabling the Real AI Tutor

Copy `.env.local.example` to `.env.local` and add your LLM API key. See the example file for supported providers and options. Without an API key, the site works fully in demo mode with offline knowledge retrieval.

Note: `npm run dev` starts only the Vite frontend, so Spike stays in offline demo mode even with a key set. To actually call the LLM, run `npm run dev:api` (alias for `npx vercel dev`), which also starts the Vercel Serverless Functions that proxy `/api/spike`.

### Building for Production

```bash
npm run build
npm run preview
```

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

- How to build a secure API proxy that hides secrets and degrades gracefully when upstream services are unavailable.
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

- Knowledge base content was written based on the CAIE 2025-2026 syllabi (0580, 0625, 0620).
- Built with React, TypeScript, Vite, MUI, Tailwind CSS, and Vercel - thanks to the open-source communities behind these projects.
- AI coding tools were used as a programming aid during development. All product design, architecture decisions, knowledge-base structure, and content review were done by the author.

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

Source code and original knowledge content are copyright (c) 2025-2026 SpikeNotes. All rights reserved.

Note: the Spike mascot visual derives from a classic animated character; commercial use requires obtaining rights or replacing it with original artwork.

---

# 中文说明

## 项目简介

### 开发动机

我从国内体制内课程转入国际高中（CAIE IGCSE）时，同时遇到了两个困难：一是用英文学习理科的语言障碍，二是国内已学内容与 IGCSE 考纲要求之间的差距。市面上的学习应用要么是通用的背单词工具，要么需要付费，没有一个能把 IGCSE 内容与我已掌握的国内课程知识联系起来。

我开发 SpikeNotes 是为了解决自己的问题，也希望帮助其他经历同样转变的同学。

### 项目功能

SpikeNotes 将三个核心功能整合在一个平台上：

1. 结构化知识库，覆盖 CAIE 2025-2026 IGCSE 数学（0580）、物理（0625）、化学（0620），每个知识点包含定义、国内初高中对照、考点、易错点和例题。
2. AI 助教 Spike，学生可随时提问，带输入护栏和离线兜底，即使不配置大模型 API Key 也能使用。
3. 间隔复习词汇训练，完全在浏览器中运行，学习数据不离开用户设备。

### 技术选型原因

前端选择 React + TypeScript，利用组件化和类型安全管理大量内容数据，配合 Vite 提升开发效率。MUI 和 Tailwind 帮助快速构建统一、响应式的界面。后端使用 Vercel Serverless Functions 简化部署，知识库数据管线用 Python 脚本处理。

### 开发挑战

- 设计文本格式和解析管线，将人工编写的三科学习笔记转换为结构化 JSON。
- 从零实现间隔重复算法用于词汇训练。
- 构建安全的 AI 助教代理，服务端隐藏密钥，大模型不可用时优雅降级。
- 为未成年用户设计隐私优先的统计方案，不收集个人数据，采用同意门控流程。

---

## 功能特性

- 824 个知识点，覆盖数学、物理、化学三科
- 每个知识点包含：定义、国内课程对照、考点、易错点、例题、AI 助教提示词
- 4,748 道练习题，按学科和知识点筛选，答案可揭示
- 间隔复习词汇训练，含学习报告、错词本、生词本，数据全部存储在浏览器本地
- AI 助教 Spike 全局浮窗，支持 OpenAI 兼容模型，带输入护栏和离线兜底
- 浏览器内交互式实验仿真（PhET）与函数图像可视化
- 匿名统计看板，不含任何个人身份信息（前端埋点已接通；后端聚合目前为临时存储的 MVP 方案，生产前需迁移至持久数据库）
- 面向未成年用户的隐私优先同意流程
- 完全响应式设计

---

## 技术栈

React、TypeScript、Vite、MUI、Tailwind CSS、React Router、Vercel Serverless Functions、Python。

---

## 快速开始

### 环境要求

- Node.js 18 或更高版本
- npm

### 安装

```bash
git clone https://github.com/your-username/SpikeNotes.git
cd SpikeNotes/web
npm install
```

### 本地运行

```bash
npm run dev
```

在浏览器中打开 http://localhost:5173。Spike 默认运行在离线演示模式。

### 启用真实 AI 助教

复制 `.env.local.example` 为 `.env.local`，填入你的大模型 API Key。支持的服务商和选项见示例文件。不配置 API Key 时，网站以演示模式完整运行，Spike 使用离线知识点检索。

注意：`npm run dev` 只启动前端，即使填了 Key，Spike 仍走离线演示。要让 Spike 真正调用大模型，请用 `npm run dev:api`（即 `npx vercel dev`），它会同时拉起 Vercel Serverless 函数（代理 `/api/spike`）。

### 生产构建

```bash
npm run build
npm run preview
```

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

- 如何构建安全的 API 代理，隐藏密钥并在上游服务不可用时优雅降级。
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

- 知识库内容基于 CAIE 2025-2026 考纲（0580、0625、0620）编写。
- 基于 React、TypeScript、Vite、MUI、Tailwind CSS 和 Vercel 构建，感谢这些开源项目的社区。
- 开发过程中使用了 AI 编程工具作为编码辅助。所有产品设计、架构决策、知识库结构和内容审核均由作者本人完成。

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
