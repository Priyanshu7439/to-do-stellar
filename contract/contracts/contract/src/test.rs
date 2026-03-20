#![cfg(test)]

use super::*;
use soroban_sdk::{Env, String};

#[test]
fn test_add_task() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    client.add_task(&String::from_str(&env, "Buy groceries"));

    let tasks = client.get_tasks();
    assert_eq!(tasks.len(), 1);
    assert_eq!(
        tasks.get(0).unwrap().description,
        String::from_str(&env, "Buy groceries")
    );
    assert!(!tasks.get(0).unwrap().completed);
}

#[test]
fn test_add_multiple_tasks() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    client.add_task(&String::from_str(&env, "Task one"));
    client.add_task(&String::from_str(&env, "Task two"));
    client.add_task(&String::from_str(&env, "Task three"));

    let tasks = client.get_tasks();
    assert_eq!(tasks.len(), 3);
}

#[test]
fn test_toggle_task() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    client.add_task(&String::from_str(&env, "Write code"));

    // Toggle to complete
    client.toggle_task(&0);
    let tasks = client.get_tasks();
    assert!(tasks.get(0).unwrap().completed);

    // Toggle back to incomplete
    client.toggle_task(&0);
    let tasks = client.get_tasks();
    assert!(!tasks.get(0).unwrap().completed);
}

#[test]
fn test_remove_task() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    client.add_task(&String::from_str(&env, "Task A"));
    client.add_task(&String::from_str(&env, "Task B"));
    client.add_task(&String::from_str(&env, "Task C"));

    // Remove middle task
    client.remove_task(&1);

    let tasks = client.get_tasks();
    assert_eq!(tasks.len(), 2);
    assert_eq!(
        tasks.get(0).unwrap().description,
        String::from_str(&env, "Task A")
    );
    assert_eq!(
        tasks.get(1).unwrap().description,
        String::from_str(&env, "Task C")
    );
}

#[test]
fn test_remove_last_task() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    client.add_task(&String::from_str(&env, "Only task"));
    client.remove_task(&0);

    let tasks = client.get_tasks();
    assert_eq!(tasks.len(), 0);
}

#[test]
fn test_empty_tasks_returns_empty_vec() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    let tasks = client.get_tasks();
    assert_eq!(tasks.len(), 0);
}

#[test]
fn test_get_task_count() {
    let env = Env::default();
    let contract_id = env.register(Contract, ());
    let client = ContractClient::new(&env, &contract_id);

    assert_eq!(client.get_task_count(), 0);

    client.add_task(&String::from_str(&env, "Task 1"));
    assert_eq!(client.get_task_count(), 1);

    client.add_task(&String::from_str(&env, "Task 2"));
    assert_eq!(client.get_task_count(), 2);

    client.remove_task(&0);
    assert_eq!(client.get_task_count(), 1);
}
