import { Search, Upload, Bell, ChevronDown, HelpCircle } from "lucide-react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "../ui/dropdown-menu";
import { Avatar, AvatarFallback } from "../ui/avatar";
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "../ui/popover";

export function TopBar() {
  return (
    <header className="h-14 border-b border-border bg-card flex items-center px-5 gap-4 sticky top-0 z-20">
      <div className="flex-1 max-w-[520px] relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="搜索项目、文档、知识库模块、比对任务..."
          className="pl-9 h-9 bg-muted/40 border-border"
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground border border-border px-1.5 py-0.5 rounded">
          Ctrl + K
        </div>
      </div>

      <div className="flex-1" />

      

      <Popover>
        <PopoverTrigger asChild>
          <button className="relative w-9 h-9 flex items-center justify-center rounded-md hover:bg-muted">
            <Bell className="w-[18px] h-[18px] text-foreground" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-[340px] p-0">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <span className="text-[13px]">消息提醒</span>
            <span className="text-[12px] text-primary cursor-pointer">全部已读</span>
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {[
              { t: "比对任务完成", d: "《中国移动集采招标文件》已完成合规比对", time: "2 分钟前", tone: "info" },
              { t: "高风险项预警", d: "项目「国网云平台」发现 3 项资质不满足条款", time: "15 分钟前", tone: "danger" },
              { t: "审核任务指派", d: "张法务向你指派了合规条款审核任务", time: "1 小时前", tone: "info" },
              { t: "知识库更新", d: "商务模块新增 12 条沉淀内容，待你复核", time: "今天 09:32", tone: "muted" },
            ].map((n, i) => (
              <div key={i} className="px-4 py-3 border-b border-border last:border-0 hover:bg-muted/40 cursor-pointer">
                <div className="flex items-start gap-2">
                  <span className={
                    "mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 " +
                    (n.tone === "danger" ? "bg-red-500" : n.tone === "info" ? "bg-primary" : "bg-muted-foreground/50")
                  } />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] text-foreground">{n.t}</div>
                    <div className="text-[12px] text-muted-foreground mt-0.5 truncate">{n.d}</div>
                    <div className="text-[11px] text-muted-foreground mt-1">{n.time}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      <button className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-muted">
        <HelpCircle className="w-[18px] h-[18px] text-foreground" />
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-md hover:bg-muted">
            <Avatar className="w-7 h-7">
              <AvatarFallback className="bg-primary/10 text-primary text-[12px]">李</AvatarFallback>
            </Avatar>
            <div className="leading-tight text-left hidden md:block">
              <div className="text-[12.5px]">李思远</div>
              <div className="text-[11px] text-muted-foreground">商务总监</div>
            </div>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[200px]">
          <DropdownMenuLabel>中科智造 · 投标中心</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>个人资料</DropdownMenuItem>
          <DropdownMenuItem>消息偏好</DropdownMenuItem>
          <DropdownMenuItem>API 密钥</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem>切换企业</DropdownMenuItem>
          <DropdownMenuItem className="text-red-600">退出登录</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
