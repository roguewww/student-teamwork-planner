# Design Document – Student Teamwork Planning & Negotiation System

## 1. Project Overview

This project is a web-based system that supports early-stage collaboration in student group projects.

Instead of focusing on task execution, this system focuses on the planning phase, where students often struggle with:

- unclear task decomposition  
- uneven workload distribution  
- lack of transparency  
- awkward or inefficient task negotiation  

The system helps teams:

- generate a structured timeline from assignment requirements  
- assign tasks to team members  
- visualize workload distribution  
- negotiate task reallocation  
- finalize a collaboration plan before execution  

---

## 2. Scope (MVP Definition)

This MVP focuses only on early-stage collaboration, not full project management.

### Included
- Project creation  
- Timeline (phase + task) generation  
- Task assignment  
- Task distribution visualization  
- Task negotiation (core feature)  
- Final plan confirmation  

### Not included
- Task progress tracking  
- File uploads  
- Real-time chat system  
- Performance analytics  

---

## 3. Core User Flow

1. User creates a project with assignment input  
2. System generates timeline (phases + tasks)  
3. Users assign tasks to team members  
4. Users view team workload distribution  
5. User requests a task change (negotiation)  
6. Target user accepts or rejects the request  
7. System updates task assignment  
8. Team finalizes the plan  

---

## 4. Data Model

### projects
- id  
- title  
- assignment_text  
- created_by  
- due_date  
- created_at  
- updated_at  

---

### project_members
- id  
- project_id  
- user_id  
- display_name  
- created_at  

---

### phases
- id  
- project_id  
- title  
- phase_order  
- due_date  
- created_at  
- updated_at  

---

### tasks
- id  
- project_id  
- phase_id  
- assignee_id  
- title  
- description  
- due_date  
- status  
- sort_order  
- created_at  
- updated_at  

Notes:
- Each task is assigned to one user
- Each task represents one row in the UI
- Tasks are the smallest unit of negotiation

---

### negotiations
- id  
- project_id  
- current_task_id  
- requested_task_id  
- requester_id  
- target_user_id  
- message  
- status  
- created_at  
- updated_at  

status:
- pending  
- accepted  
- rejected  
- cancelled  

---

## 5. Key System Logic

### Task Assignment
- Each task has exactly one assignee  
- Users can manually assign or claim tasks  

---

### Negotiation Logic (Core Feature)

A negotiation represents a request to exchange tasks.

Each negotiation includes:
- the current task (owned by requester)  
- the target task (owned by another user)  

When a negotiation is accepted:
- the system swaps the assignees of the two tasks  

Example:
- Task A → User 1  
- Task B → User 2  

After acceptance:
- Task A → User 2  
- Task B → User 1  

---

### Timeline Logic

- Timeline is composed of phases  
- Each phase contains multiple tasks  
- Each phase has a deadline  
- Tasks may also have individual deadlines  

---

## 6. API Design (Simplified)

### Project
- POST /projects  
- GET /projects/:id  

---

### Timeline
- POST /projects/:id/generate-timeline  
- GET /projects/:id/phases  

---

### Tasks
- GET /projects/:id/tasks  
- PATCH /tasks/:id/assign  

---

### Negotiation
- POST /tasks/:id/negotiate  
- GET /projects/:id/negotiations  
- PATCH /negotiations/:id/respond  

---

### Finalization
- POST /projects/:id/finalize  

---

## 7. UI Mapping

- Timeline View  
  → displays phases and tasks  

- Task Row  
  → corresponds to one task record  

- Negotiation Panel  
  → corresponds to one negotiation record  

---

## 8. Design Focus

This system emphasizes:

- early-stage coordination instead of execution  
- transparency of task distribution  
- structured negotiation instead of ad-hoc discussion  

The main contribution is enabling clear, structured, and actionable task negotiation in student teamwork.