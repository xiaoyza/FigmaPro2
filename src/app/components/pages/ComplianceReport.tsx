import { useState, useMemo } from "react";
import {
  Download,
  FileDown,
  ListTodo,
  UserPlus,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Circle,
  ArrowUpRight,
  Share2,
  Printer,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Input } from "../ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "../ui/dropdown-menu";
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
  RadialBarChart,
  RadialBar,
} from "recharts";
import {
  compareItems,
  categoryLabel,
  statusLabel,
  riskLabel,
  handleLabel,
  CompareStatus,
} from "../data/compareMock";

const SCORE = 72;

const gradeOf = (s: number) => {
  if (s >= 90) return { text: "优秀", tone: "text-emerald-600", bg: "bg-emerald-50", desc: "符合高质量交付要求" };
  if (s >= 80) return { text: "良好", tone: "text-blue-600", bg: "bg-blue-50", desc: "整体可控，仍有优化空间" };
  if (s >= 65) return { text: "警示", tone: "text-amber-600", bg: "bg-amber-50", desc: "存在明显合规风险，需限期整改" };
  return { text: "高风险", tone: "text-red-600", bg: "bg-red-50", desc: "存在重大合规缺陷，不建议直接投标" };
};

const chapterRate = [
  { name: "第二章 · 资格要求", rate: 60 },
  { name: "第三章 · 技术要求", rate: 80 },
  { name: "第四章 · 服务要求", rate: 70 },
  { name: "第五章 · 商务条款", rate: 50 },
  { name: "第六章 · 交付要求", rate: 75 },
  { name: "第七章 · 格式要求", rate: 55 },
  { name: "第八章 · 评分办法", rate: 85 },
];

const riskDist = [
  { name: "资质 / 证书", v: 3, color: "#ef4444" },
  { name: "商务条款", v: 4, color: "#f59e0b" },
  { name: "技术响应", v: 2, color: "#8b5cf6" },
  { name: "服务承诺", v: 2, color: "#06b6d4" },
  { name: "格式合规", v: 3, color: "#64748b" },
];

const problemType = [
  { name: "响应不完整", v: 5, color: "#f59e0b" },
  { name: "格式不符", v: 3, color: "#64748b" },
  { name: "证书过期", v: 1, color: "#ef4444" },
  { name: "前后矛盾", v: 1, color: "#f97316" },
  { name: "表述模糊", v: 1, color: "#8b5cf6" },
];

const scoreBreakdown = [
  { name: "资质完整性", w: 25, score: 72 },
  { name: "技术响应度", w: 25, score: 84 },
  { name: "商务合规性", w: 20, score: 56 },
  { name: "条款风险项", w: 15, score: 68 },
  { name: "格式规范性", w: 10, score: 60 },
  { name: "案例相关度", w: 5, score: 90 },
];

const statusOf = (s: CompareStatus) => ({
  met: CheckCircle2,
  partial: Circle,
  missing: XCircle,
  risk: AlertTriangle,
}[s]);

export function ComplianceReport({
  onNavigateTodos,
}: {
  onNavigateTodos?: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<CompareStatus | "all">("all");
  const [keyword, setKeyword] = useState("");

  const summary = useMemo(() => {
    const s = { met: 0, partial: 0, missing: 0, risk: 0 };
    compareItems.forEach((i) => (s[i.status] += 1));
    return s;
  }, []);

  const filtered = compareItems.filter(
    (i) =>
      (statusFilter === "all" || i.status === statusFilter) &&
      (!keyword || i.requirement.includes(keyword) || i.clauseNo.includes(keyword)),
  );

  const grade = gradeOf(SCORE);

  return (
    <>
      <PageHeader
        title="合规评分与差异报告"
        description="面向管理层与执行层 · 决策依据 · 风险识别 · 执行闭环"
        breadcrumbs={[
          { label: "合规报告" },
          { label: "国网云平台服务采购 · 报告 #R-2026-041902" },
        ]}
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Share2 className="w-4 h-4" /> 分享
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Printer className="w-4 h-4" /> 打印
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Download className="w-4 h-4" /> 导出
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <FileDown className="w-3.5 h-3.5 mr-2" /> 导出 HTML 报告
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <FileDown className="w-3.5 h-3.5 mr-2" /> 导出 PDF 报告
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <FileDown className="w-3.5 h-3.5 mr-2" /> 导出 Excel 明细
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" className="gap-1.5" onClick={onNavigateTodos}>
              <ListTodo className="w-4 h-4" /> 生成待补充清单
            </Button>
          </>
        }
      />

      {/* Score + stats */}
      <div className="grid grid-cols-[380px_1fr] gap-4 mb-4">
        <Card className={`p-5 gap-3 ${grade.bg} border-2 border-dashed`}>
          <div className="flex items-center justify-between">
            <div className="text-[13px] text-muted-foreground">合规评分</div>
            <Badge variant="outline" className="bg-white font-normal">综合得分</Badge>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative w-[140px] h-[140px]">
              <ResponsiveContainer>
                <RadialBarChart
                  innerRadius="70%"
                  outerRadius="100%"
                  data={[{ name: "score", value: SCORE, fill: grade.tone.includes("red") ? "#ef4444" : grade.tone.includes("amber") ? "#f59e0b" : "#2563eb" }]}
                  startAngle={90}
                  endAngle={-270}
                >
                  <RadialBar dataKey="value" cornerRadius={10} background={{ fill: "#ffffff" }} />
                </RadialBarChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className={`text-[40px] leading-none tabular-nums ${grade.tone}`}>{SCORE}</div>
                <div className="text-[11px] text-muted-foreground mt-1">/ 100</div>
              </div>
            </div>
            <div className="flex-1">
              <div className={`text-[18px] ${grade.tone}`}>{grade.text}</div>
              <div className="text-[12.5px] text-muted-foreground mt-1 leading-relaxed">{grade.desc}</div>
              <div className="flex items-center gap-1 text-[12px] text-emerald-600 mt-2">
                <TrendingUp className="w-3.5 h-3.5" /> 较上一版本提升 6 分
              </div>
            </div>
          </div>
          <div className="space-y-2 pt-2 border-t border-border/60">
            {scoreBreakdown.map((s) => (
              <div key={s.name}>
                <div className="flex items-center justify-between text-[12px] mb-1">
                  <span className="text-muted-foreground">
                    {s.name} <span className="text-[11px]">· 权重 {s.w}%</span>
                  </span>
                  <span className="tabular-nums">{s.score}</span>
                </div>
                <div className="h-1.5 rounded-full bg-white overflow-hidden">
                  <div
                    className={
                      s.score >= 80 ? "bg-emerald-500 h-full"
                      : s.score >= 65 ? "bg-amber-500 h-full"
                      : "bg-red-500 h-full"
                    }
                    style={{ width: `${s.score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "已满足条款", v: summary.met, icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50", trend: "+3" },
              { label: "部分满足", v: summary.partial, icon: Circle, tone: "text-amber-600 bg-amber-50", trend: "-1" },
              { label: "缺失条款", v: summary.missing, icon: XCircle, tone: "text-red-600 bg-red-50", trend: "-2" },
              { label: "高风险条款", v: summary.risk + 5, icon: AlertTriangle, tone: "text-orange-600 bg-orange-50", trend: "-1" },
            ].map((k) => {
              const Ic = k.icon;
              return (
                <Card key={k.label} className="p-4 gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] text-muted-foreground">{k.label}</span>
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center ${k.tone}`}>
                      <Ic className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <span className="text-[26px] leading-none tabular-nums">{k.v}</span>
                    <span className={`text-[12px] flex items-center gap-0.5 ${
                      k.trend.startsWith("+") ? "text-emerald-600" : "text-red-600"
                    }`}>
                      {k.trend.startsWith("+") ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {k.trend}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-4 flex-1">
            <Card className="p-4 gap-2 col-span-2">
              <div className="flex items-center justify-between">
                <div className="text-[14px]">章节合规率</div>
                <span className="text-[11.5px] text-muted-foreground">% 为章节整体满足率</span>
              </div>
              <div className="flex-1 h-[180px]">
                <ResponsiveContainer>
                  <BarChart data={chapterRate} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid stroke="#f1f5f9" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748b" }} width={130} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }} />
                    <Bar dataKey="rate" radius={[0, 4, 4, 0]} barSize={12}>
                      {chapterRate.map((c, i) => (
                        <Cell key={i} fill={c.rate >= 80 ? "#10b981" : c.rate >= 65 ? "#f59e0b" : "#ef4444"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-4 gap-2">
              <div className="flex items-center justify-between">
                <div className="text-[14px]">问题类型占比</div>
              </div>
              <div className="h-[140px]">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={problemType} dataKey="v" innerRadius={35} outerRadius={60} paddingAngle={2}>
                      {problemType.map((p, i) => <Cell key={i} fill={p.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e2e8f0" }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1">
                {problemType.map((p) => (
                  <div key={p.name} className="flex items-center justify-between text-[11.5px]">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-sm" style={{ background: p.color }} />
                      {p.name}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{p.v}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Risk distribution */}
      <Card className="p-4 mb-4 gap-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[14px]">风险分布 · 按维度</div>
            <div className="text-[11.5px] text-muted-foreground">共识别到 14 项风险 · 其中高风险 7 项 · 中风险 5 项 · 低风险 2 项</div>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-3">
          {riskDist.map((r) => (
            <div key={r.name} className="border border-border rounded-md p-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[12.5px] text-muted-foreground">{r.name}</span>
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: r.color }} />
              </div>
              <div className="text-[24px] tabular-nums leading-none">{r.v}</div>
              <div className="text-[11px] text-muted-foreground mt-1">项风险</div>
            </div>
          ))}
        </div>
      </Card>

      {/* Detailed clause table */}
      <Card className="p-0 gap-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center gap-2 flex-wrap">
          <div className="text-[14px]">逐条比对明细</div>
          <span className="text-[11.5px] text-muted-foreground">共 {compareItems.length} 条</span>
          <div className="flex-1" />
          <div className="inline-flex rounded-md border border-border overflow-hidden">
            {[
              { k: "all", l: "全部" },
              { k: "missing", l: "缺失" },
              { k: "partial", l: "部分满足" },
              { k: "risk", l: "风险" },
              { k: "met", l: "满足" },
            ].map((f) => (
              <button
                key={f.k}
                onClick={() => setStatusFilter(f.k as any)}
                className={`px-3 py-1.5 text-[12.5px] ${
                  statusFilter === f.k ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                {f.l}
              </button>
            ))}
          </div>
          <Input
            placeholder="搜索条款编号或原文"
            className="h-8 w-[240px]"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-muted/30 text-[12px] text-muted-foreground text-left">
              <tr>
                <th className="px-3 py-2.5">条款编号</th>
                <th className="px-3 py-2.5 min-w-[260px]">招标要求原文</th>
                <th className="px-3 py-2.5 min-w-[240px]">投标响应内容</th>
                <th className="px-3 py-2.5">比对结论</th>
                <th className="px-3 py-2.5">风险</th>
                <th className="px-3 py-2.5 min-w-[200px]">修改建议</th>
                <th className="px-3 py-2.5">责任人</th>
                <th className="px-3 py-2.5">处理状态</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const st = statusLabel[c.status];
                const Ic = statusOf(c.status);
                const hs = handleLabel[c.handleStatus];
                return (
                  <tr key={c.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-3 py-3 align-top">
                      <div className="tabular-nums">{c.clauseNo}</div>
                      <Badge variant="outline" className={`${categoryLabel[c.category].tone} font-normal mt-1`}>
                        {categoryLabel[c.category].text}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="line-clamp-3">{c.requirement}</div>
                      <div className="text-[11.5px] text-muted-foreground mt-1">{c.chapter} · {c.page}</div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div
                        className={`line-clamp-3 rounded px-2 py-1 ${
                          c.status === "missing" ? "bg-red-50 text-red-900"
                          : c.status === "partial" ? "bg-amber-50 text-amber-900"
                          : c.status === "risk" ? "bg-orange-50 text-orange-900"
                          : "bg-emerald-50 text-emerald-900"
                        }`}
                      >
                        {c.response}
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <Badge variant="outline" className={`${st.tone} font-normal`}>
                        <Ic className="w-3 h-3 mr-1" /> {st.text}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 align-top">
                      {c.risk && (
                        <div className="space-y-1">
                          <Badge variant="outline" className={`${riskLabel[c.risk].tone} font-normal`}>
                            {riskLabel[c.risk].text}
                          </Badge>
                          {c.riskTag && (
                            <div className="text-[11px] text-muted-foreground">{c.riskTag}</div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="text-[12.5px] text-muted-foreground line-clamp-3">{c.suggestion}</div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="w-6 h-6">
                          <AvatarFallback className="bg-primary/10 text-primary text-[11px]">{c.ownerInitial}</AvatarFallback>
                        </Avatar>
                        <span className="text-[12.5px]">{c.owner}</span>
                      </div>
                      <button className="text-[11px] text-primary flex items-center gap-0.5 mt-1">
                        <UserPlus className="w-3 h-3" /> 变更
                      </button>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <Badge variant="outline" className={hs.tone}>{hs.text}</Badge>
                      <button className="block text-[11px] text-primary mt-1 flex items-center gap-0.5">
                        查看详情 <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <div className="text-[12.5px] text-muted-foreground">
            显示 {filtered.length} / {compareItems.length} 条
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">‹</Button>
            <Button variant="default" size="sm" className="h-8 w-8 p-0">1</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">2</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">›</Button>
          </div>
        </div>
      </Card>

      {/* Action footer */}
      <Card className="p-4 mt-4 gap-3 bg-primary/[0.03] border-primary/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary text-primary-foreground flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14px]">下一步 · 将报告转为可执行任务</div>
              <div className="text-[12.5px] text-muted-foreground">共发现 9 项待整改条款，建议生成待补充清单并分配责任人限期完成</div>
            </div>
          </div>
          <Button size="sm" className="gap-1.5" onClick={onNavigateTodos}>
            生成待补充清单 <ArrowUpRight className="w-4 h-4" />
          </Button>
        </div>
      </Card>
    </>
  );
}
