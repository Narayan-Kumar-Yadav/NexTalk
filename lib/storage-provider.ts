import { toast } from "sonner";

export interface StorageUploadTask {
  cancel: () => void;
}

export interface StorageCallbacks {
  onProgress: (progress: number) => void;
  onComplete: (downloadUrl: string) => void;
  onError: (err: any) => void;
}

export interface StorageProvider {
  uploadFile: (
    chatId: string,
    file: File,
    type: "image" | "file",
    callbacks: StorageCallbacks
  ) => StorageUploadTask;
}

/**
 * Temporary Disabled Storage Provider to keep the application 100% free.
 * Displays a friendly message indicating that the feature is under development.
 */
class DisabledStorageProvider implements StorageProvider {
  uploadFile(
    _chatId: string,
    _file: File,
    _type: "image" | "file",
    callbacks: StorageCallbacks
  ): StorageUploadTask {
    toast.info("This website is still under development. Storage services are temporarily disabled.");
    
    // Trigger error callback asynchronously so the UI upload queue cleans itself up gracefully
    setTimeout(() => {
      callbacks.onError(new Error("Storage service is disabled."));
    }, 100);

    return {
      cancel: () => {},
    };
  }
}

// Active provider selection - can swap with FirebaseStorageProvider or Supabase/Cloudinary later.
export const activeStorageProvider: StorageProvider = new DisabledStorageProvider();
