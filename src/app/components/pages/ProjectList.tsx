import { useState } from "react";
import { Plus, Upload, Filter, Download, MoreHorizontal, ArrowUpDown, Search, Calendar } from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";
import { Progress } from "../ui/progress";
import { Avatar, AvatarFallback } from "../ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "../ui/dropdown-menu";
import { projects, statusLabel, riskLabel } from "../data/mock";

const statusFilters = [
  { key: "all", label: "全部", count: 8 },
  { key: "draft", label: "编写中", count: 1 },
  { key: "parsing", label: "解析中", count: 2 },
  { key: "reviewing", label: "审核中", count: 3 },
  { key: "submitted", label: "已提交", count: 1 },
  { key: "won", label: "已中标", count: 1 },
];

export function ProjectList({ onOpenProject }: { onOpenProject: (id: string) => void }) {
  const [active, setActive] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const allChecked = selected.length > 0 && selected.length === projects.length;

  const filtered = projects.filter((p) => active === "all" || p.status === active);

  const toggleOne = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <>
      <PageHeader
        title="项目管理"
        description="统一管理投标项目生命周期 · 编写、解析、审核、提交、归档"
        actions={
          <>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Upload className="w-4 h-4" /> 导入文件
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="w-4 h-4" /> 导出
            </Button>
            <Button size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" /> 新建项目
            </Button>
          </>
        }
      />

      <Card className="p-0 gap-0 overflow-hidden">
        {/* Status tabs */}
        <div className="flex items-center gap-1 px-4 pt-3 border-b border-border">
          {statusFilters.map((f) => (
            <button
              key={f.key}
              onClick={() => setActive(f.key)}
              className={`px-3 py-2 text-[13px] border-b-2 -mb-px transition-colors ${
                active === f.key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.label}
              <span
                className={`ml-1.5 px-1.5 py-0.5 rounded text-[11px] ${
                  active === f.key ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {f.count}
              </span>
            </button>
          ))}
        </div>

        {/* Filters bar */}
        <div className="flex items-center gap-2 px-4 py-3 border-b border-border flex-wrap">
          <div className="relative w-[280px]">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="搜索项目名称、编号、客户" className="pl-8 h-9" />
          </div>
          <Select defaultValue="all">
            <SelectTrigger className="h-9 w-[130px]">
              <SelectValue placeholder="行业" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部行业</SelectItem>
              <SelectItem value="gov">政务信息化</SelectItem>
              <SelectItem value="finance">金融银行</SelectItem>
              <SelectItem value="energy">能源电力</SelectItem>
              <SelectItem value="telecom">通信运营</SelectItem>
              <SelectItem value="manufacture">智能制造</SelectItem>
              <SelectItem value="medical">医疗卫生</SelectItem>
            </SelectContent>
          </Select>
          <Select defaultValue="all">
            <SelectTrigger className="h-9 w-[130px]">
              <SelectValue placeholder="负责人" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">全部成员</SelectItem>
              <SelectItem value="li">李思远</SelectItem>
              <SelectItem value="wang">王雅芝</SelectItem>
              <SelectItem value="chen">陈磊</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <Calendar className="w-4 h-4" /> 截止日期
          </Button>
          <Button variant="outline" size="sm" className="h-9 gap-1.5">
            <Filter className="w-4 h-4" /> 更多筛选
          </Button>

          <div className="flex-1" />

          {selected.length > 0 ? (
            <div className="flex items-center gap-2">
              <span className="text-[12.5px] text-muted-foreground">已选 {selected.length} 项</span>
              <Button variant="outline" size="sm" className="h-8">批量指派</Button>
              <Button variant="outline" size="sm" className="h-8">批量归档</Button>
              <Button variant="outline" size="sm" className="h-8 text-red-600 hover:text-red-600">删除</Button>
            </div>
          ) : (
            <span className="text-[12.5px] text-muted-foreground">共 {filtered.length} 个项目</span>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="bg-muted/30 text-left text-[12px] text-muted-foreground border-b border-border">
                <th className="pl-4 pr-2 py-2.5 w-8">
                  <Checkbox
                    checked={allChecked}
                    onCheckedChange={(v) => setSelected(v ? filtered.map((p) => p.id) : [])}
                  />
                </th>
                <th className="px-2 py-2.5 min-w-[320px]">
                  <span className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground">
                    项目名称 <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="px-2 py-2.5">客户名称</th>
                <th className="px-2 py-2.5">行业</th>
                <th className="px-2 py-2.5">
                  <span className="inline-flex items-center gap-1 cursor-pointer hover:text-foreground">
                    截止日期 <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="px-2 py-2.5">负责人</th>
                <th className="px-2 py-2.5 w-[140px]">进度</th>
                <th className="px-2 py-2.5">风险</th>
                <th className="px-2 py-2.5">状态</th>
                <th className="px-2 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const st = statusLabel[p.status];
                const rk = riskLabel[p.riskLevel];
                return (
                  <tr
                    key={p.id}
                    className="border-b border-border hover:bg-muted/30 cursor-pointer"
                    onClick={() => onOpenProject(p.id)}
                  >
                    <td className="pl-4 pr-2 py-3" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.includes(p.id)} onCheckedChange={() => toggleOne(p.id)} />
                    </td>
                    <td className="px-2 py-3">
                      <div className="text-foreground truncate max-w-[340px]">{p.name}</div>
                      <div className="text-[11.5px] text-muted-foreground mt-0.5">
                        编号 {p.code} · 预算 {p.budget} · 附件 {p.docs} 个
                      </div>
                    </td>
                    <td className="px-2 py-3">{p.client}</td>
                    <td className="px-2 py-3">
                      <Badge variant="outline" className="font-normal">{p.industry}</Badge>
                    </td>
                    <td className="px-2 py-3 tabular-nums">{p.deadline}</td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="w-6 h-6">
                          <AvatarFallback className="bg-primary/10 text-primary text-[11px]">
                            {p.ownerInitial}
                          </AvatarFallback>
                        </Avatar>
                        {p.owner}
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex items-center gap-2">
                        <Progress value={p.progress} className="h-1.5 flex-1" />
                        <span className="tabular-nums text-[12px] w-8 text-right">{p.progress}%</span>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      <Badge variant="outline" className={rk.tone}>{rk.text}</Badge>
                    </td>
                    <td className="px-2 py-3">
                      <Badge variant="outline" className={st.tone}>{st.text}</Badge>
                    </td>
                    <td className="px-2 py-3" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button className="w-7 h-7 inline-flex items-center justify-center rounded hover:bg-muted">
                            <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => onOpenProject(p.id)}>查看详情</DropdownMenuItem>
                          <DropdownMenuItem>发起比对</DropdownMenuItem>
                          <DropdownMenuItem>导出报告</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem>复制项目</DropdownMenuItem>
                          <DropdownMenuItem>归档</DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600">删除</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <div className="text-[12.5px] text-muted-foreground">
            共 <span className="text-foreground">{filtered.length}</span> 条 · 每页
            <select className="mx-1 border border-border rounded px-1.5 py-0.5 bg-background">
              <option>20</option>
              <option>50</option>
              <option>100</option>
            </select>
            条
          </div>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">‹</Button>
            <Button variant="default" size="sm" className="h-8 w-8 p-0">1</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">2</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">3</Button>
            <span className="px-1 text-muted-foreground">…</span>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">8</Button>
            <Button variant="outline" size="sm" className="h-8 w-8 p-0">›</Button>
          </div>
        </div>
      </Card>
    </>
  );
}
