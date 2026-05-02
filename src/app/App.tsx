import { useState } from "react";
import { Sidebar, PageKey } from "./components/layout/Sidebar";
import { TopBar } from "./components/layout/TopBar";
import { Dashboard } from "./components/pages/Dashboard";
import { ProjectList } from "./components/pages/ProjectList";
import { ProjectDetail } from "./components/pages/ProjectDetail";
import { Settings } from "./components/pages/Settings";
import { FileParse } from "./components/pages/FileParse";
import { ModuleReview } from "./components/pages/ModuleReview";
import { Knowledge } from "./components/pages/Knowledge";
import { Compare } from "./components/pages/Compare";
import { ComplianceReport } from "./components/pages/ComplianceReport";
import { TodoListPage } from "./components/pages/TodoList";
import { PageHeader } from "./components/layout/PageHeader";
import { Card } from "./components/ui/card";
import { Toaster } from "./components/ui/sonner";

type View =
  | { page: PageKey }
  | { page: "projectDetail"; projectId: string };

function Placeholder({
  title,
  desc,
}: {
  title: string;
  desc: string;
}) {
  return (
    <>
      <PageHeader title={title} description={desc} />
      <Card className="p-10 items-center justify-center text-center">
        <div className="text-[14px] text-muted-foreground">
          此模块即将上线 · 已在导航结构中预留入口
        </div>
        <div className="text-[12.5px] text-muted-foreground mt-1">
          后续将基于统一组件体系扩展页面内容
        </div>
      </Card>
    </>
  );
}

export default function App() {
  const [view, setView] = useState<View>({ page: "dashboard" });

  const current: PageKey =
    view.page === "projectDetail" ? "projects" : view.page;

  const navigate = (key: PageKey) => setView({ page: key });
  const openProject = (id: string) =>
    setView({ page: "projectDetail", projectId: id });

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      <Sidebar current={current} onNavigate={navigate} />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <main className="flex-1 p-6 bg-muted/20">
          {view.page === "dashboard" && (
            <Dashboard onOpenProject={openProject} />
          )}
          {view.page === "projects" && (
            <ProjectList onOpenProject={openProject} />
          )}
          {view.page === "projectDetail" && (
            <ProjectDetail
              projectId={view.projectId}
              onBack={() => navigate("projects")}
              onNavigateList={() => navigate("projects")}
            />
          )}
          {view.page === "settings" && <Settings />}
          {view.page === "parse" && <FileParse />}
          {view.page === "review" && <ModuleReview />}
          {view.page === "knowledge" && <Knowledge />}
          {view.page === "compare" && (
            <Compare
              onNavigateReport={() => navigate("compliance")}
            />
          )}
          {view.page === "compliance" && (
            <ComplianceReport
              onNavigateTodos={() => navigate("todos")}
            />
          )}
          {view.page === "todos" && (
            <TodoListPage
              onBackToReport={() => navigate("compliance")}
              onNavigateCompare={() => navigate("compare")}
            />
          )}
        </main>
      </div>
      <Toaster />
    </div>
  );
}