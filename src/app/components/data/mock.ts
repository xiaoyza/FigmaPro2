export interface Project {
  id: string;
  code: string;
  name: string;
  client: string;
  industry: string;
  deadline: string;
  owner: string;
  ownerInitial: string;
  progress: number;
  status: "draft" | "parsing" | "reviewing" | "submitted" | "won" | "archived";
  budget: string;
  createdAt: string;
  riskLevel: "low" | "medium" | "high";
  docs: number;
}

export const projects: Project[] = [
  {
    id: "p-001",
    code: "BD-2026-0418",
    name: "国家电网云平台服务采购项目（华东片区）",
    client: "国家电网华东分部",
    industry: "能源电力",
    deadline: "2026-05-08",
    owner: "李思远",
    ownerInitial: "李",
    progress: 72,
    status: "reviewing",
    budget: "¥ 4,860 万",
    createdAt: "2026-04-02",
    riskLevel: "high",
    docs: 14,
  },
  {
    id: "p-002",
    code: "BD-2026-0411",
    name: "中国移动 2026 年智慧城市综合解决方案集采",
    client: "中国移动集团",
    industry: "通信运营",
    deadline: "2026-05-15",
    owner: "王雅芝",
    ownerInitial: "王",
    progress: 58,
    status: "parsing",
    budget: "¥ 12,300 万",
    createdAt: "2026-04-05",
    riskLevel: "medium",
    docs: 22,
  },
  {
    id: "p-003",
    code: "BD-2026-0406",
    name: "某市政务一体化数据中台建设项目",
    client: "浦东新区大数据中心",
    industry: "政务信息化",
    deadline: "2026-04-30",
    owner: "陈磊",
    ownerInitial: "陈",
    progress: 91,
    status: "reviewing",
    budget: "¥ 2,180 万",
    createdAt: "2026-03-18",
    riskLevel: "low",
    docs: 18,
  },
  {
    id: "p-004",
    code: "BD-2026-0328",
    name: "工商银行反欺诈风控引擎升级项目",
    client: "中国工商银行总行",
    industry: "金融银行",
    deadline: "2026-05-22",
    owner: "刘婷",
    ownerInitial: "刘",
    progress: 34,
    status: "draft",
    budget: "¥ 3,950 万",
    createdAt: "2026-04-10",
    riskLevel: "medium",
    docs: 9,
  },
  {
    id: "p-005",
    code: "BD-2026-0312",
    name: "中石化炼化数字孪生平台一期",
    client: "中国石油化工股份",
    industry: "能源化工",
    deadline: "2026-04-26",
    owner: "赵宇航",
    ownerInitial: "赵",
    progress: 100,
    status: "submitted",
    budget: "¥ 6,720 万",
    createdAt: "2026-03-01",
    riskLevel: "low",
    docs: 26,
  },
  {
    id: "p-006",
    code: "BD-2026-0302",
    name: "某三甲医院医疗数据治理与互联互通项目",
    client: "上海交大医学院附属医院",
    industry: "医疗卫生",
    deadline: "2026-06-10",
    owner: "周敏",
    ownerInitial: "周",
    progress: 22,
    status: "parsing",
    budget: "¥ 980 万",
    createdAt: "2026-04-12",
    riskLevel: "high",
    docs: 7,
  },
  {
    id: "p-007",
    code: "BD-2026-0225",
    name: "某省税务局金税四期配套应用开发",
    client: "江苏省税务局",
    industry: "政务信息化",
    deadline: "2026-03-28",
    owner: "韩松",
    ownerInitial: "韩",
    progress: 100,
    status: "won",
    budget: "¥ 1,560 万",
    createdAt: "2026-02-18",
    riskLevel: "low",
    docs: 19,
  },
  {
    id: "p-008",
    code: "BD-2026-0210",
    name: "某新能源汽车厂 MES 生产制造执行系统",
    client: "蔚然新能源",
    industry: "智能制造",
    deadline: "2026-05-30",
    owner: "李思远",
    ownerInitial: "李",
    progress: 45,
    status: "reviewing",
    budget: "¥ 2,430 万",
    createdAt: "2026-03-20",
    riskLevel: "medium",
    docs: 11,
  },
];

export const statusLabel: Record<Project["status"], { text: string; tone: string }> = {
  draft: { text: "编写中", tone: "bg-slate-100 text-slate-700 border-slate-200" },
  parsing: { text: "解析中", tone: "bg-blue-50 text-blue-700 border-blue-200" },
  reviewing: { text: "审核中", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  submitted: { text: "已提交", tone: "bg-violet-50 text-violet-700 border-violet-200" },
  won: { text: "已中标", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  archived: { text: "已归档", tone: "bg-neutral-100 text-neutral-600 border-neutral-200" },
};

export const riskLabel: Record<Project["riskLevel"], { text: string; tone: string }> = {
  low: { text: "低风险", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  medium: { text: "中风险", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  high: { text: "高风险", tone: "bg-red-50 text-red-700 border-red-200" },
};

export const recentUploads = [
  { name: "国网云平台招标文件-正文.pdf", size: "8.4 MB", time: "10 分钟前", by: "李思远", type: "招标文件" },
  { name: "中国移动集采-技术需求附件.docx", size: "3.1 MB", time: "42 分钟前", by: "王雅芝", type: "技术附件" },
  { name: "政务中台-应答模板 v2.3.docx", size: "1.7 MB", time: "今天 09:15", by: "陈磊", type: "应答模板" },
  { name: "工行风控-商务需求澄清.pdf", size: "0.9 MB", time: "昨天 18:22", by: "刘婷", type: "需求澄清" },
  { name: "中石化炼化-投标文件终版.pdf", size: "24.6 MB", time: "昨天 11:04", by: "赵宇航", type: "投标文件" },
];

export const taskQueue = [
  { name: "国网云平台 · 商务条款合规比对", progress: 86, eta: "约 2 分钟", status: "running" },
  { name: "中国移动集采 · 技术参数解析", progress: 43, eta: "约 8 分钟", status: "running" },
  { name: "工行风控 · 资质文件 OCR 识别", progress: 12, eta: "约 15 分钟", status: "queued" },
  { name: "政务中台 · 应答模块自动匹配", progress: 100, eta: "已完成", status: "done" },
];
