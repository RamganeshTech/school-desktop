import React from 'react'
import { FileText, Image as ImageIcon, FileArchive, File } from 'lucide-react'
import { toast } from '../ui/ToastContext';
// import { toast } from './ToastContext'

interface DocumentAttachmentProps {
    doc: {
        url: string;
        type?: string;
        originalName?: string;
        [key: string]: any;
    }
    bgClass?: string;
    iconClass?: string;
}

export function DocumentAttachment({ 
    doc, 
    bgClass = 'bg-surface-raised border-border-soft', 
    iconClass = 'text-muted' 
}: DocumentAttachmentProps) {
    const type = doc.type?.toLowerCase() || '';
    const isImage = type === 'png' || type === 'jpg' || type === 'jpeg' || type.includes('image');
    const isPdf = type.includes('pdf');
    const isZip = type.includes('zip') || type.includes('rar');
    
    const mediaUrl = doc.url?.replace(/\\/g, '/');

    const handleOpenDoc = async (e: React.MouseEvent) => {
        e.preventDefault()
        try {
            const rawPath = decodeURIComponent(mediaUrl?.replace(/^media:\/\/\/?/i, '') || '')
            await window.api.system.openPath(rawPath)
        } catch (_err) {
            toast.error('Failed to open document on your system.')
        }
    }

    // Determine the icon shape only
    let IconComponent = File;
    if (isImage) IconComponent = ImageIcon;
    else if (isPdf) IconComponent = FileText;
    else if (isZip) IconComponent = FileArchive;

    return (
        <a
            href="#"
            onClick={handleOpenDoc}
            className="flex items-center gap-3 p-2 border border-border rounded-lg hover:border-primary/40 hover:bg-surface-hover transition-colors group cursor-pointer"
            title="Click to open natively"
        >
            <div className={`w-12 h-12 rounded flex items-center justify-center shrink-0 overflow-hidden border shadow-inner ${bgClass}`}>
                {isImage ? (
                    <img
                        src={mediaUrl}
                        alt={doc.originalName || "Proof"}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <IconComponent size={18} className={iconClass} />
                )}
            </div>
            <div className="truncate flex flex-col justify-center">
                <p className="text-[11px] !font-semibold text-heading truncate">
                    {doc.originalName || 'Document'}
                </p>
                <p className="text-[9px] text-muted capitalize !font-bold tracking-wider mt-1">
                    {doc.type || 'Unknown'} File
                </p>
            </div>
        </a>
    )
}