"use client";

import { useState, useCallback, useEffect } from "react";
import {
  addTask,
  toggleTask,
  removeTask,
  getTasks,
  CONTRACT_ADDRESS,
  Task,
} from "@/hooks/contract";
import { AnimatedCard } from "@/components/ui/animated-card";
import { Spotlight } from "@/components/ui/spotlight";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// ── Icons ────────────────────────────────────────────────────

function SpinnerIcon() {
  return (
    <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function EmptyIcon() {
  return (
    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="text-white/10">
      <path d="M9 11l3 3L22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  );
}

// ── Filter Tabs ──────────────────────────────────────────────

type Filter = "all" | "active" | "completed";

const FILTERS: { key: Filter; label: string; color: string }[] = [
  { key: "all", label: "All", color: "#7c6cf0" },
  { key: "active", label: "Active", color: "#4fc3f7" },
  { key: "completed", label: "Done", color: "#34d399" },
];

// ── Main Component ────────────────────────────────────────────

interface ContractUIProps {
  walletAddress: string | null;
  onConnect: () => void;
  isConnecting: boolean;
}

export default function ContractUI({ walletAddress, onConnect, isConnecting }: ContractUIProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [txStatus, setTxStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pendingOps, setPendingOps] = useState<Set<number>>(new Set());

  const truncate = (addr: string) => `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  // ── Fetch tasks ─────────────────────────────────────────────
  const fetchTasks = useCallback(async () => {
    if (!walletAddress) return;
    setLoading(true);
    try {
      const fetched = await getTasks(walletAddress);
      setTasks(fetched);
    } catch (err: unknown) {
      // Silently fail on read — not critical
    } finally {
      setLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    if (walletAddress) fetchTasks();
  }, [walletAddress, fetchTasks]);

  // ── Add task ────────────────────────────────────────────────
  const handleAddTask = useCallback(async () => {
    if (!walletAddress) return setError("Connect wallet first");
    if (!input.trim()) return setError("Enter a task description");
    setError(null);
    setTxStatus("Awaiting signature...");
    try {
      await addTask(walletAddress, input.trim());
      setInput("");
      setTxStatus("Task added on-chain!");
      setTimeout(() => setTxStatus(null), 3000);
      await fetchTasks();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Transaction failed");
      setTxStatus(null);
    }
  }, [walletAddress, input, fetchTasks]);

  // ── Toggle task ──────────────────────────────────────────────
  const handleToggle = useCallback(async (taskId: number) => {
    if (!walletAddress) return;
    setPendingOps((prev) => new Set(prev).add(taskId));
    try {
      await toggleTask(walletAddress, taskId);
      await fetchTasks();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Transaction failed");
    } finally {
      setPendingOps((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  }, [walletAddress, fetchTasks]);

  // ── Remove task ──────────────────────────────────────────────
  const handleRemove = useCallback(async (taskId: number) => {
    if (!walletAddress) return;
    setPendingOps((prev) => new Set(prev).add(taskId));
    try {
      await removeTask(walletAddress, taskId);
      await fetchTasks();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Transaction failed");
    } finally {
      setPendingOps((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  }, [walletAddress, fetchTasks]);

  // ── Filter tasks ─────────────────────────────────────────────
  const filteredTasks = tasks.filter((t) => {
    if (filter === "active") return !t.completed;
    if (filter === "completed") return t.completed;
    return true;
  });

  const activeCount = tasks.filter((t) => !t.completed).length;
  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="w-full max-w-2xl animate-fade-in-up-delayed">
      {/* Toasts */}
      {error && (
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-[#f87171]/15 bg-[#f87171]/[0.05] px-4 py-3 backdrop-blur-sm animate-slide-down">
          <span className="mt-0.5 text-[#f87171]"><AlertIcon /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#f87171]/90">Error</p>
            <p className="text-xs text-[#f87171]/50 mt-0.5 break-all">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="shrink-0 text-[#f87171]/30 hover:text-[#f87171]/70 text-lg leading-none">&times;</button>
        </div>
      )}

      {txStatus && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-[#34d399]/15 bg-[#34d399]/[0.05] px-4 py-3 backdrop-blur-sm shadow-[0_0_30px_rgba(52,211,153,0.05)] animate-slide-down">
          <span className="text-[#34d399]">
            {txStatus.includes("on-chain") || txStatus.includes("added") ? <CheckIcon /> : <SpinnerIcon />}
          </span>
          <span className="text-sm text-[#34d399]/90">{txStatus}</span>
        </div>
      )}

      {/* Main Card */}
      <Spotlight className="rounded-2xl">
        <AnimatedCard className="p-0" containerClassName="rounded-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#7c6cf0]/20 to-[#4fc3f7]/20 border border-white/[0.06]">
                <ListIcon />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white/90">Decentralized To-Do</h3>
                <p className="text-[10px] text-white/25 font-mono mt-0.5">{truncate(CONTRACT_ADDRESS)}</p>
              </div>
            </div>
            <Badge variant="info" className="text-[10px]">Soroban</Badge>
          </div>

          {/* Task Input */}
          <div className="px-6 pt-5 pb-2">
            {!walletAddress ? (
              <button
                onClick={onConnect}
                disabled={isConnecting}
                className="w-full rounded-xl border border-dashed border-[#7c6cf0]/20 bg-[#7c6cf0]/[0.03] py-4 text-sm text-[#7c6cf0]/60 hover:border-[#7c6cf0]/30 hover:text-[#7c6cf0]/80 active:scale-[0.99] transition-all disabled:opacity-50"
              >
                {isConnecting ? <SpinnerIcon /> : null} Connect wallet to manage your tasks
              </button>
            ) : (
              <div className="flex gap-3">
                <div className="group flex-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-px transition-all focus-within:border-[#7c6cf0]/30 focus-within:shadow-[0_0_20px_rgba(124,108,240,0.08)]">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
                    placeholder="What needs to be done?"
                    className="w-full rounded-[11px] bg-transparent px-4 py-3 text-sm text-white/90 placeholder:text-white/15 outline-none"
                    maxLength={200}
                  />
                </div>
                <ShimmerButton onClick={handleAddTask} shimmerColor="#7c6cf0" className="shrink-0 px-4" disabled={!input.trim()}>
                  <PlusIcon />
                </ShimmerButton>
              </div>
            )}
          </div>

          {/* Task List */}
          {walletAddress && (
            <div className="px-6 pb-2">
              {loading && tasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-3">
                  <SpinnerIcon />
                  <span className="text-xs text-white/20">Loading tasks...</span>
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 gap-3">
                  <EmptyIcon />
                  <span className="text-xs text-white/20">
                    {filter === "all" && tasks.length === 0
                      ? "No tasks yet — add one above"
                      : filter === "active"
                      ? "All tasks completed! 🎉"
                      : "No completed tasks yet"}
                  </span>
                </div>
              ) : (
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1 scrollbar-thin">
                  {filteredTasks.map((task, index) => {
                    // Find original index in full task list
                    const originalIndex = tasks.findIndex(
                      (t, i) =>
                        filteredTasks.indexOf(t) === index ||
                        (t.description === task.description &&
                          tasks.indexOf(t) <= index)
                    );

                    // Actually, we need the real task_id for contract calls
                    // Since we filter, we need to map filtered index back
                    // Simpler: store index alongside when rendering
                    const realIndex = tasks.indexOf(task);

                    return (
                      <div
                        key={`${task.description}-${realIndex}`}
                        className={cn(
                          "group flex items-center gap-3 rounded-xl border border-white/[0.04] bg-white/[0.02] p-3 transition-all animate-fade-in-up",
                          task.completed && "opacity-50"
                        )}
                      >
                        {/* Checkbox */}
                        <button
                          onClick={() => handleToggle(realIndex)}
                          disabled={pendingOps.has(realIndex)}
                          className={cn(
                            "shrink-0 flex h-5 w-5 items-center justify-center rounded-md border transition-all",
                            task.completed
                              ? "border-[#34d399]/40 bg-[#34d399]/10 text-[#34d399]"
                              : "border-white/[0.12] hover:border-[#7c6cf0]/40 hover:bg-[#7c6cf0]/5",
                            pendingOps.has(realIndex) && "opacity-50"
                          )}
                        >
                          {task.completed && <CheckIcon />}
                          {pendingOps.has(realIndex) && !task.completed && (
                            <SpinnerIcon />
                          )}
                        </button>

                        {/* Description */}
                        <span
                          className={cn(
                            "flex-1 text-sm transition-all",
                            task.completed
                              ? "text-white/30 line-through"
                              : "text-white/70"
                          )}
                        >
                          {task.description}
                        </span>

                        {/* Delete */}
                        <button
                          onClick={() => handleRemove(realIndex)}
                          disabled={pendingOps.has(realIndex)}
                          className="shrink-0 text-white/15 hover:text-[#f87171]/60 transition-all disabled:opacity-30 p-1 rounded-lg hover:bg-[#f87171]/5"
                          title="Delete task"
                        >
                          {pendingOps.has(realIndex) ? <SpinnerIcon /> : <TrashIcon />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Footer — filter tabs & counts */}
          {walletAddress && tasks.length > 0 && (
            <div className="px-6 pt-2 pb-5">
              <div className="border-t border-white/[0.04] pt-4 flex items-center justify-between">
                {/* Task counts */}
                <div className="flex items-center gap-4">
                  <span className="text-[11px] text-white/25">
                    <span className="text-[#4fc3f7] font-medium">{activeCount}</span> active
                  </span>
                  <span className="text-[11px] text-white/25">
                    <span className="text-[#34d399] font-medium">{completedCount}</span> done
                  </span>
                </div>

                {/* Filter tabs */}
                <div className="flex items-center gap-1 bg-white/[0.02] rounded-xl p-1 border border-white/[0.04]">
                  {FILTERS.map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setFilter(f.key)}
                      className={cn(
                        "relative rounded-lg px-3 py-1.5 text-[11px] font-medium transition-all",
                        filter === f.key
                          ? "text-white/90"
                          : "text-white/30 hover:text-white/55"
                      )}
                    >
                      {filter === f.key && (
                        <span
                          className="absolute inset-0 rounded-lg opacity-20"
                          style={{ background: f.color }}
                        />
                      )}
                      <span className="relative">{f.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Bottom tagline */}
          <div className="border-t border-white/[0.04] px-6 py-3 flex items-center justify-between">
            <p className="text-[10px] text-white/15">Permissionless To-Do &middot; Soroban</p>
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#34d399] animate-pulse" />
              <span className="text-[9px] text-white/15">On-chain</span>
            </div>
          </div>
        </AnimatedCard>
      </Spotlight>
    </div>
  );
}
