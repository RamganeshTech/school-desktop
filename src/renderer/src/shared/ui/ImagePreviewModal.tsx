import React, { useEffect } from 'react';

interface ImagePreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string;
    alt?: string;
    title?: string;
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
    isOpen,
    onClose,
    imageUrl,
    alt = 'Preview',
    title,
}) => {
    // --- Close on Escape key ---
    useEffect(() => {
        if (!isOpen) return;
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [isOpen, onClose]);

    // --- Lock body scroll while open ---
    useEffect(() => {
        if (isOpen) document.body.style.overflow = 'hidden';
        else document.body.style.overflow = 'unset';
        return () => { document.body.style.overflow = 'unset'; };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-8 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={onClose}
        >
            {/* Invisible background layer to ensure cursor-zoom-out cursor */}
            <div className="absolute inset-0 cursor-zoom-out"></div>

            {/* Close Button */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 sm:top-6 sm:right-6 w-10 h-10 flex items-center justify-center rounded-full bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-colors shadow-lg z-50"
                aria-label="Close preview"
                title="Close"
            >
                <i className="fa-solid fa-xmark text-lg"></i>
            </button>

            {/* Image Container - stop propagation so clicking image doesn't close */}
            <div
                className="relative z-10 max-w-full max-h-full flex flex-col items-center gap-4"
                onClick={(e) => e.stopPropagation()}
            >
                <img
                    src={imageUrl}
                    alt={alt}
                    className="max-w-[95vw] max-h-[85vh] sm:max-w-[90vw] sm:max-h-[85vh] object-contain rounded-xl shadow-2xl border-2 border-white/10"
                />
                
                {title && (
                    <p className="text-sm font-medium text-white/80 text-center px-4 tracking-wider uppercase drop-shadow-md">
                        {title}
                    </p>
                )}
            </div>
        </div>
    );
};