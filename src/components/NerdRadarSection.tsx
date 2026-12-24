"use client";

import React, { useState } from "react";
import { Code2, ExternalLink, GitFork, Rocket, Star } from "lucide-react";
import { GitHubRepo, NewAppLaunch } from "@/types/news";

interface NerdRadarSectionProps {
  repos: GitHubRepo[];
  apps: NewAppLaunch[];
  expanded?: boolean;
}

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function NerdRadarSection({ repos, apps, expanded = false }: NerdRadarSectionProps) {
  const [filter, setFilter] = useState<"all" | "famous" | "rising">("all");

  if ((!repos || repos.length === 0) && (!apps || apps.length === 0)) return null;

  const visibleRepos = repos.filter((r) => filter === "all" || r.category === filter);
  const cappedRepos = expanded ? visibleRepos : visibleRepos.slice(0, 6);

  return (
    <section
      className="ink-box mt-5 p-4 sm:p-5 bg-[#f6efe0]/95"
      aria-label="GitHub Repositories and New Apps"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#2b231a] pb-2.5 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="bg-[#1e1812] text-[#e6c278] p-1.5">
            <Code2 className="w-4 h-4" />
          </span>
          <div>
            <h2 className="font-condensed text-xl sm:text-2xl uppercase tracking-[0.12em] font-bold text-[#1b1611] leading-none">
              GitHub Radar &amp; New App Launches
            </h2>
            <p className="font-ticker text-[10px] text-[#5c4d3b] mt-0.5">
              FAMOUS AI FLAGSHIPS, 7-DAY BREAKOUT REPOS, PRODUCT HUNT &amp; SHOW HN
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              ["all", "All Repos"],
              ["famous", "Famous (15k+ ★)"],
              ["rising", "Rising This Week"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-2.5 py-1 font-condensed text-[11px] uppercase tracking-wider border cursor-pointer ${
                filter === id
                  ? "bg-[#1e1812] text-[#e6c278] border-[#1e1812] font-bold"
                  : "bg-[#efe7d6] text-[#1b1611] border-[#2b231a]/45 hover:bg-[#e5d8bd]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Famous & Rising GitHub Repos */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {cappedRepos.map((repo) => (
            <a
              key={repo.id}
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group border-2 border-[#2b231a]/70 hover:border-[#1b1611] bg-[#efe7d6] p-3.5 flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-[3px_3px_0_#1b1611]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`px-1.5 py-0.5 font-condensed text-[10px] uppercase tracking-wider font-bold ${
                      repo.category === "famous"
                        ? "bg-[#1e1812] text-[#e6c278]"
                        : "bg-[#8f2d1f] text-[#f7f1e3]"
                    }`}
                  >
                    {repo.category === "famous" ? "FAMOUS REPO" : "RISING 7D"}
                  </span>

                  <div className="flex items-center gap-2 font-ticker text-[11px] font-bold text-[#1b1611]">
                    <span className="inline-flex items-center gap-0.5 text-[#8f2d1f]">
                      <Star className="w-3 h-3 fill-current" /> {formatStars(repo.stars)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[#5c4d3b]">
                      <GitFork className="w-3 h-3" /> {formatStars(repo.forks)}
                    </span>
                  </div>
                </div>

                <h3 className="font-ticker font-bold text-sm text-[#1b1611] group-hover:text-[#8f2d1f] break-all">
                  {repo.fullName}
                </h3>

                <p className="font-body text-xs sm:text-sm text-[#3b3126] mt-1 line-clamp-2">
                  {repo.description}
                </p>

                <div className="mt-2 bg-[#f7f1e3] border-l-2 border-[#8f2d1f] px-2 py-1 font-ticker text-[10px] text-[#2b231a]">
                  {repo.nerdTake}
                </div>
              </div>

              <div className="mt-2.5 pt-1.5 border-t border-[#2b231a]/20 flex items-center justify-between text-[10px] font-ticker text-[#5c4d3b]">
                <span className="px-1.5 py-0.5 bg-[#e2d4b7] text-[#1b1611] font-semibold">
                  {repo.language}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-[#1b1611] group-hover:text-[#8f2d1f]">
                  VIEW REPO <ExternalLink className="w-2.5 h-2.5" />
                </span>
              </div>
            </a>
          ))}
        </div>

        {/* Right 4 cols: New Apps & Tools Launched Today */}
        <div className="lg:col-span-4 lg:border-l lg:border-[#2b231a]/30 lg:pl-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1.5 border-b border-[#2b231a] pb-1.5 mb-2.5">
              <Rocket className="w-4 h-4 text-[#8f2d1f]" />
              <h3 className="font-condensed text-sm uppercase tracking-[0.16em] font-bold text-[#1b1611]">
                NEW APPS &amp; TOOLS TODAY
              </h3>
            </div>

            <div className="divide-y divide-[#2b231a]/20">
              {apps.map((app) => (
                <a
                  key={app.id}
                  href={app.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block py-2.5 first:pt-0.5 last:pb-0.5 hover:bg-[#e8dec6]/60 px-1.5 -mx-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] font-ticker uppercase">
                    <span className="font-bold text-[#8f2d1f]">{app.source}</span>
                    <span className="bg-[#1e1812] text-[#e6c278] px-1.5 py-0.5 font-condensed tracking-wider">
                      {app.badge}
                    </span>
                  </div>
                  <div className="font-masthead font-bold text-sm text-[#1b1611] group-hover:text-[#8f2d1f] mt-0.5 leading-snug">
                    {app.name}
                  </div>
                  <p className="font-body text-xs text-[#4b4033] line-clamp-2 mt-0.5">
                    {app.tagline}
                  </p>
                </a>
              ))}
            </div>
          </div>

          <div className="mt-3 pt-2 border-t border-[#2b231a]/25 font-stamp text-[10px] text-[#5c4d3b]">
            SYNCED DAILY FROM GITHUB API, PRODUCT HUNT &amp; SHOW HN
          </div>
        </div>
      </div>
    </section>
  );
}
