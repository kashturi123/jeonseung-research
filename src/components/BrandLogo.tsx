import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';

export type LogoVariant = 'primary' | 'compact' | 'icon' | 'monochrome';

interface BrandLogoProps {
  variant?: LogoVariant;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showReplay?: boolean;
  className?: string;
  onAnimationComplete?: () => void;
}

const SESSION_ANIMATED_KEY = 'jeonseung_logo_animated_v1';

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'primary',
  size = 'md',
  showReplay = false,
  className = '',
  onAnimationComplete,
}) => {
  const { t } = useI18n();
  const [isAnimating, setIsAnimating] = useState(false);
  const [hasPlayedIntro, setHasPlayedIntro] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const animationTimerRef = useRef<number | null>(null);

  // Check if reduced motion is requested
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    // Only run intro animation on first app load in session, if not reduced motion
    if (typeof window !== 'undefined' && !prefersReducedMotion) {
      const alreadyPlayed = sessionStorage.getItem(SESSION_ANIMATED_KEY);
      if (!alreadyPlayed) {
        setIsAnimating(true);
        setHasPlayedIntro(false);
        sessionStorage.setItem(SESSION_ANIMATED_KEY, 'true');

        animationTimerRef.current = window.setTimeout(() => {
          setIsAnimating(false);
          setHasPlayedIntro(true);
          onAnimationComplete?.();
        }, 2200);
      } else {
        setHasPlayedIntro(true);
      }
    } else {
      setHasPlayedIntro(true);
    }

    return () => {
      if (animationTimerRef.current) {
        window.clearTimeout(animationTimerRef.current);
      }
    };
  }, [prefersReducedMotion, onAnimationComplete]);

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (prefersReducedMotion) return;

    setIsAnimating(false);
    setTimeout(() => {
      setIsAnimating(true);
      animationTimerRef.current = window.setTimeout(() => {
        setIsAnimating(false);
        onAnimationComplete?.();
      }, 2200);
    }, 30);
  };

  // Dimensions based on size prop
  const iconDimensions = {
    sm: { width: 28, height: 28 },
    md: { width: 38, height: 38 },
    lg: { width: 50, height: 50 },
    xl: { width: 68, height: 68 },
  }[size];

  const isMono = variant === 'monochrome';
  const slateColor = isMono ? 'currentColor' : '#263F50';
  const terracottaColor = isMono ? 'currentColor' : '#B65F48';
  const sageColor = isMono ? 'currentColor' : '#DCE5DE';
  const ivoryColor = isMono ? 'transparent' : '#F5F0E8';

  const shouldAnimate = isAnimating && !prefersReducedMotion;

  // The Original Jeonseung Research Brand Symbol (Open Book + Ascending DNA Helix + Discovery Apex)
  const renderSymbol = () => (
    <svg
      width={iconDimensions.width}
      height={iconDimensions.height}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 transition-transform duration-300 ${
        isHovered && !shouldAnimate ? 'scale-105' : ''
      }`}
      role="img"
      aria-label="Jeonseung Research Brand Symbol"
    >
      <defs>
        {/* Gradients */}
        <linearGradient id="bookLeftGrad" x1="15" y1="35" x2="50" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={sageColor} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="bookRightGrad" x1="85" y1="35" x2="50" y2="70" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={sageColor} stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="dnaStrandGrad" x1="50" y1="75" x2="50" y2="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={slateColor} />
          <stop offset="65%" stopColor={slateColor} />
          <stop offset="100%" stopColor={terracottaColor} />
        </linearGradient>
        <radialGradient id="discoveryGlow" cx="50" cy="12" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={terracottaColor} stopOpacity="0.8" />
          <stop offset="100%" stopColor={terracottaColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. Open Book Foundation (Knowledge Base) */}
      <g
        className={shouldAnimate ? 'animate-book-unfold' : ''}
        style={{
          transformOrigin: '50px 65px',
          transition: prefersReducedMotion ? 'none' : 'opacity 0.6s ease',
        }}
      >
        {/* Left Page Body */}
        <path
          d="M 50 67 C 36 67, 18 61, 12 51 C 12 41, 20 38, 36 41 C 43 42, 48 47, 50 53 Z"
          fill="url(#bookLeftGrad)"
          stroke={slateColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Right Page Body */}
        <path
          d="M 50 67 C 64 67, 82 61, 88 51 C 88 41, 80 38, 64 41 C 57 42, 52 47, 50 53 Z"
          fill="url(#bookRightGrad)"
          stroke={slateColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Internal Subtle Page Ribs */}
        <path
          d="M 22 47 C 32 46, 42 50, 48 56"
          stroke={sageColor}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <path
          d="M 78 47 C 68 46, 58 50, 52 56"
          stroke={sageColor}
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Book Spine Base */}
        <path
          d="M 44 71 C 48 73, 52 73, 56 71 L 50 64 Z"
          fill={slateColor}
          stroke={slateColor}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </g>

      {/* 2. Base-Pair Rungs (Connecting Molecular Strands) */}
      <g
        className={shouldAnimate ? 'animate-rungs-appear' : ''}
        style={{
          opacity: shouldAnimate ? 0 : 1,
          animation: shouldAnimate ? 'fadeInRungs 0.8s ease 0.6s forwards' : 'none',
        }}
      >
        <line x1="43" y1="62" x2="57" y2="62" stroke={terracottaColor} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1.5 2" />
        <line x1="39" y1="49" x2="61" y2="49" stroke={slateColor} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="44" y1="36" x2="56" y2="36" stroke={terracottaColor} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1.5 2" />
        <line x1="47" y1="24" x2="53" y2="24" stroke={slateColor} strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* 3. Ascending DNA Double Helix (Biotechnology & Intellectual Growth) */}
      <g>
        {/* Left Sinusoidal Strand */}
        <path
          d="M 50 72 C 38 60, 62 48, 40 36 C 60 25, 42 16, 50 12"
          fill="none"
          stroke="url(#dnaStrandGrad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={shouldAnimate ? 'animate-draw-strand-left' : ''}
          style={{
            strokeDasharray: 95,
            strokeDashoffset: shouldAnimate ? 95 : 0,
            animation: shouldAnimate ? 'drawStrand 1.2s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards' : 'none',
          }}
        />

        {/* Right Sinusoidal Strand */}
        <path
          d="M 50 72 C 62 60, 38 48, 60 36 C 40 25, 58 16, 50 12"
          fill="none"
          stroke={slateColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={shouldAnimate ? 'animate-draw-strand-right' : ''}
          style={{
            strokeDasharray: 95,
            strokeDashoffset: shouldAnimate ? 95 : 0,
            animation: shouldAnimate ? 'drawStrand 1.2s cubic-bezier(0.4, 0, 0.2, 1) 0.4s forwards' : 'none',
          }}
        />
      </g>

      {/* 4. Traveling Terracotta Pulse Highlight */}
      {shouldAnimate && (
        <circle
          r="2.5"
          fill={terracottaColor}
          style={{
            animation: 'travelPulse 1.1s ease-in-out 0.8s forwards',
            opacity: 0,
          }}
        >
          <animateMotion
            path="M 50 72 C 38 60, 62 48, 40 36 C 60 25, 42 16, 50 12"
            begin="0.8s"
            dur="1.0s"
            fill="freeze"
          />
        </circle>
      )}

      {/* 5. Discovery Apex & Intellectual Bloom (Top Apex Node) */}
      <g
        style={{
          transformOrigin: '50px 12px',
          animation: shouldAnimate ? 'bloomApex 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) 1.4s forwards' : 'none',
          opacity: shouldAnimate ? 0 : 1,
        }}
      >
        {/* Subtle Radiant Aura */}
        <circle cx="50" cy="12" r="8" fill="url(#discoveryGlow)" />
        {/* Central Core Node */}
        <circle cx="50" cy="12" r="3.2" fill={terracottaColor} stroke="#FFFFFF" strokeWidth="1" />
        {/* Intellectual Apex Rays */}
        <line x1="50" y1="4.5" x2="50" y2="7.5" stroke={terracottaColor} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="43.5" y1="9" x2="46" y2="10.5" stroke={terracottaColor} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="56.5" y1="9" x2="54" y2="10.5" stroke={terracottaColor} strokeWidth="1.2" strokeLinecap="round" />
      </g>
    </svg>
  );

  // Keyframe animations via inline styles tag
  const animationStyles = (
    <style>{`
      @keyframes drawStrand {
        0% { stroke-dashoffset: 95; }
        100% { stroke-dashoffset: 0; }
      }
      @keyframes fadeInRungs {
        0% { opacity: 0; transform: scaleY(0.7); }
        100% { opacity: 1; transform: scaleY(1); }
      }
      @keyframes bloomApex {
        0% { opacity: 0; transform: scale(0.3); }
        60% { transform: scale(1.3); }
        100% { opacity: 1; transform: scale(1); }
      }
      @keyframes travelPulse {
        0% { opacity: 0; }
        20% { opacity: 1; }
        80% { opacity: 1; }
        100% { opacity: 0; }
      }
      @keyframes wordmarkFadeIn {
        0% { opacity: 0; transform: translateX(-6px); }
        100% { opacity: 1; transform: translateX(0); }
      }
    `}</style>
  );

  // Icon only variant
  if (variant === 'icon') {
    return (
      <div
        className={`inline-flex items-center justify-center ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {animationStyles}
        {renderSymbol()}
      </div>
    );
  }

  // Compact sidebar variant
  if (variant === 'compact') {
    return (
      <div
        className={`group inline-flex items-center gap-2.5 cursor-pointer ${className}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        title="Jeonseung Research"
      >
        {animationStyles}
        <div className="w-9 h-9 rounded-xl bg-white border border-[#E2DDD4] flex items-center justify-center shadow-xs transition group-hover:border-[#B65F48]/40 group-hover:shadow-sm">
          {renderSymbol()}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-editorial text-base font-bold text-[#263F50] tracking-tight leading-none">
              Jeonseung
            </span>
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#DCE5DE] text-[#263F50] uppercase tracking-wider leading-none">
              RESEARCH
            </span>
          </div>
          <p className="text-[10px] text-[#687078] font-medium leading-tight mt-0.5 truncate">
            Biotech Intelligence
          </p>
        </div>
      </div>
    );
  }

  // Primary variant (Full Wordmark + Tagline + Replay Option)
  return (
    <div
      className={`inline-flex items-center gap-3 ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {animationStyles}

      {/* Logo Symbol Container */}
      <div className="relative p-1 rounded-2xl bg-white border border-[#E2DDD4] shadow-xs transition hover:border-[#B65F48]/40">
        {renderSymbol()}
      </div>

      {/* Wordmark typography */}
      <div
        className="min-w-0"
        style={{
          animation: shouldAnimate ? 'wordmarkFadeIn 0.8s ease 1.1s forwards' : 'none',
          opacity: shouldAnimate ? 0 : 1,
        }}
      >
        <div className="flex items-center gap-2">
          <span className="font-editorial text-lg sm:text-xl font-bold text-[#263F50] tracking-tight leading-none">
            Jeonseung
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#DCE5DE] text-[#263F50] uppercase tracking-widest leading-none">
            RESEARCH
          </span>
        </div>
        <p className="text-[11px] text-[#687078] font-medium leading-tight mt-1 truncate">
          {t('brand.tagline')}
        </p>
      </div>

      {/* Manual replay trigger */}
      {showReplay && (
        <button
          onClick={handleReplay}
          disabled={isAnimating}
          className="p-1 text-[#687078] hover:text-[#B65F48] transition rounded-lg hover:bg-[#F5F0E8] ml-1 shrink-0"
          title={t('brand.replayAnimation')}
          aria-label={t('brand.replayAnimation')}
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isAnimating ? 'animate-spin' : ''}`} />
        </button>
      )}
    </div>
  );
};
