"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Check, Copy, ExternalLink, X, Zap } from "lucide-react";
import { NewsImage } from "@/components/NewsImage";
import { NewsArticle } from "@/types/news";

interface ArticleModalProps {
  article: NewsArticle | null;
  onClose: () => void;
  isSaved: boolean;
  onToggleSave: (article: NewsArticle) => void;
  fullColorPhotos: boolean;
  largeText: boolean;
}

export function ArticleModal({
  article,
  onClose,
  isSaved,
  onToggleSave,
  fullColorPhotos,
  largeText,
}: ArticleModalProps) {
  const [extraParagraphs, setExtraParagraphs] = useState<string[]>([]);
  const [loadingMore, setLoadingMore] = useState(Boolean(article));
  const [copied, setCopied] = useState(false);
  const [resolvedImage, setResolvedImage] = useState<string | null>(article?.image ?? null);

  useEffect(() => {
    if (!article) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [article, onClose]);

  useEffect(() => {
    if (!article) return;
    let active = true;

    fetch(`/api/article?url=${encodeURIComponent(article.url)}`)
      .then((r) => (r.ok ? r.json() : { paragraphs: [], image: null }))
      .then((data: { paragraphs?: string[]; image?: string | null }) => {
        if (!active) return;
        const incoming = (data.paragraphs ?? []).filter(
          (p) => !article.summary.includes(p.slice(0, 40))
        );
        setExtraParagraphs(incoming);
        if (!article.image && data.image) {
          setResolvedImage(data.image);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingMore(false);
      });

    return () => {
      active = false;
    };
  }, [article]);

  if (!article) return null;

  const formattedDate = new Date(article.publishedAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(article.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
    >
      <article
        className="broadsheet-paper w-full max-w-[800px] max-h-[94vh] sm:max-h-[92vh] overflow-y-auto p-4 sm:p-9 animate-sheet-drop relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Clipping Bar */}
        <div className="sticky top-0 z-10 bg-[#efe7d6]/95 backdrop-blur-sm -mx-4 px-4 sm:mx-0 sm:px-0 py-2 sm:py-0 sm:static flex items-center justify-between gap-3 border-b-2 border-[#2b231a] pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-[#1e1812] text-[#e6c278] px-2.5 py-0.5 font-condensed text-xs uppercase tracking-[0.16em]">
              {article.signal}
            </span>
            <span className="bg-[#efe7d6] border border-[#2b231a]/40 text-[#1b1611] px-2.5 py-0.5 font-condensed text-xs uppercase tracking-[0.14em]">
              {article.topicLabel} · {article.deskName}
            </span>
            <span className="font-stamp text-xs text-[#8f2d1f] uppercase">
              {article.source}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 border border-[#2b231a] bg-[#f7f1e3] hover:bg-[#1e1812] hover:text-[#f2ead9] transition-colors cursor-pointer"
            aria-label="Close clipping"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Headline */}
        <h2 className="font-masthead text-2xl sm:text-4xl font-black text-[#1b1611] leading-tight mt-4">
          {article.title}
        </h2>

        {/* Byline & Timestamp */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-ticker text-[#5c4d3b] mt-2.5 pb-3 border-b border-[#2b231a]/30">
          <span>
            {article.author ? `By ${article.author} · ` : ""}
            Published {formattedDate}
          </span>
          <span>EST. {article.readTimeMin} MIN FULL READ</span>
        </div>

        {/* 15-Second Instant Executive Summary Box */}
        <div className="mt-4 border-2 border-[#1b1611] bg-[#f8f3e7] p-4 shadow-[3px_3px_0_#1b1611]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2b231a]/25 pb-2 mb-2.5">
            <span className="font-condensed text-xs uppercase tracking-[0.18em] font-bold text-[#8f2d1f] flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 fill-current" /> 15-Second Key Takeaways
            </span>
            {(article.metrics.length > 0 || article.entities.length > 0) && (
              <div className="flex flex-wrap gap-1">
                {article.metrics.map((m) => (
                  <span
                    key={m}
                    className="font-ticker text-[10px] font-bold px-1.5 py-0.5 bg-[#1e1812] text-[#e6c278]"
                  >
                    {m}
                  </span>
                ))}
                {article.entities.slice(0, 3).map((e) => (
                  <span
                    key={e}
                    className="font-ticker text-[10px] px-1.5 py-0.5 bg-[#e6dac0] border border-[#2b231a]/30 text-[#1b1611]"
                  >
                    {e}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mb-2.5 pb-2 border-b border-[#2b231a]/20 font-body text-sm text-[#3d3326]">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-[#1b1611] mr-1.5">
              WHY IT MATTERS:
            </span>
            <span>{article.whyItMatters}</span>
          </div>

          <ul className="space-y-1.5 font-body text-sm sm:text-[15px] text-[#1b1611]">
            {(article.bullets.length > 0 ? article.bullets : [article.tldr]).map((b, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#8f2d1f] font-bold mt-0.5">▪</span>
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Featured Photo */}
        <div className="mt-4">
          <NewsImage
            src={resolvedImage}
            alt={article.title}
            topic={article.topic}
            fullColor={fullColorPhotos}
            className="w-full h-56 sm:h-80"
          />
          <p className="font-stamp text-[11px] text-[#5c4d3b] mt-1.5">
            WIRE PHOTO · {article.source.toUpperCase()} ARCHIVE
          </p>
        </div>

        {/* Full Story Body */}
        <div
          className={`mt-5 font-body text-[#1b1611] space-y-4 leading-relaxed ${
            largeText ? "text-lg sm:text-[19px]" : "text-base sm:text-[17px]"
          }`}
        >
          <p className="drop-cap">{article.summary}</p>

          {loadingMore && (
            <p className="font-stamp text-xs text-[#6a5a47] animate-pulse">
              Pulling extended dispatch from {article.source}...
            </p>
          )}

          {extraParagraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {/* Actions Footer */}
        <div className="mt-7 pt-4 border-t-2 border-[#2b231a] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleSave(article)}
              className={`px-3.5 py-2 border border-[#1b1611] font-condensed text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                isSaved
                  ? "bg-[#8f2d1f] text-[#f5efe1]"
                  : "bg-[#f6f0e3] text-[#1b1611] hover:bg-[#e4d7bd]"
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" fill={isSaved ? "currentColor" : "none"} />
              {isSaved ? "Saved in Clippings" : "Save Clipping"}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 border border-[#1b1611] bg-[#f6f0e3] hover:bg-[#e4d7bd] text-[#1b1611] font-condensed text-xs uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#2f6f3e]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Link Copied" : "Copy Link"}
            </button>
          </div>

          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 bg-[#1e1812] hover:bg-[#8f2d1f] text-[#f5efe1] font-condensed text-sm uppercase tracking-[0.14em] flex items-center gap-2 transition-colors"
          >
            Read Full Story on {article.source}
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </article>
    </div>
  );
}
