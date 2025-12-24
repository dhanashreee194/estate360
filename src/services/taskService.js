import { db } from "./firebaseConfig";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  getDocs,
  orderBy,
  arrayUnion,
  getDoc,
} from "firebase/firestore";

// Task statuses
export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
};

// Priority levels
export const TASK_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
};

// Task categories
export const TASK_CATEGORIES = {
  DEVELOPMENT: "development",
  DESIGN: "design",
  TESTING: "testing",
  DEPLOYMENT: "deployment",
  DOCUMENTATION: "documentation",
  MAINTENANCE: "maintenance",
  SUPPORT: "support",
  OTHER: "other",
};

// Common task tags
export const TASK_TAGS = [
  "bug",
  "feature",
  "enhancement",
  "critical",
  "blocker",
  "ui",
  "api",
  "database",
  "security",
  "performance",
];

// Create a new task
export const createTask = async (companyId, projectId, taskData) => {
  try {
    const taskRef = collection(
      db,
      `companies/${companyId}/projects/${projectId}/tasks`
    );
    const newTask = {
      ...taskData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: taskData.userId, // The user who created the task
      status: taskData.status || TASK_STATUS.TODO,
      priority: taskData.priority || TASK_PRIORITY.MEDIUM,
      category: taskData.category || TASK_CATEGORIES.OTHER,
      tags: taskData.tags || [],
      comments: [], // Initialize empty comments array
    };

    const docRef = await addDoc(taskRef, newTask);
    return { id: docRef.id, ...newTask };
  } catch (error) {
    console.error("Error creating task:", error);
    throw error;
  }
};

// Update a task
export const updateTask = async (companyId, projectId, taskId, updates) => {
  try {
    const taskRef = doc(
      db,
      `companies/${companyId}/projects/${projectId}/tasks/${taskId}`
    );
    const updateData = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Don't update these fields directly
    delete updateData.comments;

    await updateDoc(taskRef, updateData);
    return { id: taskId, ...updates };
  } catch (error) {
    console.error("Error updating task:", error);
    throw error;
  }
};

// Add a comment to a task
export const addTaskComment = async (
  companyId,
  projectId,
  taskId,
  commentData
) => {
  try {
    const taskRef = doc(
      db,
      `companies/${companyId}/projects/${projectId}/tasks/${taskId}`
    );
    const comment = {
      ...commentData,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Use arrayUnion to add the comment to the comments array
    await updateDoc(taskRef, {
      comments: arrayUnion(comment),
      updatedAt: new Date().toISOString(),
    });

    return comment;
  } catch (error) {
    console.error("Error adding comment:", error);
    throw error;
  }
};

// Update a comment in a task
export const updateTaskComment = async (
  companyId,
  projectId,
  taskId,
  commentId,
  updates
) => {
  try {
    const taskDoc = await getDoc(
      doc(db, `companies/${companyId}/projects/${projectId}/tasks/${taskId}`)
    );
    if (!taskDoc.exists()) {
      throw new Error("Task not found");
    }

    const taskData = taskDoc.data();
    const comments = taskData.comments || [];
    const commentIndex = comments.findIndex((c) => c.id === commentId);

    if (commentIndex === -1) {
      throw new Error("Comment not found");
    }

    // Update the comment
    comments[commentIndex] = {
      ...comments[commentIndex],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // Update the task with the modified comments array
    await updateDoc(taskDoc.ref, {
      comments,
      updatedAt: new Date().toISOString(),
    });

    return comments[commentIndex];
  } catch (error) {
    console.error("Error updating comment:", error);
    throw error;
  }
};

// Delete a comment from a task
export const deleteTaskComment = async (
  companyId,
  projectId,
  taskId,
  commentId
) => {
  try {
    const taskDoc = await getDoc(
      doc(db, `companies/${companyId}/projects/${projectId}/tasks/${taskId}`)
    );
    if (!taskDoc.exists()) {
      throw new Error("Task not found");
    }

    const taskData = taskDoc.data();
    const comments = taskData.comments || [];
    const filteredComments = comments.filter((c) => c.id !== commentId);

    // Update the task with the filtered comments array
    await updateDoc(taskDoc.ref, {
      comments: filteredComments,
      updatedAt: new Date().toISOString(),
    });

    return commentId;
  } catch (error) {
    console.error("Error deleting comment:", error);
    throw error;
  }
};

// Delete a task
export const deleteTask = async (companyId, projectId, taskId) => {
  try {
    const taskRef = doc(
      db,
      `companies/${companyId}/projects/${projectId}/tasks/${taskId}`
    );
    await deleteDoc(taskRef);
    return taskId;
  } catch (error) {
    console.error("Error deleting task:", error);
    throw error;
  }
};

// Get all tasks for a project
export const getProjectTasks = async (companyId, projectId, filters = {}) => {
  try {
    const tasksRef = collection(
      db,
      `companies/${companyId}/projects/${projectId}/tasks`
    );
    let q = query(tasksRef, orderBy("createdAt", "desc"));

    // Apply filters if any
    if (filters.status) {
      q = query(q, where("status", "==", filters.status));
    }

    if (filters.assignedTo) {
      q = query(q, where("assignedTo", "==", filters.assignedTo));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error("Error getting tasks:", error);
    throw error;
  }
};

// Get a single task
export const getTaskById = async (companyId, projectId, taskId) => {
  try {
    const taskRef = doc(
      db,
      `companies/${companyId}/projects/${projectId}/tasks/${taskId}`
    );
    const taskDoc = await getDoc(taskRef);

    if (!taskDoc.exists()) {
      throw new Error("Task not found");
    }

    return {
      id: taskDoc.id,
      ...taskDoc.data(),
    };
  } catch (error) {
    console.error("Error getting task:", error);
    throw error;
  }
};
