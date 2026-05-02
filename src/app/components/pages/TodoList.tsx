import { useState, useMemo } from "react";
import {
  ListTodo,
  Calendar,
  UserPlus,
  Search,
  Filter,
  ArrowLeft,
  MoreHorizontal,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  Paperclip,
  ChevronRight,
  Users,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Progress } from "../ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "../ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../ui/sheet";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import {
  compareItems,
  riskLabel,
  handleLabel,
  todoActions,
  categoryLabel,
} from "../data/compareMock";

type TodoStatus = "pending" | "processing" | "reviewing" | "done";

interface TodoItem {
  id: string;
  clauseNo: string;
  problem: string;
  chapter: string;
  risk: "high" | "medium" | "low";
  action: string;
  owner: string;
  ownerInitial: string;
  deadline: string;
  status: TodoStatus;
  sourceId: string;
  comments: number;
  attachments: number;
}

const deadlineMap = ["2026-04-26", "2026-04-27", "2026-04-28", "2026-04-29", "2026-04-30"];
const ownerMap = [
  { o: "张敏", i: "张" },
  { o: "李思远", i: "李" },
  { o: "王雅芝", i: "王" },
  { o: "陈磊", i: "陈" },
  { o: "刘婷", i: "刘" },
];

// Build from compareItems with issues
const todos: TodoItem[] = compareItems
  .filter((c) => c.status !== "met")
  .map((c, idx) => ({
    id: `t-${idx + 1}`,
    clauseNo: c.clauseNo,
    problem: c.requirement.length > 50 ? c.requirement.slice(0, 48) + "…" : c.requirement,
    chapter: c.chapter,
    risk: (c.risk || "low") as "high" | "medium" | "low",
    action: todoActions[idx % todoActions.length],
    owner: c.owner,
    ownerInitial: c.ownerInitial,
    deadline: deadlineMap[idx % deadlineMap.length],
    status: (c.handleStatus === "done" ? "done" : c.handleStatus) as TodoStatus,
    sourceId: c.id,
    comments: (idx * 3 + 2) % 7,
    attachments: (idx + 1) % 4,
  }));

const statusTabs: { key: TodoStatus | "all"; label: string; color: string }[] = [
  { key: "all", label: "全部", color: "bg-slate-500" },
  { key: "pending", label: "待处理", color: "bg-slate-400" },
  { key: "processing", label: "处理中", color: "bg-blue-500" },
  { key: "reviewing", label: "待复核", color: "bg-amber-500" },
  { key: "done", label: "已完成", color: "bg-emerald-500" },
];

export function TodoListPage({
  onBackToReport,
  onNavigateCompare,
}: {
  onBackToReport?: () => void;
  onNavigateCompare?: () => void;
}) {
  const [status, setStatus] = useState<TodoStatus | "all">("all");
  const [riskFilter, setRiskFilter] = useState<"all" | "high" | "medium" | "low">("all");
  const [owner, setOwner] = useState<string>("all");
  const [keyword, setKeyword] = useState("");
  const [checked, setChecked] = useState<string[]>([]);
  const [selected, setSelected] = useState<TodoItem | null>(null);

  const filtered = useMemo(() => {
    return todos.filter(
      (t) =>
        (status === "all" || t.status === status) &&
        (riskFilter === "all" || t.risk === riskFilter) &&
        (owner === "all" || t.owner === owner) &&
        (!keyword || t.problem.includes(keyword) || t.clauseNo.includes(keyword) || t.action.includes(keyword)),
    );
  }, [status, riskFilter, owner, keyword]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: todos.length, pending: 0, processing: 0, reviewing: 0, done: 0 };
    todos.forEach((t) => (c[t.status] += 1));
    return c;
  }, []);

  const completion = Math.round((counts.done / todos.length) * 100);

  return (
    <>
      <PageHeader
        title="待补充清单"
        description="把合规报告中的问题项转化为限期可执行的任务 · 指派 · 跟踪 · 复核 · 关闭"
        breadcrumbs={[
          { label: "合规报告", onClick: onBackToReport },
          { label: "待补充清单 · 国网云平台" },
        ]}
        actions={
          <>
            {onBackToReport && (
              <Button variant="outline" size="sm" className="gap-1.5" onClick={onBackToReport}>
                <ArrowLeft className="w-4 h-4" /> 返回报告
              </Button>
            )}
            <Button variant="outline" size="sm" className="gap-1.5">
              <UserPlus className="w-4 h-4" /> 批量分配
            </Button>
            <Button size="sm" className="gap-1.5">
              <ListTodo className="w-4 h-4" /> 导出任务
            </Button>
          </>
        }
      />

      {/* Progress banner */}
      <Card className="p-4 mb-4 gap-3">
        <div className="flex items-center gap-5 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-primary/10 text-primary flex items-center justify-center">
              <ListTodo className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[14px]">整体处理进度 <span className="text-primary tabular-nums">{completion}%</span></div>
              <div className="text-[12px] text-muted-foreground">共 {todos.length} 项 · 已完成 {counts.done} · 处理中 {counts.processing} · 待处理 {counts.pending}</div>
            </div>
          </div>
          <div className="flex-1 min-w-[260px] max-w-[500px]">
            <Progress value={completion} className="h-2" />
          </div>
          <div className="flex items-center gap-4 ml-auto">
            <div className="flex items-center gap-1 text-[12.5px] text-muted-foreground">
              <Calendar className="w-3.5 h-3.5" /> 最晚截止 <span className="text-foreground tabular-nums">2026-04-30</span>
            </div>
            <div className="flex items-center gap-1 text-[12.5px] text-muted-foreground">
              <Users className="w-3.5 h-3.5" /> 涉及 <span className="text-foreground tabular-nums">5</span> 位成员
            </div>
            <div className="flex items-center gap-1 text-[12.5px] text-red-600">
              <AlertTriangle className="w-3.5 h-3.5" /> 紧急 <span className="tabular-nums">4</span>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-0 gap-0 overflow-hidden">
        {/* Status tabs */}
        <div className="flex items-center gap-1 px-4 pt-3 border-b border-border">
          {statusTabs.map((s) => (
            <button
              key={s.key}
              onClick={() => setStatus(s.key)}
              className={`px-3 py-2 text-[13px] border-b-2 -mb-px transition-colors flex items-center gap-1.5 ${
                status === s.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${s.color}`} />
              {s.label}
              <span className={`px-1.5 py-0.5 rounded text-[11px] ${
                status === s.key ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
              }`}>
                {counts[s.key as string]}
              </span>
            </button>
          ))}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border flex-wrap">
          <div className="relative w-[260px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="搜索问题项、条款编号"
              className="pl-8 h-9"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <Select value={riskFilter} onValueChange={(v) => setRiskFilter(v as any)}>
            <SelectTrigger className="h-9 w-[120px]">
              <SelectValue placeholder="风险等级" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部风险</SelectItem>
              <SelectItem value="high">高风险</SelectItem>
              <SelectItem value="medium">中风险</SelectItem>
              <SelectItem value="low">低风险</SelectItem>
            </SelectContent>
          </Select>
          <Select value={owner} onValueChange={setOwner}>
            <SelectTrigger className="h-9 w-[140px]">
              <SelectValue placeholder="责任人" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部责任人</SelectItem>
              {ownerMap.map((o) => (
                <SelectItem key={o.o} value={o.o}>{o.o}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <Calendar className="w-4 h-4" /> 截止范围
          </Button>
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <Filter className="w-4 h-4" /> 更多筛选
          </Button>

          <div className="flex-1" />

          {checked.length > 0 ? (
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] text-muted-foreground">已选 {checked.length} 项</span>
              <Button variant="outline" size="sm" className="h-8">批量指派</Button>
              <Button variant="outline" size="sm" className="h-8">批量改截止</Button>
              <Button variant="outline" size="sm" className="h-8 text-emerald-600 border-emerald-200 gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> 标记完成
              </Button>
            </div>
          ) : (
            <span className="text-[12.5px] text-muted-foreground">共 {filtered.length} 项</span>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead className="bg-muted/30 text-[12px] text-muted-foreground text-left">
              <tr>
                <th className="pl-4 pr-2 py-2.5 w-8">
                  <Checkbox
                    checked={checked.length > 0 && checked.length === filtered.length}
                    onCheckedChange={(v) => setChecked(v ? filtered.map((t) => t.id) : [])}
                  />
                </th>
                <th className="px-2 py-2.5 min-w-[280px]">问题项</th>
                <th className="px-2 py-2.5">所属章节</th>
                <th className="px-2 py-2.5">风险</th>
                <th className="px-2 py-2.5 min-w-[180px]">建议动作</th>
                <th className="px-2 py-2.5">责任人</th>
                <th className="px-2 py-2.5">截止</th>
                <th className="px-2 py-2.5">状态</th>
                <th className="px-2 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const hs = handleLabel[t.status];
                const overdue = new Date(t.deadline) < new Date("2026-04-28") && t.status !== "done";
                return (
                  <tr
                    key={t.id}
                    className="border-t border-border hover:bg-muted/30 cursor-pointer"
                    onClick={() => setSelected(t)}
                  >
                    <td className="pl-4 pr-2 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        checked={checked.includes(t.id)}
                        onCheckedChange={(v) =>
                          setChecked((c) => (v ? [...c, t.id] : c.filter((x) => x !== t.id)))
                        }
                      />
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="tabular-nums text-[11.5px] text-muted-foreground">{t.clauseNo}</span>
                        {t.attachments > 0 && (
                          <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                            <Paperclip className="w-3 h-3" /> {t.attachments}
                          </span>
                        )}
                        {t.comments > 0 && (
                          <span className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                            <MessageSquare className="w-3 h-3" /> {t.comments}
                          </span>
                        )}
                      </div>
                      <div className="line-clamp-2">{t.problem}</div>
                      <button
                        className="text-[11px] text-primary flex items-center gap-0.5 mt-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigateCompare?.();
                        }}
                      >
                        查看原始差异 <ChevronRight className="w-3 h-3" />
                      </button>
                    </td>
                    <td className="px-2 py-3 text-muted-foreground">{t.chapter}</td>
                    <td className="px-2 py-3">
                      <Badge variant="outline" className={riskLabel[t.risk].tone}>
                        {riskLabel[t.risk].text}
                      </Badge>
                    </td>
                    <td className="px-2 py-3">{t.action}</td>
                    <td className="px-2 py-3" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="flex items-center gap-1.5 hover:bg-muted rounded px-1 py-0.5">
                            <Avatar className="w-6 h-6">
                              <AvatarFallback className="bg-primary/10 text-primary text-[11px]">{t.ownerInitial}</AvatarFallback>
                            </Avatar>
                            <span>{t.owner}</span>
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <div className="px-2 py-1.5 text-[11px] text-muted-foreground">变更责任人</div>
                          <DropdownMenuSeparator />
                          {ownerMap.map((o) => (
                            <DropdownMenuItem key={o.o}>
                              <Avatar className="w-5 h-5 mr-2">
                                <AvatarFallback className="bg-primary/10 text-primary text-[10px]">{o.i}</AvatarFallback>
                              </Avatar>
                              {o.o}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                    <td className="px-2 py-3">
                      <div className={`flex items-center gap-1 tabular-nums ${overdue ? "text-red-600" : ""}`}>
                        <Calendar className="w-3.5 h-3.5" />
                        {t.deadline}
                      </div>
                      {overdue && <div className="text-[11px] text-red-600">已临近截止</div>}
                    </td>
                    <td className="px-2 py-3">
                      <Badge variant="outline" className={hs.tone}>{hs.text}</Badge>
                    </td>
                    <td className="px-2 py-3" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="w-7 h-7 inline-flex items-center justify-center rounded hover:bg-muted">
                            <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>标记为处理中</DropdownMenuItem>
                          <DropdownMenuItem>提交复核</DropdownMenuItem>
                          <DropdownMenuItem>标记为已完成</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>延期申请</DropdownMenuItem>
                          <DropdownMenuItem>重新指派</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem className="text-red-600">移除</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <div className="text-[12.5px] text-muted-foreground">
            显示 {filtered.length} / {todos.length} 项
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">‹</Button>
            <Button variant="default" size="sm" className="h-8 w-8 p-0">1</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">›</Button>
          </div>
        </div>
      </Card>

      {/* Detail drawer */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-[640px] sm:max-w-[640px] p-0 gap-0 overflow-y-auto">
          {selected && (
            <>
              <SheetHeader className="px-5 py-4 border-b border-border">
                <SheetTitle className="text-[15px] flex items-center gap-2">
                  <span className="tabular-nums text-muted-foreground">{selected.clauseNo}</span>
                  {selected.action}
                </SheetTitle>
                <SheetDescription className="text-[12.5px]">
                  {selected.chapter} ·
                  <Badge variant="outline" className={`${riskLabel[selected.risk].tone} font-normal ml-1.5`}>
                    {riskLabel[selected.risk].text}
                  </Badge>
                  <Badge variant="outline" className={`${handleLabel[selected.status].tone} font-normal ml-1`}>
                    {handleLabel[selected.status].text}
                  </Badge>
                </SheetDescription>
              </SheetHeader>

              <div className="px-5 py-3 border-b border-border grid grid-cols-3 gap-2 text-[12.5px]">
                <div>
                  <div className="text-muted-foreground text-[11.5px]">责任人</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <Avatar className="w-5 h-5"><AvatarFallback className="bg-primary/10 text-primary text-[10px]">{selected.ownerInitial}</AvatarFallback></Avatar>
                    {selected.owner}
                  </div>
                </div>
                <div>
                  <div className="text-muted-foreground text-[11.5px]">截止时间</div>
                  <div className="tabular-nums mt-0.5">{selected.deadline}</div>
                </div>
                <div>
                  <div className="text-muted-foreground text-[11.5px]">来源报告</div>
                  <div className="mt-0.5">#R-2026-041902</div>
                </div>
              </div>

              <Tabs defaultValue="source" className="gap-0">
                <div className="px-5 border-b border-border">
                  <TabsList className="bg-transparent p-0 h-auto gap-1">
                    {[
                      { v: "source", t: "问题原文" },
                      { v: "action", t: "执行计划" },
                      { v: "comments", t: `讨论 · ${selected.comments}` },
                      { v: "log", t: "变更日志" },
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

                <TabsContent value="source" className="p-5 mt-0 space-y-3">
                  <div className="rounded-md border border-red-200 bg-red-50/40 p-3">
                    <div className="text-[11.5px] text-red-700 mb-1">招标要求</div>
                    <div className="text-[13px] leading-relaxed">
                      {compareItems.find((c) => c.id === selected.sourceId)?.requirement}
                    </div>
                  </div>
                  <div className="rounded-md border border-blue-200 bg-blue-50/40 p-3">
                    <div className="text-[11.5px] text-blue-700 mb-1">当前响应</div>
                    <div className="text-[13px] leading-relaxed">
                      {compareItems.find((c) => c.id === selected.sourceId)?.response}
                    </div>
                  </div>
                  <Button variant="outline" size="sm" className="h-8 w-full" onClick={onNavigateCompare}>
                    返回比对页查看完整差异 <ChevronRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </TabsContent>

                <TabsContent value="action" className="p-5 mt-0 space-y-3">
                  <div className="rounded-md border border-primary/30 bg-primary/[0.03] p-3">
                    <div className="text-[12.5px] text-primary mb-1">建议动作</div>
                    <div className="text-[13px]">{compareItems.find((c) => c.id === selected.sourceId)?.suggestion}</div>
                  </div>
                  <div className="space-y-2">
                    <div className="text-[12.5px] text-muted-foreground">执行步骤</div>
                    {[
                      "确认问题根因并与相关方对齐",
                      "准备所需材料 / 文件 / 承诺函",
                      "更新应答文件对应章节",
                      "提交内部复核与法务确认",
                      "最终归档并更新清单状态",
                    ].map((s, i) => (
                      <div key={i} className="flex items-start gap-2 text-[13px]">
                        <span className="w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[11px] tabular-nums mt-0.5 shrink-0">
                          {i + 1}
                        </span>
                        <span>{s}</span>
                      </div>
                    ))}
                  </div>
                </TabsContent>

                <TabsContent value="comments" className="p-5 mt-0 space-y-3">
                  {[
                    { u: "张敏", i: "张", t: "已联系资质部，换证材料明日提交。", time: "昨天 14:22" },
                    { u: "李思远", i: "李", t: "请同步一下预计完成时间，我需要向客户反馈。", time: "昨天 15:40" },
                    { u: "张敏", i: "张", t: "预计 04-28 前可拿到复审受理回执。", time: "今天 09:10" },
                  ].map((c, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <Avatar className="w-7 h-7"><AvatarFallback className="bg-primary/10 text-primary text-[11px]">{c.i}</AvatarFallback></Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px]">{c.u}</span>
                          <span className="text-[11px] text-muted-foreground">{c.time}</span>
                        </div>
                        <div className="text-[13px] mt-0.5 bg-muted/40 rounded px-2.5 py-2">{c.t}</div>
                      </div>
                    </div>
                  ))}
                  <Input placeholder="输入评论，@ 成员可通知到人" className="h-9" />
                </TabsContent>

                <TabsContent value="log" className="p-5 mt-0 space-y-2">
                  {[
                    { t: "从合规报告 #R-2026-041902 生成该任务", time: "04-19 10:02", by: "系统" },
                    { t: `指派责任人 ${selected.owner}`, time: "04-19 10:08", by: "陈磊" },
                    { t: "截止时间设为 " + selected.deadline, time: "04-19 10:09", by: "陈磊" },
                    { t: `状态变更：待处理 → ${handleLabel[selected.status].text}`, time: "04-20 14:22", by: selected.owner },
                  ].map((l, i) => (
                    <div key={i} className="flex items-start gap-3 text-[13px]">
                      <Clock className="w-3.5 h-3.5 text-muted-foreground mt-1 shrink-0" />
                      <div className="flex-1">
                        <div>{l.t}</div>
                        <div className="text-[11.5px] text-muted-foreground">{l.by} · {l.time}</div>
                      </div>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>

              <div className="px-5 py-3 border-t border-border flex items-center gap-2">
                <Button size="sm" className="gap-1.5 flex-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 提交复核
                </Button>
                <Button size="sm" variant="outline">延期申请</Button>
                <Button size="sm" variant="outline">重新指派</Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
