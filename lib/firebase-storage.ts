import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase";
import type { StorageProvider, StorageUploadTask, StorageCallbacks } from "./storage-provider";

/**
 * Pluggable Firebase Storage Provider implementation of StorageProvider.
 */
class FirebaseStorageProvider implements StorageProvider {
  uploadFile(
    chatId: string,
    file: File,
    type: "image" | "file",
    callbacks: StorageCallbacks
  ): StorageUploadTask {
    const uniqueId = Math.random().toString(36).substring(2, 9);
    const folder = type === "image" ? "images" : "files";
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const storageRef = ref(storage, `chats/${chatId}/${folder}/${uniqueId}_${sanitizedName}`);

    const uploadTask = uploadBytesResumable(storageRef, file);

    uploadTask.on(
      "state_changed",
      (snapshot) => {
        const progress = snapshot.totalBytes > 0
          ? (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          : 0;
        callbacks.onProgress(progress);
      },
      (error) => {
        callbacks.onError(error);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(uploadTask.snapshot.ref);
          callbacks.onComplete(downloadUrl);
        } catch (err) {
          callbacks.onError(err);
        }
      }
    );

    return {
      cancel: () => {
        uploadTask.cancel();
      },
    };
  }
}

export const firebaseStorageProvider = new FirebaseStorageProvider();
