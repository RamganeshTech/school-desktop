// src/renderer/src/components/layout/GlobalHeader.tsx

import { JSX } from "react/jsx-runtime";
import { GlobalSearch } from "./GlobalSearch";
import { UserAvatar } from "@renderer/shared/components/UserAvatar";

export function GlobalHeader(): JSX.Element {
    return (
        <header className="h-14 bg-surface border-b border-border flex items-center justify-between px-6 sticky top-0 z-30 shadow-sm">
            <div className="flex-1 flex items-center">
                <GlobalSearch />
            </div>
            <div className="flex items-center gap-4 pl-6 ml-4 border-l border-border">
                <UserAvatar />
            </div>
        </header>
    )
}