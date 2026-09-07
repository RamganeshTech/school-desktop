import { toast } from '@renderer/shared/ui/ToastContext';

interface DownloadParams {
    url: string;
    originalName?: string;
}

export const downloadImageUtil = async ({ url, originalName }: DownloadParams) => {
    if (!url) {
        toast.error("File location is missing.");
        return;
    }

    try {
        // Convert the media:// URL back to a real system file path
        const rawPath = decodeURIComponent(url.replace(/^media:\/\/\/?/i, ''));
        
        // Trigger the Save dialog
        const result = await window.api.dialog.saveFile(rawPath, originalName || 'document');

        if (result && result.success) {
            toast.success("File saved successfully!");
        }
    } catch (error: any) {
        console.error(error);
        toast.error("Failed to save file.");
    }
};