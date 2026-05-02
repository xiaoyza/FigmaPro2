import {
  FileCheck,
  GitCompareArrows,
  AlertTriangle,
  BookOpen,
  ArrowUpRight,
  Upload,
  FileSearch,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  MoreHorizontal,
  FileText,
} from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Progress } from "../ui/progress";
import { Badge } from "../ui/badge";
import { PageHeader } from "../layout/PageHeader";
import { recentUploads, taskQueue, projects, statusLabel } from "../data/mock";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";

const kpis = [
  {
    label: "待审核模块",
    value: 48,
    trend: "+12",
    trendUp: true,
    icon: FileCheck,
    tone: "text-blue-600 bg-blue-50",
    hint: "较上周",
  },
  {
    label: "待处理比对任务",
    value: 13,
    trend: "-3",
    trendUp: false,
    icon: GitCompareArrows,
    tone: "text-violet-600 bg-violet-50",
    hint: "较昨日",
  },
  {
    label: "高风险条款项",
    value: 27,
    trend: "+5",
    trendUp: true,
    icon: AlertTriangle,
    tone: "text-red-600 bg-red-50",
    hint: "需紧急处理",
  },
  {
    label: "知识库模块总数",
    value: "2,386",
    trend: "+184",
    trendUp: true,
    icon: BookOpen,
    tone: "text-emerald-600 bg-emerald-50",
    hint: "本月新增",
  },
];

const riskData = [
  { name: "资质条款", 高: 8, 中: 12, 低: 22 },
  { name: "商务条款", 高: 5, 中: 14, 低: 28 },
  { name: "技术参数", 高: 11, 中: 18, 低: 15 },
  { name: "服务要求", 高: 3, 中: 9, 低: 24 },
  { name: "合同条款", 高: 6, 中: 11, 低: 19 },
];

const moduleShare = [
  { name: "商务模块", value: 684, color: "#2563eb" },
  { name: "技术方案", value: 912, color: "#7c3aed" },
  { name: "项目管理", value: 342, color: "#0891b2" },
  { name: "资质文件", value: 268, color: "#059669" },
  { name: "合规条款", value: 180, color: "#d97706" },
];

export function Dashboard({ onOpenProject }: { onOpenProject: (id: string) => void }) {
  return (
    <>
      <PageHeader
        title="工作台"
        description="概览投标任务、文档解析进度与知识库沉淀情况"
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5">
              <FileText className="w-4 h-4" /> 导出日报
            </Button>
            <Button size="sm" className="gap-1.5">
              <Upload className="w-4 h-4" /> 上传招标文件
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-4 mb-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label} className="p-4 gap-3">
              <div className="flex items-start justify-between">
                <span className="text-[12.5px] text-muted-foreground">{k.label}</span>
                <div className={`w-8 h-8 rounded-md flex items-center justify-center ${k.tone}`}>
                  <Icon className="w-[18px] h-[18px]" />
                </div>
              </div>
              <div className="flex items-end justify-between">
                <div className="text-[26px] leading-none">{k.value}</div>
                <div
                  className={`flex items-center gap-0.5 text-[12px] ${
                    k.trendUp ? "text-emerald-600" : "text-red-600"
                  }`}
                >
                  {k.trendUp ? (
                    <TrendingUp className="w-3.5 h-3.5" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" />
                  )}
                  {k.trend}
                </div>
              </div>
              <div className="text-[11.5px] text-muted-foreground">{k.hint}</div>
            </Card>
          );
        })}
      </div>

      {/* Quick actions */}
      <Card className="p-4 mb-5 gap-3">
        <div className="flex items-center justify-between">
          <div className="text-[14px]">快捷入口</div>
          <span className="text-[12px] text-muted-foreground">常用操作 · 一键发起</span>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: "上传招标文件", desc: "自动解析并建立模块索引", icon: Upload, tone: "bg-blue-50 text-blue-600" },
            { label: "发起比对任务", desc: "与历史投标文件差异分析", icon: GitCompareArrows, tone: "bg-violet-50 text-violet-600" },
            { label: "进入知识库", desc: "检索可复用应答内容", icon: BookOpen, tone: "bg-emerald-50 text-emerald-600" },
            { label: "查看合规报告", desc: "审阅风险项与整改建议", icon: ShieldCheck, tone: "bg-amber-50 text-amber-600" },
          ].map((a) => {
            const Icon = a.icon;
            return (
              <button
                key={a.label}
                className="flex items-center gap-3 rounded-md border border-border p-3 hover:border-primary/50 hover:bg-primary/[0.02] transition-colors text-left"
              >
                <div className={`w-9 h-9 rounded-md flex items-center justify-center ${a.tone}`}>
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px]">{a.label}</div>
                  <div className="text-[11.5px] text-muted-foreground truncate">{a.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-4 mb-5">
        <Card className="col-span-2 p-4 gap-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[14px]">风险分布 · 近 30 天</div>
              <div className="text-[12px] text-muted-foreground">按条款类型统计风险等级数量</div>
            </div>
            <div className="flex items-center gap-3 text-[12px]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-500" /> 高
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> 中
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> 低
              </span>
            </div>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer>
              <BarChart data={riskData} barGap={4}>
                <CartesianGrid stroke="#f1f5f9" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip
                  cursor={{ fill: "rgba(0,0,0,0.03)" }}
                  contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }}
                />
                <Bar dataKey="高" fill="#ef4444" radius={[3, 3, 0, 0]} barSize={16} />
                <Bar dataKey="中" fill="#f59e0b" radius={[3, 3, 0, 0]} barSize={16} />
                <Bar dataKey="低" fill="#10b981" radius={[3, 3, 0, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 gap-3">
          <div className="flex items-center justify-between">
            <div className="text-[14px]">模块分类占比</div>
            <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="h-[180px]">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={moduleShare} dataKey="value" innerRadius={42} outerRadius={70} paddingAngle={2}>
                  {moduleShare.map((d, i) => (
                    <Cell key={i} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5">
            {moduleShare.map((m) => (
              <div key={m.name} className="flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm" style={{ background: m.color }} />
                  {m.name}
                </span>
                <span className="text-muted-foreground tabular-nums">{m.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Lower row */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-2 p-4 gap-3">
          <div className="flex items-center justify-between">
            <div className="text-[14px]">最近上传文档</div>
            <Button variant="ghost" size="sm" className="text-primary h-7">
              查看全部 <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
            </Button>
          </div>
          <div className="rounded-md border border-border overflow-hidden">
            <table className="w-full text-[13px]">
              <thead className="bg-muted/40">
                <tr className="text-left text-[12px] text-muted-foreground">
                  <th className="px-3 py-2.5">文件名</th>
                  <th className="px-3 py-2.5">类型</th>
                  <th className="px-3 py-2.5">上传人</th>
                  <th className="px-3 py-2.5">大小</th>
                  <th className="px-3 py-2.5">时间</th>
                </tr>
              </thead>
              <tbody>
                {recentUploads.map((f, i) => (
                  <tr key={i} className="border-t border-border hover:bg-muted/30">
                    <td className="px-3 py-2.5 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span className="truncate max-w-[260px]">{f.name}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <Badge variant="outline" className="font-normal">{f.type}</Badge>
                    </td>
                    <td className="px-3 py-2.5">{f.by}</td>
                    <td className="px-3 py-2.5 text-muted-foreground tabular-nums">{f.size}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{f.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="text-[14px] mt-2">最近项目</div>
          <div className="space-y-2">
            {projects.slice(0, 4).map((p) => {
              const st = statusLabel[p.status];
              return (
                <button
                  key={p.id}
                  onClick={() => onOpenProject(p.id)}
                  className="w-full flex items-center gap-3 border border-border rounded-md p-3 hover:border-primary/40 hover:bg-primary/[0.02] text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] truncate">{p.name}</div>
                    <div className="text-[11.5px] text-muted-foreground mt-0.5">
                      {p.client} · 截止 {p.deadline} · 负责人 {p.owner}
                    </div>
                  </div>
                  <div className="w-[140px]">
                    <div className="flex items-center justify-between text-[11.5px] mb-1">
                      <span className="text-muted-foreground">进度</span>
                      <span className="tabular-nums">{p.progress}%</span>
                    </div>
                    <Progress value={p.progress} className="h-1.5" />
                  </div>
                  <Badge variant="outline" className={`${st.tone} shrink-0`}>{st.text}</Badge>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-4 gap-3">
          <div className="flex items-center justify-between">
            <div className="text-[14px]">任务进度</div>
            <span className="text-[11.5px] text-muted-foreground">实时刷新</span>
          </div>
          <div className="space-y-3">
            {taskQueue.map((t, i) => (
              <div key={i} className="border border-border rounded-md p-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-[12.5px] truncate pr-2">{t.name}</div>
                  <Badge
                    variant="outline"
                    className={
                      t.status === "running"
                        ? "bg-blue-50 text-blue-700 border-blue-200"
                        : t.status === "done"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }
                  >
                    {t.status === "running" ? "进行中" : t.status === "done" ? "已完成" : "排队中"}
                  </Badge>
                </div>
                <Progress value={t.progress} className="h-1.5" />
                <div className="flex items-center justify-between text-[11.5px] text-muted-foreground mt-1.5">
                  <span>{t.progress}%</span>
                  <span>{t.eta}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="border border-dashed border-border rounded-md p-3 flex items-center gap-2 hover:bg-muted/30 cursor-pointer">
            <FileSearch className="w-4 h-4 text-muted-foreground" />
            <span className="text-[12.5px] text-muted-foreground">前往「文件解析」查看所有任务</span>
          </div>
        </Card>
      </div>
    </>
  );
}
