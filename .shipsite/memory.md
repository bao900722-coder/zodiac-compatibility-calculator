# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
- 2026-12-12 · 暂不做中国生肖配对内容线：站点面向海外市场，只做西方十二星座（zodiac signs）配对。后续方案、页面和增长计划都不要加入生肖/shengxiao 页面。 — owner's words: "先不需要中国的吧，这个是面向海外市场的" — why: 所有者在方案阶段的范围指示：mycompatibility.org 研究里提出的「生肖配对差异化」先不采纳，其余打法（配对矩阵、批量配对页、免费工具+付费报告、编辑署名信任页）照常借鉴。 (from dijiang:turn_c5daf5d5d5ed4286b311)

## Never do
_(none yet)_

## Product decisions
- 2026-12-12 · 竞品结果页的转化与信任细节：Deep Dive 报告用双方名字个性化（结账页显示「wangxixi & wangbao · Aquarius & Virgo」）、署名「MyCompatibility Editorial Team」+ 发布日期、Stripe 托管支付（站方不碰卡号）、几小时内邮件送达私人链接+可打印 PDF、退款政策声明、相关配对卡片带百分比（同相位角度的星座对互链）、每个结果页尾部有 FAQ。整体分数口径：六维度分数在 — why: 主人贴的是完整结果页含结账流程，这些细节决定我们结果页的转化设计和信任元素，比单纯的内容结构更值得对标。 (from dijiang:turn_4ad75bcf2c4b4a15bd50)
- 2026-12-12 · 竞品 mycompatibility.org 的配对结果页结构（主人已贴全文）：标题含双方星座、整体匹配百分比、六维度分数（爱情/沟通/信任/情感/价值观/性与亲密）、概述（相位角度开头）、每维度两段分析、优势/挑战/恋爱建议、Deep Dive $16.99 一次性付费报告入口（9章、邮件送达）、相关配对卡片（带百分比）、FAQ。写我们的结果页时可对标此结构，并加生肖差异化。 — why: 主人主动贴出竞品结果页全文，明显是希望我们的结果页参考这个信息结构。 (from dijiang:turn_4ad75bcf2c4b4a15bd50)

## Open issues
- 2026-12-12 · Design-stage render gate rejected route "/" ("not a route of this site") while the design brief requires drawing the home's first screen; the owner's browser daily allowance was also spent, so no render could run anyway. — why: render_draft returned "pages: / is not a route of this site" then "owner_browser_unavailable:daily_allowance_spent"; next run should retry the home render when the browser allowance resets, and check whether the route whitelist bug persists. (from run_e36a735c-207-design)

## Lessons
_(none yet)_
