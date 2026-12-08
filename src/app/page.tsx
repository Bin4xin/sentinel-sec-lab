"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/sidebar";
import { AgentLoopSimulator } from "@/components/agent-loop-simulator";
import { useLocale } from "@/lib/locale-context";
import { UI_TEXT, getLocalizedText } from "@/lib/i18n";
import { withBasePath } from "@/lib/base-path";
import type { Scenario, ScenariosManifest } from "@/types/agent-data";

export default function Home() {
  const [manifest, setManifest] = useState<ScenariosManifest | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedScenario, setSelectedScenario] = useState<string>("");
  const [scenarioData, setScenarioData] = useState<Scenario | null>(null);
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  const { locale } = useLocale();
  const t = UI_TEXT[locale];

  // 客户端挂载
  useEffect(() => {
    setMounted(true);
  }, []);

  // 加载 manifest
  useEffect(() => {
    if (!mounted) return;

    fetch(withBasePath("/data/scenarios-manifest.json"))
      .then((res) => {
        if (!res.ok) throw new Error(`manifest ${res.status}`);
        return res.json();
      })
      .then((data: ScenariosManifest) => {
        setManifest(data);
        const cats = data.categories || [];
        if (cats.length > 0) {
          setSelectedCategory(cats[0].id);
        }
      })
      .catch((err) => {
        console.error("Failed to load manifest:", err);
        setManifest(null);
      });
  }, [mounted]);

  // 当分类变化时，重置场景选择
  useEffect(() => {
    if (!selectedCategory) return;
    const cat = manifest?.categories.find((c) => c.id === selectedCategory);
    if (cat && cat.scenarios.length > 0) {
      setSelectedScenario(cat.scenarios[0].id);
    }
  }, [selectedCategory, manifest]);

  // 当选择场景时，加载场景数据
  useEffect(() => {
    if (!selectedCategory || !selectedScenario) {
      setScenarioData(null);
      return;
    }

    const cat = manifest?.categories.find((c) => c.id === selectedCategory);
    const scenario = cat?.scenarios.find((s) => s.id === selectedScenario);
    if (!scenario) {
      setScenarioData(null);
      return;
    }

    setLoading(true);
    fetch(withBasePath(`/data/scenarios/${scenario.file}`))
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => setScenarioData(data))
      .catch(() => setScenarioData(null))
      .finally(() => setLoading(false));
  }, [selectedCategory, selectedScenario, manifest]);

  // 获取当前分类
  const categories = manifest?.categories ?? [];
  const currentCategory = categories.find((c) => c.id === selectedCategory);
  const totalScenarios = manifest?.totalScenarios ?? 0;

  if (!mounted) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--background)]">
        <div className="text-[var(--text-muted)]">Loading...</div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[var(--background)]">
      {/* 左侧边栏 */}
      <Sidebar
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        scenarioCount={totalScenarios}
      />

      {/* 右侧主内容 */}
      <main className="flex flex-1 flex-col overflow-hidden">
        {/* 顶部标题栏 */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--card-border)] bg-[var(--card-bg)] px-6">
          <div>
            <h2 className="text-lg font-semibold">
              {currentCategory
                ? getLocalizedText(currentCategory.name, locale)
                : t.select_category}
            </h2>
            {currentCategory && (
              <p className="text-xs text-[var(--text-muted)]">
                {getLocalizedText(currentCategory.description, locale)}
              </p>
            )}
          </div>
        </header>

        {/* 内容区域 */}
        <div className="flex-1 overflow-y-auto p-2">
          {/* 场景选择 */}
          {currentCategory && currentCategory.scenarios.length > 0 && (
            <div className="mb-6">
              <h3 className="mb-3 text-sm font-medium text-[var(--text-muted)]">
                {t.select_scenario}
              </h3>
              <div className="flex flex-wrap gap-2">
                {currentCategory.scenarios.map((scenario) => {
                  const isSelected = selectedScenario === scenario.id;
                  return (
                    <button
                      key={scenario.id}
                      onClick={() => setSelectedScenario(scenario.id)}
                      title={scenario.id}
                      className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                        isSelected
                          ? "bg-[var(--foreground)] text-[var(--background)]"
                          : "bg-[var(--card-bg)] hover:opacity-80 border border-[var(--card-border)]"
                      }`}
                    >
                      {getLocalizedText(scenario.title, locale)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 模拟器 */}
          <div className="rounded-xl border border-[var(--card-border)] bg-[var(--card-bg)] p-4">
            {loading ? (
              <div className="flex h-64 items-center justify-center text-[var(--text-muted)]">
                Loading scenario...
              </div>
            ) : scenarioData ? (
              <AgentLoopSimulator scenario={scenarioData} />
            ) : (
              <div className="flex h-64 items-center justify-center text-[var(--text-muted)]">
                {t.sim_no_scenario}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
