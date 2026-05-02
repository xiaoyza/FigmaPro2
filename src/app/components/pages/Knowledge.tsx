import { useState } from "react";
import {
  Search,
  Filter,
  LayoutGrid,
  List,
  Plus,
  Star,
  Copy,
  FileBadge,
  GitCompareArrows,
  Eye,
  Sparkles,
  BookOpen,
  Calendar,
  Briefcase,
  Tag as TagIcon,
  TrendingUp,
  History,
  Download,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Avatar, AvatarFallback } from "../ui/avatar";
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

interface KnowledgeItem {
  id: string;
  name: string;
  category: string;
  tags: string[];
  scenario: string;
  version: string;
  updatedAt: string;
  updatedBy: string;
  initial: string;
  status: "approved" | "reviewing" | "draft";
  usage: number;
  industry: string;
  favorite: boolean;
  standard: boolean;
}

const items: KnowledgeItem[] = [
  { id: "k-01", name: "双活数据中心 · 高可用技术方案", category: "技术方案", tags: ["云原生", "高可用"], scenario: "核心业务系统", version: "v2.3", updatedAt: "2026-04-20", updatedBy: "王雅芝", initial: "王", status: "approved", usage: 156, industry: "能源电力", favorite: true, standard: true },
  { id: "k-02", name: "三级响应售后服务体系", category: "售后服务", tags: ["SLA", "7×24"], scenario: "运维交付", version: "v3.1", updatedAt: "2026-04-19", updatedBy: "陈磊", initial: "陈", status: "approved", usage: 142, industry: "通用", favorite: true, standard: true },
  { id: "k-03", name: "分阶段付款商务条款", category: "商务条款", tags: ["付款方式", "质保"], scenario: "商务谈判", version: "v1.6", updatedAt: "2026-04-18", updatedBy: "李思远", initial: "李", status: "approved", usage: 128, industry: "金融银行", favorite: false, standard: true },
  { id: "k-04", name: "国产化信创替代路线说明", category: "技术方案", tags: ["信创", "鲲鹏"], scenario: "政企国产化", version: "v1.2", updatedAt: "2026-04-20", updatedBy: "王雅芝", initial: "王", status: "approved", usage: 94, industry: "政务信息化", favorite: true, standard: false },
  { id: "k-05", name: "项目团队配置（金融行业）", category: "项目团队", tags: ["PMP", "金融"], scenario: "金融类投标", version: "v2.0", updatedAt: "2026-04-17", updatedBy: "刘婷", initial: "刘", status: "approved", usage: 76, industry: "金融银行", favorite: false, standard: false },
  { id: "k-06", name: "企业核心资质 · CMMI L5 + 涉密甲级", category: "资质证明", tags: ["CMMI", "涉密"], scenario: "通用资质", version: "v5.8", updatedAt: "2026-04-15", updatedBy: "张敏", initial: "张", status: "approved", usage: 312, industry: "通用", favorite: true, standard: true },
  { id: "k-07", name: "医疗互联互通建设经验", category: "案例业绩", tags: ["医疗", "HL7"], scenario: "医疗行业", version: "v1.0", updatedAt: "2026-04-16", updatedBy: "周敏", initial: "周", status: "reviewing", usage: 18, industry: "医疗卫生", favorite: false, standard: false },
  { id: "k-08", name: "120 天标准实施甘特图", category: "实施计划", tags: ["WBS", "甘特图"], scenario: "中型项目", version: "v4.2", updatedAt: "2026-04-12", updatedBy: "陈磊", initial: "陈", status: "approved", usage: 204, industry: "通用", favorite: false, standard: true },
  { id: "k-09", name: "技术偏差表响应模板", category: "偏差表", tags: ["偏差", "响应"], scenario: "技术响应", version: "v3.0", updatedAt: "2026-04-09", updatedBy: "王雅芝", initial: "王", status: "approved", usage: 186, industry: "通用", favorite: false, standard: true },
  { id: "k-10", name: "政务云分项报价模板", category: "报价说明", tags: ["报价", "政务"], scenario: "政务类投标", version: "v1.8", updatedAt: "2026-04-08", updatedBy: "李思远", initial: "李", status: "draft", usage: 32, industry: "政务信息化", favorite: false, standard: false },
  { id: "k-11", name: "工业互联网平台架构", category: "技术方案", tags: ["IoT", "工业"], scenario: "智能制造", version: "v2.1", updatedAt: "2026-04-06", updatedBy: "赵宇航", initial: "赵", status: "approved", usage: 68, industry: "智能制造", favorite: false, standard: false },
  { id: "k-12", name: "培训与知识转移方案", category: "培训方案", tags: ["培训", "考核"], scenario: "交付后期", version: "v1.4", updatedAt: "2026-04-05", updatedBy: "陈磊", initial: "陈", status: "approved", usage: 88, industry: "通用", favorite: false, standard: false },
];

const statusTone: Record<KnowledgeItem["status"], { text: string; tone: string }> = {
  approved: { text: "已审核", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  reviewing: { text: "审核中", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  draft: { text: "草稿", tone: "bg-slate-100 text-slate-700 border-slate-200" },
};

const recommended = [
  { id: "k-01", name: "双活数据中心 · 高可用技术方案", reason: "与当前项目「国网云平台」技术需求匹配度 92%" },
  { id: "k-04", name: "国产化信创替代路线说明", reason: "招标文件明确要求国产化适配" },
  { id: "k-06", name: "企业核心资质 · CMMI L5 + 涉密甲级", reason: "满足硬性资质要求 9/9" },
  { id: "k-08", name: "120 天标准实施甘特图", reason: "项目工期 120 天，可直接复用" },
];

const categories = [
  { name: "全部", count: 2386 },
  { name: "技术方案", count: 912 },
  { name: "商务条款", count: 684 },
  { name: "项目管理", count: 342 },
  { name: "资质证明", count: 268 },
  { name: "售后服务", count: 180 },
];

export function Knowledge() {
  const [view, setView] = useState<"list" | "card">("card");
  const [activeCat, setActiveCat] = useState("全部");
  const [selected, setSelected] = useState<KnowledgeItem | null>(null);

  return (
    <>
      <PageHeader
        title="模块知识库"
        description="沉淀企业标书应答资产 · 检索复用 · 版本管理 · 标准化模板"
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="w-4 h-4" /> 导出清单
            </Button>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" /> 新建模块
            </Button>
          </>
        }
      />

      {/* Recommended section */}
      <Card className="p-4 mb-4 gap-3 border-primary/20 bg-primary/[0.02]">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-md bg-primary/10 text-primary flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[14px]">推荐可复用模块</div>
              <div className="text-[11.5px] text-muted-foreground">
                基于当前活跃项目「国网华东云平台服务采购」智能推荐
              </div>
            </div>
          </div>
          <Button variant="outline" size="sm" className="h-8">切换项目</Button>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {recommended.map((r) => (
            <div key={r.id} className="bg-card border border-border rounded-md p-3 hover:border-primary/40 cursor-pointer">
              <div className="flex items-start gap-2">
                <BookOpen className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="text-[12.5px] leading-snug line-clamp-2">{r.name}</div>
                  <div className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{r.reason}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-border">
                <Button size="sm" variant="outline" className="h-7 flex-1 gap-1">
                  <Copy className="w-3 h-3" /> 复制到项目
                </Button>
                <Button size="sm" variant="ghost" className="h-7 px-2">
                  <Eye className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-[220px_1fr] gap-4">
        {/* Left category tree */}
        <div className="space-y-3">
          <Card className="p-3 gap-2">
            <div className="text-[13px] mb-1">分类</div>
            {categories.map((c) => (
              <button
                key={c.name}
                onClick={() => setActiveCat(c.name)}
                className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded text-[12.5px] ${
                  activeCat === c.name ? "bg-primary/10 text-primary" : "hover:bg-muted"
                }`}
              >
                <span>{c.name}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{c.count}</span>
              </button>
            ))}
          </Card>

          <Card className="p-3 gap-2">
            <div className="text-[13px] mb-1">热门标签</div>
            <div className="flex flex-wrap gap-1.5">
              {["云原生", "高可用", "信创", "SLA", "CMMI", "金融", "政务", "双活", "国产化", "PMP"].map((t) => (
                <span key={t} className="text-[11.5px] bg-muted hover:bg-muted/60 cursor-pointer text-muted-foreground px-2 py-1 rounded">
                  #{t}
                </span>
              ))}
            </div>
          </Card>

          <Card className="p-3 gap-2">
            <div className="text-[13px] mb-1">我的</div>
            {[
              { l: "我收藏的", n: 18 },
              { l: "我创建的", n: 47 },
              { l: "最近使用", n: 32 },
              { l: "标准模板", n: 86 },
            ].map((x) => (
              <button key={x.l} className="flex items-center justify-between w-full px-2.5 py-1.5 rounded text-[12.5px] hover:bg-muted">
                <span>{x.l}</span>
                <span className="text-[11px] text-muted-foreground tabular-nums">{x.n}</span>
              </button>
            ))}
          </Card>
        </div>

        {/* Main list */}
        <Card className="p-0 gap-0">
          <div className="px-4 py-3 border-b border-border flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 min-w-[280px]">
              <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="搜索模块名称、标签、适用场景" className="pl-9 h-9" />
            </div>
            <Select defaultValue="all">
              <SelectTrigger className="h-9 w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部行业</SelectItem>
                <SelectItem value="gov">政务信息化</SelectItem>
                <SelectItem value="finance">金融银行</SelectItem>
                <SelectItem value="energy">能源电力</SelectItem>
                <SelectItem value="medical">医疗卫生</SelectItem>
              </SelectContent>
            </Select>
            <Select defaultValue="all">
              <SelectTrigger className="h-9 w-[120px]">
                <SelectValue placeholder="项目" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部项目</SelectItem>
                <SelectItem value="p1">国网华东云平台</SelectItem>
                <SelectItem value="p2">中国移动集采</SelectItem>
                <SelectItem value="p3">政务中台</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="h-9 gap-1.5">
              <Calendar className="w-4 h-4" /> 时间
            </Button>
            <Button variant="outline" size="sm" className="h-9 gap-1.5">
              <Filter className="w-4 h-4" /> 更多筛选
            </Button>
            <div className="inline-flex rounded-md border border-border overflow-hidden">
              <button onClick={() => setView("list")} className={`px-2.5 py-2 ${view === "list" ? "bg-muted" : ""}`}>
                <List className="w-4 h-4" />
              </button>
              <button onClick={() => setView("card")} className={`px-2.5 py-2 border-l border-border ${view === "card" ? "bg-muted" : ""}`}>
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="px-4 py-2 border-b border-border flex items-center justify-between text-[12.5px] text-muted-foreground">
            <span>共 <span className="text-foreground">{items.length}</span> 个模块 · 分类「{activeCat}」</span>
            <div className="flex items-center gap-2">
              <span>排序</span>
              <Select defaultValue="updated">
                <SelectTrigger className="h-7 w-[120px] text-[12px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="updated">最近更新</SelectItem>
                  <SelectItem value="usage">复用次数</SelectItem>
                  <SelectItem value="version">版本号</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {view === "list" ? (
            <table className="w-full text-[13px]">
              <thead className="bg-muted/30 text-[12px] text-muted-foreground text-left">
                <tr>
                  <th className="px-3 py-2.5 min-w-[280px]">名称</th>
                  <th className="px-3 py-2.5">分类</th>
                  <th className="px-3 py-2.5">标签</th>
                  <th className="px-3 py-2.5">适用场景</th>
                  <th className="px-3 py-2.5">版本</th>
                  <th className="px-3 py-2.5">最近更新</th>
                  <th className="px-3 py-2.5">审核</th>
                  <th className="px-3 py-2.5">复用</th>
                  <th className="px-3 py-2.5 w-[120px] text-right pr-3">操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map((m) => {
                  const st = statusTone[m.status];
                  return (
                    <tr key={m.id} onClick={() => setSelected(m)} className="border-t border-border hover:bg-muted/30 cursor-pointer">
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          {m.favorite && <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />}
                          {m.standard && <FileBadge className="w-3.5 h-3.5 text-blue-500" />}
                          <span>{m.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant="outline" className="font-normal">{m.category}</Badge>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1 flex-wrap">
                          {m.tags.map((t) => (
                            <span key={t} className="text-[11px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">#{t}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{m.scenario}</td>
                      <td className="px-3 py-3 tabular-nums text-muted-foreground">{m.version}</td>
                      <td className="px-3 py-3 tabular-nums text-muted-foreground">{m.updatedAt}</td>
                      <td className="px-3 py-3">
                        <Badge variant="outline" className={st.tone}>{st.text}</Badge>
                      </td>
                      <td className="px-3 py-3 tabular-nums">{m.usage}</td>
                      <td className="px-3 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <button className="p-1.5 rounded hover:bg-muted text-muted-foreground" title="预览">
                          <Eye className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 rounded hover:bg-muted text-muted-foreground" title="复制到项目">
                          <Copy className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 rounded hover:bg-muted text-muted-foreground" title="收藏">
                          <Star className={`w-4 h-4 ${m.favorite ? "text-amber-500 fill-amber-500" : ""}`} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="p-4 grid grid-cols-3 gap-3">
              {items.map((m) => {
                const st = statusTone[m.status];
                return (
                  <div
                    key={m.id}
                    onClick={() => setSelected(m)}
                    className="relative border border-border rounded-md p-4 hover:border-primary/40 hover:shadow-sm cursor-pointer bg-card flex flex-col gap-2"
                  >
                    {m.standard && (
                      <div className="absolute top-2 right-2">
                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-normal">
                          <FileBadge className="w-3 h-3 mr-1" /> 标准
                        </Badge>
                      </div>
                    )}
                    <div className="flex items-start gap-2 pr-16">
                      {m.favorite && <Star className="w-4 h-4 text-amber-500 fill-amber-500 mt-0.5 shrink-0" />}
                      <div className="text-[13.5px] leading-snug">{m.name}</div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="outline" className="font-normal">{m.category}</Badge>
                      <Badge variant="outline" className={`${st.tone} font-normal`}>{st.text}</Badge>
                      <span className="text-[11.5px] text-muted-foreground tabular-nums">{m.version}</span>
                    </div>
                    <div className="text-[12px] text-muted-foreground">适用：{m.scenario} · {m.industry}</div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {m.tags.map((t) => (
                        <span key={t} className="text-[11px] bg-muted text-muted-foreground px-1.5 py-0.5 rounded">#{t}</span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-border mt-auto">
                      <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <Avatar className="w-5 h-5"><AvatarFallback className="bg-primary/10 text-primary text-[10px]">{m.initial}</AvatarFallback></Avatar>
                        <span>{m.updatedAt}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11.5px] text-muted-foreground">
                        <TrendingUp className="w-3 h-3" /> {m.usage} 次
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <div className="text-[12.5px] text-muted-foreground">
              共 <span className="text-foreground">2,386</span> 个模块 · 每页
              <select className="mx-1 border border-border rounded px-1.5 py-0.5 bg-background">
                <option>24</option>
                <option>48</option>
                <option>96</option>
              </select>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="sm" className="h-8 w-8 p-0">‹</Button>
              <Button variant="default" size="sm" className="h-8 w-8 p-0">1</Button>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0">2</Button>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0">3</Button>
              <span className="px-1 text-muted-foreground">…</span>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0">99</Button>
              <Button variant="outline" size="sm" className="h-8 w-8 p-0">›</Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Detail sheet */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-[640px] sm:max-w-[640px] p-0 gap-0 overflow-y-auto">
          {selected && (
            <>
              <SheetHeader className="px-5 py-4 border-b border-border">
                <SheetTitle className="text-[15px] flex items-center gap-2">
                  {selected.favorite && <Star className="w-4 h-4 text-amber-500 fill-amber-500" />}
                  {selected.name}
                </SheetTitle>
                <SheetDescription className="text-[12.5px]">
                  {selected.category} · {selected.version} · 更新于 {selected.updatedAt} by {selected.updatedBy}
                </SheetDescription>
              </SheetHeader>

              <div className="px-5 py-3 border-b border-border flex items-center gap-1.5 flex-wrap">
                <Button size="sm" className="h-8 gap-1.5">
                  <Copy className="w-3.5 h-3.5" /> 复制到当前项目
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5">
                  <FileBadge className="w-3.5 h-3.5" /> 设为标准模板
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5">
                  <GitCompareArrows className="w-3.5 h-3.5" /> 版本差异
                </Button>
                <Button size="sm" variant="outline" className="h-8 gap-1.5">
                  <Star className="w-3.5 h-3.5" /> {selected.favorite ? "取消收藏" : "收藏"}
                </Button>
              </div>

              <div className="px-5 py-3 grid grid-cols-4 gap-2 border-b border-border">
                <div>
                  <div className="text-[11.5px] text-muted-foreground">行业</div>
                  <div className="text-[13px]">{selected.industry}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-muted-foreground">适用场景</div>
                  <div className="text-[13px]">{selected.scenario}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-muted-foreground">复用次数</div>
                  <div className="text-[13px] tabular-nums">{selected.usage}</div>
                </div>
                <div>
                  <div className="text-[11.5px] text-muted-foreground">审核状态</div>
                  <Badge variant="outline" className={statusTone[selected.status].tone}>{statusTone[selected.status].text}</Badge>
                </div>
              </div>

              <Tabs defaultValue="preview" className="gap-0">
                <div className="px-5 border-b border-border">
                  <TabsList className="bg-transparent p-0 h-auto gap-1">
                    {[
                      { v: "preview", t: "模块预览" },
                      { v: "versions", t: "版本历史" },
                      { v: "diff", t: "版本差异" },
                      { v: "usage", t: "复用记录" },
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

                <TabsContent value="preview" className="p-5 mt-0">
                  <div className="rounded-md border border-border bg-muted/20 p-4 text-[13px] leading-relaxed whitespace-pre-wrap">
{`一、概述
本模块提供 ${selected.name} 的标准应答内容，适用于 ${selected.scenario}。

二、核心内容
· 技术架构：采用主流分布式方案，满足 99.99% 可用性
· 指标承诺：RTO ≤ 15min，RPO ≤ 5min
· 实施保障：驻场 + 远程双轨运维支持
· 合规保障：符合等保三级、关基要求

三、适配建议
建议在 ${selected.industry} 类项目中直接复用，在其他行业项目中建议调整以下章节：
1. 客户侧术语表
2. 合规参考标准版本
3. 案例业绩引用`}
                  </div>
                </TabsContent>

                <TabsContent value="versions" className="p-5 mt-0 space-y-2">
                  {[
                    { v: selected.version, by: selected.updatedBy, time: selected.updatedAt, note: "更新为当前最新版本", latest: true },
                    { v: "v2.2", by: "陈磊", time: "2026-03-18", note: "补充 RPO 指标" },
                    { v: "v2.1", by: "王雅芝", time: "2026-01-22", note: "拆分为独立模块" },
                    { v: "v2.0", by: "李思远", time: "2025-11-05", note: "初版结构化重写" },
                  ].map((h, i) => (
                    <div key={i} className={`flex items-start gap-3 border rounded-md p-3 ${h.latest ? "border-primary/30 bg-primary/[0.02]" : "border-border"}`}>
                      <div className="w-8 h-8 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                        <History className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="text-[13px] flex items-center gap-1.5">
                          <span className="tabular-nums">{h.v}</span>
                          {h.latest && <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 font-normal">当前版本</Badge>}
                        </div>
                        <div className="text-[11.5px] text-muted-foreground mt-0.5">{h.note} · {h.by} · {h.time}</div>
                      </div>
                      <Button variant="ghost" size="sm" className="h-7">查看</Button>
                    </div>
                  ))}
                </TabsContent>

                <TabsContent value="diff" className="p-5 mt-0">
                  <div className="text-[12.5px] text-muted-foreground mb-2">v2.2 → v2.3 差异</div>
                  <div className="rounded-md border border-border overflow-hidden">
                    <div className="px-3 py-2 bg-emerald-50 border-b border-border text-[12.5px] flex">
                      <span className="text-emerald-700 mr-2">+</span>
                      <span>芯片层面适配鲲鹏、海光、飞腾三大主流国产化架构。</span>
                    </div>
                    <div className="px-3 py-2 bg-red-50 border-b border-border text-[12.5px] flex">
                      <span className="text-red-700 mr-2">-</span>
                      <span className="line-through text-muted-foreground">芯片层面支持主流 x86 与 ARM 架构。</span>
                    </div>
                    <div className="px-3 py-2 bg-emerald-50 text-[12.5px] flex">
                      <span className="text-emerald-700 mr-2">+</span>
                      <span>新增「信创整体合规性自检清单」作为附录。</span>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="usage" className="p-5 mt-0 space-y-2">
                  {[
                    { p: "国网华东云平台服务采购", t: "2026-04-18", by: "王雅芝" },
                    { p: "南网广东运营支撑系统", t: "2026-03-22", by: "陈磊" },
                    { p: "中石化炼化数字孪生平台", t: "2026-03-02", by: "赵宇航" },
                    { p: "华润电力运维管理平台", t: "2026-02-14", by: "李思远" },
                  ].map((u, i) => (
                    <div key={i} className="flex items-center gap-3 border border-border rounded-md p-3">
                      <div className="w-8 h-8 rounded-md bg-violet-50 text-violet-600 flex items-center justify-center">
                        <Briefcase className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[13px] truncate">{u.p}</div>
                        <div className="text-[11.5px] text-muted-foreground">{u.by} · {u.t}</div>
                      </div>
                      <Button variant="ghost" size="sm" className="h-7">查看项目</Button>
                    </div>
                  ))}
                </TabsContent>
              </Tabs>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}
