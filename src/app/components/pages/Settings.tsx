import { useState } from "react";
import {
  Tag,
  Layers,
  GitBranch,
  Scale,
  FileStack,
  ShieldUser,
  Plus,
  Pencil,
  Trash2,
  ChevronRight,
  GripVertical,
} from "lucide-react";
import { PageHeader } from "../layout/PageHeader";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { Avatar, AvatarFallback } from "../ui/avatar";

type SettingKey = "tag" | "module" | "flow" | "score" | "template" | "perm";

const navs: { key: SettingKey; label: string; desc: string; icon: any }[] = [
  { key: "tag", label: "标签分类管理", desc: "用于知识库模块与文档归类", icon: Tag },
  { key: "module", label: "模块类型管理", desc: "定义可复用模块的业务结构", icon: Layers },
  { key: "flow", label: "审核流程配置", desc: "配置多角色多节点审批路径", icon: GitBranch },
  { key: "score", label: "合规评分规则", desc: "自定义评分维度与权重", icon: Scale },
  { key: "template", label: "报告模板配置", desc: "合规 / 比对 / 评审等报告样式", icon: FileStack },
  { key: "perm", label: "权限管理", desc: "角色、成员与资源访问控制", icon: ShieldUser },
];

const tags = [
  { name: "政务信息化", color: "bg-blue-500", count: 184 },
  { name: "金融银行", color: "bg-violet-500", count: 126 },
  { name: "能源电力", color: "bg-amber-500", count: 98 },
  { name: "医疗卫生", color: "bg-emerald-500", count: 72 },
  { name: "通信运营", color: "bg-cyan-500", count: 64 },
  { name: "智能制造", color: "bg-rose-500", count: 58 },
  { name: "交通物流", color: "bg-indigo-500", count: 41 },
];

const moduleTypes = [
  { name: "公司简介", desc: "企业概况 / 组织架构 / 核心团队", count: 42, required: true },
  { name: "项目业绩", desc: "类似案例 / 合同金额 / 客户证明", count: 318, required: true },
  { name: "技术方案", desc: "总体架构 / 技术路线 / 关键技术", count: 912, required: true },
  { name: "实施计划", desc: "里程碑 / 交付物 / 资源投入", count: 204, required: true },
  { name: "质量保障", desc: "质量体系 / 测试方案 / 风险控制", count: 168, required: false },
  { name: "运维服务", desc: "服务级别 / 响应机制 / 知识转移", count: 143, required: false },
  { name: "培训方案", desc: "培训计划 / 材料 / 考核", count: 89, required: false },
  { name: "报价清单", desc: "分项报价 / 成本构成 / 说明", count: 267, required: true },
];

const flows = [
  { name: "标准投标审核流", default: true, nodes: ["资料收集", "技术初审", "商务复核", "法务合规", "总监终审"] },
  { name: "紧急投标简化流", default: false, nodes: ["资料收集", "合并评审", "总监终审"] },
  { name: "高风险项目严控流", default: false, nodes: ["资料收集", "技术初审", "商务复核", "法务合规", "风控评估", "合伙人终审"] },
];

const scoreRules = [
  { name: "资质完整性", weight: 25, color: "bg-blue-500" },
  { name: "技术响应度", weight: 25, color: "bg-violet-500" },
  { name: "商务合规性", weight: 20, color: "bg-emerald-500" },
  { name: "条款风险项", weight: 15, color: "bg-amber-500" },
  { name: "格式规范性", weight: 10, color: "bg-cyan-500" },
  { name: "案例相关度", weight: 5, color: "bg-rose-500" },
];

const templates = [
  { name: "合规审核标准报告", type: "合规", updated: "2026-04-12", using: true },
  { name: "技术参数比对报告 · 详细版", type: "比对", updated: "2026-04-10", using: true },
  { name: "商务条款风险提示报告", type: "风险", updated: "2026-03-28", using: true },
  { name: "项目评审纪要模板", type: "评审", updated: "2026-02-14", using: false },
];

const roles = [
  { name: "超级管理员", desc: "系统全部权限", members: 2, color: "bg-red-500" },
  { name: "商务负责人", desc: "项目管理 / 报价审核", members: 5, color: "bg-blue-500" },
  { name: "技术方案", desc: "技术解析 / 方案编写", members: 8, color: "bg-violet-500" },
  { name: "法务合规", desc: "合规审核 / 条款批注", members: 3, color: "bg-amber-500" },
  { name: "普通成员", desc: "只读 + 指派任务", members: 24, color: "bg-slate-500" },
];

const members = [
  { name: "李思远", role: "商务负责人", email: "li.sy@zkzz.com", initial: "李", active: true },
  { name: "王雅芝", role: "技术方案", email: "wang.yz@zkzz.com", initial: "王", active: true },
  { name: "陈磊", role: "项目经理", email: "chen.l@zkzz.com", initial: "陈", active: true },
  { name: "张敏", role: "法务合规", email: "zhang.m@zkzz.com", initial: "张", active: true },
  { name: "刘彦", role: "普通成员", email: "liu.y@zkzz.com", initial: "刘", active: false },
];

export function Settings() {
  const [active, setActive] = useState<SettingKey>("tag");

  return (
    <>
      <PageHeader title="系统设置" description="管理组织级配置：分类、流程、规则、模板与权限" />

      <div className="grid grid-cols-[240px_1fr] gap-4">
        {/* Left nav */}
        <Card className="p-2 gap-0 h-max sticky top-[72px]">
          {navs.map((n) => {
            const Icon = n.icon;
            const isActive = active === n.key;
            return (
              <button
                key={n.key}
                onClick={() => setActive(n.key)}
                className={`w-full flex items-start gap-2.5 px-2.5 py-2.5 rounded-md text-left transition-colors ${
                  isActive ? "bg-primary/10" : "hover:bg-muted"
                }`}
              >
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                <div className="flex-1 min-w-0">
                  <div className={`text-[13px] ${isActive ? "text-primary" : "text-foreground"}`}>{n.label}</div>
                  <div className="text-[11.5px] text-muted-foreground truncate">{n.desc}</div>
                </div>
                <ChevronRight className={`w-4 h-4 mt-0.5 ${isActive ? "text-primary" : "text-muted-foreground/50"}`} />
              </button>
            );
          })}
        </Card>

        {/* Right content */}
        <div>
          {active === "tag" && (
            <Card className="p-5 gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[15px]">标签分类管理</div>
                  <div className="text-[12.5px] text-muted-foreground mt-0.5">用于对知识库模块、文档、项目进行多维归类</div>
                </div>
                <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> 新建标签</Button>
              </div>
              <div className="flex items-center gap-2">
                <Input placeholder="搜索标签" className="h-9 max-w-[280px]" />
                <Badge variant="outline" className="font-normal">行业</Badge>
                <Badge variant="outline" className="font-normal">业务域</Badge>
                <Badge variant="outline" className="font-normal">应答类型</Badge>
              </div>
              <div className="rounded-md border border-border overflow-hidden">
                <table className="w-full text-[13px]">
                  <thead className="bg-muted/40 text-[12px] text-muted-foreground text-left">
                    <tr>
                      <th className="px-3 py-2.5">标签名称</th>
                      <th className="px-3 py-2.5">关联模块数</th>
                      <th className="px-3 py-2.5">状态</th>
                      <th className="px-3 py-2.5 w-24 text-right pr-3">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tags.map((t) => (
                      <tr key={t.name} className="border-t border-border hover:bg-muted/30">
                        <td className="px-3 py-2.5 flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full ${t.color}`} />
                          {t.name}
                        </td>
                        <td className="px-3 py-2.5 tabular-nums text-muted-foreground">{t.count}</td>
                        <td className="px-3 py-2.5">
                          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">启用</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button className="p-1.5 rounded hover:bg-muted"><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></button>
                          <button className="p-1.5 rounded hover:bg-muted"><Trash2 className="w-3.5 h-3.5 text-muted-foreground" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {active === "module" && (
            <Card className="p-5 gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[15px]">模块类型管理</div>
                  <div className="text-[12.5px] text-muted-foreground mt-0.5">定义知识库与应答文件的模块骨架</div>
                </div>
                <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> 新建模块类型</Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {moduleTypes.map((m) => (
                  <div key={m.name} className="border border-border rounded-md p-4 hover:border-primary/40">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Layers className="w-4 h-4 text-primary" />
                        <span className="text-[13.5px]">{m.name}</span>
                        {m.required && (
                          <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 font-normal">必选</Badge>
                        )}
                      </div>
                      <span className="text-[11.5px] text-muted-foreground">沉淀 {m.count}</span>
                    </div>
                    <div className="text-[12px] text-muted-foreground mb-3">{m.desc}</div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="h-7">编辑结构</Button>
                      <Button variant="ghost" size="sm" className="h-7 text-muted-foreground">查看沉淀</Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {active === "flow" && (
            <Card className="p-5 gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[15px]">审核流程配置</div>
                  <div className="text-[12.5px] text-muted-foreground mt-0.5">根据项目风险等级自动匹配审批路径</div>
                </div>
                <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> 新建流程</Button>
              </div>
              <div className="space-y-3">
                {flows.map((f) => (
                  <div key={f.name} className="border border-border rounded-md p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-[13.5px]">{f.name}</span>
                        {f.default && (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 font-normal">默认</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] text-muted-foreground">启用</span>
                        <Switch defaultChecked />
                        <Button variant="ghost" size="sm" className="h-7">编辑</Button>
                      </div>
                    </div>
                    <div className="flex items-center flex-wrap gap-1.5">
                      {f.nodes.map((n, i) => (
                        <span key={i} className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-muted rounded text-[12px]">
                            <span className="w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] flex items-center justify-center">{i + 1}</span>
                            {n}
                          </span>
                          {i < f.nodes.length - 1 && <span className="text-muted-foreground">→</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {active === "score" && (
            <Card className="p-5 gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[15px]">合规评分规则</div>
                  <div className="text-[12.5px] text-muted-foreground mt-0.5">总权重需等于 100% · 当前合计 100%</div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">恢复默认</Button>
                  <Button size="sm">保存规则</Button>
                </div>
              </div>
              <div className="space-y-3">
                {scoreRules.map((r) => (
                  <div key={r.name} className="flex items-center gap-3">
                    <GripVertical className="w-4 h-4 text-muted-foreground cursor-grab" />
                    <div className="w-[140px] text-[13px]">{r.name}</div>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full ${r.color}`} style={{ width: `${r.weight}%` }} />
                    </div>
                    <Input type="number" defaultValue={r.weight} className="w-20 h-8 text-center" />
                    <span className="text-[12px] text-muted-foreground w-4">%</span>
                    <Switch defaultChecked />
                  </div>
                ))}
              </div>
              <div className="border border-dashed border-border rounded-md p-3 flex items-center justify-center gap-1.5 text-[13px] text-muted-foreground hover:bg-muted/30 cursor-pointer">
                <Plus className="w-4 h-4" /> 添加评分维度
              </div>
            </Card>
          )}

          {active === "template" && (
            <Card className="p-5 gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[15px]">报告模板配置</div>
                  <div className="text-[12.5px] text-muted-foreground mt-0.5">统一合规、比对、评审等报告的样式与字段</div>
                </div>
                <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> 新建模板</Button>
              </div>
              <div className="rounded-md border border-border overflow-hidden">
                <table className="w-full text-[13px]">
                  <thead className="bg-muted/40 text-[12px] text-muted-foreground text-left">
                    <tr>
                      <th className="px-3 py-2.5">模板名称</th>
                      <th className="px-3 py-2.5">类型</th>
                      <th className="px-3 py-2.5">最近更新</th>
                      <th className="px-3 py-2.5">启用</th>
                      <th className="px-3 py-2.5 w-28 text-right pr-3">操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {templates.map((t) => (
                      <tr key={t.name} className="border-t border-border hover:bg-muted/30">
                        <td className="px-3 py-2.5">{t.name}</td>
                        <td className="px-3 py-2.5">
                          <Badge variant="outline" className="font-normal">{t.type}</Badge>
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground tabular-nums">{t.updated}</td>
                        <td className="px-3 py-2.5">
                          <Switch defaultChecked={t.using} />
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <Button variant="ghost" size="sm" className="h-7">预览</Button>
                          <Button variant="ghost" size="sm" className="h-7">编辑</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {active === "perm" && (
            <div className="space-y-4">
              <Card className="p-5 gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[15px]">角色管理</div>
                    <div className="text-[12.5px] text-muted-foreground mt-0.5">配置角色及其资源访问权限</div>
                  </div>
                  <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> 新建角色</Button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {roles.map((r) => (
                    <div key={r.name} className="border border-border rounded-md p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`w-2.5 h-2.5 rounded-full ${r.color}`} />
                        <span className="text-[13.5px]">{r.name}</span>
                      </div>
                      <div className="text-[12px] text-muted-foreground mb-3">{r.desc}</div>
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="text-muted-foreground">成员</span>
                        <span className="tabular-nums">{r.members} 人</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5 gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[15px]">成员管理</div>
                    <div className="text-[12.5px] text-muted-foreground mt-0.5">企业内 42 位成员 · 38 人启用</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input placeholder="搜索成员" className="h-9 w-[220px]" />
                    <Button size="sm" className="gap-1.5"><Plus className="w-4 h-4" /> 邀请成员</Button>
                  </div>
                </div>
                <div className="rounded-md border border-border overflow-hidden">
                  <table className="w-full text-[13px]">
                    <thead className="bg-muted/40 text-[12px] text-muted-foreground text-left">
                      <tr>
                        <th className="px-3 py-2.5">成员</th>
                        <th className="px-3 py-2.5">邮箱</th>
                        <th className="px-3 py-2.5">角色</th>
                        <th className="px-3 py-2.5">状态</th>
                        <th className="px-3 py-2.5 w-24 text-right pr-3">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.email} className="border-t border-border hover:bg-muted/30">
                          <td className="px-3 py-2.5 flex items-center gap-2">
                            <Avatar className="w-7 h-7">
                              <AvatarFallback className="bg-primary/10 text-primary text-[11px]">{m.initial}</AvatarFallback>
                            </Avatar>
                            {m.name}
                          </td>
                          <td className="px-3 py-2.5 text-muted-foreground">{m.email}</td>
                          <td className="px-3 py-2.5">
                            <Badge variant="outline" className="font-normal">{m.role}</Badge>
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge
                              variant="outline"
                              className={m.active
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-100 text-slate-600 border-slate-200"}
                            >
                              {m.active ? "已启用" : "已停用"}
                            </Badge>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <Button variant="ghost" size="sm" className="h-7">编辑</Button>
                            <Button variant="ghost" size="sm" className="h-7 text-red-600">停用</Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
