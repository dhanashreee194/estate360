import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebaseConfig";

export const uploadSiteMap = async (companyId, projectId, file) => {
  const path = `sites/companies/${companyId}/projects/${projectId}/${file.name}`;
  const storageRef = ref(storage, path);
  const snap = await uploadBytes(storageRef, file);
  const url = await getDownloadURL(snap.ref);
  return { url, path };
};
