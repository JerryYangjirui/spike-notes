import type { ReactNode } from 'react';
import { Box, Container, Paper, Typography } from '@mui/material';

const BRAND = '#6D58FF';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Paper
      elevation={0}
      sx={{ p: 3, mb: 2.5, borderRadius: '4px', border: '1px solid', borderColor: 'divider' }}
    >
      <Typography variant="h6" sx={{ fontWeight: 800, color: BRAND, mb: 1 }}>
        {title}
      </Typography>
      <Box sx={{ color: 'text.secondary', fontSize: 15, lineHeight: 1.8 }}>{children}</Box>
    </Paper>
  );
}

/**
 * 中文隐私政策页 /privacy。
 * 说明：收集什么（仅匿名聚合事件）、不收集什么（PII）、如何退出、数据保留与用途。
 */
export default function PrivacyPage() {
  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, color: BRAND }}>
        隐私政策
      </Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: 0.5, mb: 3 }}>
        最后更新：2026-08-20 · SpikeNotes（尖峰笔记）
      </Typography>

      <Section title="1. 我们收集什么">
        <p>
          我们<strong>仅收集匿名、聚合的使用统计</strong>，用于改进产品与展示真实学习数据（例如大学申请素材）。具体可能包括：
        </p>
        <ul>
          <li>页面访问事件（pageview）；</li>
          <li>学习行为事件（背词、测验对错），仅含学科类别等聚合维度；</li>
          <li>一个<strong>不可逆</strong>的粗略来源标识（对引荐来源域名做 SHA-256 哈希后截断前 16 位），仅用于粗略来源聚合，无法反推到个人。</li>
        </ul>
      </Section>

      <Section title="2. 我们不收集什么（重要）">
        <p>我们<strong>绝不收集任何个人身份信息（PII）</strong>，包括但不限于：</p>
        <ul>
          <li>姓名、邮箱、手机号、学校等可直接识别个人的信息；</li>
          <li>精确的 IP 地址或设备 ID（统计链路<strong>不读取、不存储</strong>请求 IP；留言接口读取 IP 仅用于防刷限流，随留言 90 天后自动删除，<strong>不用于识别或追踪个人</strong>）；</li>
          <li>可定位到个人的浏览轨迹、跨站追踪 Cookie。</li>
        </ul>
        <p>本站主要面向未成年学生，因此采取<strong>纯匿名聚合</strong>策略，最大限度保护未成年人隐私。</p>
        <p><strong>唯一例外：</strong>你在「客服帮助」页<strong>主动提交</strong>的留言（称呼 / 联系方式 / 内容），详见下方第 5 节。</p>
      </Section>

      <Section title="3. 如何退出 / 拒绝统计">
        <p>你在首次访问时会看到底部的同意条幅：</p>
        <ul>
          <li>点击「<strong>允许匿名统计</strong>」→ 前端才会向统计接口发送匿名事件；</li>
          <li>点击「<strong>拒绝</strong>」→ 完全不发送；</li>
          <li>你的选择保存在浏览器本地的 <code>localStorage.spike_consent</code> 中。</li>
        </ul>
        <p>
          你也可以随时在浏览器开发者工具中清除 <code>spike_consent</code> 键，或清除站点数据，即可重新选择。此外，若你的浏览器/系统启用了
          「Do Not Track（请勿追踪）」，我们会自动尊重并丢弃统计事件。
        </p>
      </Section>

      <Section title="4. 数据保留与用途">
        <p>
          <strong>用途：</strong>匿名数据仅用于（1）产品功能与体验改进；（2）以真实、可审计的方式展示 SpikeNotes 的学习影响力（如大学申请素材）。
        </p>
        <p>
          <strong>保留：</strong>当前 MVP 阶段数据暂存于 Serverless 临时存储，可能随实例冷启动被清空，且不保留超过必要时长。我们<strong>不会</strong>将匿名数据出售或提供给第三方广告商。生产环境将迁移至受控的持久数据库，并仅保留聚合结果。
        </p>
        <p>
          <strong>真实性承诺：</strong>用于展示的看板数据（/stats）均为真实匿名聚合，绝不编造。招生官如需验证，可查看公开看板及其数据来源说明。
        </p>
      </Section>

      <Section title="5. 留言功能（唯一例外）">
        <p>
          当你在「客服帮助」页主动提交留言时，我们会收集你<strong>自愿填写</strong>的信息：称呼、联系方式（邮箱或微信号）、留言正文。
          这属于你主动提供的内容，<strong>仅用于回复你的留言</strong>，不用于任何其他目的。
        </p>
        <ul>
          <li>留言存储于 Serverless 键值存储，保留 90 天后自动删除；</li>
          <li>新留言会通过第三方通知服务（企业微信 / 腾讯）实时提醒站长，以便及时回复你；</li>
          <li>站长不会将你的联系方式分享给任何第三方，也不会用于营销；</li>
          <li>你随时可通过「客服帮助」页留言，要求删除你的历史留言。</li>
        </ul>
      </Section>

      <Section title="6. 联系我们">
        <p>如果你对隐私有任何疑问，可通过网站「客服帮助」页联系我们。我们会尽快回应。</p>
      </Section>
    </Container>
  );
}
