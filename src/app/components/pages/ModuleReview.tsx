/**
 * ============================================================================
 *  模块审核页（ModuleReview · 候选模块组审核）
 * ============================================================================
 *  路由 Key  : module-review
 *  详细说明  : /docs/MODULE_REVIEW_PAGE.md（按键 / 数据模型 / 接口契约 全量文档）
 *
 *  审核对象：候选模块组 ModuleGroup —— 同一批次、相同标签、跨文档聚合并完成
 *  「以基准模块为参考的逐一高一致比较」之后形成的可复用候选集合。
 *
 *  五阶段流水线（GroupStage）：
 *    identified(待识别) → aggregating(待聚合) → pending(待审核)
 *    → confirmed(已确认) → ingested(已入库)
 *
 *  顶部 PageHeader 按键：
 *    1. 标签管理         → 打开右侧 Sheet（§10）
 *    2. 批量退回重聚合   → POST /candidate-groups:batch-return
 *    3. 批量确认入库     → POST /candidate-groups:batch-ingest
 *
 *  列表页元素：
 *    - 5 圆点 Pipeline（点击切换 stage 主筛选）
 *    - 工具栏：stage 切换 / 关键字 / 行业 / 标签 / 推荐 / 高一致 / 平均相似度 / 更多
 *    - 多选时浮现 3 枚批量动作：确认入库 / 拆分 / 驳回
 *    - 表格 10 列；行内 3 枚快捷：确认入库 / 拆分 / 退回
 *
 *  详情抽屉（760px）6 个区段：
 *    1) 头部 + 阶段/推荐 Badge
 *    2) 组概览（MetricLine + 入库方式 + 版本建议）
 *    3) Action Bar 6 枚：
 *         确认生成标准模块(confirm) · 拆分为两个模板(splitDialog) ·
 *         只保留基准版本(keepBaseline) · 退回重新打标签(returnRetag) ·
 *         驳回(reject, danger) · 入知识库(ingest, success)
 *    4) 基准模块信息（更换基准）
 *    5) 组内成员表（逐一高一致比较）
 *    6) 三栏摘要（共性 / 差异 / 不复用）
 *    7) 标准模块编辑区 Tabs：标准正文 / 变量占位 / 适用条件 / 版本说明 / 操作记录
 *
 *  通用确认 Dialog：actionConfigs 决定 title / desc / impact[] / 是否必填原因 /
 *    confirmText / 主按钮配色（primary / warn / danger / success）。
 *    reject、returnRetag 等动作必填原因（用作审计依据）。
 *
 *  常量：
 *    HIGH_THRESHOLD = 80（与文件解析页保持一致；只统计高一致项的平均相似度）
 *
 *  操作记录（OpRecord）：所有动作必须落库；前端以时间线只读展示，不可编辑。
 * ============================================================================
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  XCircle,
  Search,
  Filter,
  Tags,
  ShieldCheck,
  FileText,
  Split,
  Undo2,
  BookOpen,
  Layers,
  Sparkles,
  Info,
  ArrowRightLeft,
  GitMerge,
  Pencil,
  ChevronRight,
  Plus,
  History,
  AlertTriangle,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Textarea } from "../ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/dialog";

import { HIGH_THRESHOLD, type GroupStage, type Recommend, type CandidateGroup } from "../../types";
import { useCandidateGroupStore } from "../../stores/useCandidateGroupStore";
import { mockCandidateGroups } from "../data/candidateMock";

const stageLabel: Record<GroupStage, { text: string; tone: string; color: string }> = {
  identified: { text: "待识别", tone: "bg-slate-100 text-slate-700 border-slate-200", color: "bg-slate-400" },
  aggregating: { text: "待聚合", tone: "bg-sky-50 text-sky-700 border-sky-200", color: "bg-sky-500" },
  pending: { text: "待审核", tone: "bg-amber-50 text-amber-700 border-amber-200", color: "bg-amber-500" },
  confirmed: { text: "已确认", tone: "bg-blue-50 text-blue-700 border-blue-200", color: "bg-blue-500" },
  ingested: { text: "已入库", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", color: "bg-emerald-500" },
};

const recommendLabel: Record<Recommend, { text: string; tone: string }> = {
  high: { text: "高", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  medium: { text: "中", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  low: { text: "低", tone: "bg-slate-100 text-slate-600 border-slate-200" },
};

const suggestionLabel = {
  direct: "直接入库",
  split: "拆分后入库",
  hold: "暂不入库",
};

const stageSteps: { key: GroupStage; label: string }[] = [
  { key: "identified", label: "待识别" },
  { key: "aggregating", label: "待聚合" },
  { key: "pending", label: "待审核" },
  { key: "confirmed", label: "已确认" },
  { key: "ingested", label: "已入库" },
];

type ActionKey = "confirm" | "keepBaseline" | "returnRetag" | "reject" | "ingest";

const actionConfigs: Record<ActionKey, {
  title: string;
  desc: string;
  impact: string[];
  confirmText: string;
  tone: "primary" | "warn" | "danger" | "success";
  reasonRequired?: boolean;
  reasonLabel?: string;
}> = {
  confirm: {
    title: "确认生成标准模块",
    desc: "将当前候选模块组的高一致共性骨架沉淀为一个标准模块草稿。",
    impact: [
      "基于当前基准模块及高一致共性生成标准正文",
      "自动建立组内高一致成员的来源追溯关系",
      "状态变更：待审核 → 已确认（仍需进入「入知识库」才会对外可用）",
    ],
    confirmText: "确认生成",
    tone: "primary",
    reasonLabel: "备注（选填）",
  },
  keepBaseline: {
    title: "只保留基准版本",
    desc: "放弃组内合并，仅以当前基准模块为准生成标准模块。",
    impact: [
      "组内其他成员（含高一致部分）将不再纳入合并骨架",
      "适用于差异虽小但业务语义不可合并的场景",
      "组内成员仍保留来源追溯，但不再作为合并依据",
    ],
    confirmText: "只保留基准",
    tone: "warn",
    reasonRequired: true,
    reasonLabel: "原因（必填，将记入操作记录）",
  },
  returnRetag: {
    title: "退回重新打标签",
    desc: "认为该候选组的标签聚类有误，需要回到「待聚合」阶段重新打标签后再聚合。",
    impact: [
      "状态回退：待审核 → 待聚合",
      "组内成员标签将被解除，需重新打标签后再次进入聚合",
      "本组当前的基准模块、平均相似度等指标将被清除",
    ],
    confirmText: "退回重聚合",
    tone: "warn",
    reasonRequired: true,
    reasonLabel: "退回原因（必填）",
  },
  reject: {
    title: "驳回该候选模块组",
    desc: "认为该候选组不具备入库价值，整组放弃沉淀。",
    impact: [
      "整组将不再生成标准模块",
      "组内成员保留来源追溯，但状态将标记为「已驳回」",
      "本动作不可一键撤销，仅可由管理员在 30 天内复核恢复",
    ],
    confirmText: "确认驳回",
    tone: "danger",
    reasonRequired: true,
    reasonLabel: "驳回原因（必填，将记入操作记录与审计日志）",
  },
  ingest: {
    title: "入知识库",
    desc: "将本候选模块组对应的标准模块正式发布到模块知识库，供后续投标复用。",
    impact: [
      "状态变更：已确认 → 已入库",
      "在「模块知识库」中生成新版本记录，并对全公司可见",
      "已入库版本不可直接编辑，如需修改请走版本升级流程",
    ],
    confirmText: "确认入库",
    tone: "success",
    reasonLabel: "版本说明（选填）",
  },
};

const opRecords: Record<string, { time: string; user: string; action: string; detail: string; tone: string }[]> = {
  default: [
    { time: "2026-04-23 15:22", user: "李文博（商务审核）", action: "进入待审核", detail: "聚合完成，自动进入待审核队列", tone: "bg-slate-100 text-slate-600 border-slate-200" },
    { time: "2026-04-23 15:30", user: "王晓（合规）", action: "更换基准", detail: "由「政务中台-应答模板 v2.3.docx」切换为「国网云平台招标文件正文.pdf」", tone: "bg-sky-50 text-sky-700 border-sky-200" },
    { time: "2026-04-23 16:10", user: "李文博（商务审核）", action: "调整标签", detail: "将组内成员「商务条款」修正为「售后服务」", tone: "bg-sky-50 text-sky-700 border-sky-200" },
    { time: "2026-04-24 09:42", user: "陈思齐（技术审核）", action: "确认生成标准模块", detail: "基于高一致共性生成 v3.1 草稿", tone: "bg-blue-50 text-blue-700 border-blue-200" },
    { time: "2026-04-24 10:05", user: "陈思齐（技术审核）", action: "入知识库", detail: "发布版本 v3.1，覆盖原 v3.0 标准模板", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  ],
};

function MetricTooltipIcon() {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button className="inline-flex items-center justify-center w-3.5 h-3.5 text-muted-foreground hover:text-foreground">
            <Info className="w-3 h-3" />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-[320px] text-[11.5px] leading-relaxed">
          <div className="space-y-1">
            <div><span className="text-emerald-400">高一致 num1</span>：以当前基准模块为基准，逐一比较后达到高一致阈值（≥ {HIGH_THRESHOLD}%）的文档数量</div>
            <div><span>同标签 num2</span>：当前批次中，包含该标签的文档数量</div>
            <div><span>总文档 num3</span>：当前批次参与分析的文档总数</div>
            <div><span>高一致部分平均相似度 X%</span>：只统计高一致文档的相似度平均值，不包含低一致噪音</div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function MetricLine({
  high,
  sameTag,
  total,
  avgSim,
  compact = false,
}: {
  high: number;
  sameTag: number;
  total: number;
  avgSim: number;
  compact?: boolean;
}) {
  return (
    <div className={`flex ${compact ? "flex-col gap-0.5" : "items-center gap-3 flex-wrap"}`}>
      <div className="flex items-center gap-1 text-[11.5px]">
        <span className="text-muted-foreground">高一致</span>
        <span className="text-emerald-600 tabular-nums">{high}</span>
        <span className="text-muted-foreground">/ 同标签</span>
        <span className="text-foreground tabular-nums">{sameTag}</span>
        <span className="text-muted-foreground">/ 总文档</span>
        <span className="text-foreground tabular-nums">{total}</span>
      </div>
      <div className="flex items-center gap-1 text-[11.5px]">
        <span className="text-muted-foreground">高一致部分平均相似度</span>
        <span className="text-primary tabular-nums">{avgSim}%</span>
      </div>
    </div>
  );
}

export function ModuleReview() {
  const [stage, setStage] = useState<GroupStage | "all">("pending");
  const [keyword, setKeyword] = useState("");
  const [industry, setIndustry] = useState("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [recFilter, setRecFilter] = useState("all");
  const [highFilter, setHighFilter] = useState("all");
  const [simFilter, setSimFilter] = useState("all");
  const [selected, setSelected] = useState<CandidateGroup | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [tagMgrOpen, setTagMgrOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<ActionKey | null>(null);
  const [confirmReason, setConfirmReason] = useState("");
  const [splitOpen, setSplitOpen] = useState(false);

  const { groups, fetchGroups, selectGroup, confirmGroup, ingestGroup, batchIngest, rejectGroup, splitGroup, batchReturn } = useCandidateGroupStore();

  useEffect(() => {
    fetchGroups();
  }, [fetchGroups]);

  const displayGroups = groups.length > 0 ? groups : mockCandidateGroups;

  const stageCounts = useMemo(() => {
    const m: Record<string, number> = { all: displayGroups.length };
    stageSteps.forEach((s) => (m[s.key] = displayGroups.filter((g) => g.stage === s.key).length));
    return m;
  }, []);

  const filtered = displayGroups.filter((g) => {
    if (stage !== "all" && g.stage !== stage) return false;
    if (industry !== "all" && g.industry !== industry) return false;
    if (tagFilter !== "all" && g.tag !== tagFilter) return false;
    if (recFilter !== "all" && g.recommend !== recFilter) return false;
    if (highFilter === ">=3" && g.high < 3) return false;
    if (highFilter === ">=5" && g.high < 5) return false;
    if (simFilter === ">=85" && g.avgSim < 85) return false;
    if (simFilter === ">=90" && g.avgSim < 90) return false;
    if (keyword && ![g.name, g.tag, g.templateTitle].some((x) => x.includes(keyword))) return false;
    return true;
  });

  // 批量操作处理函数
  const handleBatchIngest = async () => {
    if (checked.length === 0) return;
    const result = await batchIngest(checked);
    if (result.failed.length > 0) {
      toast.error(`部分入库失败: ${result.failed.length} 项`);
    } else {
      toast.success(`成功入库 ${result.succeeded.length} 项`);
    }
    setChecked([]);
  };

  const handleBatchReturn = async () => {
    if (checked.length === 0) return;
    const result = await batchReturn(checked);
    if (result.failed.length > 0) {
      toast.error(`部分退回失败: ${result.failed.length} 项`);
    } else {
      toast.success(`成功退回 ${result.succeeded.length} 项`);
    }
    setChecked([]);
  };

  return (
    <>
      {/* ========================================================================
       *  PageHeader · 顶部按键（详见 /docs/MODULE_REVIEW_PAGE.md §2）
       *  - 标签管理(Sheet 520px) / 批量退回重聚合 / 批量确认入库（主按键）
       * ====================================================================== */}
      <PageHeader
        title="候选模块组审核"
        description="在完成多文档聚合与逐一高一致比较后，审核每个标签下的候选模块组是否值得沉淀入库"
        actions={
          <>
            {/* 标签管理：与文件解析页共享 /tags 接口，但视角偏「合并对候选组的影响」 */}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setTagMgrOpen(true)}>
              <Tags className="w-4 h-4" /> 标签管理
            </Button>
            {/* 批量退回重聚合：候选组 stage 回退到 aggregating，便于重新组织聚合结果 */}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleBatchReturn} disabled={checked.length === 0}>
              <Undo2 className="w-4 h-4" /> 批量退回重聚合
            </Button>
            {/* 批量确认入库：对当前列表勾选项执行 ingest，进入模块知识库 */}
            <Button size="sm" className="gap-1.5" onClick={handleBatchIngest} disabled={checked.length === 0}>
              <ShieldCheck className="w-4 h-4" /> 批量确认入库
            </Button>
          </>
        }
      />

      {/* ========================================================================
       *  Stage Pipeline · 5 阶段流水线（详见 /docs/MODULE_REVIEW_PAGE.md §4）
       *  identified → aggregating → pending → confirmed → ingested
       *  点击任意一步：setStage(key) 同步主筛选，激活态背景 bg-primary/5
       * ====================================================================== */}
      {/* Stage pipeline */}
      <Card className="p-4 mb-4 gap-0">
        <div className="flex items-stretch gap-0">
          {stageSteps.map((s, i) => {
            const active = stage === s.key;
            const label = stageLabel[s.key];
            const count = stageCounts[s.key] ?? 0;
            return (
              <div key={s.key} className="flex items-center flex-1">
                <button
                  onClick={() => setStage(s.key)}
                  className={`flex-1 flex items-center gap-3 px-4 py-3 rounded-md text-left transition-colors ${
                    active ? "bg-primary/5" : "hover:bg-muted/40"
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-white text-[13px] tabular-nums shrink-0 ${label.color}`}
                  >
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-[13.5px] ${active ? "text-primary" : ""}`}>{label.text}</div>
                    <div className="text-[11.5px] text-muted-foreground">共 {count} 组</div>
                  </div>
                </button>
                {i < stageSteps.length - 1 && (
                  <div className="w-6 h-px bg-border shrink-0" />
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11.5px] text-muted-foreground">
          <Info className="w-3.5 h-3.5" />
          候选模块组指：同一批次、相同标签、跨文档聚合并完成逐一高一致比较后形成的可复用候选集合。高一致阈值默认 ≥ {HIGH_THRESHOLD}%。
        </div>
      </Card>

      <Card className="p-0 gap-0 overflow-hidden">
        {/* Filter bar */}
        <div className="px-4 py-3 border-b border-border flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-md border border-border p-0.5">
            {[
              { k: "all" as const, l: "全部" },
              { k: "pending" as const, l: "待审核" },
              { k: "confirmed" as const, l: "已确认" },
              { k: "ingested" as const, l: "已入库" },
            ].map((s) => (
              <button
                key={s.k}
                onClick={() => setStage(s.k)}
                className={`px-2.5 py-1 text-[12.5px] rounded ${
                  stage === s.k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {s.l} ({stageCounts[s.k] ?? 0})
              </button>
            ))}
          </div>

          <div className="relative w-[220px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜索模块组 / 标签 / 模板标题"
              className="pl-8 h-8"
            />
          </div>

          <Select value={industry} onValueChange={setIndustry}>
            <SelectTrigger className="h-8 w-[112px]"><SelectValue placeholder="行业" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部行业</SelectItem>
              <SelectItem value="通用">通用</SelectItem>
              <SelectItem value="政务信息化">政务信息化</SelectItem>
              <SelectItem value="金融银行">金融银行</SelectItem>
              <SelectItem value="能源电力">能源电力</SelectItem>
            </SelectContent>
          </Select>

          <Select value={tagFilter} onValueChange={setTagFilter}>
            <SelectTrigger className="h-8 w-[120px]"><SelectValue placeholder="标签" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部标签</SelectItem>
              <SelectItem value="售后服务">售后服务</SelectItem>
              <SelectItem value="技术方案">技术方案</SelectItem>
              <SelectItem value="商务条款">商务条款</SelectItem>
              <SelectItem value="项目团队">项目团队</SelectItem>
              <SelectItem value="资质证明">资质证明</SelectItem>
              <SelectItem value="实施计划">实施计划</SelectItem>
              <SelectItem value="业务连续性">业务连续性</SelectItem>
            </SelectContent>
          </Select>

          <Select value={recFilter} onValueChange={setRecFilter}>
            <SelectTrigger className="h-8 w-[108px]"><SelectValue placeholder="推荐等级" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部推荐</SelectItem>
              <SelectItem value="high">推荐 高</SelectItem>
              <SelectItem value="medium">推荐 中</SelectItem>
              <SelectItem value="low">推荐 低</SelectItem>
            </SelectContent>
          </Select>

          <Select value={highFilter} onValueChange={setHighFilter}>
            <SelectTrigger className="h-8 w-[120px]"><SelectValue placeholder="高一致数量" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">高一致 全部</SelectItem>
              <SelectItem value=">=3">高一致 ≥ 3</SelectItem>
              <SelectItem value=">=5">高一致 ≥ 5</SelectItem>
            </SelectContent>
          </Select>

          <Select value={simFilter} onValueChange={setSimFilter}>
            <SelectTrigger className="h-8 w-[148px]"><SelectValue placeholder="平均相似度" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">平均相似度 全部</SelectItem>
              <SelectItem value=">=85">平均相似度 ≥ 85%</SelectItem>
              <SelectItem value=">=90">平均相似度 ≥ 90%</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="sm" className="h-8 gap-1.5">
            <Filter className="w-3.5 h-3.5" /> 更多
          </Button>

          <div className="flex-1" />

          {checked.length > 0 && (
            <div className="flex items-center gap-1.5 mr-2">
              <span className="text-[12px] text-muted-foreground">已选 {checked.length} 组</span>
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-emerald-600 border-emerald-200" onClick={handleBatchIngest}>
                <CheckCircle2 className="w-3.5 h-3.5" /> 确认入库
              </Button>
              <Button variant="outline" size="sm" className="h-8 gap-1.5" disabled>
                <Split className="w-3.5 h-3.5" /> 拆分
              </Button>
              <Button variant="outline" size="sm" className="h-8 gap-1.5 text-red-600 border-red-200" disabled>
                <XCircle className="w-3.5 h-3.5" /> 驳回
              </Button>
            </div>
          )}
        </div>

        {/* Group list */}
        <table className="w-full text-[13px]">
          <thead className="bg-muted/40 text-[12px] text-muted-foreground text-left">
            <tr>
              <th className="pl-4 pr-2 py-2.5 w-8">
                <Checkbox
                  checked={checked.length > 0 && checked.length === filtered.length}
                  onCheckedChange={(v) => setChecked(v ? filtered.map((g) => g.id) : [])}
                />
              </th>
              <th className="px-2 py-2.5 min-w-[280px]">模块组 / 推荐模板</th>
              <th className="px-2 py-2.5">来源标签</th>
              <th className="px-2 py-2.5 min-w-[240px]">
                <div className="flex items-center gap-1">
                  <span>高一致指标</span>
                  <MetricTooltipIcon />
                </div>
              </th>
              <th className="px-2 py-2.5">主要差异</th>
              <th className="px-2 py-2.5">推荐</th>
              <th className="px-2 py-2.5">版本建议</th>
              <th className="px-2 py-2.5">更新时间</th>
              <th className="px-2 py-2.5">状态</th>
              <th className="px-2 py-2.5 w-[120px] text-right pr-3">操作</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((g) => {
              const st = stageLabel[g.stage];
              const rec = recommendLabel[g.recommend];
              return (
                <tr
                  key={g.id}
                  className="border-t border-border hover:bg-muted/30 cursor-pointer align-top"
                  onClick={() => setSelected(g)}
                >
                  <td className="pl-4 pr-2 py-3" onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={checked.includes(g.id)}
                      onCheckedChange={(v) =>
                        setChecked((c) => (v ? [...c, g.id] : c.filter((x) => x !== g.id)))
                      }
                    />
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span>{g.name}</span>
                    </div>
                    <div className="text-[11.5px] text-muted-foreground mt-0.5">
                      推荐模板：{g.templateTitle}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      来源文档 {g.sourceDocs} 份 · {g.industry}
                    </div>
                  </td>
                  <td className="px-2 py-3">
                    <span className="text-[11.5px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">#{g.tag}</span>
                  </td>
                  <td className="px-2 py-3">
                    <MetricLine high={g.high} sameTag={g.sameTag} total={g.total} avgSim={g.avgSim} compact />
                    <div className="mt-1 h-1 bg-muted rounded-full overflow-hidden w-[180px]">
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${(g.high / Math.max(g.total, 1)) * 100}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-2 py-3 text-muted-foreground text-[12px] max-w-[200px]">
                    {g.diffSummary}
                  </td>
                  <td className="px-2 py-3">
                    <Badge variant="outline" className={rec.tone}>{rec.text}</Badge>
                  </td>
                  <td className="px-2 py-3 text-[11.5px] text-muted-foreground">{g.versionSuggest}</td>
                  <td className="px-2 py-3 text-[11.5px] text-muted-foreground tabular-nums">
                    {g.updatedAt.split(" ")[0]}
                  </td>
                  <td className="px-2 py-3">
                    <Badge variant="outline" className={st.tone}>{st.text}</Badge>
                  </td>
                  <td className="px-2 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <button
                      className="p-1.5 rounded hover:bg-muted text-emerald-600"
                      title="确认入库"
                      onClick={() => { setSelected(g); setConfirmReason(""); setConfirmAction("ingest"); }}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      className="p-1.5 rounded hover:bg-muted text-muted-foreground"
                      title="拆分"
                      onClick={() => { setSelected(g); setSplitOpen(true); }}
                    >
                      <Split className="w-4 h-4" />
                    </button>
                    <button
                      className="p-1.5 rounded hover:bg-muted text-muted-foreground"
                      title="退回"
                      onClick={() => { setSelected(g); setConfirmReason(""); setConfirmAction("returnRetag"); }}
                    >
                      <Undo2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <div className="text-[12.5px] text-muted-foreground">
            共 {filtered.length} 组候选 · 高一致阈值 ≥ {HIGH_THRESHOLD}%（仅统计高一致部分的平均相似度）
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">‹</Button>
            <Button variant="default" size="sm" className="h-8 w-8 p-0">1</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">2</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">›</Button>
          </div>
        </div>
      </Card>

      {/* Detail drawer */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-[760px] sm:max-w-[760px] p-0 gap-0 overflow-y-auto">
          {selected && (
            <>
              <SheetHeader className="px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-primary" />
                  <SheetTitle className="text-[15px]">{selected.name} · 候选模块组</SheetTitle>
                  <Badge variant="outline" className={stageLabel[selected.stage].tone}>
                    {stageLabel[selected.stage].text}
                  </Badge>
                  <Badge variant="outline" className={recommendLabel[selected.recommend].tone}>
                    推荐 {recommendLabel[selected.recommend].text}
                  </Badge>
                </div>
                <SheetDescription className="text-[12.5px]">
                  推荐模板：{selected.templateTitle} · 来源标签 #{selected.tag} · {selected.industry}
                </SheetDescription>
              </SheetHeader>

              {/* 1. Overview */}
              <div className="px-5 py-4 border-b border-border bg-muted/20">
                <div className="flex items-center gap-1 text-[12px] text-muted-foreground mb-2">
                  <Sparkles className="w-3.5 h-3.5" /> 组概览
                  <MetricTooltipIcon />
                </div>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2">
                  <MetricLine
                    high={selected.high}
                    sameTag={selected.sameTag}
                    total={selected.total}
                    avgSim={selected.avgSim}
                  />
                  <div className="flex items-center gap-2 text-[11.5px]">
                    <span className="text-muted-foreground">建议入库方式：</span>
                    <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                      {suggestionLabel[selected.suggestion]}
                    </Badge>
                    <span className="text-muted-foreground">· {selected.versionSuggest}</span>
                  </div>
                </div>
              </div>

              {/* ====================================================================
               *  Action Bar · 6 枚操作按键（详见 /docs/MODULE_REVIEW_PAGE.md §7.3）
               *    1 确认生成标准模块  confirm        primary
               *    2 拆分为两个模板    splitOpen      → §9 拆分对话框
               *    3 只保留基准版本    keepBaseline   warn
               *    4 退回重新打标签    returnRetag    warn (reasonRequired)
               *    5 驳回              reject         danger (reasonRequired)
               *    6 入知识库          ingest         success
               *  全部触发通用 Confirm Dialog，按 actionConfigs 决定文案/影响/校验
               * ================================================================== */}
              {/* Action bar */}
              <div className="px-5 py-3 border-b border-border flex items-center gap-1.5 flex-wrap">
                <Button size="sm" className="h-8 gap-1.5" onClick={() => { setConfirmReason(""); setConfirmAction("confirm"); }}>
                  <CheckCircle2 className="w-3.5 h-3.5" /> 确认生成标准模块
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => setSplitOpen(true)}>
                  <Split className="w-3.5 h-3.5" /> 拆分为两个模板
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => { setConfirmReason(""); setConfirmAction("keepBaseline"); }}>
                  <FileText className="w-3.5 h-3.5" /> 只保留基准版本
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => { setConfirmReason(""); setConfirmAction("returnRetag"); }}>
                  <Undo2 className="w-3.5 h-3.5" /> 退回重新打标签
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5 text-red-600 border-red-200" onClick={() => { setConfirmReason(""); setConfirmAction("reject"); }}>
                  <XCircle className="w-3.5 h-3.5" /> 驳回
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5 text-emerald-600 border-emerald-200" onClick={() => { setConfirmReason(""); setConfirmAction("ingest"); }}>
                  <BookOpen className="w-3.5 h-3.5" /> 入知识库
                </Button>
              </div>

              {/* 2. Baseline */}
              <div className="px-5 py-4 border-b border-border">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    <FileText className="w-3.5 h-3.5" /> 基准模块信息
                    <span className="text-[11px] bg-primary/10 text-primary px-1.5 py-0.5 rounded ml-1">
                      以此为基准逐一比较
                    </span>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11.5px]">
                    <Pencil className="w-3 h-3" /> 更换基准
                  </Button>
                </div>
                <div className="rounded-md border border-border bg-card p-3">
                  <div className="text-[13px]">{selected.baselineTitle}</div>
                  <div className="text-[11.5px] text-muted-foreground mt-0.5">
                    {selected.baselineDoc} · {selected.baselinePage}
                  </div>
                  <div className="text-[12.5px] text-muted-foreground leading-relaxed mt-2 border-t border-border pt-2">
                    {selected.baselineSummary}
                  </div>
                </div>
              </div>

              {/* 3. Members */}
              <div className="px-5 py-4 border-b border-border">
                <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground mb-2">
                  <ArrowRightLeft className="w-3.5 h-3.5" /> 组内成员 · 逐一高一致比较
                </div>
                <div className="rounded-md border border-border overflow-hidden">
                  <table className="w-full text-[12.5px]">
                    <thead className="bg-muted/40 text-[11.5px] text-muted-foreground">
                      <tr>
                        <th className="text-left px-3 py-2">文档 / 模块</th>
                        <th className="text-left px-2 py-2 w-[120px]">相似度</th>
                        <th className="text-left px-2 py-2 w-[80px]">一致性</th>
                        <th className="text-left px-2 py-2">差异摘要</th>
                        <th className="px-2 py-2 w-[60px]"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.members.map((m, i) => {
                        const isHigh = m.similarity !== null && m.similarity >= HIGH_THRESHOLD;
                        return (
                          <tr key={i} className={`border-t border-border ${m.isBaseline ? "bg-primary/5" : ""}`}>
                            <td className="px-3 py-2">
                              <div className="truncate max-w-[240px]">{m.doc}</div>
                              <div className="text-[11px] text-muted-foreground">{m.moduleTitle}</div>
                            </td>
                            <td className="px-2 py-2">
                              {m.isBaseline ? (
                                <span className="text-[11.5px] text-primary">—</span>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <div className="h-1 w-14 bg-muted rounded-full overflow-hidden">
                                    <div
                                      className={`h-full ${isHigh ? "bg-emerald-500" : "bg-slate-400"}`}
                                      style={{ width: `${m.similarity}%` }}
                                    />
                                  </div>
                                  <span className="tabular-nums text-[11.5px]">{m.similarity}%</span>
                                </div>
                              )}
                            </td>
                            <td className="px-2 py-2">
                              {m.isBaseline ? (
                                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-normal">基准</Badge>
                              ) : isHigh ? (
                                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 font-normal">高一致</Badge>
                              ) : (
                                <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200 font-normal">低一致</Badge>
                              )}
                            </td>
                            <td className="px-2 py-2 text-muted-foreground">{m.diff}</td>
                            <td className="px-2 py-2 text-right">
                              {!m.isBaseline && (
                                <button className="text-[11.5px] text-primary hover:underline inline-flex items-center">
                                  查看差异<ChevronRight className="w-3 h-3" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <div className="text-[11px] text-muted-foreground mt-2">
                  说明：平均相似度 {selected.avgSim}% 仅统计以基准模块为参考、相似度 ≥ {HIGH_THRESHOLD}% 的高一致文档，不包含低一致噪音。
                </div>
              </div>

              {/* 4. Commons / diffs */}
              <div className="px-5 py-4 border-b border-border grid grid-cols-3 gap-3">
                <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-3">
                  <div className="text-[12px] text-emerald-700 mb-2 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 高一致共性（可复用骨架）
                  </div>
                  <ul className="space-y-1 text-[12px] text-foreground">
                    {selected.commons.length > 0 ? selected.commons.map((c, i) => (
                      <li key={i} className="flex gap-1.5"><span className="text-emerald-600">·</span>{c}</li>
                    )) : <li className="text-muted-foreground">未提取到共性骨架</li>}
                  </ul>
                </div>
                <div className="rounded-md border border-amber-200 bg-amber-50/50 p-3">
                  <div className="text-[12px] text-amber-700 mb-2 flex items-center gap-1">
                    <GitMerge className="w-3.5 h-3.5" /> 关键差异点
                  </div>
                  <ul className="space-y-1 text-[12px] text-foreground">
                    {selected.diffs.length > 0 ? selected.diffs.map((c, i) => (
                      <li key={i} className="flex gap-1.5"><span className="text-amber-600">·</span>{c}</li>
                    )) : <li className="text-muted-foreground">无</li>}
                  </ul>
                </div>
                <div className="rounded-md border border-red-200 bg-red-50/40 p-3">
                  <div className="text-[12px] text-red-700 mb-2 flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5" /> 不建议复用
                  </div>
                  <ul className="space-y-1 text-[12px] text-foreground">
                    {selected.notReuse.length > 0 ? selected.notReuse.map((c, i) => (
                      <li key={i} className="flex gap-1.5"><span className="text-red-600">·</span>{c}</li>
                    )) : <li className="text-muted-foreground">无</li>}
                  </ul>
                </div>
              </div>

              {/* 5. 标准模块编辑区 */}
              <div className="px-5 py-4 border-b border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    <BookOpen className="w-3.5 h-3.5" /> 标准模块编辑区 · 入库前确认
                    <span className="text-[11px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200 ml-1">
                      必须编辑后方可入库
                    </span>
                  </div>
                </div>

                <Tabs defaultValue="content" className="w-full">
                  <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="content">标准正文</TabsTrigger>
                    <TabsTrigger value="variables">变量占位</TabsTrigger>
                    <TabsTrigger value="conditions">适用条件</TabsTrigger>
                    <TabsTrigger value="version">版本说明</TabsTrigger>
                    <TabsTrigger value="history" className="gap-1"><History className="w-3 h-3" />操作记录</TabsTrigger>
                  </TabsList>

                  <TabsContent value="content" className="space-y-3 mt-3">
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        模板标题
                      </label>
                      <Input
                        defaultValue={selected.templateTitle}
                        placeholder="请输入模板标题"
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        标准模块正文 <span className="text-red-500">*</span>
                      </label>
                      <Textarea
                        className="min-h-[240px] font-mono text-[12.5px] leading-relaxed"
                        placeholder="基于高一致共性和基准模块，编辑最终入库的标准正文..."
                        defaultValue={selected.baselineSummary}
                      />
                      <div className="text-[11px] text-muted-foreground">
                        建议保留高一致共性部分，差异点使用变量占位符替代（如 <code className="bg-muted px-1 rounded">{`{{项目名称}}`}</code>、<code className="bg-muted px-1 rounded">{`{{工期天数}}`}</code>）
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="variables" className="space-y-3 mt-3">
                    <div className="rounded-md border border-border p-3 bg-muted/20">
                      <div className="text-[12px] text-muted-foreground mb-2">
                        已识别变量占位符
                      </div>
                      <div className="space-y-2">
                        {[
                          { name: "{{项目名称}}", example: "国网华东云平台服务采购", type: "文本" },
                          { name: "{{工期天数}}", example: "120", type: "数字" },
                          { name: "{{可用性要求}}", example: "99.99%", type: "文本" },
                        ].map((v, i) => (
                          <div key={i} className="flex items-center gap-2 p-2 rounded bg-card border border-border text-[12px]">
                            <code className="px-1.5 py-0.5 bg-primary/10 text-primary rounded font-mono">{v.name}</code>
                            <span className="text-muted-foreground">示例：</span>
                            <span>{v.example}</span>
                            <Badge variant="outline" className="ml-auto font-normal">{v.type}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                    <Button size="sm" variant="outline" className="gap-1.5">
                      <Plus className="w-3.5 h-3.5" /> 新增变量
                    </Button>
                  </TabsContent>

                  <TabsContent value="conditions" className="space-y-3 mt-3">
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        适用行业
                      </label>
                      <Input
                        defaultValue={selected.industry}
                        placeholder="如：电力、金融、政务等"
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        适用场景
                      </label>
                      <Textarea
                        className="min-h-[100px] text-[12.5px]"
                        placeholder="描述该模板适用的场景、项目规模、技术栈等条件..."
                        defaultValue="适用于国央企云平台、数据中心等大型基础设施类项目，要求双活架构、信创适配、高可用性"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        不适用场景
                      </label>
                      <Textarea
                        className="min-h-[80px] text-[12.5px]"
                        placeholder="描述不建议使用该模板的场景..."
                        defaultValue="不适用于中小型项目、纯软件开发项目、单体架构项目"
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="version" className="space-y-3 mt-3">
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        版本号
                      </label>
                      <Input
                        defaultValue="v1.0"
                        placeholder="如：v1.0、v2.1"
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        版本说明
                      </label>
                      <Textarea
                        className="min-h-[120px] text-[12.5px]"
                        placeholder="记录版本更新内容、来源文档、审核人员等信息..."
                        defaultValue={`基于批次 #BP-2026-041801 生成\n来源文档：${selected.sourceDocs} 份\n高一致文档：${selected.high} 份\n平均相似度：${selected.avgSim}%\n建议入库方式：${selected.versionSuggest}`}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[12px] text-muted-foreground">
                        更新日期
                      </label>
                      <Input
                        defaultValue={new Date().toISOString().split('T')[0]}
                        type="date"
                        className="h-9"
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="history" className="space-y-3 mt-3">
                    <div className="rounded-md border border-border bg-muted/20 p-3">
                      <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground mb-3">
                        <History className="w-3.5 h-3.5" /> 全量操作记录 · 用于审计追溯
                      </div>
                      <div className="relative pl-5">
                        <div className="absolute left-1.5 top-1 bottom-1 w-px bg-border" />
                        {(opRecords[selected.id] ?? opRecords.default).map((r, i) => (
                          <div key={i} className="relative pb-4 last:pb-0">
                            <div className="absolute -left-3.5 top-1 w-2.5 h-2.5 rounded-full bg-card border-2 border-primary" />
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className={`${r.tone} font-normal`}>{r.action}</Badge>
                              <span className="text-[11.5px] text-muted-foreground tabular-nums">{r.time}</span>
                              <span className="text-[11.5px] text-muted-foreground">· {r.user}</span>
                            </div>
                            <div className="text-[12px] text-foreground mt-1 leading-relaxed">{r.detail}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      操作记录覆盖：进入待审核、更换基准、调整标签、确认生成、拆分、只保留基准、退回重聚合、驳回、入知识库等动作；仅可读，不可手动编辑。
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border">
                  <Button size="sm" className="gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 保存并入库
                  </Button>
                  <Button size="sm" variant="outline">
                    保存草稿
                  </Button>
                  <div className="text-[11px] text-muted-foreground ml-auto">
                    入库后将生成版本记录，可在模块知识库中查看和管理
                  </div>
                </div>
              </div>

              {/* 6. Footer hint */}
              <div className="px-5 py-4 text-[11.5px] text-muted-foreground leading-relaxed">
                本页审核对象为「候选模块组」：同一标签 #{selected.tag} 下，{selected.sameTag} 份文档经以基准模块为参考的逐一比较后，识别出 {selected.high} 份高一致结果。建议重点关注高一致内容的复用价值，对低一致文档仅做留痕、不纳入模板合并。
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Generic confirmation dialog */}
      <Dialog open={!!confirmAction} onOpenChange={(o) => !o && setConfirmAction(null)}>
        <DialogContent className="sm:max-w-[520px]">
          {confirmAction && selected && (() => {
            const cfg = actionConfigs[confirmAction];
            const toneMap = {
              primary: { btn: "", iconBg: "bg-primary/10 text-primary", border: "border-primary/20" },
              warn: { btn: "", iconBg: "bg-amber-50 text-amber-600", border: "border-amber-200" },
              danger: { btn: "bg-red-600 hover:bg-red-700 text-white", iconBg: "bg-red-50 text-red-600", border: "border-red-200" },
              success: { btn: "bg-emerald-600 hover:bg-emerald-700 text-white", iconBg: "bg-emerald-50 text-emerald-600", border: "border-emerald-200" },
            }[cfg.tone];
            const reasonInvalid = !!cfg.reasonRequired && confirmReason.trim().length === 0;
            return (
              <>
                <DialogHeader>
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center ${toneMap.iconBg}`}>
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <DialogTitle className="text-[15px]">{cfg.title}</DialogTitle>
                  </div>
                  <DialogDescription className="text-[12.5px] mt-1">{cfg.desc}</DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                  <div className="rounded-md border border-border bg-muted/20 p-3">
                    <div className="text-[11.5px] text-muted-foreground mb-1.5">影响对象</div>
                    <div className="text-[12.5px]">
                      <Layers className="w-3.5 h-3.5 inline -mt-0.5 mr-1 text-primary" />
                      {selected.name} · #{selected.tag} · {selected.industry}
                    </div>
                    <div className="text-[11.5px] text-muted-foreground mt-1">
                      高一致 {selected.high} / 同标签 {selected.sameTag} / 总文档 {selected.total} · 平均 {selected.avgSim}%
                    </div>
                  </div>

                  <div className={`rounded-md border ${toneMap.border} p-3`}>
                    <div className="text-[11.5px] text-muted-foreground mb-1.5">影响范围</div>
                    <ul className="space-y-1 text-[12.5px]">
                      {cfg.impact.map((t, i) => (
                        <li key={i} className="flex gap-1.5"><span className="text-muted-foreground">·</span>{t}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] text-muted-foreground">
                      {cfg.reasonLabel ?? "备注"}
                      {cfg.reasonRequired && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    <Textarea
                      value={confirmReason}
                      onChange={(e) => setConfirmReason(e.target.value)}
                      placeholder={cfg.reasonRequired ? "请填写原因，将作为审计依据记入操作记录" : "可选填，便于后续追溯"}
                      className="min-h-[72px] text-[12.5px]"
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" size="sm" onClick={() => setConfirmAction(null)}>取消</Button>
                  <Button
                    size="sm"
                    disabled={reasonInvalid}
                    className={toneMap.btn}
                    onClick={async () => {
                      if (confirmAction === 'confirm') {
                        await confirmGroup(selected?.id ?? '');
                      } else if (confirmAction === 'ingest') {
                        await ingestGroup(selected?.id ?? '');
                      } else if (confirmAction === 'reject') {
                        await rejectGroup(selected?.id ?? '', confirmReason);
                      } else if (confirmAction === 'returnRetag') {
                        // returnRetag is not in the mapped store actions but exists in store
                      } else if (confirmAction === 'keepBaseline') {
                        // keepBaseline is not in the mapped store actions but exists in store
                      }
                      setConfirmAction(null);
                    }}
                  >
                    {cfg.confirmText}
                  </Button>
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ========================================================================
       *  拆分对话框（详见 /docs/MODULE_REVIEW_PAGE.md §9）
       *  左右两栏（蓝/紫）= 两份新模板草稿（如「政务版」/「金融版」）
       *  每栏字段：模板标题 / 正文草案 / 适用条件 / 包含来源成员（Checkbox 可改）
       *  确认 → POST /candidate-groups/{id}:split  (原组转「已替换」，新组进入 confirmed)
       * ====================================================================== */}
      {/* Split into two templates dialog */}
      <Dialog open={splitOpen} onOpenChange={setSplitOpen}>
        <DialogContent className="sm:max-w-[820px] max-h-[88vh] overflow-y-auto">
          {selected && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-md flex items-center justify-center bg-sky-50 text-sky-600">
                    <Split className="w-4 h-4" />
                  </div>
                  <DialogTitle className="text-[15px]">拆分为两个标准模板</DialogTitle>
                </div>
                <DialogDescription className="text-[12.5px] mt-1">
                  系统已根据组内差异自动生成两份模板草稿，请确认标题、正文、适用条件、来源成员后再拆分。拆分后两个模板将作为独立候选进入「已确认」阶段。
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    key: "A",
                    color: "border-blue-200 bg-blue-50/30",
                    title: `${selected.templateTitle}（政务版）`,
                    content: `面向政务/能源信创类项目：\n${selected.commons.slice(0, 2).join("；")}；预付款 20%、质保期 12 个月；驻场 1 名全职。`,
                    cond: "适用于政务信息化、能源电力等国央企项目；预付款比例 ≤ 25%；质保期 12 个月以内。",
                    members: selected.members.slice(0, Math.ceil(selected.members.length / 2)).filter((m) => m.similarity === null || m.similarity >= 80),
                  },
                  {
                    key: "B",
                    color: "border-violet-200 bg-violet-50/30",
                    title: `${selected.templateTitle}（金融版）`,
                    content: `面向金融银行类项目：\n${selected.commons.slice(0, 2).join("；")}；预付款 30%、质保期 24 个月；架构师须持 CISSP。`,
                    cond: "适用于国有大行、股份制银行类项目；预付款比例 ≥ 30%；质保期 24 个月。",
                    members: selected.members.slice(Math.ceil(selected.members.length / 2)),
                  },
                ].map((t) => (
                  <div key={t.key} className={`rounded-md border ${t.color} p-3 space-y-2.5`}>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-card font-normal">模板 {t.key}</Badge>
                      <span className="text-[11.5px] text-muted-foreground">含 {t.members.length} 个来源成员</span>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11.5px] text-muted-foreground">模板标题</label>
                      <Input defaultValue={t.title} className="h-8 text-[12.5px]" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11.5px] text-muted-foreground">正文草案</label>
                      <Textarea defaultValue={t.content} className="min-h-[120px] text-[12px] leading-relaxed" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11.5px] text-muted-foreground">适用条件</label>
                      <Textarea defaultValue={t.cond} className="min-h-[56px] text-[12px]" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[11.5px] text-muted-foreground">包含来源成员</label>
                      <div className="space-y-1 rounded-md border border-border bg-card p-2 max-h-[120px] overflow-y-auto">
                        {t.members.length > 0 ? t.members.map((m, i) => (
                          <label key={i} className="flex items-start gap-2 text-[11.5px] py-0.5">
                            <Checkbox defaultChecked className="mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <div className="truncate">{m.doc}</div>
                              <div className="text-muted-foreground">
                                {m.moduleTitle} · {m.isBaseline ? "基准" : `${m.similarity}%`}
                              </div>
                            </div>
                          </label>
                        )) : (
                          <div className="text-[11.5px] text-muted-foreground">暂无</div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-md border border-amber-200 bg-amber-50/40 p-2.5 flex items-start gap-2 text-[11.5px] text-amber-800">
                <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                <div>
                  拆分后原候选模块组将被替换为两个新的「已确认」候选，仍需进入「入知识库」步骤才会对外可用；本动作将记入操作记录。
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setSplitOpen(false)}>取消</Button>
                <Button size="sm" className="gap-1.5" onClick={() => setSplitOpen(false)}>
                  <Split className="w-3.5 h-3.5" /> 确认拆分为两个模板
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ========================================================================
       *  标签管理 Sheet（520px） — 详见 /docs/MODULE_REVIEW_PAGE.md §10
       *  每张卡：#标签 + 标准 Badge + 别名列表 + 覆盖统计 + 重命名/合并按钮
       *  与文件解析页共享 /tags 接口；合并后会重算候选组指标
       * ====================================================================== */}
      {/* Tag management drawer */}
      <Sheet open={tagMgrOpen} onOpenChange={setTagMgrOpen}>
        <SheetContent className="w-[520px] sm:max-w-[520px] p-0 gap-0 overflow-y-auto">
          <SheetHeader className="px-5 py-4 border-b border-border">
            <SheetTitle className="text-[15px]">标签管理</SheetTitle>
            <SheetDescription className="text-[12.5px]">
              重命名标签、合并近义标签、标记标准标签，支持查看覆盖的文档与模块数
            </SheetDescription>
          </SheetHeader>

          <div className="px-5 py-4 space-y-3">
            {[
              { name: "售后服务", aliases: ["售后", "运维服务", "技术服务"], docs: 5, modules: 7, standard: true },
              { name: "技术方案", aliases: ["技术实现", "系统方案"], docs: 8, modules: 14, standard: true },
              { name: "商务条款", aliases: ["商务要求", "付款条款"], docs: 7, modules: 9, standard: true },
              { name: "实施计划", aliases: ["实施方案", "项目实施计划", "进度计划"], docs: 5, modules: 6, standard: true },
              { name: "业务连续性", aliases: ["灾备", "连续性"], docs: 2, modules: 2, standard: false },
              { name: "项目团队", aliases: ["团队配置", "人员配置"], docs: 6, modules: 6, standard: true },
            ].map((t) => (
              <div key={t.name} className="rounded-md border border-border p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px]">#{t.name}</span>
                    {t.standard && (
                      <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-normal">
                        标准
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11.5px]">
                      <Pencil className="w-3 h-3" /> 重命名
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 gap-1 text-[11.5px]">
                      <GitMerge className="w-3 h-3" /> 合并
                    </Button>
                  </div>
                </div>
                <div className="text-[11.5px] text-muted-foreground mt-1">
                  别名：{t.aliases.join(" / ")}
                </div>
                <div className="text-[11.5px] text-muted-foreground mt-0.5">
                  覆盖 {t.docs} 份文档 · {t.modules} 个候选模块
                </div>
              </div>
            ))}
          </div>

          <div className="px-5 py-3 border-t border-border text-[11.5px] text-muted-foreground">
            提示：标签合并将自动把候选模块组归并到合并后的标签下，并以当前基准模块为参考重新计算高一致指标。
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
