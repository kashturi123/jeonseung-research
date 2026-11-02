import React, { useState, useRef, useEffect, useCallback, useId, useLayoutEffect } from 'react';
import { 
  Globe, 
  Check, 
  ChevronDown, 
  RotateCcw, 
  Search, 
  Sparkles,
  X
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { SupportedLanguage } from '../i18n/types';

interface LanguageSelectorProps {
  variant?: 'header' | 'sidebar' | 'settings';
}

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  isMobileModal: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ variant = 'header' }) => {
  const { currentLanguage, setLanguage, resetToEnglish, allLanguages, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerButtonRef = useRef<HTMLButtonElement>(null);
  const dropdownMenuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchInputId = useId();

  const [coords, setCoords] = useState<DropdownPosition>({
    top: 64,
    left: 20,
    width: 340,
    maxHeight: 480,
    isMobileModal: false,
  });

  // Calculate and clamp dropdown position so it NEVER overflows any screen boundary
  const calculatePosition = useCallback(() => {
    if (typeof window === 'undefined') return;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Mobile viewport: Switch to centered sheet modal so it never goes off-screen
    if (viewportWidth < 640 || variant === 'sidebar') {
      const modalWidth = Math.min(380, Math.max(280, viewportWidth - 24));
      const modalMaxHeight = Math.min(viewportHeight - 48, 540);
      setCoords({
        top: Math.max(16, Math.floor((viewportHeight - modalMaxHeight) / 2)),
        left: Math.max(12, Math.floor((viewportWidth - modalWidth) / 2)),
        width: modalWidth,
        maxHeight: modalMaxHeight,
        isMobileModal: true,
      });
      return;
    }

    if (!triggerButtonRef.current) return;
    const rect = triggerButtonRef.current.getBoundingClientRect();

    // Desired dropdown width, capped by available screen width with generous padding
    const width = Math.min(360, Math.max(300, viewportWidth - 32));

    // Align dropdown right edge with button right edge, clamped strictly inside [16, viewportWidth - width - 16]
    let left = rect.right - width;
    if (left < 16) {
      left = 16;
    }
    if (left + width > viewportWidth - 16) {
      left = Math.max(16, viewportWidth - width - 16);
    }

    // Determine vertical placement (below or above button)
    const spaceBelow = viewportHeight - rect.bottom - 16;
    const spaceAbove = rect.top - 16;
    let top = rect.bottom + 6;
    let maxHeight = Math.min(spaceBelow, 520);

    // If space below is constrained (< 260px) and above has more space, open upwards
    if (spaceBelow < 260 && spaceAbove > spaceBelow) {
      maxHeight = Math.min(spaceAbove, 520);
      top = Math.max(16, rect.top - maxHeight - 6);
    }

    setCoords({
      top,
      left,
      width,
      maxHeight,
      isMobileModal: false,
    });
  }, [variant]);

  useLayoutEffect(() => {
    if (isOpen) {
      calculatePosition();
    }
  }, [isOpen, calculatePosition]);

  // Close dropdown on click outside or Escape, and recalculate on scroll/resize
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        containerRef.current && 
        !containerRef.current.contains(target) &&
        dropdownMenuRef.current &&
        !dropdownMenuRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleWindowEvents = () => {
      if (isOpen) {
        calculatePosition();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
      window.addEventListener('resize', handleWindowEvents);
      window.addEventListener('scroll', handleWindowEvents, true);
      const timer = setTimeout(() => searchInputRef.current?.focus(), 50);
      return () => {
        clearTimeout(timer);
        document.removeEventListener('mousedown', handleClickOutside);
        document.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('resize', handleWindowEvents);
        window.removeEventListener('scroll', handleWindowEvents, true);
      };
    }
  }, [isOpen, calculatePosition]);

  const filteredLanguages = allLanguages.filter((lang) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      lang.name.toLowerCase().includes(q) ||
      lang.nativeName.toLowerCase().includes(q) ||
      lang.code.toLowerCase().includes(q) ||
      (lang.region && lang.region.toLowerCase().includes(q))
    );
  });

  const handleSelect = (lang: SupportedLanguage) => {
    setLanguage(lang.code);
    setIsOpen(false);
    setSearchQuery('');
  };

  // Curated quick-switch languages for one-click access
  const quickLanguages = ['en', 'ko', 'es', 'fr', 'de', 'zh-CN', 'ja', 'ar'];

  // =========================================================================
  // Settings View Variant (Full In-Page Grid)
  // =========================================================================
  if (variant === 'settings') {
    return (
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2DDD4]">
          <div>
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#263F50]" />
              <h3 className="font-editorial text-base sm:text-lg font-bold text-[#263F50]">
                {t('header.language')} / Multilingual Interface & Output
              </h3>
            </div>
            <p className="text-xs text-[#687078] mt-0.5">
              Active Language: <strong className="text-[#263F50]">{currentLanguage.name} ({currentLanguage.nativeName})</strong> • Direction: {currentLanguage.direction.toUpperCase()}
            </p>
          </div>

          {currentLanguage.code !== 'en' && (
            <button
              onClick={resetToEnglish}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#B65F48] bg-[#B65F48]/10 hover:bg-[#B65F48]/20 rounded-xl transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('header.returnToEnglish')}</span>
            </button>
          )}
        </div>

        {/* Search input in Settings */}
        <div className="relative">
          <label htmlFor={searchInputId} className="sr-only">
            Search language by name or native script
          </label>
          <Search className="w-4 h-4 text-[#687078] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id={searchInputId}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search language by name, script, or ISO code..."
            className="w-full pl-9 pr-4 py-2 bg-white border border-[#E2DDD4] rounded-xl text-xs text-[#30363B] placeholder-[#687078] focus:outline-none focus:border-[#263F50] focus:ring-1 focus:ring-[#263F50]"
          />
        </div>

        {/* Grid of languages in Settings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-80 overflow-y-auto pr-1">
          {filteredLanguages.map((lang) => {
            const isSelected = currentLanguage.code === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => handleSelect(lang)}
                className={`p-3 rounded-xl border text-left transition flex items-start justify-between gap-2 cursor-pointer ${
                  isSelected
                    ? 'bg-[#263F50] text-white border-[#263F50] shadow-sm'
                    : 'bg-white hover:bg-[#F5F0E8] text-[#30363B] border-[#E2DDD4]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-xs">{lang.nativeName}</span>
                    <span className={`text-[10px] px-1 py-0.2 rounded font-mono ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-[#E2DDD4]/60 text-[#687078]'
                    }`}>
                      {lang.code}
                    </span>
                    {lang.direction === 'rtl' && (
                      <span className={`text-[9px] px-1 py-0.2 rounded font-bold uppercase ${
                        isSelected ? 'bg-[#B65F48] text-white' : 'bg-[#DCE5DE] text-[#263F50]'
                      }`}>
                        RTL
                      </span>
                    )}
                  </div>
                  <p className={`text-[11px] truncate mt-0.5 ${isSelected ? 'text-[#DCE5DE]' : 'text-[#687078]'}`}>
                    {lang.name} • {lang.region}
                  </p>
                </div>
                {isSelected && <Check className="w-4 h-4 text-[#DCE5DE] shrink-0 mt-0.5" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Common floating dropdown menu element rendered via fixed coordinates or mobile centered modal
  const renderFloatingMenu = () => {
    if (!isOpen) return null;

    return (
      <>
        {/* Backdrop for click dismiss */}
        <div 
          className="fixed inset-0 z-[9998] bg-black/40 backdrop-blur-[1px] transition-opacity"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />

        <div
          ref={dropdownMenuRef}
          role="dialog"
          aria-modal="true"
          aria-label="Select Interface Language"
          className={`fixed z-[9999] bg-white border border-[#E2DDD4] rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150 ${
            coords.isMobileModal ? 'inset-x-3 max-w-sm mx-auto' : ''
          }`}
          style={{
            top: `${coords.top}px`,
            left: coords.isMobileModal ? undefined : `${coords.left}px`,
            width: coords.isMobileModal ? undefined : `${coords.width}px`,
            maxHeight: `${coords.maxHeight}px`,
          }}
        >
          {/* Header with Title, Reset, and Close */}
          <div className="p-3 bg-[#F5F0E8]/90 border-b border-[#E2DDD4] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Globe className="w-4 h-4 text-[#263F50] shrink-0" />
              <span className="font-editorial text-sm font-bold text-[#263F50] truncate">
                {t('header.language')}
              </span>
              <span className="text-[10px] font-mono text-[#687078] bg-white px-1.5 py-0.5 rounded border border-[#E2DDD4] shrink-0">
                {allLanguages.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {currentLanguage.code !== 'en' && (
                <button
                  onClick={resetToEnglish}
                  className="text-[11px] font-semibold text-[#B65F48] hover:underline flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-[#E2DDD4] transition cursor-pointer"
                  title={t('header.returnToEnglish')}
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>EN</span>
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-[#E2DDD4]/50 text-[#687078] hover:text-[#263F50] transition cursor-pointer"
                aria-label="Close language selector"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick-switch Pills Row */}
          <div className="px-3 py-2 bg-[#F5F0E8]/40 border-b border-[#E2DDD4] shrink-0">
            <div className="text-[10px] uppercase font-bold text-[#687078] tracking-wider mb-1.5">
              Quick Switch:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickLanguages.map((code) => {
                const lang = allLanguages.find((l) => l.code === code);
                if (!lang) return null;
                const isSelected = currentLanguage.code === lang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleSelect(lang)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#263F50] text-white font-bold shadow-2xs'
                        : 'bg-white hover:bg-[#E2DDD4]/60 text-[#30363B] border border-[#E2DDD4]'
                    }`}
                  >
                    <span>{lang.nativeName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Box */}
          <div className="p-2.5 border-b border-[#E2DDD4] bg-white shrink-0">
            <div className="relative">
              <label htmlFor="language-search-input" className="sr-only">
                Search language
              </label>
              <Search className="w-3.5 h-3.5 text-[#687078] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="language-search-input"
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search language or script..."
                className="w-full pl-8 pr-3 py-1.5 bg-[#F5F0E8]/60 border border-[#E2DDD4] rounded-xl text-xs text-[#30363B] placeholder-[#687078] focus:outline-none focus:border-[#263F50] focus:bg-white"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#687078] hover:text-[#30363B] cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Full List of Supported Languages */}
          <div className="overflow-y-auto divide-y divide-[#E2DDD4]/40 p-1 flex-1">
            {filteredLanguages.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#687078]">
                No matching languages found.
              </div>
            ) : (
              filteredLanguages.map((lang) => {
                const isSelected = currentLanguage.code === lang.code;
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleSelect(lang)}
                    className={`w-full p-2.5 rounded-xl text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#263F50] text-white shadow-2xs'
                        : 'hover:bg-[#F5F0E8] text-[#30363B]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs">{lang.nativeName}</span>
                        <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-[#E2DDD4]/60 text-[#687078]'
                        }`}>
                          {lang.code}
                        </span>
                        {lang.direction === 'rtl' && (
                          <span className={`text-[9px] px-1 py-0.2 rounded font-bold uppercase ${
                            isSelected ? 'bg-[#B65F48] text-white' : 'bg-[#DCE5DE] text-[#263F50]'
                          }`}>
                            RTL
                          </span>
                        )}
                      </div>
                      <p className={`text-[11px] truncate mt-0.5 ${isSelected ? 'text-[#DCE5DE]' : 'text-[#687078]'}`}>
                        {lang.name} • {lang.region}
                      </p>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-[#DCE5DE] shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer note */}
          <div className="p-2.5 bg-[#F5F0E8]/80 border-t border-[#E2DDD4] text-[10px] text-[#687078] flex items-center gap-1.5 leading-tight shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#B65F48] shrink-0" />
            <span>Biomedical symbols & numbers strictly preserved.</span>
          </div>
        </div>
      </>
    );
  };

  // =========================================================================
  // Sidebar Variant (Full Width button in sidebar)
  // =========================================================================
  if (variant === 'sidebar') {
    return (
      <div className="relative w-full" ref={containerRef}>
        <button
          ref={triggerButtonRef}
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-[#263F50] bg-[#FFFFFF] hover:bg-[#F5F0E8] border border-[#E2DDD4] hover:border-[#263F50]/40 rounded-xl transition shadow-2xs active:scale-[0.98] cursor-pointer"
          title="Select Interface Language"
          aria-label="Select Interface Language"
          aria-expanded={isOpen}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-3.5 h-3.5 text-[#B65F48] shrink-0" />
            <span className="font-bold text-[#263F50] truncate">
              {currentLanguage.nativeName}
            </span>
            <span className="text-[11px] text-[#687078] font-normal truncate">
              ({currentLanguage.name})
            </span>
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#687078] transition-transform duration-150 shrink-0 ml-1.5 ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {renderFloatingMenu()}
      </div>
    );
  }

  // =========================================================================
  // Header Variant (Responsive button: never overflows, shows full name on laptop/desktop)
  // =========================================================================
  return (
    <div className="relative inline-block text-left shrink-0" ref={containerRef}>
      <button
        ref={triggerButtonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 text-xs font-semibold text-[#263F50] bg-[#FFFFFF] hover:bg-[#F5F0E8] border border-[#E2DDD4] hover:border-[#263F50]/40 rounded-xl transition shadow-2xs whitespace-nowrap active:scale-[0.98] cursor-pointer"
        title="Select Interface Language"
        aria-label="Select Interface Language"
        aria-expanded={isOpen}
      >
        <Globe className="w-3.5 h-3.5 text-[#B65F48] shrink-0" />
        
        {/* Compact native name on mobile, full native name on tablet/laptop */}
        <span className="font-bold text-[#263F50] tracking-tight">
          {currentLanguage.nativeName}
        </span>
        
        {/* Full English language name shown on laptop and desktop screens */}
        <span className="hidden lg:inline text-[11px] text-[#687078] font-normal">
          ({currentLanguage.name})
        </span>

        <ChevronDown
          className={`w-3.5 h-3.5 text-[#687078] transition-transform duration-150 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {renderFloatingMenu()}
    </div>
  );
};
