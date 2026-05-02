/**
 * ============================================================================
 *  文件解析页（FileParse · 批次工作台）
 * ============================================================================
 *  路由 Key  : file-parse
 *  详细说明  : /docs/FILE_PARSE_PAGE.md（按键 / 状态机 / 接口契约 全量文档）
 *  关联文档  : /docs/MODULE_COMPARISON_API.md（模块比对任务接口）
 *
 *  业务闭环（6 步流水线，状态见 BatchStatus）：
 *    批量上传 → 文档解析 → 模块标签化 → 同标签逐一比较 → 高一致模块识别 → 提交审核
 *
 *  顶部 PageHeader 按键（actions 区，从左到右）：
 *    1. 上传文件   → openFilePicker()                  POST /batches/{id}/files
 *    2. 开始解析   → batchStatus: draft → parsing      POST /batches/{id}/parse:start
 *    3. 标签管理   → setTagManagerOpen(true)（§7 抽屉）
 *    4. 模块比对   → handleStartComparison()（§9 进度对话框；处理中 disabled + Loader2）
 *    5. 导出 JSON  → handleExportJSON()                 GET  /batches/{id}/export?format=json
 *    6. 提交审核   → batchStatus: wait_submit → submitted  POST /batches/{id}/review:submit
 *
 *  三栏主体（grid 300px / 1fr / 340px）：
 *    左栏  · 文档列表        : 上传区 + 状态/类型过滤 + 文档卡片（多选/激活/进度/失败重试）
 *    中栏  · 当前文档详情     : Tabs(summary/toc/modules/locate)；modules 行内含
 *                              修改标签 / 合并 / 拆分 / 标记忽略 4 个 ghost 操作
 *    右栏  · 标签池          : 5 状态切换（all/pending/aggregated/reviewing/confirmed）
 *
 *  下半区 · 同标签对齐比对区（grid 340px / 1fr / 320px）：
 *    左   : 当前基准模块（以 activeFileId + alignModuleId 决定）
 *    中   : 逐一比对结果表（AlignItem[]，相似度 ≥ HIGH_THRESHOLD 计入「高一致」）
 *    右   : AI 提炼 + 4 操作（生成候选组 / 提交审核 / 重点关注 / 重新打标签）
 *
 *  子页面（弹窗/抽屉）：
 *    - 标签管理 Sheet (720px)：重命名 / 合并 / 标记标准 / 删除 / 新增（详见 §7）
 *    - 模块详情 Sheet (480px)：改标签
 *    - 模块比对 Dialog       ：实时进度 / 取消 / 最小化 / 完成跳转
 *    - 重命名 / 合并 / 新增标签 Dialog
 *
 *  关键常量：
 *    HIGH_THRESHOLD = 80   高一致阈值（前后端必须保持一致；可被系统设置覆盖）
 *
 *  口径强调（业务方常质疑）：
 *    「高一致部分平均相似度」= 仅对相似度 ≥ HIGH_THRESHOLD 的项求平均，
 *    不含低一致项。例：(92 + 89 + 94)/3 ≈ 91%，不参与 61% 的低一致项。
 *
 *  MVP 文件格式：仅 PDF / Word(.docx)；PPT / TXT / Markdown 在 UI 中 disabled
 *  并标注「后续支持」。后端校验需同时拒绝其它扩展名。
 * ============================================================================
 */
import { useState, useMemo, useRef, useCallback, useEffect } from "react";
import { toast } from "sonner";
import {
  Upload,
  FileText,
  FileType2,
  Presentation,
  FileCode2,
  CheckCircle2,
  Loader2,
  AlertTriangle,
  RefreshCcw,
  Sparkles,
  Hash,
  ShieldAlert,
  ListChecks,
  Layers,
  Search,
  Merge,
  Split,
  EyeOff,
  Pencil,
  ChevronRight,
  Tag as TagIcon,
  FileSearch,
  Settings2,
  Info,
  Send,
  Filter,
  Check,
  Target,
  Star,
  Undo2,
  MapPin,
  Link2,
  Minus,
  Plus,
  PackagePlus,
  X,
  Download,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Progress } from "../ui/progress";
import { Checkbox } from "../ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "../ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "../ui/dialog";

// ---------------- Store Imports ----------------
import { HIGH_THRESHOLD } from '../../types';
import { useBatchStore } from '../../stores/useBatchStore';
import { useTagStore } from '../../stores/useTagStore';
import { useComparisonStore } from '../../stores/useComparisonStore';
import { mockBatch, mockFiles, mockTagPool } from '../data/batchMock';

// ---------------- Types ----------------

type FileStatus = "uploading" | "parsing" | "done" | "failed";
type TagStatus = "pending" | "aggregated" | "reviewing" | "confirmed";
type BatchStatus = "draft" | "parsing" | "wait_aggregate" | "aggregating" | "wait_submit" | "submitted" | "partial_failed";

interface BatchFile {
  id: string;
  code: string;            // 文档A / 文档B ...
  name: string;
  size: string;
  type: "pdf" | "word" | "ppt" | "txt" | "md";
  status: FileStatus;
  progress: number;
  modules: number;
  tags: number;
  pages: number;
  time: string;
  aggregated: boolean;     // 是否已参与聚合
  warn?: string;
}

interface ParsedModule {
  id: string;
  fileId: string;
  name: string;
  tag: string;             // 标签
  pageRange: string;
  summary: string;
  confidence: number;
  joined: boolean;         // 是否已进入跨文档聚合
  // 基准视角指标
  high: number;            // 高一致文档数
  sameTag: number;         // 同标签文档数
  totalDocs: number;       // 总文档数
  avgSim: number;          // 高一致部分平均相似度
}

interface TagCard {
  name: string;
  aiGenerated: boolean;    // AI 新增 / 否则为标准
  standard: boolean;
  moduleCount: number;     // 模块数量
  sameTag: number;         // 覆盖文档数 == num2
  totalDocs: number;       // num3
  high: number;            // num1（以当前选中文档为基准）
  avgSim: number;          // X%
  status: TagStatus;
  note: string;
}

// ---------------- Mock Data ----------------

const TOTAL = 8;

const INITIAL_FILES: BatchFile[] = [
  { id: "f1", code: "文档A", name: "国网云平台-招标文件正文.pdf",   size: "8.4 MB",  type: "pdf",  status: "done",      progress: 100, modules: 10, tags: 10, pages: 182, time: "10:24", aggregated: true  },
  { id: "f2", code: "文档B", name: "中国移动集采-技术需求.docx",    size: "3.1 MB",  type: "word", status: "done",      progress: 100, modules: 8,  tags: 7,  pages: 78,  time: "10:28", aggregated: true  },
  { id: "f3", code: "文档C", name: "南网调度-历史投标文件.pdf",      size: "12.4 MB", type: "pdf",  status: "done",      progress: 100, modules: 9,  tags: 8,  pages: 146, time: "10:31", aggregated: true  },
  { id: "f4", code: "文档D", name: "工行风控-商务条款.pdf",         size: "0.9 MB",  type: "pdf",  status: "done",      progress: 100, modules: 6,  tags: 6,  pages: 36,  time: "10:36", aggregated: true  },
  { id: "f5", code: "文档E", name: "政务中台-应答模板 v2.3.docx",    size: "1.7 MB",  type: "word", status: "done",      progress: 100, modules: 9,  tags: 8,  pages: 44,  time: "10:38", aggregated: true  },
  { id: "f6", code: "文档F", name: "中石化炼化-投标文件终版.pdf",    size: "24.6 MB", type: "pdf",  status: "parsing",   progress: 62,  modules: 4,  tags: 4,  pages: 208, time: "11:02", aggregated: false },
  { id: "f7", code: "文档G", name: "央企应急预案-技术规范.docx",    size: "1.8 MB",  type: "word", status: "parsing",   progress: 28,  modules: 2,  tags: 2,  pages: 12,  time: "11:06", aggregated: false },
  { id: "f8", code: "文档H", name: "金融行业标书终稿.pdf",         size: "5.2 MB",  type: "pdf",  status: "failed",    progress: 0,   modules: 0,  tags: 0,  pages: 0,   time: "11:08", aggregated: false, warn: "OCR 解析失败，请重试" },
];

const fileIcon = {
  pdf:  { icon: FileType2,   tone: "text-red-600 bg-red-50" },
  word: { icon: FileText,    tone: "text-blue-600 bg-blue-50" },
  ppt:  { icon: Presentation,tone: "text-orange-600 bg-orange-50" },
  txt:  { icon: FileText,    tone: "text-slate-600 bg-slate-100" },
  md:   { icon: FileCode2,   tone: "text-violet-600 bg-violet-50" },
};

const statusTone: Record<FileStatus, { text: string; tone: string }> = {
  uploading: { text: "上传中", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  parsing:   { text: "解析中", tone: "bg-violet-50 text-violet-700 border-violet-200" },
  done:      { text: "已完成", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  failed:    { text: "失败",   tone: "bg-red-50 text-red-700 border-red-200" },
};

const tagStatusTone: Record<TagStatus, { text: string; tone: string; dot: string }> = {
  pending:    { text: "待聚合", tone: "bg-slate-100 text-slate-700 border-slate-200", dot: "bg-slate-400" },
  aggregated: { text: "已聚合", tone: "bg-blue-50 text-blue-700 border-blue-200",     dot: "bg-blue-500" },
  reviewing:  { text: "待审核", tone: "bg-amber-50 text-amber-700 border-amber-200",   dot: "bg-amber-500" },
  confirmed:  { text: "已确认", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
};

const batchStatusTone: Record<BatchStatus, { text: string; tone: string; desc: string }> = {
  draft:          { text: "草稿", tone: "bg-slate-100 text-slate-700 border-slate-200", desc: "批次创建中，尚未开始解析" },
  parsing:        { text: "解析中", tone: "bg-violet-50 text-violet-700 border-violet-200", desc: "正在解析文档并提取模块" },
  wait_aggregate: { text: "待聚合", tone: "bg-blue-50 text-blue-700 border-blue-200", desc: "文档解析完成，等待生成候选组" },
  aggregating:    { text: "聚合中", tone: "bg-indigo-50 text-indigo-700 border-indigo-200", desc: "正在进行跨文档聚合与高一致识别" },
  wait_submit:    { text: "待提交审核", tone: "bg-amber-50 text-amber-700 border-amber-200", desc: "候选组已生成，等待提交审核" },
  submitted:      { text: "已提交审核", tone: "bg-emerald-50 text-emerald-700 border-emerald-200", desc: "候选组已进入审核流程" },
  partial_failed: { text: "部分失败", tone: "bg-red-50 text-red-700 border-red-200", desc: "部分文档解析失败，需要重试" },
};

// 当前选中文档 = 文档A
const modulesA: ParsedModule[] = [
  { id: "mA-1", fileId: "f1", name: "第三章 · 总体技术方案",   tag: "技术方案",   pageRange: "P23 - P58",   summary: "双活数据中心 + 云原生微服务，支持横向扩展至 500 节点，系统可用性 99.99%，信创层面适配鲲鹏、海光、飞腾。", confidence: 96, joined: true,  high: 4, sameTag: 7, totalDocs: TOTAL, avgSim: 90 },
  { id: "mA-2", fileId: "f1", name: "第四章 · 实施计划与里程碑", tag: "实施计划",   pageRange: "P59 - P74",   summary: "总工期 120 天，分为调研 15d / 设计 20d / 开发 60d / 测试 15d / 上线 10d，附风险预案与关键里程碑。",         confidence: 94, joined: true,  high: 3, sameTag: 6, totalDocs: TOTAL, avgSim: 88 },
  { id: "mA-3", fileId: "f1", name: "第五章 · 售后与运维服务", tag: "售后服务",   pageRange: "P75 - P92",   summary: "7×24 驻场 + 三级响应，重要故障 15 分钟响应 / 4 小时到场，提供不少于 3 年免费运维与版本升级。",                   confidence: 92, joined: true,  high: 3, sameTag: 5, totalDocs: TOTAL, avgSim: 84 },
  { id: "mA-4", fileId: "f1", name: "第六章 · 商务条款响应",   tag: "商务条款",   pageRange: "P93 - P108",  summary: "合同签订 30% 预付款，验收通过 60%，质保金 10%（12 个月）；投标保证金 80 万元（银行保函形式）。",                confidence: 88, joined: true,  high: 2, sameTag: 6, totalDocs: TOTAL, avgSim: 81 },
  { id: "mA-5", fileId: "f1", name: "第七章 · 企业资质证明",   tag: "资质证明",   pageRange: "P109 - P124", summary: "CMMI L5、ISO 9001 / 27001、信息系统集成及服务一级、涉密信息系统集成甲级等核心资质及有效期说明。",             confidence: 98, joined: true,  high: 5, sameTag: 8, totalDocs: TOTAL, avgSim: 93 },
  { id: "mA-6", fileId: "f1", name: "第八章 · 分项报价说明",   tag: "报价说明",   pageRange: "P125 - P138", summary: "合计 ¥ 3,856 万（含税），软件 62% / 硬件 22% / 实施 11% / 运维 5%，附税率说明与折扣明细。",                     confidence: 90, joined: true,  high: 2, sameTag: 4, totalDocs: TOTAL, avgSim: 86 },
  { id: "mA-7", fileId: "f1", name: "第九章 · 项目团队配置",   tag: "项目团队",   pageRange: "P139 - P152", summary: "核心团队 28 人，PM 持 PMP + 高项，架构师 10 年金融行业经验，附简历 8 份与持证清单。",                         confidence: 93, joined: true,  high: 3, sameTag: 5, totalDocs: TOTAL, avgSim: 87 },
  { id: "mA-8", fileId: "f1", name: "第十章 · 类似案例业绩",   tag: "案例业绩",   pageRange: "P153 - P168", summary: "近三年同行业 12 个项目，合同总额 4.8 亿元，典型客户：国网湖北、国网山东、南方电网广东分部。",                   confidence: 95, joined: true,  high: 4, sameTag: 7, totalDocs: TOTAL, avgSim: 91 },
  { id: "mA-9", fileId: "f1", name: "附录 B · 业务连续性章节", tag: "业务连续性", pageRange: "P169 - P175", summary: "参考 ISO 22301 编写，含灾备级别、演练频率、RPO/RTO 指标与应急响应流程。",                                      confidence: 81, joined: false, high: 1, sameTag: 3, totalDocs: TOTAL, avgSim: 78 },
];

const INITIAL_TAG_POOL: TagCard[] = [
  { name: "技术方案",   aiGenerated: false, standard: true,  moduleCount: 11, sameTag: 7, totalDocs: TOTAL, high: 4, avgSim: 90, status: "aggregated", note: "双活 / 云原生口径较一致" },
  { name: "实施计划",   aiGenerated: false, standard: true,  moduleCount: 8,  sameTag: 6, totalDocs: TOTAL, high: 3, avgSim: 88, status: "aggregated", note: "120 天标准工期模板高一致" },
  { name: "售后服务",   aiGenerated: false, standard: true,  moduleCount: 9,  sameTag: 5, totalDocs: TOTAL, high: 3, avgSim: 84, status: "reviewing",  note: "驻场强度、年限存在差异" },
  { name: "商务条款",   aiGenerated: false, standard: true,  moduleCount: 7,  sameTag: 6, totalDocs: TOTAL, high: 2, avgSim: 81, status: "pending",    note: "付款比例偏离较大" },
  { name: "资质证明",   aiGenerated: false, standard: true,  moduleCount: 10, sameTag: 8, totalDocs: TOTAL, high: 5, avgSim: 93, status: "confirmed",  note: "CMMI / 涉密甲级口径一致" },
  { name: "报价说明",   aiGenerated: false, standard: true,  moduleCount: 5,  sameTag: 4, totalDocs: TOTAL, high: 2, avgSim: 86, status: "pending",    note: "税率与折扣口径待对齐" },
  { name: "项目团队",   aiGenerated: false, standard: true,  moduleCount: 6,  sameTag: 5, totalDocs: TOTAL, high: 3, avgSim: 87, status: "aggregated", note: "核心角色配置相近" },
  { name: "案例业绩",   aiGenerated: false, standard: true,  moduleCount: 8,  sameTag: 7, totalDocs: TOTAL, high: 4, avgSim: 91, status: "aggregated", note: "近三年业绩高重合" },
  { name: "业务连续性", aiGenerated: true,  standard: false, moduleCount: 3,  sameTag: 3, totalDocs: TOTAL, high: 1, avgSim: 78, status: "pending",    note: "AI 新增，建议人工复核" },
  { name: "信创适配",   aiGenerated: true,  standard: false, moduleCount: 4,  sameTag: 4, totalDocs: TOTAL, high: 2, avgSim: 82, status: "pending",    note: "AI 新增，可并入技术方案" },
];

// 对齐比对示例（基准 = 文档A · 售后服务）
const alignItemsForAfterSale: AlignItem[] = [
  { docId: "f2", docCode: "文档B", docName: "中国移动集采-技术需求.docx", moduleId: "mB-1", moduleName: "售后服务", similarity: 92, isHigh: true, diffSummary: "响应时限一致，服务范围一致" },
  { docId: "f3", docCode: "文档C", docName: "南网调度-历史投标文件.pdf", moduleId: "mC-1", moduleName: "售后服务", similarity: 89, isHigh: true, diffSummary: "服务等级一致，驻场要求略有差异" },
  { docId: "f4", docCode: "文档D", docName: "工行风控-商务条款.pdf", moduleId: "mD-1", moduleName: "运维与售后", similarity: 61, isHigh: false, diffSummary: "服务边界差异较大，金融运维额外要求" },
  { docId: "f5", docCode: "文档E", docName: "政务中台-应答模板 v2.3.docx", moduleId: "mE-1", moduleName: "售后与运维服务", similarity: 94, isHigh: true, diffSummary: "内容高度一致，可直接合并口径" },
];

// ---------------- Helpers ----------------

const MetricLine = ({ high, sameTag, total, avgSim, compact = false }: {
  high: number; sameTag: number; total: number; avgSim: number; compact?: boolean;
}) => (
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

const MetricTooltipIcon = () => (
  <TooltipProvider delayDuration={100}>
    <Tooltip>
      <TooltipTrigger asChild>
        <button className="inline-flex items-center justify-center w-4 h-4 text-muted-foreground hover:text-foreground">
          <Info className="w-3.5 h-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-[320px] leading-relaxed">
        <div className="space-y-1 text-[12px]">
          <div><span className="text-emerald-400">高一致</span>：以当前选中文档的该标签模块为基准，逐一与其他同标签模块比较后，达到高一致阈值的文档数量</div>
          <div><span className="text-slate-300">同标签</span>：当前批次中包含该标签的文档数量</div>
          <div><span className="text-slate-300">总文档</span>：当前批次参与分析的文档总数</div>
          <div><span className="text-primary">高一致部分平均相似度</span>：仅统计高一致文档的平均相似度，不包含低一致文档</div>
          <div className="pt-1 text-muted-foreground/80">高一致阈值默认 ≥ {HIGH_THRESHOLD}%</div>
        </div>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

// ---------------- Component ----------------

export function FileParse() {
  // Store connections
  const { batch, files, loading, activeFileId, setActiveFileId, uploadFiles, startParse, retryFileParse, exportBatchJson, submitForReview } = useBatchStore();
  const { tags, fetchTags, renameTag, mergeTags, deleteTag, saveTags } = useTagStore();
  const { task: comparisonTask, startComparison, fetchProgress, cancelComparison, alignItems, setAlignItems } = useComparisonStore();

  // Derive display data from stores with mock fallbacks
  const displayFiles = files.length > 0 ? files : mockFiles;

  // Local tag pool state for tag management operations (rename/merge/delete/add)
  const [tagPool, setTagPool] = useState<TagCard[]>(INITIAL_TAG_POOL);

  // 使用本地 tagPool 作为标签数据源（标签管理操作更新的是 tagPool）
  const displayTags = tagPool;

  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [fileStatusFilter, setFileStatusFilter] = useState<FileStatus | "all">("all");
  const [fileTypeFilter, setFileTypeFilter] = useState<"all" | BatchFile["type"]>("all");
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [middleTab, setMiddleTab] = useState("summary");
  const [summaryLen, setSummaryLen] = useState<"300" | "500" | "custom">("500");

  const [tagSearch, setTagSearch] = useState("");
  const [tagStatusFilter, setTagStatusFilter] = useState<TagStatus | "all">("all");

  const [alignModuleId, setAlignModuleId] = useState<string>("mA-3"); // 默认 售后服务
  const [alignTag, setAlignTag] = useState<string>("售后服务");

  const [tagManagerOpen, setTagManagerOpen] = useState(false);
  const [moduleDetail, setModuleDetail] = useState<ParsedModule | null>(null);
  const [renameDialogOpen, setRenameDialogOpen] = useState(false);
  const [renameTagName, setRenameTagName] = useState("");
  const [renameNewName, setRenameNewName] = useState("");
  const [mergeDialogOpen, setMergeDialogOpen] = useState(false);
  const [mergeTagName, setMergeTagName] = useState("");
  const [mergeTargetTag, setMergeTargetTag] = useState("");
  const [addTagDialogOpen, setAddTagDialogOpen] = useState(false);
  const [newTagName, setNewTagName] = useState("");

  // 批次状态
  const [batchStatus, setBatchStatus] = useState<BatchStatus>("wait_aggregate");

  // 模块比对相关状态
  const [comparisonTaskId, setComparisonTaskId] = useState<string | null>(null);
  const [comparisonProgress, setComparisonProgress] = useState(0);
  const [comparisonStatus, setComparisonStatus] = useState<'idle' | 'processing' | 'completed' | 'failed' | 'cancelled'>('idle');
  const [comparisonCurrentTag, setComparisonCurrentTag] = useState("");
  const [comparisonProcessed, setComparisonProcessed] = useState(0);
  const [comparisonTotal, setComparisonTotal] = useState(0);
  const [comparisonEstimatedSeconds, setComparisonEstimatedSeconds] = useState(0);
  const [comparisonDialogOpen, setComparisonDialogOpen] = useState(false);
  const comparisonIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const activeFile = displayFiles.find((f) => f.id === activeFileId) ?? displayFiles[0];

  const filteredFiles = useMemo(
    () =>
      displayFiles.filter(
        (f) =>
          (fileStatusFilter === "all" || f.status === fileStatusFilter) &&
          (fileTypeFilter === "all" || f.type === fileTypeFilter),
      ),
    [displayFiles, fileStatusFilter, fileTypeFilter],
  );

  const filteredTags = useMemo(
    () =>
      displayTags.filter(
        (t) =>
          (!tagSearch || t.name.includes(tagSearch)) &&
          (tagStatusFilter === "all" || t.status === tagStatusFilter),
      ),
    [tagSearch, tagStatusFilter, displayTags],
  );

  const baseModule = modulesA.find((m) => m.id === alignModuleId) || modulesA[2];

  // 组件卸载时清理模块比对定时器
  useEffect(() => {
    return () => {
      if (comparisonIntervalRef.current) {
        clearInterval(comparisonIntervalRef.current);
      }
    };
  }, []);

  // 组件挂载时获取批次数据
  useEffect(() => {
    const batchId = mockBatch.id; // USE_MOCK=true 模式下使用 mock batchId
    useBatchStore.getState().fetchBatch(batchId);
    useBatchStore.getState().fetchFiles(batchId);
  }, []);

  const handleOpenAlign = (tag: string) => {
    const m = modulesA.find((x) => x.tag === tag);
    if (m) {
      setAlignModuleId(m.id);
      setAlignTag(m.tag);
    } else {
      setAlignTag(tag);
    }
  };

  // ---------------- Tag Management Helpers ----------------

  const handleRenameTag = (tagName: string) => {
    setRenameTagName(tagName);
    setRenameNewName(tagName);
    setRenameDialogOpen(true);
  };

  const confirmRenameTag = async () => {
    if (!renameNewName.trim() || !renameTagName) return;
    try {
      await renameTag(renameTagName, renameNewName.trim());
      // 同步更新本地 tagPool 状态
      setTagPool((prev) =>
        prev.map((t) =>
          t.name === renameTagName ? { ...t, name: renameNewName.trim() } : t
        )
      );
      toast.success(`标签已重命名为"${renameNewName.trim()}"`);
      setRenameDialogOpen(false);
      setRenameTagName("");
      setRenameNewName("");
    } catch (e) {
      toast.error("重命名标签失败");
      console.error('重命名标签失败:', e);
    }
  };

  const handleMergeTag = (tagName: string) => {
    setMergeTagName(tagName);
    setMergeTargetTag(tagPool.find((t) => t.name !== tagName)?.name || "");
    setMergeDialogOpen(true);
  };

  const confirmMergeTag = async () => {
    if (!mergeTargetTag || !mergeTagName) return;
    try {
      await mergeTags(mergeTagName, mergeTargetTag);
      // 同步更新本地 tagPool 状态：删除源标签，更新目标标签统计
      setTagPool((prev) => {
        const source = prev.find((t) => t.name === mergeTagName);
        const target = prev.find((t) => t.name === mergeTargetTag);
        if (!source || !target) return prev;
        return prev
          .filter((t) => t.name !== mergeTagName)
          .map((t) =>
            t.name === mergeTargetTag
              ? { ...t, moduleCount: t.moduleCount + source.moduleCount, sameTag: Math.max(t.sameTag, source.sameTag) }
              : t
          );
      });
      toast.success(`"${mergeTagName}"已合并到"${mergeTargetTag}"`);
      setMergeDialogOpen(false);
      setMergeTagName("");
      setMergeTargetTag("");
    } catch (e) {
      toast.error("合并标签失败");
      console.error('合并标签失败:', e);
    }
  };

  const handleMarkAsStandard = async (tagName: string) => {
    setTagPool((prev) =>
      prev.map((t) =>
        t.name === tagName
          ? { ...t, standard: true, aiGenerated: false, status: "confirmed" as TagStatus }
          : t
      )
    );
    // 同步到 store 并持久化
    if (batch?.id) {
      await saveTags(batch.id, tagPool);
    }
  };

  const handleDeleteTag = async (tagName: string) => {
    if (confirm(`确定要删除标签"${tagName}"吗？删除后关联的模块将失去标签。`)) {
      try {
        await deleteTag(tagName);
        // 同步更新本地 tagPool 状态
        setTagPool((prev) => prev.filter((t) => t.name !== tagName));
        toast.success(`标签"${tagName}"已删除`);
      } catch (e) {
        toast.error("删除标签失败");
        console.error('删除标签失败:', e);
      }
    }
  };

  const handleAddTag = () => {
    setNewTagName("");
    setAddTagDialogOpen(true);
  };

  const confirmAddTag = async () => {
    if (!newTagName.trim()) return;
    if (tagPool.some((t) => t.name === newTagName.trim())) {
      toast.error("标签名称已存在");
      return;
    }
    const newTag: TagCard = {
      name: newTagName.trim(),
      aiGenerated: false,
      standard: false,
      moduleCount: 0,
      sameTag: 0,
      totalDocs: TOTAL,
      high: 0,
      avgSim: 0,
      status: "pending",
      note: "手动新增",
    };
    setTagPool((prev) => [...prev, newTag]);
    // 同步到 store 并持久化
    if (batch?.id) {
      await saveTags(batch.id, tagPool);
    }
    toast.success(`标签"${newTagName.trim()}"已添加`);
    setAddTagDialogOpen(false);
    setNewTagName("");
  };

  // ---------------- Export Helpers ----------------

  const handleExportJSON = async () => {
    if (!batch?.id) return;
    const url = await exportBatchJson(batch.id);
    if (url) {
      window.open(url, '_blank');
    }
  };

  const handleStartParse = async () => {
    if (!batch?.id) return;
    toast.success("开始解析任务已启动");
    await startParse(batch.id);
    toast.success("文档解析完成");
  };

  const handleSubmitForReview = async () => {
    if (!batch?.id) return;
    await submitForReview(batch.id);
    setBatchStatus("submitted");
    toast.success("已提交审核");
  };

  // ---------------- Module Comparison Helpers ----------------

  /**
   * 启动模块比对任务
   * 后端接口: POST /api/batch/{batchId}/module-comparison/start
   * Request: { tagIds?: string[], includeFiles?: string[] }
   * Response: { taskId: string, status: 'processing', totalTags: number, totalPairs: number, message: string }
   */
  const handleStartComparison = async () => {
    if (!batch?.id) return;

    // Open dialog and set initial state first for immediate feedback
    setComparisonDialogOpen(true);
    setComparisonStatus('processing');
    setComparisonProgress(0);
    setComparisonCurrentTag(tagPool[0]?.name || "");
    setComparisonTotal(tagPool.length * 10);
    setComparisonProcessed(0);

    // Call API to start comparison
    await startComparison(batch.id);

    // Get taskId from store and start polling
    const taskId = useComparisonStore.getState().task?.taskId;
    if (taskId) {
      startComparisonPolling(taskId);
    }
  };

  /**
   * 轮询模块比对进度
   * 后端接口: GET /api/batch/{batchId}/module-comparison/{taskId}/progress
   * Response: {
   *   taskId: string,
   *   status: 'processing' | 'completed' | 'failed' | 'cancelled',
   *   progress: number,
   *   currentTag: string,
   *   processedPairs: number,
   *   totalPairs: number,
   *   estimatedSeconds: number,
   *   results?: ModuleComparisonResult
   * }
   */
  const startComparisonPolling = (taskId: string) => {
    let mockProgress = 0;
    let mockTagIndex = 0;

    comparisonIntervalRef.current = setInterval(() => {
      // Mock: 模拟进度增长
      mockProgress += Math.random() * 8 + 2; // 每秒增长2-10%

      if (mockProgress >= 100) {
        mockProgress = 100;
        setComparisonProgress(100);
        setComparisonStatus('completed');
        setComparisonProcessed(comparisonTotal);
        setComparisonEstimatedSeconds(0);

        if (comparisonIntervalRef.current) {
          clearInterval(comparisonIntervalRef.current);
          comparisonIntervalRef.current = null;
        }
      } else {
        setComparisonProgress(Math.floor(mockProgress));

        // Mock: 更新当前处理的标签
        const tagIndex = Math.floor((mockProgress / 100) * tagPool.length);
        if (tagIndex !== mockTagIndex && tagIndex < tagPool.length) {
          mockTagIndex = tagIndex;
          setComparisonCurrentTag(tagPool[tagIndex].name);
        }

        // Mock: 更新已处理数量和预估时间
        const processed = Math.floor((mockProgress / 100) * comparisonTotal);
        setComparisonProcessed(processed);

        const remaining = 100 - mockProgress;
        const estimatedSeconds = Math.ceil((remaining / 10) * 1); // 假设每10%需要1秒
        setComparisonEstimatedSeconds(estimatedSeconds);
      }
    }, 1000); // 每秒更新一次
  };

  /**
   * 取消模块比对任务
   * 后端接口: POST /api/batch/{batchId}/module-comparison/{taskId}/cancel
   * Response: { success: boolean, message: string }
   */
  const handleCancelComparison = () => {
    if (comparisonIntervalRef.current) {
      clearInterval(comparisonIntervalRef.current);
      comparisonIntervalRef.current = null;
    }
    setComparisonStatus('cancelled');
  };

  /**
   * 关闭比对弹窗（最小化到后台）
   */
  const handleMinimizeComparison = () => {
    setComparisonDialogOpen(false);
    // 注意：轮询继续运行，任务在后台继续
  };

  /**
   * 完全关闭比对弹窗并清理状态
   */
  const handleCloseComparison = () => {
    setComparisonDialogOpen(false);
    if (comparisonStatus === 'processing' || comparisonStatus === 'idle') {
      handleCancelComparison();
    }
    // 延迟重置状态，避免关闭动画时显示异常
    setTimeout(() => {
      setComparisonStatus('idle');
      setComparisonTaskId(null);
      setComparisonProgress(0);
      setComparisonProcessed(0);
      setComparisonTotal(0);
      setComparisonCurrentTag("");
      setComparisonEstimatedSeconds(0);
    }, 300);
  };

  // 组件卸载时清理定时器
  const cleanupComparisonPolling = useCallback(() => {
    if (comparisonIntervalRef.current) {
      clearInterval(comparisonIntervalRef.current);
      comparisonIntervalRef.current = null;
    }
  }, []);

  // ---------------- Upload Helpers ----------------

  const CODE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const genCode = useCallback((idx: number) => {
    if (idx < 26) return `文档${CODE_CHARS[idx]}`;
    return `文档${CODE_CHARS[Math.floor(idx / 26) - 1]}${CODE_CHARS[idx % 26]}`;
  }, []);

  const detectType = (name: string): BatchFile["type"] | null => {
    const ext = name.split(".").pop()?.toLowerCase() ?? "";
    if (ext === "pdf") return "pdf";
    if (ext === "docx" || ext === "doc") return "word";
    // 不支持的格式
    return null;
  };

  const fmtSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleFiles = useCallback(
    (newFiles: File[]) => {
      if (!newFiles.length) return;

      // 过滤掉不支持的格式
      const validFiles: File[] = [];
      const invalidFiles: string[] = [];

      newFiles.forEach((file) => {
        const fileType = detectType(file.name);
        if (fileType) {
          validFiles.push(file);
        } else {
          invalidFiles.push(file.name);
        }
      });

      if (invalidFiles.length > 0) {
        alert(`以下文件格式不支持，已跳过：\n${invalidFiles.join('\n')}\n\n当前仅支持 PDF 和 Word 格式`);
      }

      if (!validFiles.length) return;

      // Connect to store's uploadFiles
      if (batch?.id && validFiles.length > 0) {
        const dataTransfer = new DataTransfer();
        validFiles.forEach(file => dataTransfer.items.add(file));
        uploadFiles(batch.id, dataTransfer.files);
      }
    },
    [batch, uploadFiles],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      handleFiles(Array.from(e.dataTransfer.files));
    },
    [handleFiles],
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(Array.from(e.target.files ?? []));
    e.target.value = "";
  };

  const openFilePicker = () => fileInputRef.current?.click();

  // -----------------------------------------------

  const batchStats = {
    name: "国网华东云平台服务采购 · 批次 #BP-2026-041801",
    total: displayFiles.length,
    parsed: displayFiles.filter((f) => f.status === "done").length,
    parsing: displayFiles.filter((f) => f.status === "parsing").length,
    failed: displayFiles.filter((f) => f.status === "failed").length,
    tags: displayTags.length,
    modules: displayFiles.reduce((sum, f) => sum + f.modules, 0),
    groups: 6,
    reviewing: 2,
  };

  return (
    <>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.doc,.docx"
        className="hidden"
        onChange={handleInputChange}
      />

      {/* ========================================================================
       *  PageHeader · 顶部按键区（详见 /docs/FILE_PARSE_PAGE.md §2）
       *  顺序：上传文件 / 开始解析 / 标签管理 / 模块比对 / 导出 JSON / 提交审核
       *  最后一枚为主按键（实色），其余 outline。
       * ====================================================================== */}
      <PageHeader
        title="文件解析 · 批次工作台"
        description="批量上传 → 文档解析 → 模块标签化 → 同标签逐一比较 → 高一致模块识别 → 提交审核"
        actions={
          <>
            {/* 上传文件：触发隐藏 input；accept=".pdf,.doc,.docx" */}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={openFilePicker}>
              <Upload className="w-4 h-4" /> 上传文件
            </Button>
            {/* 开始解析：批次状态 draft → parsing；POST /batches/{id}/parse:start */}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleStartParse} disabled={loading}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} 开始解析
            </Button>
            {/* 标签管理：打开右侧 Sheet（720px），含重命名/合并/标准化/删除/新增 */}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setTagManagerOpen(true)}>
              <Settings2 className="w-4 h-4" /> 标签管理
            </Button>
            {/* 模块比对：启动跨文档比对任务；处理中显示 Loader2 + 文案变更 + disabled */}
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={handleStartComparison}
              disabled={comparisonStatus === 'processing'}
            >
              {comparisonStatus === 'processing' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> 比对进行中...
                </>
              ) : (
                <>
                  <Target className="w-4 h-4" /> 模块比对
                </>
              )}
            </Button>
            {/* 导出 JSON：批次级（含 batch/files/modules/tags/candidateGroups 五段） */}
            <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExportJSON}>
              <Download className="w-4 h-4" /> 导出 JSON
            </Button>
            {/* 提交审核：进入「模块审核」页面流转；批次状态 wait_submit → submitted */}
            <Button size="sm" className="gap-1.5" onClick={handleSubmitForReview}>
              <Send className="w-4 h-4" /> 提交审核
            </Button>
          </>
        }
      />

      {/* -------- 顶部批次概览 -------- */}
      <Card className="p-4 mb-4 gap-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-primary/10 text-primary flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[14px]">{batchStats.name}</span>
                <Badge variant="outline" className={`${batchStatusTone[batchStatus].tone} font-normal`}>
                  {batchStatusTone[batchStatus].text}
                </Badge>
              </div>
              <div className="text-[11.5px] text-muted-foreground mt-0.5">
                {batchStatusTone[batchStatus].desc} · 高一致阈值 ≥ {HIGH_THRESHOLD}%
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6 flex-wrap">
            {[
              { l: "文档总数",         v: batchStats.total,     tone: "text-foreground" },
              { l: "已解析",           v: batchStats.parsed,    tone: "text-emerald-600" },
              { l: "解析中",           v: batchStats.parsing,   tone: "text-violet-600" },
              { l: "已识别模块",       v: batchStats.modules,   tone: "text-blue-600" },
              { l: "候选组",           v: batchStats.groups,    tone: "text-indigo-600" },
              { l: "待审核",           v: batchStats.reviewing, tone: "text-amber-600" },
            ].map((s) => (
              <div key={s.l} className="flex flex-col">
                <span className="text-[11.5px] text-muted-foreground">{s.l}</span>
                <span className={`text-[20px] leading-tight tabular-nums ${s.tone}`}>{s.v}</span>
              </div>
            ))}
          </div>
        </div>
        {/* 链路可视化 */}
        <div className="flex items-center gap-1.5 pt-2 border-t border-border flex-wrap">
          {[
            { t: "批量上传",       ok: true  },
            { t: "文档解析",       ok: true  },
            { t: "模块标签化",     ok: true  },
            { t: "同标签逐一比较", ok: true  },
            { t: "高一致模块识别", ok: false, active: true },
            { t: "提交审核",       ok: false },
          ].map((s, i, arr) => (
            <div key={s.t} className="flex items-center gap-1.5">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11.5px] ${
                s.ok ? "bg-emerald-50 text-emerald-700" :
                s.active ? "bg-primary/10 text-primary" :
                "bg-muted text-muted-foreground"
              }`}>
                {s.ok && <Check className="w-3 h-3" />}
                {s.t}
              </span>
              {i < arr.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground/60" />}
            </div>
          ))}
        </div>
      </Card>

      {/* ========================================================================
       *  三栏主体（grid 300px / 1fr / 340px）— 详见 /docs/FILE_PARSE_PAGE.md §5
       *    左 文档列表  : 上传/筛选/卡片（多选/激活/进度/失败重试）
       *    中 文档详情  : Tabs(summary 摘要 / toc 目录 / modules 模块 / locate 定位)
       *    右 标签池    : 5 状态切换；点击标签切换下半区基准
       * ====================================================================== */}
      {/* -------- 三栏主体 -------- */}
      <div className="grid grid-cols-[300px_1fr_340px] gap-4 mb-4">
        {/* ========== 左：文档列表 ========== */}
        <Card className="p-0 gap-0 overflow-hidden">
          <div className="px-3 py-2.5 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px]">文档列表</span>
              <span className="text-[11.5px] text-muted-foreground">{filteredFiles.length} / {displayFiles.length}</span>
            </div>
            {selectedFiles.length > 0 && (
              <span className="text-[11px] text-primary">已选 {selectedFiles.length}</span>
            )}
          </div>
          <div className="px-3 py-2 border-b border-border flex items-center gap-1.5">
            <Select value={fileStatusFilter} onValueChange={(v) => setFileStatusFilter(v as any)}>
              <SelectTrigger className="h-7 flex-1 text-[12px]">
                <SelectValue placeholder="状态" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部状态</SelectItem>
                <SelectItem value="uploading">上传中</SelectItem>
                <SelectItem value="parsing">解析中</SelectItem>
                <SelectItem value="done">已完成</SelectItem>
                <SelectItem value="failed">失败</SelectItem>
              </SelectContent>
            </Select>
            <Select value={fileTypeFilter} onValueChange={(v) => setFileTypeFilter(v as any)}>
              <SelectTrigger className="h-7 flex-1 text-[12px]">
                <SelectValue placeholder="类型" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部类型</SelectItem>
                <SelectItem value="pdf">PDF</SelectItem>
                <SelectItem value="word">Word</SelectItem>
                <SelectItem value="ppt" disabled>
                  <span className="flex items-center gap-1.5">
                    PPT <span className="text-[10px] text-muted-foreground">(后续支持)</span>
                  </span>
                </SelectItem>
                <SelectItem value="txt" disabled>
                  <span className="flex items-center gap-1.5">
                    TXT <span className="text-[10px] text-muted-foreground">(后续支持)</span>
                  </span>
                </SelectItem>
                <SelectItem value="md" disabled>
                  <span className="flex items-center gap-1.5">
                    Markdown <span className="text-[10px] text-muted-foreground">(后续支持)</span>
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="px-3 py-2 border-b border-border border-dashed space-y-1.5">
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={openFilePicker}
              className={`border-2 border-dashed rounded-md py-3 flex items-center justify-center gap-2 cursor-pointer transition-all text-[12.5px] select-none ${
                isDragOver
                  ? "border-primary bg-primary/5 text-primary scale-[1.01]"
                  : "border-border hover:border-primary/50 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Upload className={`w-3.5 h-3.5 ${isDragOver ? "animate-bounce" : ""}`} />
              {isDragOver ? "松开即可上传" : "点击或拖拽上传"}
            </div>
            <div className="text-[11px] text-muted-foreground text-center">
              支持格式：PDF、Word（.docx）· PPT / TXT / Markdown 后续支持
            </div>
          </div>

          <div className="max-h-[calc(100vh-440px)] overflow-y-auto">
            {filteredFiles.map((f) => {
              const FI = fileIcon[f.type];
              const Ic = FI.icon;
              const st = statusTone[f.status];
              const active = activeFileId === f.id;
              const checked = selectedFiles.includes(f.id);
              return (
                <div
                  key={f.id}
                  onClick={() => setActiveFileId(f.id)}
                  className={`px-3 py-2.5 border-b border-border last:border-0 cursor-pointer transition-colors ${
                    active ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div onClick={(e) => e.stopPropagation()} className="pt-0.5">
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) =>
                          setSelectedFiles((s) => (v ? [...s, f.id] : s.filter((x) => x !== f.id)))
                        }
                      />
                    </div>
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${FI.tone}`}>
                      <Ic className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-muted-foreground shrink-0">{f.code}</span>
                        <div className="text-[12.5px] truncate">{f.name}</div>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <Badge variant="outline" className={`${st.tone} text-[10.5px] h-[18px] px-1.5 font-normal`}>
                          {f.status === "parsing" && <Loader2 className="w-2.5 h-2.5 mr-1 animate-spin" />}
                          {f.status === "done"    && <CheckCircle2 className="w-2.5 h-2.5 mr-1" />}
                          {f.status === "failed"  && <AlertTriangle className="w-2.5 h-2.5 mr-1" />}
                          {st.text}
                        </Badge>
                        {f.aggregated && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10.5px] h-[18px] px-1.5 font-normal">
                            已聚合
                          </Badge>
                        )}
                      </div>

                      {(f.status === "uploading" || f.status === "parsing") && (
                        <div className="mt-1.5">
                          <Progress value={f.progress} className="h-1" />
                          <div className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">{f.progress}%</div>
                        </div>
                      )}
                      {f.status === "done" && (
                        <div className="text-[11px] text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                          <span>{f.pages} 页 · {f.size}</span>
                          <span>·</span>
                          <span>模块 <span className="text-foreground tabular-nums">{f.modules}</span></span>
                          <span>标签 <span className="text-foreground tabular-nums">{f.tags}</span></span>
                        </div>
                      )}
                      {f.status === "failed" && (
                        <div className="text-[11px] text-red-600 mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> {f.warn}
                          <button
                            className="ml-auto text-primary flex items-center gap-0.5"
                            onClick={(e) => { e.stopPropagation(); retryFileParse(f.id); }}
                          >
                            <RefreshCcw className="w-3 h-3" /> 重试
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* ========== 中：当前文档详情 ========== */}
        <Card className="p-0 gap-0 overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {(() => { const Ic = fileIcon[activeFile.type].icon; return <Ic className="w-4 h-4 text-red-600" />; })()}
                <span className="text-[11px] text-muted-foreground">{activeFile.code}</span>
                <span className="text-[14px] truncate">{activeFile.name}</span>
                <Badge variant="outline" className={`${statusTone[activeFile.status].tone} font-normal`}>{statusTone[activeFile.status].text}</Badge>
              </div>
              <div className="text-[11.5px] text-muted-foreground mt-1">
                {activeFile.pages} 页 · {activeFile.size} · 提取模块 {activeFile.modules} 个 · 识别标签 {activeFile.tags} 个
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button variant="outline" size="sm" className="h-8">查看原文</Button>
              <Button variant="outline" size="sm" className="h-8">导出 JSON</Button>
            </div>
          </div>

          <Tabs value={middleTab} onValueChange={setMiddleTab} className="gap-0">
            <div className="px-5 border-b border-border">
              <TabsList className="bg-transparent p-0 h-auto gap-1">
                {[
                  { v: "summary",  t: "全文摘要", i: Sparkles },
                  { v: "toc",      t: "章节结构", i: Layers },
                  { v: "modules",  t: "模块明细", i: Target },
                  { v: "locate",   t: "原文定位", i: MapPin },
                ].map((x) => {
                  const Ic = x.i;
                  return (
                    <TabsTrigger
                      key={x.v}
                      value={x.v}
                      className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-primary data-[state=active]:text-primary border-b-2 border-transparent rounded-none px-3 py-2.5 text-[13px] gap-1.5"
                    >
                      <Ic className="w-3.5 h-3.5" /> {x.t}
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </div>

            {/* 全文摘要 */}
            <TabsContent value="summary" className="p-5 mt-0 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[12.5px] text-muted-foreground">摘要长度</span>
                <div className="inline-flex border border-border rounded-md overflow-hidden">
                  {(["300", "500", "custom"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setSummaryLen(s)}
                      className={`px-3 py-1 text-[12.5px] ${summaryLen === s ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}
                    >
                      {s === "custom" ? "自定义" : `${s} 字`}
                    </button>
                  ))}
                </div>
                {summaryLen === "custom" && <Input type="number" defaultValue={800} className="w-24 h-8" />}
                <div className="flex-1" />
                <Button variant="outline" size="sm" className="h-8 gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> 重新生成
                </Button>
              </div>
              <div className="rounded-md border border-border bg-muted/20 p-4 text-[13px] leading-relaxed">
                本项目为国家电网华东分部 2026 年度云平台服务采购项目，涵盖 IaaS 基础设施、PaaS 中台、安全运营与运维服务四大部分。
                要求投标人具备信息系统集成及服务一级以上、CMMI L5、涉密甲级资质；系统采用双活数据中心，可用性 ≥ 99.99%，
                RTO ≤ 15 分钟；具备全栈信创替代能力，适配鲲鹏 / 海光 / 飞腾。总工期 120 天，投标保证金 80 万元（银行保函），
                投标截止 2026-05-08 17:00。
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-md border border-border p-3">
                  <div className="flex items-center gap-1.5 mb-2 text-[12.5px] text-muted-foreground">
                    <Hash className="w-3.5 h-3.5" /> 关键词
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["双活", "云原生", "信创", "99.99%", "RTO ≤ 15min", "CMMI L5", "涉密甲级", "K8s"].map((k) => (
                      <span key={k} className="text-[11.5px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{k}</span>
                    ))}
                  </div>
                </div>
                <div className="rounded-md border border-border p-3">
                  <div className="flex items-center gap-1.5 mb-2 text-[12.5px] text-muted-foreground">
                    <ShieldAlert className="w-3.5 h-3.5 text-red-500" /> 风险点
                  </div>
                  <ul className="space-y-1 text-[12.5px]">
                    <li className="flex gap-1.5"><span className="w-1 h-1 rounded-full bg-red-500 mt-1.5 shrink-0" />安防承包一级资质缺失</li>
                    <li className="flex gap-1.5"><span className="w-1 h-1 rounded-full bg-amber-500 mt-1.5 shrink-0" />RPO 指标未明确</li>
                    <li className="flex gap-1.5"><span className="w-1 h-1 rounded-full bg-amber-500 mt-1.5 shrink-0" />付款比例偏离标准</li>
                  </ul>
                </div>
                <div className="rounded-md border border-border p-3">
                  <div className="flex items-center gap-1.5 mb-2 text-[12.5px] text-muted-foreground">
                    <ListChecks className="w-3.5 h-3.5 text-primary" /> 行动项
                  </div>
                  <ul className="space-y-1 text-[12.5px]">
                    <li className="flex gap-1.5"><span className="w-4 text-muted-foreground tabular-nums">1.</span>补充 ISO 27001 扫描件</li>
                    <li className="flex gap-1.5"><span className="w-4 text-muted-foreground tabular-nums">2.</span>澄清容灾 RTO 说明</li>
                    <li className="flex gap-1.5"><span className="w-4 text-muted-foreground tabular-nums">3.</span>保证金换银行保函</li>
                  </ul>
                </div>
              </div>
            </TabsContent>

            {/* 章节结构 */}
            <TabsContent value="toc" className="p-5 mt-0">
              <ol className="space-y-1 text-[13px]">
                {[
                  { t: "第一章 · 投标邀请与须知",   p: "P1",   tag: "-" },
                  { t: "第二章 · 评标办法",         p: "P18",  tag: "-" },
                  { t: "第三章 · 总体技术方案",     p: "P23",  tag: "技术方案" },
                  { t: "第四章 · 实施计划与里程碑", p: "P59",  tag: "实施计划" },
                  { t: "第五章 · 售后与运维服务",   p: "P75",  tag: "售后服务" },
                  { t: "第六章 · 商务条款响应",     p: "P93",  tag: "商务条款" },
                  { t: "第七章 · 企业资质证明",     p: "P109", tag: "资质证明" },
                  { t: "第八章 · 分项报价说明",     p: "P125", tag: "报价说明" },
                  { t: "第九章 · 项目团队配置",     p: "P139", tag: "项目团队" },
                  { t: "第十章 · 类似案例业绩",     p: "P153", tag: "案例业绩" },
                  { t: "附录 B · 业务连续性章节",   p: "P169", tag: "业务连续性" },
                ].map((c, i) => (
                  <li key={i} className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-muted/40 cursor-pointer">
                    <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>{c.t}</span>
                    {c.tag !== "-" && (
                      <Badge variant="outline" className="font-normal">{c.tag}</Badge>
                    )}
                    <span className="ml-auto text-[11.5px] text-muted-foreground tabular-nums">{c.p}</span>
                  </li>
                ))}
              </ol>
            </TabsContent>

            {/* 模块明细 —— 核心 */}
            <TabsContent value="modules" className="p-0 mt-0">
              <div className="px-5 py-3 border-b border-border flex items-center gap-2">
                <span className="text-[12.5px] text-muted-foreground">当前文档提取模块 · {modulesA.length} 个</span>
                <MetricTooltipIcon />
                <div className="flex-1" />
                <span className="text-[11.5px] text-muted-foreground">点击「查看比对」将基准切换至该模块</span>
              </div>
              <div className="max-h-[calc(100vh-490px)] overflow-y-auto">
                {modulesA.map((m) => {
                  const highlight = alignModuleId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`px-5 py-3 border-b border-border last:border-0 transition-colors ${
                        highlight ? "bg-primary/[0.04] border-l-2 border-l-primary" : "hover:bg-muted/30"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-[13.5px]">{m.name}</span>
                            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-normal">
                              <TagIcon className="w-3 h-3 mr-1" /> {m.tag}
                            </Badge>
                            <span className="text-[11.5px] text-muted-foreground">{m.pageRange}</span>
                            <span className="text-[11px] text-muted-foreground">置信 {m.confidence}%</span>
                            {m.joined ? (
                              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-normal">已参与聚合</Badge>
                            ) : (
                              <Badge variant="outline" className="bg-slate-100 text-slate-600 border-slate-200 font-normal">未聚合</Badge>
                            )}
                          </div>
                          <div className="text-[12.5px] text-muted-foreground line-clamp-2">{m.summary}</div>
                          <div className="mt-2">
                            <MetricLine high={m.high} sameTag={m.sameTag} total={m.totalDocs} avgSim={m.avgSim} />
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <Button
                            size="sm"
                            className="h-7 gap-1.5"
                            onClick={() => { setAlignModuleId(m.id); setAlignTag(m.tag); }}
                          >
                            <Target className="w-3.5 h-3.5" /> 查看比对
                          </Button>
                          <div className="flex items-center gap-0.5">
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" onClick={() => setModuleDetail(m)} title="修改标签">
                              <TagIcon className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" title="合并模块">
                              <Merge className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" title="拆分模块">
                              <Split className="w-3.5 h-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-muted-foreground" title="标记忽略">
                              <EyeOff className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </TabsContent>

            {/* 原文定位 */}
            <TabsContent value="locate" className="p-5 mt-0">
              <div className="grid grid-cols-[240px_1fr] gap-4">
                <div className="space-y-1.5">
                  <div className="text-[12.5px] text-muted-foreground mb-1">模块定位索引</div>
                  {modulesA.map((m) => {
                    const active = alignModuleId === m.id;
                    return (
                      <button
                        key={m.id}
                        onClick={() => setAlignModuleId(m.id)}
                        className={`w-full text-left px-2.5 py-2 rounded-md border text-[12.5px] transition-colors ${
                          active ? "border-primary/40 bg-primary/5" : "border-border hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate">{m.name}</span>
                          <span className="text-[11px] text-muted-foreground tabular-nums">{m.pageRange}</span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5">{m.tag}</div>
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-md border border-border bg-muted/20 p-4 text-[13px] leading-relaxed min-h-[360px]">
                  <div className="flex items-center gap-2 mb-3 text-[12px] text-muted-foreground">
                    <MapPin className="w-3.5 h-3.5" /> 定位于 {baseModule.name} · {baseModule.pageRange}
                  </div>
                  <div className="bg-yellow-50 border border-yellow-200 rounded p-2.5 mb-3">
                    <span className="text-[11.5px] text-yellow-800 flex items-center gap-1 mb-1">
                      <Link2 className="w-3 h-3" /> 模块原文（已高亮）
                    </span>
                    {baseModule.summary}
                  </div>
                  <div className="text-[12.5px] text-muted-foreground whitespace-pre-wrap">
{`...（上下文原文）

投标方采用"双活数据中心 + 云原生微服务"架构设计，通过 Kubernetes 容器编排平台实现业务负载的弹性伸缩与高可用…

3.2 关键技术指标
· 系统可用性：≥ 99.99%
· RTO：≤ 15 分钟
· RPO：≤ 5 分钟

...（下文继续）`}
                  </div>
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                    <Button variant="outline" size="sm" className="h-7 gap-1"><ChevronRight className="w-3 h-3 rotate-180" /> 上一模块</Button>
                    <Button variant="outline" size="sm" className="h-7 gap-1">下一模块 <ChevronRight className="w-3 h-3" /></Button>
                    <div className="flex-1" />
                    <Button variant="outline" size="sm" className="h-7">跳转 PDF 原文</Button>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </Card>

        {/* ========== 右：标签池 / 聚合结果 ========== */}
        <Card className="p-0 gap-0 overflow-hidden">
          <div className="px-3 py-2.5 border-b border-border">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[13px]">标签池 · 聚合结果</span>
                <MetricTooltipIcon />
              </div>
              <span className="text-[11.5px] text-muted-foreground">{filteredTags.length} / {displayTags.length}</span>
            </div>
            <div className="relative mb-2">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="搜索标签"
                className="pl-8 h-8 text-[12.5px]"
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
              />
            </div>
            <div className="inline-flex rounded-md border border-border overflow-hidden w-full">
              {[
                { k: "all",        l: "全部" },
                { k: "pending",    l: "待聚合" },
                { k: "aggregated", l: "已聚合" },
                { k: "reviewing",  l: "待审核" },
                { k: "confirmed",  l: "已确认" },
              ].map((x) => (
                <button
                  key={x.k}
                  onClick={() => setTagStatusFilter(x.k as any)}
                  className={`flex-1 py-1 text-[11.5px] ${
                    tagStatusFilter === x.k ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                  }`}
                >
                  {x.l}
                </button>
              ))}
            </div>
          </div>

          <div className="max-h-[calc(100vh-440px)] overflow-y-auto">
            {filteredTags.map((t) => {
              const st = tagStatusTone[t.status];
              const active = alignTag === t.name;
              return (
                <button
                  key={t.name}
                  onClick={() => handleOpenAlign(t.name)}
                  className={`w-full text-left px-3 py-3 border-b border-border last:border-0 transition-colors ${
                    active ? "bg-primary/5 border-l-2 border-l-primary" : "hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <TagIcon className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[13px]">{t.name}</span>
                      {t.aiGenerated && (
                        <span className="text-[10px] bg-violet-50 text-violet-700 border border-violet-200 rounded px-1 py-0.5">AI 新增</span>
                      )}
                      {t.standard && (
                        <span className="text-[10px] bg-blue-50 text-blue-700 border border-blue-200 rounded px-1 py-0.5">标准</span>
                      )}
                    </div>
                    <Badge variant="outline" className={`${st.tone} font-normal shrink-0`}>
                      <span className={`w-1.5 h-1.5 rounded-full mr-1 ${st.dot}`} /> {st.text}
                    </Badge>
                  </div>
                  <div className="text-[11.5px] text-muted-foreground mb-1.5">
                    模块数量 <span className="text-foreground tabular-nums">{t.moduleCount}</span> · 覆盖文档 <span className="text-foreground tabular-nums">{t.sameTag}</span> / {t.totalDocs}
                  </div>
                  <MetricLine high={t.high} sameTag={t.sameTag} total={t.totalDocs} avgSim={t.avgSim} />
                  <div className="text-[11.5px] text-muted-foreground mt-1.5 line-clamp-1">{t.note}</div>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* ========================================================================
       *  下半区 · 同标签对齐比对区（详见 /docs/FILE_PARSE_PAGE.md §6）
       *    基准 = 当前选中文档（activeFileId）+ 当前选中模块（alignModuleId）
       *    左   : 基准模块卡 + 高一致/同标签/总文档 三个迷你统计
       *    中   : 逐一比对结果表（AlignItem[]，>= HIGH_THRESHOLD 视为高一致）
       *    右   : AI 提炼共性/差异 + 4 操作按键
       *  口径：「高一致部分平均相似度」仅对高一致项求平均（业务方常质疑此口径）
       * ====================================================================== */}
      {/* ========== 下半区：同标签对齐比对区 ========== */}
      <Card className="p-0 gap-0 overflow-hidden">
        <div className="px-5 py-3 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary/10 text-primary flex items-center justify-center">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[14px]">同标签对齐比对区</div>
              <div className="text-[11.5px] text-muted-foreground">
                以当前文档的当前模块为基准，与其他同标签模块逐一比较 · 高一致阈值 ≥ {HIGH_THRESHOLD}%
              </div>
            </div>
            <MetricTooltipIcon />
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-normal">标签 · {alignTag}</Badge>
            <Button variant="outline" size="sm" className="h-8 gap-1.5"><RefreshCcw className="w-3.5 h-3.5" /> 重新计算</Button>
          </div>
        </div>

        <div className="grid grid-cols-[340px_1fr_320px]">
          {/* 基准模块 */}
          <div className="p-5 border-r border-border bg-muted/10">
            <div className="flex items-center gap-1.5 mb-2 text-[12px] text-muted-foreground">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> 当前基准模块
            </div>
            <div className="rounded-md border-2 border-primary/30 bg-primary/[0.02] p-3 space-y-2">
              <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                <FileText className="w-3 h-3" />
                <span>{activeFile.code}</span>
                <span className="truncate">· {activeFile.name}</span>
              </div>
              <div className="text-[13.5px]">{baseModule.name}</div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-normal">
                  <TagIcon className="w-3 h-3 mr-1" /> {baseModule.tag}
                </Badge>
                <span className="text-[11.5px] text-muted-foreground">{baseModule.pageRange}</span>
              </div>
              <div className="text-[12px] text-muted-foreground leading-relaxed">{baseModule.summary}</div>
              <div className="pt-2 border-t border-primary/20">
                <MetricLine high={baseModule.high} sameTag={baseModule.sameTag} total={baseModule.totalDocs} avgSim={baseModule.avgSim} compact />
              </div>
            </div>

            {/* 迷你汇总 */}
            <div className="grid grid-cols-3 gap-2 mt-3">
              <div className="rounded-md border border-border p-2 text-center">
                <div className="text-[10.5px] text-muted-foreground">高一致</div>
                <div className="text-[18px] text-emerald-600 tabular-nums">{baseModule.high}</div>
              </div>
              <div className="rounded-md border border-border p-2 text-center">
                <div className="text-[10.5px] text-muted-foreground">同标签</div>
                <div className="text-[18px] text-foreground tabular-nums">{baseModule.sameTag}</div>
              </div>
              <div className="rounded-md border border-border p-2 text-center">
                <div className="text-[10.5px] text-muted-foreground">总文档</div>
                <div className="text-[18px] text-foreground tabular-nums">{baseModule.totalDocs}</div>
              </div>
            </div>
            <div className="text-[11px] text-muted-foreground mt-2">
              高一致部分平均相似度：<span className="text-primary tabular-nums">{baseModule.avgSim}%</span> （仅高一致项参与计算）
            </div>
          </div>

          {/* 逐一比对结果 */}
          <div className="p-0">
            <div className="px-5 py-3 border-b border-border flex items-center gap-2">
              <span className="text-[13px]">逐一比对结果</span>
              <span className="text-[11.5px] text-muted-foreground">共 {alignItemsForAfterSale.length} 项 · 与基准模块逐一比较</span>
              <div className="flex-1" />
              <Button variant="outline" size="sm" className="h-7 gap-1.5">
                <Filter className="w-3.5 h-3.5" /> 筛选
              </Button>
            </div>
            <table className="w-full text-[13px]">
              <thead className="bg-muted/30 text-[12px] text-muted-foreground text-left">
                <tr>
                  <th className="px-4 py-2.5">对比文档</th>
                  <th className="px-3 py-2.5">对比模块</th>
                  <th className="px-3 py-2.5 w-[160px]">相似度</th>
                  <th className="px-3 py-2.5">结论</th>
                  <th className="px-3 py-2.5 min-w-[220px]">差异摘要</th>
                  <th className="px-3 py-2.5 w-24 text-right pr-4">操作</th>
                </tr>
              </thead>
              <tbody>
                {alignItemsForAfterSale.map((a, i) => {
                  const isHigh = a.similarity >= HIGH_THRESHOLD;
                  return (
                    <tr key={i} className="border-t border-border hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-muted-foreground">{a.docCode}</span>
                          <span className="truncate max-w-[180px]">{a.docName}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">{a.moduleName}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-[80px] h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full ${isHigh ? "bg-emerald-500" : "bg-amber-500"}`}
                              style={{ width: `${a.similarity}%` }}
                            />
                          </div>
                          <span className={`tabular-nums text-[12.5px] ${isHigh ? "text-emerald-600" : "text-amber-600"}`}>
                            {a.similarity}%
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant="outline"
                          className={
                            isHigh
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200 font-normal"
                              : "bg-slate-100 text-slate-700 border-slate-200 font-normal"
                          }
                        >
                          {isHigh ? (
                            <><CheckCircle2 className="w-3 h-3 mr-1" /> 高一致</>
                          ) : (
                            <><Minus className="w-3 h-3 mr-1" /> 低一致</>
                          )}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground text-[12.5px]">{a.diffSummary}</td>
                      <td className="px-3 py-3 text-right">
                        <Button variant="ghost" size="sm" className="h-7 text-primary">查看差异</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="px-5 py-2.5 border-t border-border text-[11.5px] text-muted-foreground flex items-center gap-1">
              <Info className="w-3.5 h-3.5" />
              只有「高一致」项参与「高一致部分平均相似度」的计算（当前样本：92%、89%、94% 取均值 ≈ {baseModule.avgSim}%，不含 61% 的低一致项）
            </div>
          </div>

          {/* AI 提炼 + 操作 */}
          <div className="p-5 border-l border-border bg-muted/10 space-y-3">
            <div>
              <div className="flex items-center gap-1.5 mb-2 text-[12px] text-primary">
                <Sparkles className="w-3.5 h-3.5" /> AI 提炼结果
              </div>
              <div className="space-y-2 text-[12.5px]">
                <div className="rounded-md border border-emerald-200 bg-emerald-50/50 p-2.5">
                  <div className="text-[11px] text-emerald-700 mb-1">高一致共性内容</div>
                  <div>7×24 驻场服务 · 重要故障 15 分钟响应 / 4 小时到场 · 三级响应机制</div>
                </div>
                <div className="rounded-md border border-amber-200 bg-amber-50/50 p-2.5">
                  <div className="text-[11px] text-amber-700 mb-1">主要差异点</div>
                  <div>运维年限 2 / 3 / 5 年不一致；文档D 金融行业额外要求驻场人员背景</div>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-primary/30 bg-primary/[0.03] p-3">
              <div className="flex items-center gap-1.5 mb-1 text-[12px] text-primary">
                <PackagePlus className="w-3.5 h-3.5" /> 建议生成候选模块组
              </div>
              <div className="text-[12.5px] text-muted-foreground mb-1">
                4 个文档中有 3 个达到高一致，建议以基准模块为骨架生成候选模块组。
              </div>
              <div className="text-[12px]">
                推荐模板名称：<span className="text-foreground">售后服务 · 企业级 7×24 驻场标准版</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button size="sm" className="h-8 gap-1.5">
                <PackagePlus className="w-3.5 h-3.5" /> 生成候选组
              </Button>
              <Button size="sm" variant="outline" className="h-8 gap-1.5">
                <Send className="w-3.5 h-3.5" /> 提交审核
              </Button>
              <Button size="sm" variant="outline" className="h-8 gap-1.5">
                <Star className="w-3.5 h-3.5" /> 重点关注
              </Button>
              <Button size="sm" variant="outline" className="h-8 gap-1.5 text-muted-foreground">
                <Undo2 className="w-3.5 h-3.5" /> 重新打标签
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* -------- 模块详情 / 改标签 抽屉 -------- */}
      <Sheet open={!!moduleDetail} onOpenChange={(o) => !o && setModuleDetail(null)}>
        <SheetContent className="w-[480px] sm:max-w-[480px] p-0 gap-0">
          {moduleDetail && (
            <>
              <SheetHeader className="px-5 py-4 border-b border-border">
                <SheetTitle className="text-[15px]">{moduleDetail.name}</SheetTitle>
                <SheetDescription className="text-[12.5px]">
                  {moduleDetail.pageRange} · 置信度 {moduleDetail.confidence}%
                </SheetDescription>
              </SheetHeader>
              <div className="p-5 space-y-4">
                <div>
                  <div className="text-[12.5px] text-muted-foreground mb-2">当前标签</div>
                  <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 font-normal">
                    <TagIcon className="w-3 h-3 mr-1" /> {moduleDetail.tag}
                  </Badge>
                </div>
                <div>
                  <div className="text-[12.5px] text-muted-foreground mb-2">替换为</div>
                  <Select defaultValue={moduleDetail.tag}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {tagPool.map((t) => (
                        <SelectItem key={t.name} value={t.name}>{t.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="text-[11.5px] text-muted-foreground mt-1.5">
                    修改标签后将重新触发逐一比较计算
                  </div>
                </div>
                <div className="rounded-md border border-border bg-muted/20 p-3">
                  <MetricLine high={moduleDetail.high} sameTag={moduleDetail.sameTag} total={moduleDetail.totalDocs} avgSim={moduleDetail.avgSim} />
                </div>
              </div>
              <div className="px-5 py-3 border-t border-border flex items-center gap-2">
                <Button size="sm" className="flex-1">保存</Button>
                <Button size="sm" variant="outline" onClick={() => setModuleDetail(null)}>取消</Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* -------- 标签管理抽屉 -------- */}
      {/* ========================================================================
       *  子页面 · 标签管理 Sheet（720px） — 详见 /docs/FILE_PARSE_PAGE.md §7
       *  入口：顶部「标签管理」按键
       *  内容：
       *    - 智能合并建议条（应用归并 / 忽略）
       *    - 搜索 + 新增按钮
       *    - 标签卡片列表，每张卡右侧 4 枚图标按钮：
       *        重命名(Pencil) / 合并相近(Merge) / 标记为标准(Check, 已标准时禁用) / 删除(X)
       *  关联三个 Dialog：重命名 / 合并 / 新增（在本组件下方依次声明）
       * ====================================================================== */}
      <Sheet open={tagManagerOpen} onOpenChange={setTagManagerOpen}>
        <SheetContent className="w-[720px] sm:max-w-[720px] p-0 gap-0 overflow-y-auto">
          <SheetHeader className="px-5 py-4 border-b border-border">
            <SheetTitle className="text-[15px]">标签管理</SheetTitle>
            <SheetDescription className="text-[12.5px]">
              查看批次中全部标签 · 支持重命名、合并相近、别名归并、标记为标准
            </SheetDescription>
          </SheetHeader>

          {/* 别名归并示意 */}
          <div className="px-5 py-4 border-b border-border">
            <div className="text-[13px] mb-2">别名归并建议</div>
            <div className="rounded-md border border-border p-3 bg-muted/20 text-[12.5px]">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="px-2 py-1 rounded bg-white border border-border">实施方案</span>
                <span className="px-2 py-1 rounded bg-white border border-border">实施计划</span>
                <span className="px-2 py-1 rounded bg-white border border-border">项目实施计划</span>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-normal">标准标签 · 实施计划</Badge>
              </div>
              <div className="flex items-center gap-1.5">
                <Button size="sm" className="h-7 gap-1"><Merge className="w-3.5 h-3.5" /> 应用归并</Button>
                <Button size="sm" variant="outline" className="h-7">忽略</Button>
              </div>
            </div>
          </div>

          <div className="px-5 py-3 border-b border-border flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="搜索标签"
                className="pl-8 h-8"
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
              />
            </div>
            <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={handleAddTag}><Plus className="w-3.5 h-3.5" /> 新增</Button>
          </div>

          <table className="w-full text-[13px]">
            <thead className="bg-muted/30 text-[12px] text-muted-foreground text-left">
              <tr>
                <th className="px-5 py-2.5">标签名称</th>
                <th className="px-3 py-2.5">来源</th>
                <th className="px-3 py-2.5">模块数</th>
                <th className="px-3 py-2.5">覆盖文档</th>
                <th className="px-3 py-2.5">状态</th>
                <th className="px-3 py-2.5 w-[160px] text-right pr-5">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredTags.map((t) => {
                const st = tagStatusTone[t.status];
                return (
                  <tr key={t.name} className="border-t border-border hover:bg-muted/30">
                    <td className="px-5 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <TagIcon className="w-3.5 h-3.5 text-primary" />
                        {t.name}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {t.aiGenerated ? (
                        <Badge variant="outline" className="bg-violet-50 text-violet-700 border-violet-200 font-normal">AI 新增</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-normal">标准</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{t.moduleCount}</td>
                    <td className="px-3 py-2.5 tabular-nums text-muted-foreground">{t.sameTag} / {t.totalDocs}</td>
                    <td className="px-3 py-2.5">
                      <Badge variant="outline" className={`${st.tone} font-normal`}>{st.text}</Badge>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button className="p-1.5 rounded hover:bg-muted text-muted-foreground" title="重命名" onClick={() => handleRenameTag(t.name)}><Pencil className="w-3.5 h-3.5" /></button>
                      <button className="p-1.5 rounded hover:bg-muted text-muted-foreground" title="合并相近" onClick={() => handleMergeTag(t.name)}><Merge className="w-3.5 h-3.5" /></button>
                      <button className="p-1.5 rounded hover:bg-muted text-muted-foreground" title="标记为标准" onClick={() => handleMarkAsStandard(t.name)} disabled={t.standard}><Check className="w-3.5 h-3.5" /></button>
                      <button className="p-1.5 rounded hover:bg-muted text-red-500" title="删除" onClick={() => handleDeleteTag(t.name)}><X className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="px-5 py-3 border-t border-border flex items-center gap-2">
            <Button size="sm" className="gap-1.5 ml-auto"><Check className="w-3.5 h-3.5" /> 保存变更</Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* -------- 重命名标签对话框 -------- */}
      <Dialog open={renameDialogOpen} onOpenChange={setRenameDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">重命名标签</DialogTitle>
            <DialogDescription className="text-[12.5px]">
              修改标签名称后，所有使用该标签的模块将自动更新
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-[13px] text-muted-foreground">原标签名称</label>
              <Input value={renameTagName} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <label className="text-[13px] text-muted-foreground">新标签名称</label>
              <Input
                value={renameNewName}
                onChange={(e) => setRenameNewName(e.target.value)}
                placeholder="请输入新标签名称"
                onKeyDown={(e) => e.key === "Enter" && confirmRenameTag()}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameDialogOpen(false)}>取消</Button>
            <Button onClick={confirmRenameTag}>确定</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------- 合并标签对话框 -------- */}
      <Dialog open={mergeDialogOpen} onOpenChange={setMergeDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">合并标签</DialogTitle>
            <DialogDescription className="text-[12.5px]">
              将源标签的所有模块合并到目标标签，源标签将被删除
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-[13px] text-muted-foreground">源标签（将被删除）</label>
              <Input value={mergeTagName} disabled className="bg-muted/50" />
            </div>
            <div className="space-y-2">
              <label className="text-[13px] text-muted-foreground">目标标签（合并至）</label>
              <Select value={mergeTargetTag} onValueChange={setMergeTargetTag}>
                <SelectTrigger>
                  <SelectValue placeholder="选择目标标签" />
                </SelectTrigger>
                <SelectContent>
                  {tagPool
                    .filter((t) => t.name !== mergeTagName)
                    .map((t) => (
                      <SelectItem key={t.name} value={t.name}>
                        {t.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMergeDialogOpen(false)}>取消</Button>
            <Button onClick={confirmMergeTag}>确定合并</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------- 新增标签对话框 -------- */}
      <Dialog open={addTagDialogOpen} onOpenChange={setAddTagDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle className="text-[15px]">新增标签</DialogTitle>
            <DialogDescription className="text-[12.5px]">
              创建一个新的标签,可用于后续模块标注
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-[13px] text-muted-foreground">标签名称</label>
              <Input
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="请输入标签名称"
                onKeyDown={(e) => e.key === "Enter" && confirmAddTag()}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddTagDialogOpen(false)}>取消</Button>
            <Button onClick={confirmAddTag}>确定</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* -------- 模块比对进度弹窗 -------- */}
      <Dialog open={comparisonDialogOpen} onOpenChange={(open) => {
        if (!open && comparisonStatus === 'processing') {
          // 点击遮罩或ESC时，最小化到后台
          handleMinimizeComparison();
        } else if (!open) {
          handleCloseComparison();
        }
      }}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="text-[15px] flex items-center gap-2">
              {comparisonStatus === 'processing' && <Loader2 className="w-4 h-4 animate-spin text-primary" />}
              {comparisonStatus === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
              {comparisonStatus === 'failed' && <AlertTriangle className="w-4 h-4 text-red-600" />}
              {comparisonStatus === 'cancelled' && <Info className="w-4 h-4 text-slate-600" />}
              {comparisonStatus === 'processing' && '模块比对进行中'}
              {comparisonStatus === 'completed' && '模块比对已完成'}
              {comparisonStatus === 'failed' && '模块比对失败'}
              {comparisonStatus === 'cancelled' && '模块比对已取消'}
            </DialogTitle>
            <DialogDescription className="text-[12.5px]">
              {comparisonStatus === 'processing' && '正在对批次内所有文档的同标签模块进行逐一比对，计算相似度...'}
              {comparisonStatus === 'completed' && '已完成所有模块的相似度计算，结果已生成'}
              {comparisonStatus === 'failed' && '比对过程中出现错误，请重试或联系管理员'}
              {comparisonStatus === 'cancelled' && '比对任务已被手动取消'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* 进度条 */}
            {(comparisonStatus === 'processing' || comparisonStatus === 'completed') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[12.5px]">
                  <span className="text-muted-foreground">整体进度</span>
                  <span className="font-medium text-foreground">{comparisonProgress}%</span>
                </div>
                <Progress value={comparisonProgress} className="h-2" />
              </div>
            )}

            {/* 当前处理标签 */}
            {comparisonStatus === 'processing' && comparisonCurrentTag && (
              <div className="flex items-center gap-2 p-3 rounded-md bg-muted/50 border border-border">
                <Target className="w-4 h-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-[12.5px] text-muted-foreground">当前处理标签</div>
                  <div className="text-[13px] font-medium text-foreground truncate">{comparisonCurrentTag}</div>
                </div>
              </div>
            )}

            {/* 统计信息 */}
            {(comparisonStatus === 'processing' || comparisonStatus === 'completed') && (
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-md bg-muted/30 border border-border">
                  <div className="text-[11.5px] text-muted-foreground mb-1">已处理比对对数</div>
                  <div className="text-[15px] font-semibold text-foreground">
                    {comparisonProcessed} / {comparisonTotal}
                  </div>
                </div>
                <div className="p-3 rounded-md bg-muted/30 border border-border">
                  <div className="text-[11.5px] text-muted-foreground mb-1">预估剩余时间</div>
                  <div className="text-[15px] font-semibold text-foreground">
                    {comparisonStatus === 'completed' ? '已完成' : `${comparisonEstimatedSeconds}秒`}
                  </div>
                </div>
              </div>
            )}

            {/* 完成后的摘要信息 */}
            {comparisonStatus === 'completed' && (
              <div className="p-3 rounded-md bg-emerald-50 border border-emerald-200">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-[13px] font-medium text-emerald-900 mb-1">比对任务已成功完成</div>
                    <div className="text-[12px] text-emerald-700">
                      共处理 {tagPool.length} 个标签，完成 {comparisonTotal} 对模块比对。
                      结果已保存，您可以在模块审核页面查看详细相似度分析。
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 技术说明 */}
            {comparisonStatus === 'processing' && (
              <div className="p-3 rounded-md bg-blue-50 border border-blue-200">
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div className="text-[12px] text-blue-700">
                    <span className="font-medium">提示：</span>
                    比对过程在后台进行，您可以最小化此窗口继续其他操作。
                    关闭窗口不会终止任务，可随时重新打开查看进度。
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            {comparisonStatus === 'processing' && (
              <>
                <Button variant="outline" onClick={handleCancelComparison} className="gap-1.5">
                  <X className="w-4 h-4" /> 取消比对
                </Button>
                <Button onClick={handleMinimizeComparison} className="gap-1.5">
                  <Minus className="w-4 h-4" /> 最小化到后台
                </Button>
              </>
            )}
            {comparisonStatus === 'completed' && (
              <>
                <Button variant="outline" onClick={handleCloseComparison}>关闭</Button>
                <Button onClick={() => {
                  handleCloseComparison();
                  // TODO: 跳转到结果页面或打开结果弹窗
                }} className="gap-1.5">
                  <FileSearch className="w-4 h-4" /> 查看结果
                </Button>
              </>
            )}
            {(comparisonStatus === 'failed' || comparisonStatus === 'cancelled') && (
              <>
                <Button variant="outline" onClick={handleCloseComparison}>关闭</Button>
                <Button onClick={() => {
                  handleCloseComparison();
                  setTimeout(() => handleStartComparison(), 300);
                }} className="gap-1.5">
                  <RefreshCcw className="w-4 h-4" /> 重新开始
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
