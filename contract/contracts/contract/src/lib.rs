#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, Env, String, Vec};

#[contracttype]
#[derive(Clone)]
pub struct Task {
    pub description: String,
    pub completed: bool,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Tasks,
}

#[contract]
pub struct Contract;

#[contractimpl]
impl Contract {
    /// Add a new task — permissionless, anyone can add tasks.
    pub fn add_task(env: Env, description: String) {
        let mut tasks = Self::get_tasks_internal(&env);
        tasks.push_back(Task {
            description,
            completed: false,
        });
        env.storage()
            .persistent()
            .set(&DataKey::Tasks, &tasks);
    }

    /// Toggle a task's completed status by index.
    pub fn toggle_task(env: Env, task_id: u32) {
        let mut tasks = Self::get_tasks_internal(&env);
        let task = tasks.get(task_id).expect("task not found");
        tasks.set(
            task_id,
            Task {
                description: task.description,
                completed: !task.completed,
            },
        );
        env.storage()
            .persistent()
            .set(&DataKey::Tasks, &tasks);
    }

    /// Remove a task by index.
    pub fn remove_task(env: Env, task_id: u32) {
        let mut tasks = Self::get_tasks_internal(&env);
        tasks.remove(task_id).expect("task not found");
        env.storage()
            .persistent()
            .set(&DataKey::Tasks, &tasks);
    }

    /// Get all tasks — no auth required (read-only).
    pub fn get_tasks(env: Env) -> Vec<Task> {
        Self::get_tasks_internal(&env)
    }

    /// Get the number of tasks.
    pub fn get_task_count(env: Env) -> u32 {
        Self::get_tasks_internal(&env).len()
    }

    fn get_tasks_internal(env: &Env) -> Vec<Task> {
        env.storage()
            .persistent()
            .get(&DataKey::Tasks)
            .unwrap_or_else(|| Vec::new(env))
    }
}

mod test;
