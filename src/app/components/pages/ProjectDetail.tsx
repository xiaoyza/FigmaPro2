import {
  ArrowLeft,
  Calendar,
  Building2,
  Briefcase,
  Users,
  Plus,
  Upload,
  GitCompareArrows,
  ShieldCheck,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSearch,
  Download,
  MoreHorizontal,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Progress } from "../ui/progress";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import { projects, statusLabel, riskLabel } from "../data/mock";

export function ProjectDetail({
  projectId,
  onBack,
  onNavigateList,
}: {
  projectId: string;
  onBack: () => void;
  onNavigateList: () => void;
}) {
  const project = projects.find((p) => p.id === projectId) || projects[0];
  const st = statusLabel[project.status];
  const rk = riskLabel[project.riskLevel];

  const members = [
    { name: "李思远", role: "商务负责人", initial: "李" },
    { name: "王雅芝", role: "技术方案", initial: "王" },
    { name: "陈磊", role: "项目经理", initial: "陈" },
    { name: "张敏", role: "法务合规", initial: "张" },
    { name: "刘彦", role: "资质整理", initial: "刘" },
  ];

  const docs = [
    { name: "招标文件-正文-终稿.pdf", size: "8.4 MB", type: "招标文件", time: "2026-04-18 10:24", status: "已解析" },
    { name: "技术需求附件 A.docx", size: "3.1 MB", type: "技术附件", time: "2026-04-18 10:28", status: "已解析" },
    { name: "商务条款附件 B.docx", size: "1.6 MB", type: "商务附件", time: "2026-04-18 11:02", status: "解析中" },
    { name: "资质要求清单.xlsx", size: "0.4 MB", type: "资质清单", time: "2026-04-18 11:05", status: "已解析" },
    { name: "我方应答-技术方案 v1.docx", size: "5.8 MB", type: "应答文件", time: "2026-04-20 15:41", status: "待审核" },
  ];

  const parseLog = [
    { t: "招标文件拆章解析完成，识别 126 个条款", time: "04-18 10:26", tone: "ok" },
    { t: "自动匹配知识库 86 处可复用内容", time: "04-18 10:31", tone: "ok" },
    { t: "资质条款识别出 3 项硬性要求缺失", time: "04-18 10:34", tone: "warn" },
    { t: "发起技术参数对比任务", time: "04-19 09:12", tone: "info" },
    { t: "比对结果：12 项参数差异、4 项不满足", time: "04-19 09:44", tone: "warn" },
  ];

  const reviews = [
    { who: "张敏（法务合规）", act: "通过合同条款 4.2 - 4.5", time: "04-21 14:22", ok: true },
    { who: "王雅芝（技术方案）", act: "驳回「系统可用性 99.99%」条款，建议复核", time: "04-21 11:08", ok: false },
    { who: "陈磊（项目经理）", act: "指派资质清单整理任务给 刘彦", time: "04-20 16:40", ok: true },
    { who: "李思远（商务负责人）", act: "确认报价策略与利润率预算", time: "04-20 09:15", ok: true },
  ];

  const compares = [
    { name: "与 2025 年工行风控项目投标书", sim: 78, diff: 24, time: "04-19 09:44", status: "已完成" },
    { name: "与 2024 年国网调度项目投标书", sim: 64, diff: 41, time: "04-19 10:12", status: "已完成" },
    { name: "与标准应答模板 v2.3", sim: 82, diff: 18, time: "04-20 11:30", status: "已完成" },
  ];

  const reports = [
    { name: "合规审核报告 · 初版", date: "2026-04-19", owner: "张敏", score: 72 },
    { name: "技术参数比对报告", date: "2026-04-19", owner: "王雅芝", score: 84 },
    { name: "商务条款风险提示", date: "2026-04-20", owner: "李思远", score: 68 },
  ];

  const todos = [
    { t: "补充《ISO 27001 信息安全认证》扫描件", level: "high" },
    { t: "澄清技术参数 3.2.7 「容灾恢复 RTO ≤ 15 分钟」", level: "high" },
    { t: "核对投标保证金银行回单", level: "medium" },
    { t: "整理近三年类似案例 3 项", level: "medium" },
    { t: "调整报价分项表格式", level: "low" },
  ];

  const risks = [
    { t: "资质项：安防工程承包一级不满足", level: "high" },
    { t: "商务项：付款条件与我方标准偏离", level: "high" },
    { t: "技术项：业务连续性章节缺失", level: "medium" },
    { t: "交付项：实施周期紧张，仅 45 天", level: "medium" },
  ];

  return (
    <>
      <PageHeader
        title={project.name}
        breadcrumbs={[
          { label: "项目管理", onClick: onNavigateList },
          { label: project.code },
        ]}
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={onBack}>
              <ArrowLeft className="w-4 h-4" /> 返回
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
              <GitCompareArrows className="w-4 h-4" /> 发起比对
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
              <ShieldCheck className="w-4 h-4" /> 生成合规报告
            </Button>
            <Button size="sm" className="gap-1.5">
              <Upload className="w-4 h-4" /> 上传文档
            </Button>
          </>
        }
      />

      {/* Project basic info */}
      <Card className="p-5 mb-4 gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className={st.tone}>{st.text}</Badge>
              <Badge variant="outline" className={rk.tone}>{rk.text}</Badge>
              <Badge variant="outline" className="font-normal">{project.industry}</Badge>
              <span className="text-[12px] text-muted-foreground">编号 {project.code}</span>
            </div>
            <div className="grid grid-cols-4 gap-5 text-[13px]">
              <div className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-[11.5px] text-muted-foreground">客户名称</div>
                  <div>{project.client}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-[11.5px] text-muted-foreground">投标截止</div>
                  <div className="tabular-nums">{project.deadline} 17:00</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Briefcase className="w-4 h-4 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-[11.5px] text-muted-foreground">项目预算</div>
                  <div>{project.budget}</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Users className="w-4 h-4 text-muted-foreground mt-0.5" />
                <div>
                  <div className="text-[11.5px] text-muted-foreground">团队规模</div>
                  <div>{members.length} 人协同</div>
                </div>
              </div>
            </div>
          </div>

          <div className="w-[280px] shrink-0 rounded-md border border-border p-4">
            <div className="flex items-center justify-between text-[12.5px] mb-2">
              <span className="text-muted-foreground">整体进度</span>
              <span className="tabular-nums">{project.progress}%</span>
            </div>
            <Progress value={project.progress} className="h-2" />
            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              <div>
                <div className="text-[18px] tabular-nums">14</div>
                <div className="text-[11px] text-muted-foreground">文档</div>
              </div>
              <div>
                <div className="text-[18px] tabular-nums">86</div>
                <div className="text-[11px] text-muted-foreground">应答模块</div>
              </div>
              <div>
                <div className="text-[18px] tabular-nums text-red-600">7</div>
                <div className="text-[11px] text-muted-foreground">高风险</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-3 border-t border-border">
          <span className="text-[12.5px] text-muted-foreground mr-1">项目成员</span>
          <div className="flex -space-x-1.5">
            {members.map((m) => (
              <Avatar key={m.name} className="w-7 h-7 border-2 border-card">
                <AvatarFallback className="bg-primary/10 text-primary text-[11px]">{m.initial}</AvatarFallback>
              </Avatar>
            ))}
          </div>
          <Button variant="outline" size="sm" className="h-7 gap-1 ml-1">
            <Plus className="w-3.5 h-3.5" /> 添加成员
          </Button>
        </div>
      </Card>

      {/* Main content */}
      <div className="grid grid-cols-4 gap-4">
        <div className="col-span-3">
          <Card className="p-0 gap-0">
            <Tabs defaultValue="docs">
              <div className="border-b border-border px-4">
                <TabsList className="bg-transparent p-0 h-auto gap-1">
                  <TabsTrigger value="docs" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary border-b-2 border-transparent rounded-none px-3 py-2.5 text-[13px]">
                    文档列表
                  </TabsTrigger>
                  <TabsTrigger value="parse" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary border-b-2 border-transparent rounded-none px-3 py-2.5 text-[13px]">
                    解析记录
                  </TabsTrigger>
                  <TabsTrigger value="review" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary border-b-2 border-transparent rounded-none px-3 py-2.5 text-[13px]">
                    审核记录
                  </TabsTrigger>
                  <TabsTrigger value="compare" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary border-b-2 border-transparent rounded-none px-3 py-2.5 text-[13px]">
                    比对任务
                  </TabsTrigger>
                  <TabsTrigger value="report" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary border-b-2 border-transparent rounded-none px-3 py-2.5 text-[13px]">
                    历史报告
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="docs" className="p-4 mt-0">
                <div className="rounded-md border border-border overflow-hidden">
                  <table className="w-full text-[13px]">
                    <thead className="bg-muted/40 text-[12px] text-muted-foreground text-left">
                      <tr>
                        <th className="px-3 py-2.5">文件名</th>
                        <th className="px-3 py-2.5">类型</th>
                        <th className="px-3 py-2.5">大小</th>
                        <th className="px-3 py-2.5">上传时间</th>
                        <th className="px-3 py-2.5">状态</th>
                        <th className="px-3 py-2.5 w-8"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {docs.map((d, i) => (
                        <tr key={i} className="border-t border-border hover:bg-muted/30">
                          <td className="px-3 py-2.5 flex items-center gap-2">
                            <FileText className="w-4 h-4 text-muted-foreground" />
                            <span className="truncate">{d.name}</span>
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant="outline" className="font-normal">{d.type}</Badge>
                          </td>
                          <td className="px-3 py-2.5 tabular-nums text-muted-foreground">{d.size}</td>
                          <td className="px-3 py-2.5 text-muted-foreground tabular-nums">{d.time}</td>
                          <td className="px-3 py-2.5">
                            <Badge
                              variant="outline"
                              className={
                                d.status === "已解析"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : d.status === "解析中"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : "bg-amber-50 text-amber-700 border-amber-200"
                              }
                            >
                              {d.status}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5">
                            <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </TabsContent>

              <TabsContent value="parse" className="p-4 mt-0">
                <ol className="relative border-l-2 border-border ml-2 space-y-4 py-2">
                  {parseLog.map((l, i) => (
                    <li key={i} className="pl-4 relative">
                      <span
                        className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full border-2 border-card ${
                          l.tone === "ok"
                            ? "bg-emerald-500"
                            : l.tone === "warn"
                            ? "bg-amber-500"
                            : "bg-blue-500"
                        }`}
                      />
                      <div className="text-[13px]">{l.t}</div>
                      <div className="text-[11.5px] text-muted-foreground mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {l.time}
                      </div>
                    </li>
                  ))}
                </ol>
              </TabsContent>

              <TabsContent value="review" className="p-4 mt-0 space-y-2">
                {reviews.map((r, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-md border border-border">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        r.ok ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                      }`}
                    >
                      {r.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
                    </div>
                    <div className="flex-1">
                      <div className="text-[13px]">{r.act}</div>
                      <div className="text-[11.5px] text-muted-foreground mt-0.5">
                        {r.who} · {r.time}
                      </div>
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="compare" className="p-4 mt-0 space-y-2">
                {compares.map((c, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-md border border-border">
                    <div className="w-9 h-9 rounded-md bg-violet-50 text-violet-600 flex items-center justify-center">
                      <GitCompareArrows className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] truncate">{c.name}</div>
                      <div className="text-[11.5px] text-muted-foreground">{c.time} · {c.status}</div>
                    </div>
                    <div className="flex items-center gap-4 text-[12.5px]">
                      <div className="text-right">
                        <div className="text-muted-foreground text-[11px]">相似度</div>
                        <div className="text-emerald-600 tabular-nums">{c.sim}%</div>
                      </div>
                      <div className="text-right">
                        <div className="text-muted-foreground text-[11px]">差异项</div>
                        <div className="text-amber-600 tabular-nums">{c.diff}</div>
                      </div>
                      <Button size="sm" variant="outline" className="h-8">查看</Button>
                    </div>
                  </div>
                ))}
              </TabsContent>

              <TabsContent value="report" className="p-4 mt-0 space-y-2">
                {reports.map((r, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-md border border-border">
                    <div className="w-9 h-9 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                      <FileSearch className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="text-[13px]">{r.name}</div>
                      <div className="text-[11.5px] text-muted-foreground">
                        {r.date} · 生成人 {r.owner}
                      </div>
                    </div>
                    <div className="text-right mr-2">
                      <div className="text-[11px] text-muted-foreground">合规评分</div>
                      <div
                        className={`tabular-nums ${
                          r.score >= 80 ? "text-emerald-600" : r.score >= 70 ? "text-amber-600" : "text-red-600"
                        }`}
                      >
                        {r.score} 分
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="h-8 gap-1">
                      <Download className="w-3.5 h-3.5" /> 下载
                    </Button>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        {/* Right panel */}
        <div className="col-span-1 space-y-4">
          <Card className="p-4 gap-3">
            <div className="flex items-center justify-between">
              <div className="text-[14px] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-500" /> 项目风险摘要
              </div>
              <span className="text-[11.5px] text-red-600">4 项</span>
            </div>
            <ul className="space-y-2">
              {risks.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-[12.5px]">
                  <span
                    className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                      r.level === "high" ? "bg-red-500" : "bg-amber-500"
                    }`}
                  />
                  <span>{r.t}</span>
                </li>
              ))}
            </ul>
            <Button variant="outline" size="sm" className="h-8 w-full">查看完整风险报告</Button>
          </Card>

          <Card className="p-4 gap-3">
            <div className="flex items-center justify-between">
              <div className="text-[14px]">待补充事项</div>
              <span className="text-[11.5px] text-muted-foreground">{todos.length} 项</span>
            </div>
            <ul className="space-y-2.5">
              {todos.map((t, i) => (
                <li key={i} className="flex items-start gap-2 text-[12.5px]">
                  <span
                    className={`mt-0.5 px-1.5 py-0.5 rounded text-[10.5px] shrink-0 ${
                      t.level === "high"
                        ? "bg-red-50 text-red-700"
                        : t.level === "medium"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {t.level === "high" ? "紧急" : t.level === "medium" ? "重要" : "一般"}
                  </span>
                  <span className="flex-1">{t.t}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className="p-4 gap-3">
            <div className="text-[14px]">关键时间节点</div>
            <ul className="space-y-2.5 text-[12.5px]">
              <li className="flex justify-between">
                <span className="text-muted-foreground">文件获取</span>
                <span className="tabular-nums">2026-04-18</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">澄清截止</span>
                <span className="tabular-nums">2026-04-28</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">内部评审</span>
                <span className="tabular-nums">2026-05-04</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">投标截止</span>
                <span className="tabular-nums text-red-600">2026-05-08 17:00</span>
              </li>
              <li className="flex justify-between">
                <span className="text-muted-foreground">开标时间</span>
                <span className="tabular-nums">2026-05-09 09:30</span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
