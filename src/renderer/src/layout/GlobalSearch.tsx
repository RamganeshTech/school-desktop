// // src/renderer/src/components/layout/GlobalSearch.tsx
// import { useState, useRef, useEffect, useMemo, type KeyboardEvent, JSX } from 'react'
// import { useNavigate } from 'react-router-dom'
// import { Search, X, SearchX, ArrowRight } from 'lucide-react'
// import { NAV_ITEMS } from '@renderer/constants/constants'
// import { cn } from '@renderer/lib/cn'

// export function GlobalSearch(): JSX.Element {
//   const [isOpen, setIsOpen] = useState(false)
//   const [query, setQuery] = useState('')
//   const [selectedIndex, setSelectedIndex] = useState(0)

//   const navigate = useNavigate()
//   const wrapperRef = useRef<HTMLDivElement>(null)
//   const inputRef = useRef<HTMLInputElement>(null)

//   // Flatten NAV_ITEMS so parent items with submenus surface their children as searchable entries
//   const searchableItems = useMemo(() => {
//     const flattened: { name: string; path: string; icon: (typeof NAV_ITEMS)[number]['icon'] }[] = []
//     NAV_ITEMS.forEach((item) => {
//       if (item.subMenu?.length) {
//         flattened.push(...item.subMenu)
//       } else {
//         flattened.push(item)
//       }
//     })
//     return flattened
//   }, [])

//   const filteredItems = useMemo(() => {
//     if (!query.trim()) return searchableItems
//     return searchableItems.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
//   }, [query, searchableItems])

//   const handleSelect = (path: string): void => {
//     navigate(path)
//     setIsOpen(false)
//     setQuery('')
//   }

//   const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
//     if (!isOpen) {
//       if (e.key === 'Enter' || e.key === 'ArrowDown') setIsOpen(true)
//       return
//     }

//     if (e.key === 'ArrowDown') {
//       e.preventDefault()
//       setSelectedIndex((prev) => (prev < filteredItems.length - 1 ? prev + 1 : prev))
//     } else if (e.key === 'ArrowUp') {
//       e.preventDefault()
//       setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0))
//     } else if (e.key === 'Enter') {
//       e.preventDefault()
//       if (filteredItems[selectedIndex]) {
//         handleSelect(filteredItems[selectedIndex].path)
//       }
//     } else if (e.key === 'Escape') {
//       setIsOpen(false)
//       setQuery('')
//     }
//   }

//   useEffect(() => {
//     const handleClickOutside = (e: MouseEvent): void => {
//       if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
//         setIsOpen(false)
//       }
//     }
//     if (isOpen) document.addEventListener('mousedown', handleClickOutside)
//     return () => document.removeEventListener('mousedown', handleClickOutside)
//   }, [isOpen])

//   useEffect(() => {
//     const handleShortcut = (e: globalThis.KeyboardEvent): void => {
//       if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
//         e.preventDefault()
//         setIsOpen(true)
//         setTimeout(() => inputRef.current?.focus(), 50)
//       }
//     }
//     document.addEventListener('keydown', handleShortcut)
//     return () => document.removeEventListener('keydown', handleShortcut)
//   }, [])

//   return (
//     <>
//       {isOpen && (
//         <div className="fixed inset-0 bg-foreground/40 backdrop-blur-sm z-40 transition-opacity duration-200" />
//       )}

//       <div className="relative !z-50 w-full max-w-lg" ref={wrapperRef}>
//         <div
//           className={cn(
//             'flex items-center bg-surface border transition-all duration-200 rounded-lg px-4 py-2',
//             isOpen ? 'border-primary shadow-lg' : 'border-border shadow-sm hover:border-primary/50'
//           )}
//         >
//           <Search size={16} className={cn('mr-3 shrink-0', isOpen ? 'text-primary' : 'text-muted')} aria-hidden="true" />
//           <input
//             ref={inputRef}
//             type="text"
//             className="w-full bg-transparent outline-none text-sm text-foreground placeholder:text-muted font-medium"
//             placeholder="Search (e.g., Classes, Sections)..."
//             value={query}
//             onChange={(e) => {
//               setQuery(e.target.value)
//               setIsOpen(true)
//               setSelectedIndex(0)
//             }}
//             onFocus={() => setIsOpen(true)}
//             onKeyDown={handleKeyDown}
//           />
//           <div className="shrink-0 flex items-center justify-center">
//             {!isOpen ? (
//               <div className="hidden sm:flex items-center px-2 py-0.5 rounded border border-border bg-surface-hover text-[10px] text-muted font-bold tracking-wide">
//                 Ctrl + K
//               </div>
//             ) : (
//               <button
//                 type="button"
//                 onClick={() => {
//                   setQuery('')
//                   setIsOpen(false)
//                 }}
//                 aria-label="Close search"
//                 className="text-muted cursor-pointer hover:text-danger transition-colors"
//               >
//                 <X size={16} />
//               </button>
//             )}
//           </div>
//         </div>

//         {isOpen && (
//           <div className="absolute top-full left-0 right-0 mt-3 bg-surface border border-border rounded-xl shadow-2xl overflow-hidden">
//             {filteredItems.length > 0 ? (
//               <div className="max-h-80 overflow-y-auto p-2">
//                 <div className="px-3 py-2 text-xs font-bold text-muted uppercase tracking-wider">
//                   Menu
//                 </div>
//                 {filteredItems.map((item, index) => {
//                   const Icon = item.icon
//                   const isSelected = index === selectedIndex
//                   return (
//                     <div
//                       key={item.path}
//                       role="option"
//                       aria-selected={isSelected}
//                       onClick={() => handleSelect(item.path)}
//                       onMouseEnter={() => setSelectedIndex(index)}
//                       className={cn(
//                         'flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-colors',
//                         isSelected ? 'bg-primary-chip text-primary' : 'text-foreground hover:bg-surface-hover'
//                       )}
//                     >
//                       <div
//                         className={cn(
//                           'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
//                           isSelected
//                             ? 'bg-primary text-inverse shadow-sm'
//                             : 'bg-surface-hover text-muted border border-border'
//                         )}
//                       >
//                         <Icon size={16} aria-hidden="true" />
//                       </div>
//                       <span className="text-sm font-semibold">{item.name}</span>
//                       {isSelected && <ArrowRight size={13} className="ml-auto text-primary opacity-60" aria-hidden="true" />}
//                     </div>
//                   )
//                 })}
//               </div>
//             ) : (
//               <div className="p-8 text-center flex flex-col items-center">
//                 <div className="w-12 h-12 bg-surface-hover rounded-full flex items-center justify-center mb-3 text-muted">
//                   <SearchX size={20} aria-hidden="true" />
//                 </div>
//                 <p className="text-sm font-semibold text-heading">No results found</p>
//                 <p className="text-xs text-muted mt-1">Try a different keyword.</p>
//               </div>
//             )}
//           </div>
//         )}
//       </div>
//     </>
//   )
// }


//  SECONDVERSION

// src/renderer/src/components/layout/GlobalSearch.tsx
import { useState, useRef, useEffect, useMemo, type KeyboardEvent, JSX } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  X,
  SearchX,
  ArrowRight,
  Loader2,
  GraduationCap,
  Receipt,
  FileText,
  FileSignature,
  BookOpen
} from 'lucide-react'
import { NAV_ITEMS } from '@renderer/constants/constants'
import { cn } from '@renderer/lib/cn'

interface EntitySearchResult {
  type: string
  _id: string
  uniqueId: string
  title: string
  subtitle?: string
  path: string
}

const ENTITY_ICONS: Record<string, typeof Search> = {
  student: GraduationCap,
  fee_receipt: Receipt,
  bill_record: FileText,
  admission_form: FileSignature,
  finance_ledger: BookOpen
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs)
    return () => clearTimeout(timer)
  }, [value, delayMs])
  return debounced
}

export function GlobalSearch(): JSX.Element {
    const [schoolId, setSchoolId] = useState<string | null>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [entityResults, setEntityResults] = useState<EntitySearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)

  const navigate = useNavigate()
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const debouncedQuery = useDebouncedValue(query, 300)

  const searchableItems = useMemo(() => {
    const flattened: { name: string; path: string; icon: (typeof NAV_ITEMS)[number]['icon'] }[] = []
    NAV_ITEMS.forEach((item) => {
      if (item.subMenu?.length) {
        flattened.push(...item.subMenu)
      } else {
        // flattened.push(item)
            flattened.push({ name: item.name, path: item.path!, icon: item.icon })
      }
    })
    return flattened
  }, [])

  const filteredModules = useMemo(() => {
    if (!query.trim()) return searchableItems
    return searchableItems.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()))
  }, [query, searchableItems])

  const combinedList = useMemo(
    () => [...filteredModules, ...entityResults],
    [filteredModules, entityResults]
  )

  // --- Fetch entity results whenever the debounced query changes ---

   useEffect(() => {
          window.api.school.getCurrent().then((school) => {
              if (!school) {
                  return
              }
              setSchoolId(school._id)
          })
      }, [])
      
  useEffect(() => {
    const trimmed = debouncedQuery.trim()
    if (trimmed.length < 2) {
      setEntityResults([])
      setIsSearching(false)
      return
    }

    let cancelled = false
    setIsSearching(true)

    // TODO: source schoolId from wherever this app stores the active school
    // (e.g. a context/hook) — placeholder call shape shown here.
    window.api.globalSearch
      .search({ schoolId: schoolId!, q: trimmed })
      .then((res: any) => {
        if (cancelled) return
        if (res.ok) setEntityResults(res.data)
        else setEntityResults([])
      })
      .catch(() => {
        if (!cancelled) setEntityResults([])
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedQuery])

  const handleSelect = (path: string): void => {
    navigate(path)
    setIsOpen(false)
    setQuery('')
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === 'ArrowDown') setIsOpen(true)
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev < combinedList.length - 1 ? prev + 1 : prev))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (combinedList[selectedIndex]) {
        handleSelect(combinedList[selectedIndex].path)
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false)
      setQuery('')
    }
  }

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent): void => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  useEffect(() => {
    const handleShortcut = (e: globalThis.KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setIsOpen(true)
        setTimeout(() => inputRef.current?.focus(), 50)
      }
    }
    document.addEventListener('keydown', handleShortcut)
    return () => document.removeEventListener('keydown', handleShortcut)
  }, [])

  const hasAnyResults = filteredModules.length > 0 || entityResults.length > 0

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-foreground/40 backdrop-blur-sm z-40 transition-opacity duration-200" />
      )}

      <div className="relative !z-50 w-full max-w-lg" ref={wrapperRef}>
        <div
          className={cn(
            'flex items-center bg-surface border transition-all duration-200 rounded-lg px-4 py-2',
            isOpen ? 'border-primary shadow-lg' : 'border-border shadow-sm hover:border-primary/50'
          )}
        >
          <Search size={16} className={cn('mr-3 shrink-0', isOpen ? 'text-primary' : 'text-muted')} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="w-full bg-transparent outline-none text-sm text-foreground placeholder:text-muted font-medium"
            placeholder="Search students, receipts, bills, admissions..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIsOpen(true)
              setSelectedIndex(0)
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
          />
          <div className="shrink-0 flex items-center justify-center">
            {!isOpen ? (
              <div className="hidden sm:flex items-center px-2 py-0.5 rounded border border-border bg-surface-hover text-[10px] text-muted font-bold tracking-wide">
                Ctrl + K
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setIsOpen(false)
                }}
                aria-label="Close search"
                className="text-muted cursor-pointer hover:text-danger transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {isOpen && (
          <div className="absolute top-full left-0 right-0 mt-3 bg-surface border border-border rounded-xl shadow-2xl overflow-hidden">
            {hasAnyResults || isSearching ? (
              <div className="max-h-96 overflow-y-auto p-2">
                {filteredModules.length > 0 && (
                  <>
                    <div className="px-3 py-2 text-xs font-bold text-muted uppercase tracking-wider">
                      Menu
                    </div>
                    {filteredModules.map((item, index) => {
                      const Icon = item.icon
                      const isSelected = index === selectedIndex
                      return (
                        <div
                          key={item.path}
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelect(item.path)}
                          onMouseEnter={() => setSelectedIndex(index)}
                          className={cn(
                            'flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-colors',
                            isSelected ? 'bg-primary-chip text-primary' : 'text-foreground hover:bg-surface-hover'
                          )}
                        >
                          <div
                            className={cn(
                              'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                              isSelected
                                ? 'bg-primary text-inverse shadow-sm'
                                : 'bg-surface-hover text-muted border border-border'
                            )}
                          >
                            <Icon size={16} aria-hidden="true" />
                          </div>
                          <span className="text-sm font-semibold">{item.name}</span>
                          {isSelected && <ArrowRight size={13} className="ml-auto text-primary opacity-60" aria-hidden="true" />}
                        </div>
                      )
                    })}
                  </>
                )}

                {isSearching && (
                  <div className="px-4 py-3 text-xs text-muted flex items-center gap-2">
                    <Loader2 size={13} className="animate-spin" />
                    Searching records…
                  </div>
                )}

                {entityResults.length > 0 && (
                  <>
                    <div className="px-3 py-2 text-xs font-bold text-muted uppercase tracking-wider">
                      Results
                    </div>
                    {entityResults.map((item, i) => {
                      const index = filteredModules.length + i
                      const isSelected = index === selectedIndex
                      const Icon = ENTITY_ICONS[item.type] || Search
                      return (
                        <div
                          key={`${item.type}:${item._id}`}
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelect(item.path)}
                          onMouseEnter={() => setSelectedIndex(index)}
                          className={cn(
                            'flex items-center gap-3 px-4 py-3 rounded-lg cursor-pointer transition-colors',
                            isSelected ? 'bg-primary-chip text-primary' : 'text-foreground hover:bg-surface-hover'
                          )}
                        >
                          <div
                            className={cn(
                              'w-8 h-8 rounded-lg flex items-center justify-center shrink-0',
                              isSelected
                                ? 'bg-primary text-inverse shadow-sm'
                                : 'bg-surface-hover text-muted border border-border'
                            )}
                          >
                            <Icon size={16} aria-hidden="true" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-semibold truncate">{item.title}</span>
                            {item.subtitle && (
                              <span className="text-xs text-muted truncate">{item.subtitle}</span>
                            )}
                          </div>
                          {isSelected && <ArrowRight size={13} className="ml-auto text-primary opacity-60 shrink-0" aria-hidden="true" />}
                        </div>
                      )
                    })}
                  </>
                )}
              </div>
            ) : (
              <div className="p-8 text-center flex flex-col items-center">
                <div className="w-12 h-12 bg-surface-hover rounded-full flex items-center justify-center mb-3 text-muted">
                  <SearchX size={20} aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-heading">No results found</p>
                <p className="text-xs text-muted mt-1">Try a different keyword.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  )
}