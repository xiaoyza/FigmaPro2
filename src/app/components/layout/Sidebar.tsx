import {
  LayoutDashboard,
  FileSearch,
  BookOpen,
  GitCompareArrows,
  ShieldCheck,
  FolderKanban,
  Settings,
  FileCheck2,
  ClipboardCheck,
  ListTodo,
} from "lucide-react";
import { cn } from "../ui/utils";

export type PageKey =
  | "dashboard"
  | "parse"
  | "review"
  | "knowledge"
  | "compare"
  | "compliance"
  | "todos"
  | "projects"
  | "settings";

interface NavItem {
  key: PageKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const navItems: NavItem[] = [
  { key: "dashboard", label: "工作台", icon: LayoutDashboard },
  { key: "parse", label: "文件解析", icon: FileSearch, badge: "12" },
  { key: "review", label: "模块审核", icon: ClipboardCheck, badge: "28" },
  { key: "knowledge", label: "模块知识库", icon: BookOpen },
  { key: "compare", label: "文档比对", icon: GitCompareArrows, badge: "3" },
  { key: "compliance", label: "合规报告", icon: ShieldCheck },
  { key: "todos", label: "待补充清单", icon: ListTodo, badge: "17" },
  { key: "projects", label: "项目管理", icon: FolderKanban },
  { key: "settings", label: "系统设置", icon: Settings },
];

interface SidebarProps {
  current: PageKey;
  onNavigate: (key: PageKey) => void;
}

export function Sidebar({ current, onNavigate }: SidebarProps) {
  return (
    <aside className="w-[220px] shrink-0 border-r border-border bg-card flex flex-col h-screen sticky top-0">
      <div className="h-14 flex items-center gap-2 px-4 border-b border-border">
        <div className="w-8 h-8 rounded-md bg-primary text-primary-foreground flex items-center justify-center">
          <FileCheck2 className="w-5 h-5" />
        </div>
        <div className="leading-tight">
          <div className="text-[14px] text-foreground">标书智能助手</div>
          <div className="text-[11px] text-muted-foreground">BidAssist Pro</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3">
        <div className="px-3 pb-1 text-[11px] text-muted-foreground">主导航</div>
        <ul className="space-y-0.5 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = current === item.key;
            return (
              <li key={item.key}>
                <button
                  onClick={() => onNavigate(item.key)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[13px] transition-colors",
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.badge && (
                    <span
                      className={cn(
                        "min-w-[20px] h-[18px] px-1.5 rounded text-[11px] flex items-center justify-center",
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="p-3 border-t border-border">
        <div className="rounded-md bg-muted/50 p-3 text-[12px] text-muted-foreground leading-relaxed">
          <div className="text-foreground mb-1">知识库存储</div>
          已使用 68.4 GB / 200 GB
          <div className="mt-2 h-1 bg-border rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: "34%" }} />
          </div>
        </div>
      </div>
    </aside>
  );
}
