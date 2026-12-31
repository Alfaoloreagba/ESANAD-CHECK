import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  HelpCircle,
  Link2,
  Search,
  Unlink,
} from "lucide-react";
import type { IsnadLink } from "../types/esanad";
import { isSafeHttpUrl, LINK_STATUS_META, URL_STATUS_META } from "../utils/verdictMeta";

interface IsnadChainGraphProps {
  chain: IsnadLink[];
  onInvestigateLink?: (link: IsnadLink) => void;
  investigatingLinkId?: string | null;
}

export const IsnadChainGraph: React.FC<IsnadChainGraphProps> = ({
  chain,
  onInvestigateLink,
  investigatingLinkId,
}) => {
  const sortedChain = [...chain].sort((a, b) => a.order - b.order);
  const [selectedId, setSelectedId] = useState<string>(sortedChain[0]?.id ?? "");

  if (sortedChain.length === 0) {
    return (
      <div className="border border-dashed border-[#BCC7DC] bg-white p-6 text-sm text-[#4C5B73] space-y-1">
        <p className="font-medium text-[#0F172A]">Incomplete / Undocumented Lineage</p>
        <p>
          No evidence-supported transmission links were retrieved for this submission. ESANAD
          Check does not invent or assume intermediary sources when records are unavailable.
        </p>
      </div>
    );
  }

  const connectedCount = sortedChain.filter((l) => l.linkStatus === "muttasil").length;
  const unknownCount = sortedChain.filter(
    (l) => l.linkStatus === "unknown" || l.linkStatus === "unverified"
  ).length;
  const brokenCount = sortedChain.filter(
    (l) => l.linkStatus === "munqati" || l.linkStatus === "mudallas"
  ).length;

  const renderStatusIcon = (status: IsnadLink["linkStatus"]) => {
    switch (status) {
      case "muttasil":
        return <CheckCircle2 className="w-4 h-4 text-[#0F6A3C] shrink-0" aria-hidden="true" />;
      case "munqati":
        return <Unlink className="w-4 h-4 text-[#B91C1C] shrink-0" aria-hidden="true" />;
      case "mudallas":
        return <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />;
      case "unknown":
      default:
        return <HelpCircle className="w-4 h-4 text-[#4C5B73] shrink-0" aria-hidden="true" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#DCE3EF]">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#4C5B73] font-mono tabular-nums">
          <span>{sortedChain.length} documented nodes</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#0F6A3C]">{connectedCount} evidence-linked</span>
          {unknownCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#334155]">{unknownCount} unknown / unverified</span>
            </>
          )}
          {brokenCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#B91C1C]">{brokenCount} broken / distorted</span>
            </>
          )}
        </div>
        <span className="text-xs text-[#4C5B73]">
          Incomplete chains are preserved explicitly; undocumented links are never inferred
        </span>
      </div>

      <ol className="relative space-y-0">
        {sortedChain.map((link, idx) => {
          const statusMeta = LINK_STATUS_META[link.linkStatus] ?? LINK_STATUS_META.unknown;
          const isExpanded = selectedId === link.id;
          const isLast = idx === sortedChain.length - 1;
          const nextLink = sortedChain[idx + 1];
          const nextIsBroken = nextLink && nextLink.linkStatus !== "muttasil";
          const currentIsBroken = link.linkStatus !== "muttasil";
          const connectorBroken = currentIsBroken || Boolean(nextIsBroken);
          const hasSafeUrl = isSafeHttpUrl(link.citationUrl);
          const urlMeta = URL_STATUS_META[link.urlStatus ?? (hasSafeUrl ? "verified_citation" : "none")];

          return (
            <li key={link.id} className="relative">
              <div className="flex gap-5">
                {/* Architectural Lineage Rail */}
                <div className="flex flex-col items-center shrink-0 w-9 pt-1">
                  <div
                    className={`w-8 h-8 rounded-full border flex items-center justify-center font-mono text-xs tabular-nums transition-colors ${
                      link.linkStatus === "muttasil"
                        ? "border-[#0F6A3C]/40 bg-white text-[#0F6A3C]"
                        : link.linkStatus === "munqati"
                        ? "border-[#B91C1C]/50 bg-[#B91C1C]/[0.04] text-[#B91C1C]"
                        : link.linkStatus === "unknown"
                        ? "border-dashed border-[#4C5B73] bg-[#EDF1F8] text-[#334155]"
                        : "border-[#B45309]/40 bg-[#B45309]/[0.04] text-[#B45309]"
                    }`}
                  >
                    {link.linkStatus === "unknown" ? "?" : String(link.order).padStart(2, "0")}
                  </div>

                  {!isLast && (
                    <div className="flex-1 flex flex-col items-center py-1 min-h-[2.75rem]">
                      <div
                        className={`w-px flex-1 ${
                          connectorBroken
                            ? "border-s border-dashed border-[#B91C1C]/55"
                            : "bg-[#1436A0]/35"
                        }`}
                      />
                    </div>
                  )}
                </div>

                {/* Transmitter Node Card */}
                <div className={`flex-1 ${isLast ? "pb-0" : "pb-5"}`}>
                  <div
                    className={`rounded-lg border transition-all ${
                      link.linkStatus === "unknown"
                        ? "border-dashed border-[#BCC7DC] bg-[#F6F8FC]"
                        : isExpanded
                        ? "border-[#1436A0]/55 bg-white shadow-[0_8px_24px_-16px_rgba(20,54,160,0.28)]"
                        : "border-[#DCE3EF] hover:border-[#1436A0]/35 bg-white"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(isExpanded ? "" : link.id)}
                      aria-expanded={isExpanded}
                      className="w-full text-start px-5 py-4 flex items-start justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#4C5B73]">
                          <span className="font-semibold text-[#EA580C]">{link.stage}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{link.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{link.locationOrMedium}</span>
                        </div>

                        <h4 className="font-serif text-xl font-semibold text-[#0F172A] leading-snug">
                          {link.transmitter}
                        </h4>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className={`inline-flex items-center gap-1.5 font-medium ${statusMeta.inkClass}`}>
                            {renderStatusIcon(link.linkStatus)}
                            <span>
                              {statusMeta.arabicTerm
                                ? `${statusMeta.label} (${statusMeta.arabicTerm})`
                                : statusMeta.label}
                            </span>
                          </span>
                          <span className="text-[#BCC7DC]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#4C5B73]">
                            Integrity (&apos;Adalah):{" "}
                            <strong className="font-medium text-[#0F172A]">
                              {link.adalahRating}
                            </strong>
                          </span>
                          <span className="text-[#BCC7DC]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#4C5B73]">
                            Accuracy (Dabt):{" "}
                            <strong className="font-medium text-[#0F172A]">
                              {link.dabtRating}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <span className="text-[#4C5B73] pt-1 shrink-0" aria-hidden="true">
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-3 border-t border-[#DCE3EF] bg-[#F6F8FC]/60 space-y-4">
                        <p className="text-sm text-[#0F172A] leading-relaxed max-w-prose">
                          {link.summary}
                        </p>

                        {link.evidenceBasis && (
                          <div className="text-xs text-[#4C5B73] bg-white border border-[#DCE3EF] px-3.5 py-2.5 leading-relaxed">
                            <span className="font-mono text-[11px] text-[#0F172A] me-1.5">
                              Evidence basis:
                            </span>
                            {link.evidenceBasis}
                          </div>
                        )}

                        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#DCE3EF]/80 text-xs">
                          <div>
                            <dt className="text-[#4C5B73]">Transmitter Role</dt>
                            <dd className="mt-0.5 font-medium text-[#0F172A]">{link.role}</dd>
                          </div>
                          <div>
                            <dt className="text-[#4C5B73]">Transmission Integrity (&apos;Adalah)</dt>
                            <dd className="mt-0.5 font-medium text-[#0F172A]">
                              {link.adalahRating}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-[#4C5B73]">Archival Precision (Dabt)</dt>
                            <dd className="mt-0.5 font-medium text-[#0F172A]">
                              {link.dabtRating}
                            </dd>
                          </div>
                        </dl>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DCE3EF]/80">
                          {hasSafeUrl && link.citationUrl ? (
                            <div className="flex flex-col gap-0.5 min-w-0 max-w-md">
                              <a
                                href={link.citationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1436A0] hover:underline truncate"
                              >
                                <Link2 className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{link.citationUrl}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                              <span className={`text-[11px] ${urlMeta.inkClass}`}>
                                {urlMeta.label}
                              </span>
                            </div>
                          ) : link.urlStatus === "unverified_removed" ? (
                            <span className="text-xs text-[#B45309] italic">
                              Unverified link omitted — did not match retrieved search citations or submitted reference.
                            </span>
                          ) : (
                            <span className="text-xs text-[#4C5B73] italic">
                              No direct verified URL retrieved for this transmission node.
                            </span>
                          )}

                          {onInvestigateLink && (
                            <button
                              type="button"
                              disabled={investigatingLinkId === link.id}
                              onClick={() => onInvestigateLink(link)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1436A0] rounded-md hover:bg-[#EA580C] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 no-print"
                            >
                              <Search className="w-3.5 h-3.5" />
                              {investigatingLinkId === link.id
                                ? "Cross-checking..."
                                : "Cross-Check Link"}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Explicit continuity transition note between broken/unknown links */}
                  {!isLast && connectorBroken && (
                    <div className="mt-2 ms-1 text-xs text-[#B91C1C] font-mono">
                      Unverified or broken link between Node {String(link.order).padStart(2, "0")} and Node{" "}
                      {String(nextLink.order).padStart(2, "0")} — not assumed connected
                    </div>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
