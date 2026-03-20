"use client";

import React, { useEffect, useState } from "react";
import {
  Task,
  connectWallet,
  getTasks,
  addTask,
  toggleTask,
  removeTask,
} from "../lib/soroban";

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskStr, setNewTaskStr] = useState("");
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshTasks = async () => {
    setLoading(true);
    const fetchedTasks = await getTasks();
    setTasks(fetchedTasks);
    setLoading(false);
  };

  useEffect(() => {
    refreshTasks();
  }, []);

  const handleConnectWallet = async () => {
    const address = await connectWallet();
    if (address) {
      setWalletAddress(address);
    } else {
      alert("Please install Freighter wallet!");
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskStr.trim()) return;

    if (!walletAddress) {
      alert("Please connect Freighter wallet first to pay network fees!");
      return;
    }

    const success = await addTask(newTaskStr, walletAddress);
    if (success) {
      setNewTaskStr("");
      refreshTasks();
    }
  };

  const handleToggleTask = async (taskId: number) => {
    if (!walletAddress) {
      alert("Please connect Freighter wallet first to pay network fees!");
      return;
    }

    // Optimistic UI update for rich aesthetic
    setTasks((prev: Task[]) =>
      prev.map((t: Task) => (t.id === taskId ? { ...t, completed: !t.completed } : t))
    );

    const success = await toggleTask(taskId, walletAddress);
    if (!success) {
      // Revert if failed
      refreshTasks();
    }
  };

  const handleRemoveTask = async (taskId: number) => {
    if (!walletAddress) {
      alert("Please connect Freighter wallet first to pay network fees!");
      return;
    }

    setTasks((prev: Task[]) => prev.filter((t: Task) => t.id !== taskId));
    const success = await removeTask(taskId, walletAddress);
    if (!success) {
      // Revert if failed
      refreshTasks();
    }
  };

  return (
    <main className="min-h-screen py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden flex flex-col items-center">
      {/* Dynamic background blobez */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-600/30 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-600/30 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-3xl z-10">
        <header className="flex justify-between items-center mb-12">
          <div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight animated-gradient-text mb-2">
              Global To-Do
            </h1>
            <p className="text-slate-400 text-lg">
              Permissionless. Transparent. Decentralized.
            </p>
          </div>

          <button
            onClick={handleConnectWallet}
            className="glass px-6 py-2.5 rounded-full font-medium text-blue-200 hover:text-white hover:bg-white/10 transition-all duration-300 font-mono text-sm"
          >
            {walletAddress
              ? `${walletAddress.substring(0, 5)}...${walletAddress.slice(-4)}`
              : "Connect Wallet"}
          </button>
        </header>

        {/* Info Box */}
        <div className="glass-card rounded-2xl p-6 mb-8 text-sm text-slate-300">
          <p className="font-semibold text-white mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mr-2 animate-pulse"></span>
            Anyone can interact
          </p>
          <p>
            This app demonstrates a completely permissionless Soroban smart contract. 
            Anyone connected to the ledger can add, complete, or remove tasks from this globally shared list!
          </p>
        </div>

        {/* Add Task Input */}
        <form onSubmit={handleAddTask} className="flex gap-3 mb-10">
          <input
            type="text"
            value={newTaskStr}
            onChange={(e: any) => setNewTaskStr(e.target.value)}
            placeholder="Add a task to the global ledger..."
            className="flex-1 bg-slate-800/50 border border-slate-700 rounded-xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-white placeholder-slate-500 transition-all duration-300"
          />
          <button
            type="submit"
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 px-8 py-4 rounded-xl font-bold transition-all duration-300 shadow-lg shadow-purple-500/25 active:scale-95 text-white"
          >
            Add Task
          </button>
        </form>

        {/* Task List */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center py-10">
              <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <div className="text-4xl mb-4">📭</div>
              <p className="text-lg">The global ledger is empty.</p>
            </div>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className={`task-enter glass-card rounded-xl p-5 flex items-center gap-4 transition-all duration-300 hover:bg-white/5 ${
                  task.completed ? "opacity-60" : ""
                }`}
              >
                <div 
                  className={`w-6 h-6 rounded-full border-2 flex items-center justify-center cursor-pointer transition-colors ${
                    task.completed ? "border-emerald-500 bg-emerald-500/20" : "border-slate-500 hover:border-blue-400"
                  }`}
                  onClick={() => handleToggleTask(task.id)}
                >
                  {task.completed && (
                    <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                
                <span className={`flex-1 text-lg transition-all ${task.completed ? "text-slate-500 line-through decoration-slate-600" : "text-slate-200"}`}>
                  {task.description}
                </span>

                <button
                  onClick={() => handleRemoveTask(task.id)}
                  className="text-slate-600 hover:text-red-400 p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </main>
  );
}
