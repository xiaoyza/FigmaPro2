import { useState, useMemo } from "react";
import {
  GitCompareArrows,
  Filter,
  Search,
  FileText,
  ShieldAlert,
  MapPin,
  Wand2,
  ArrowRight,
  ChevronRight,
  Download,
  RefreshCcw,
  ListChecks,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Circle,
  Layers,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import {
  CompareItem,
  CompareStatus,
  ReqCategory,
  compareItems,
  categoryLabel,
  statusLabel,
  riskLabel,
} from "../data/compareMock";

const statusSummary = (items: CompareItem[]) => {
  const s = { met: 0, partial: 0, missing: 0, risk: 0 };
  items.forEach((i) => (s[i.status] += 1));
  return s;
};

const statusIcon: Record<CompareStatus, any> = {
  met: CheckCircle2,
  partial: Circle,
  missing: XCircle,
  risk: AlertTriangle,
};

export function Compare({ onNavigateReport }: { onNavigateReport?: () => void }) {
  const [status, setStatus] = useState<CompareStatus | "all">("all");
  const [category, setCategory] = useState<ReqCategory | "all">("all");
  const [chapter, setChapter] = useState<string>("all");
  const [keyword, setKeyword] = useState("");
  const [selected, setSelected] = useState<CompareItem | null>(compareItems[0]);

  const filtered = useMemo(() => {
    return compareItems.filter(
      (i) =>
        (status === "all" || i.status === status) &&
        (category === "all" || i.category === category) &&
        (chapter === "all" || i.chapter === chapter) &&
        (!keyword || i.requirement.includes(keyword) || i.response.includes(keyword) || i.clauseNo.includes(keyword)),
    );
  }, [status, category, chapter, keyword]);

  const summary = statusSummary(compareItems);
  const chapters = Array.from(new Set(compareItems.map((i) => i.chapter)));

  return (
    <>
      <PageHeader
        title="文档智能比对与合规审核"
        description="招标文件要求 ↔ 投标文件响应 · 逐条比对 · 风险识别 · 修改建议"
        breadcrumbs={[
          { label: "文档比对" },
          { label: "国网云平台服务采购 · 比对任务 #C-2026-041802" },
        ]}
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5">
              <RefreshCcw className="w-4 h-4" /> 重新比对
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="w-4 h-4" /> 导出差异
            </Button>
            <Button size="sm" className="gap-1.5" onClick={onNavigateReport}>
              <ShieldAlert className="w-4 h-4" /> 生成合规报告
            </Button>
          </>
        }
      />

      {/* Summary bar */}
      <Card className="p-4 mb-4 gap-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-5">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-md bg-primary/10 text-primary flex items-center justify-center">
                <GitCompareArrows className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[13.5px]">比对任务 · 已完成</div>
                <div className="text-[11.5px] text-muted-foreground">2026-04-19 09:44 · 耗时 12 分钟 · 共 15 条要求</div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            {[
              { k: "met", label: "满足", count: summary.met, color: "text-emerald-600", dot: "bg-emerald-500" },
              { k: "partial", label: "部分满足", count: summary.partial, color: "text-amber-600", dot: "bg-amber-500" },
              { k: "missing", label: "缺失", count: summary.missing, color: "text-red-600", dot: "bg-red-500" },
              { k: "risk", label: "风险项", count: summary.risk, color: "text-orange-600", dot: "bg-orange-500" },
            ].map((s) => (
              <div key={s.k} className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                <span className="text-[12.5px] text-muted-foreground">{s.label}</span>
                <span className={`text-[16px] tabular-nums ${s.color}`}>{s.count}</span>
              </div>
            ))}
            <div className="h-6 w-px bg-border" />
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] text-muted-foreground">整体合规率</span>
              <span className="text-[16px] text-primary tabular-nums">73%</span>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-md border border-border overflow-hidden">
            {[
              { key: "all", label: "全部" },
              { key: "missing", label: "仅看缺失" },
              { key: "risk", label: "仅看高风险" },
              { key: "partial", label: "仅看部分满足" },
              { key: "met", label: "仅看满足" },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setStatus(f.key as any)}
                className={`px-3 py-1.5 text-[12.5px] ${
                  status === f.key ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <Select value={category} onValueChange={(v) => setCategory(v as any)}>
            <SelectTrigger className="h-8 w-[140px]">
              <SelectValue placeholder="要求类型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部类型</SelectItem>
              <SelectItem value="mandatory">强制性条款</SelectItem>
              <SelectItem value="scoring">评分项</SelectItem>
              <SelectItem value="qualification">资质要求</SelectItem>
              <SelectItem value="delivery">交付要求</SelectItem>
              <SelectItem value="service">服务要求</SelectItem>
              <SelectItem value="format">格式要求</SelectItem>
            </SelectContent>
          </Select>

          <Select value={chapter} onValueChange={setChapter}>
            <SelectTrigger className="h-8 w-[200px]">
              <SelectValue placeholder="章节" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部章节</SelectItem>
              {chapters.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative w-[240px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索条款编号 / 原文"
              className="pl-8 h-8"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <Button variant="outline" size="sm" className="h-8 gap-1.5">
            <Filter className="w-3.5 h-3.5" /> 更多
          </Button>

          <div className="flex-1" />
          <span className="text-[12.5px] text-muted-foreground">显示 {filtered.length} / {compareItems.length} 条</span>
        </div>
      </Card>

      {/* Comparison workspace */}
      <div className="grid grid-cols-[1fr_1fr] gap-4">
        {/* LEFT - Tender requirements */}
        <Card className="p-0 gap-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-red-50/40 flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-red-100 text-red-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[13.5px]">招标文件要求</div>
              <div className="text-[11.5px] text-muted-foreground">国网云平台-招标文件正文.pdf · 提取 126 条</div>
            </div>
          </div>
          <div className="max-h-[calc(100vh-380px)] overflow-y-auto">
            {filtered.map((c) => {
              const cat = categoryLabel[c.category];
              const st = statusLabel[c.status];
              const Icon = statusIcon[c.status];
              const active = selected?.id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className={`w-full text-left px-4 py-3 border-b border-border last:border-0 transition-colors ${
                    active ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-muted/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums text-[12.5px] text-muted-foreground">{c.clauseNo}</span>
                      <Badge variant="outline" className={`${cat.tone} font-normal`}>{cat.text}</Badge>
                      <span className="text-[11.5px] text-muted-foreground flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" /> {c.page}
                      </span>
                    </div>
                    <Badge variant="outline" className={`${st.tone} font-normal`}>
                      <Icon className="w-3 h-3 mr-1" /> {st.text}
                    </Badge>
                  </div>
                  <div className="text-[13px] text-foreground leading-relaxed">{c.requirement}</div>
                  <div className="text-[11.5px] text-muted-foreground mt-1">{c.chapter}</div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="py-10 text-center text-muted-foreground text-[13px]">
                <Layers className="w-8 h-8 mx-auto mb-2" />
                暂无符合筛选条件的条款
              </div>
            )}
          </div>
        </Card>

        {/* RIGHT - Bid response */}
        <Card className="p-0 gap-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-blue-50/40 flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-blue-100 text-blue-600 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[13.5px]">投标文件响应</div>
              <div className="text-[11.5px] text-muted-foreground">我方应答-v3.2.docx · 覆盖 112 条</div>
            </div>
          </div>
          <div className="max-h-[calc(100vh-380px)] overflow-y-auto">
            {filtered.map((c) => {
              const st = statusLabel[c.status];
              const active = selected?.id === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelected(c)}
                  className={`w-full text-left px-4 py-3 border-b border-border last:border-0 transition-colors ${
                    active ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-muted/30"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="tabular-nums text-[12.5px] text-muted-foreground">{c.clauseNo}</span>
                    {c.riskTag && (
                      <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 font-normal">
                        <AlertTriangle className="w-3 h-3 mr-1" /> {c.riskTag}
                      </Badge>
                    )}
                    <span className={`w-1.5 h-1.5 rounded-full ${st.dot} ml-auto`} />
                  </div>
                  <div
                    className={`text-[13px] leading-relaxed ${
                      c.status === "missing"
                        ? "bg-red-50 text-red-900 px-2 py-1.5 rounded"
                        : c.status === "partial"
                        ? "bg-amber-50 text-amber-900 px-2 py-1.5 rounded"
                        : c.status === "risk"
                        ? "bg-orange-50 text-orange-900 px-2 py-1.5 rounded"
                        : ""
                    }`}
                  >
                    {c.response}
                  </div>
                  {c.suggestion && (
                    <div className="mt-2 flex items-start gap-1.5 text-[11.5px] bg-blue-50 text-blue-900 px-2 py-1.5 rounded">
                      <Wand2 className="w-3 h-3 mt-0.5 shrink-0" />
                      <span className="line-clamp-2">{c.suggestion}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Detail drawer */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-[720px] sm:max-w-[720px] p-0 gap-0 overflow-y-auto">
          {selected && (
            <>
              <SheetHeader className="px-5 py-4 border-b border-border">
                <SheetTitle className="text-[15px] flex items-center gap-2">
                  <span className="tabular-nums text-muted-foreground">{selected.clauseNo}</span>
                  条款详情与比对分析
                </SheetTitle>
                <SheetDescription className="text-[12.5px]">
                  {selected.chapter} · {selected.page} ·
                  <Badge variant="outline" className={`${categoryLabel[selected.category].tone} font-normal ml-1.5`}>
                    {categoryLabel[selected.category].text}
                  </Badge>
                  <Badge variant="outline" className={`${statusLabel[selected.status].tone} font-normal ml-1`}>
                    {statusLabel[selected.status].text}
                  </Badge>
                  {selected.risk && (
                    <Badge variant="outline" className={`${riskLabel[selected.risk].tone} font-normal ml-1`}>
                      {riskLabel[selected.risk].text}
                    </Badge>
                  )}
                </SheetDescription>
              </SheetHeader>

              <Tabs defaultValue="diff" className="gap-0">
                <div className="px-5 border-b border-border">
                  <TabsList className="bg-transparent p-0 h-auto gap-1">
                    {[
                      { v: "diff", t: "差异对比" },
                      { v: "suggest", t: "修改建议" },
                      { v: "locate", t: "定位原文" },
                      { v: "history", t: "处理记录" },
                    ].map((x) => (
                      <TabsTrigger
                        key={x.v}
                        value={x.v}
                        className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary data-[state=active]:text-primary border-b-2 border-transparent rounded-none px-3 py-2.5 text-[13px]"
                      >
                        {x.t}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>

                <TabsContent value="diff" className="p-5 mt-0 space-y-3">
                  <div className="rounded-md border border-red-200 bg-red-50/40 p-3">
                    <div className="flex items-center gap-1.5 mb-1.5 text-[11.5px] text-red-700">
                      <FileText className="w-3.5 h-3.5" /> 招标要求
                    </div>
                    <div className="text-[13px] leading-relaxed">{selected.requirement}</div>
                  </div>

                  <div className="flex items-center justify-center text-muted-foreground">
                    <ArrowRight className="w-4 h-4" />
                  </div>

                  <div className="rounded-md border border-blue-200 bg-blue-50/40 p-3">
                    <div className="flex items-center gap-1.5 mb-1.5 text-[11.5px] text-blue-700">
                      <FileText className="w-3.5 h-3.5" /> 投标响应
                    </div>
                    <div className="text-[13px] leading-relaxed">{selected.response}</div>
                  </div>

                  {selected.riskTag && (
                    <div className="rounded-md border border-amber-200 bg-amber-50/60 p-3 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <div className="text-[13px] text-amber-900">风险识别：{selected.riskTag}</div>
                        <div className="text-[11.5px] text-amber-800/80 mt-0.5">
                          系统基于语义匹配 + 合规规则检测到响应与要求存在偏离
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="suggest" className="p-5 mt-0 space-y-3">
                  <div className="rounded-md border border-primary/30 bg-primary/[0.03] p-4">
                    <div className="flex items-center gap-1.5 mb-2 text-[12.5px] text-primary">
                      <Sparkles className="w-3.5 h-3.5" /> AI 修改建议
                    </div>
                    <div className="text-[13px] leading-relaxed">{selected.suggestion}</div>
                  </div>

                  <div className="rounded-md border border-border p-3">
                    <div className="text-[12.5px] text-muted-foreground mb-2">建议替换文案</div>
                    <div className="text-[13px] bg-muted/40 rounded p-2.5 leading-relaxed">
                      我方具备《信息系统集成及服务资质》一级（证书编号 GJB-2023-xxxx，有效期至 2025-08-31），已于 2026-03 启动换证复审，附《资质复审进度承诺函》。
                    </div>
                    <div className="flex items-center gap-1.5 mt-2">
                      <Button size="sm" className="h-7 gap-1.5">应用建议</Button>
                      <Button size="sm" variant="outline" className="h-7">忽略建议</Button>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="locate" className="p-5 mt-0 space-y-3">
                  {[
                    { label: "招标文件", name: "国网云平台-招标文件正文.pdf", chapter: selected.chapter, page: selected.page },
                    { label: "投标文件", name: "我方应答-v3.2.docx", chapter: "第二章 · 资格响应", page: "P18" },
                  ].map((d, i) => (
                    <div key={i} className="border border-border rounded-md p-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[12.5px] text-muted-foreground">{d.label}</div>
                        <div className="text-[13px] truncate">{d.name}</div>
                        <div className="text-[11.5px] text-muted-foreground mt-0.5">{d.chapter} · {d.page}</div>
                      </div>
                      <Button variant="outline" size="sm" className="h-8 gap-1">
                        跳转原文 <ChevronRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="history" className="p-5 mt-0 space-y-2">
                  {[
                    { t: "系统发起自动比对任务", by: "AI 引擎", time: "04-19 09:32" },
                    { t: `识别状态：${statusLabel[selected.status].text}，风险标签 "${selected.riskTag || "无"}"`, by: "AI 引擎", time: "04-19 09:44" },
                    { t: `指派责任人 ${selected.owner}`, by: "陈磊", time: "04-20 10:18" },
                    { t: "张敏已启动资质复审申请", by: "张敏", time: "04-21 14:02" },
                  ].map((h, i) => (
                    <div key={i} className="flex items-start gap-3 border border-border rounded-md p-3">
                      <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      <div className="flex-1">
                        <div className="text-[13px]">{h.t}</div>
                        <div className="text-[11.5px] text-muted-foreground mt-0.5">{h.by} · {h.time}</div>
                      </div>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>

              <div className="px-5 py-3 border-t border-border flex items-center gap-2 bg-card">
                <Button size="sm" className="gap-1.5 flex-1">
                  <ListChecks className="w-3.5 h-3.5" /> 加入待补充清单
                </Button>
                <Button size="sm" variant="outline" className="gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5" /> 标记为高风险
                </Button>
                <Button size="sm" variant="outline">指派责任人</Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
