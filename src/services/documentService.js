// src/services/documentService.js
import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  listAll,
} from "firebase/storage";
import {
  collection,
  doc,
  setDoc,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db, storage } from "./firebaseConfig";

// Upload a new document
export const uploadDocument = async (file, projectId, metadata = {}) => {
  try {
    const storagePath = `projects/${projectId}/documents/${Date.now()}_${
      file.name
    }`;
    const storageRef = ref(storage, storagePath);

    // Upload file to Firebase Storage
    const uploadTask = uploadBytesResumable(storageRef, file);

    // Wait for upload to complete
    await uploadTask;

    // Get download URL
    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

    // Create document in Firestore
    const docRef = doc(collection(db, "documents"));
    const documentData = {
      id: docRef.id,
      name: file.name,
      type: file.type,
      size: file.size,
      storagePath,
      downloadURL,
      projectId,
      status: "active",
      versions: [
        {
          version: 1,
          uploadedAt: serverTimestamp(),
          uploadedBy: metadata.userId,
          downloadURL,
          storagePath,
        },
      ],
      createdAt: serverTimestamp(),
      createdBy: metadata.userId,
      updatedAt: serverTimestamp(),
      ...metadata,
    };

    await setDoc(docRef, documentData);
    return { success: true, document: { id: docRef.id, ...documentData } };
  } catch (error) {
    console.error("Error uploading document:", error);
    throw error;
  }
};

// Get all documents for a project
export const getProjectDocuments = async (projectId) => {
  try {
    const q = query(
      collection(db, "documents"),
      where("projectId", "==", projectId),
      where("status", "==", "active"),
      orderBy("createdAt", "desc")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error getting documents:", error);
    throw error;
  }
};

// Update document metadata
export const updateDocument = async (documentId, updates) => {
  try {
    const docRef = doc(db, "documents", documentId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error updating document:", error);
    throw error;
  }
};

// Delete a document (soft delete)
export const deleteDocument = async (documentId) => {
  try {
    const docRef = doc(db, "documents", documentId);
    await updateDoc(docRef, {
      status: "deleted",
      deletedAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error("Error deleting document:", error);
    throw error;
  }
};

// Add a new version of a document
export const addDocumentVersion = async (documentId, file, userId) => {
  try {
    const docRef = doc(db, "documents", documentId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      throw new Error("Document not found");
    }

    const document = docSnap.data();
    const storagePath = `projects/${
      document.projectId
    }/documents/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, storagePath);

    // Upload new version
    const uploadTask = uploadBytesResumable(storageRef, file);
    await uploadTask;
    const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);

    // Update document with new version
    const newVersion = {
      version: document.versions.length + 1,
      uploadedAt: serverTimestamp(),
      uploadedBy: userId,
      downloadURL,
      storagePath,
    };

    await updateDoc(docRef, {
      name: file.name,
      type: file.type,
      size: file.size,
      storagePath,
      downloadURL,
      updatedAt: serverTimestamp(),
      versions: arrayUnion(newVersion),
    });

    return { success: true, version: newVersion };
  } catch (error) {
    console.error("Error adding document version:", error);
    throw error;
  }
};

// Get document by ID
export const getDocumentById = async (documentId) => {
  try {
    const docRef = doc(db, "documents", documentId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      return { id: docSnap.id, ...docSnap.data() };
    }
    return null;
  } catch (error) {
    console.error("Error getting document:", error);
    throw error;
  }
};

// Get all document categories
export const getDocumentCategories = async (projectId) => {
  try {
    const q = query(
      collection(db, "documentCategories"),
      where("projectId", "==", projectId),
      where("status", "==", "active"),
      orderBy("name")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error getting document categories:", error);
    throw error;
  }
};

// Get all document tags
export const getDocumentTags = async (projectId) => {
  try {
    const q = query(
      collection(db, "documentTags"),
      where("projectId", "==", projectId),
      where("status", "==", "active"),
      orderBy("name")
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (error) {
    console.error("Error getting document tags:", error);
    throw error;
  }
};
