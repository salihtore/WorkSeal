"use client";

import { useState, useEffect, useCallback } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ChevronLeft, Send, FileText, AlertTriangle, User,
  Paperclip, Brain, Loader2, CheckCircle2, XCircle,
  RefreshCw, ExternalLink, RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useContractDetails } from "@/hooks/useContractDetails";
import { useCurrentAccount, useSuiClient } from "@mysten/dapp-kit";
import { useWorkSealTransactions } from "@/hooks/useWorkSealTransactions";
import { formatTimestamp, mistToSui } from "@/types";
import { useTranslation } from "@/hooks/useTranslation";

const AI_BACKEND_URL = process.env.NEXT_PUBLIC_AI_BACKEND_URL || "http://localhost:3001";

type AiStatus = "not_started" | "analyzing" | "completed" | "error";

interface AiAnalysis {
  status: AiStatus;
  decision: "RESUME" | "FREELANCER_WINS" | "CLIENT_WINS" | null;
  reasoning: string | null;
  txDigest: string | null;
  analyzedAt: string | null;
  error: string | null;
}

const DECISION_META = {
  RESUME: {
    label: "Contract Resumed",
    labelTr: "Sözleşme Devam Ediyor",
    color: "text-blue-400",
    bg: "bg-blue-400/10 border-blue-400/20",
    icon: RotateCcw,
  },
  FREELANCER_WINS: {
    label: "Freelancer Won",
    labelTr: "Freelancer Haklı",
    color: "text-emerald-400",
    bg: "bg-emerald-400/10 border-emerald-400/20",
    icon: CheckCircle2,
  },
  CLIENT_WINS: {
    label: "Client Won",
    labelTr: "Müşteri Haklı",
    color: "text-amber-400",
    bg: "bg-amber-400/10 border-amber-400/20",
    icon: XCircle,
  },
};

export default function DisputeDetailPage({ params }: { params: { id: string } }) {
  const contractId = params.id;
  const account = useCurrentAccount();
  const { contract, loading: contractLoading } = useContractDetails(contractId);
  const { sendMessage } = useWorkSealTransactions();
  const { t, language } = useTranslation();

  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);

  // AI analysis state
  const [aiAnalysis, setAiAnalysis] = useState<AiAnalysis>({
    status: "not_started",
    decision: null,
    reasoning: null,
    txDigest: null,
    analyzedAt: null,
    error: null,
  });
  const [polling, setPolling] = useState(false);

  // ── Fetch AI analysis from backend ──
  const fetchAiAnalysis = useCallback(async () => {
    try {
      const res = await fetch(`${AI_BACKEND_URL}/api/dispute-analysis?contractId=${contractId}`);
      if (!res.ok) return;
      const data: AiAnalysis = await res.json();
      setAiAnalysis(data);
      return data;
    } catch {
      // Backend might not be running locally — silently ignore
    }
  }, [contractId]);

  // ── Auto-poll while analyzing ──
  useEffect(() => {
    fetchAiAnalysis();
  }, [fetchAiAnalysis]);

  useEffect(() => {
    if (aiAnalysis.status !== "analyzing") return;

    setPolling(true);
    const interval = setInterval(async () => {
      const data = await fetchAiAnalysis();
      if (data && data.status !== "analyzing") {
        clearInterval(interval);
        setPolling(false);
      }
    }, 4000);

    return () => {
      clearInterval(interval);
      setPolling(false);
    };
  }, [aiAnalysis.status, fetchAiAnalysis]);

  // ── Send on-chain message ──
  const handleSend = async () => {
    if (!newMessage.trim() || !contract || !account) return;
    setSending(true);
    try {
      await sendMessage({ contract_id: contractId, content: newMessage });
      setNewMessage("");
    } catch (err) {
      console.error("Message send failed:", err);
    } finally {
      setSending(false);
    }
  };

  // ── Helpers ──
  const userRole = (() => {
    if (!account || !contract) return null;
    if (account.address === contract.client) return t("db_role_client");
    if (account.address === contract.freelancer) return t("db_role_freelancer");
    if (account.address === contract.arbitrator) return t("room_party_arb");
    return null;
  })();

  const allMessages = [...(contract?.messages ?? [])].sort((a, b) => a.timestamp - b.timestamp);

  if (contractLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-[#4FC3F7]" size={32} />
      </div>
    );
  }

  if (!contract) {
    return (
      <div className="text-center py-20 text-muted-foreground font-mono">
        {language === "tr" ? "Sözleşme bulunamadı." : "Contract not found."}
      </div>
    );
  }

  const latestDispute = contract.dispute_history?.[contract.dispute_history.length - 1];
  const decisionMeta = aiAnalysis.decision ? DECISION_META[aiAnalysis.decision] : null;
  const DecisionIcon = decisionMeta?.icon ?? Brain;

  return (
    <div className="max-w-5xl mx-auto space-y-6 px-2 py-8">

      {/* ── Header ── */}
      <div className="flex items-center gap-4">
        <Link href="/disputes">
          <Button variant="ghost" size="icon" className="group">
            <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
          </Button>
        </Link>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-black tracking-tight text-foreground">{contract.title}</h1>
            <span className="font-mono text-[10px] px-2 py-1 bg-destructive/10 text-destructive border border-destructive/20 uppercase tracking-wider">
              {t("db_status_disputed")}
            </span>
          </div>
          <p className="font-mono text-xs text-muted-foreground">
            {contractId.slice(0, 20)}...
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left Panel ── */}
        <div className="lg:col-span-1 space-y-4">

          {/* Contract info */}
          <Card className="p-5 bg-card border-border/50">
            <div className="flex items-center gap-2 mb-4 pb-4 border-b border-border/50 text-destructive">
              <AlertTriangle size={16} />
              <h3 className="font-bold text-sm uppercase tracking-wider">
                {language === "tr" ? "Uyuşmazlık Bilgisi" : "Dispute Info"}
              </h3>
            </div>
            <div className="space-y-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs mb-1 uppercase tracking-wider font-mono">
                  {t("room_summary_escrow")}
                </p>
                <p className="font-mono font-black text-[#4FC3F7] text-lg">{mistToSui(contract.total_budget)} SUI</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs mb-1 uppercase tracking-wider font-mono">
                  {t("det_label_client")}
                </p>
                <p className="font-mono text-xs text-foreground">{contract.client.slice(0, 18)}...</p>
              </div>
              {contract.freelancer && (
                <div>
                  <p className="text-muted-foreground text-xs mb-1 uppercase tracking-wider font-mono">
                    {t("det_label_freelancer")}
                  </p>
                  <p className="font-mono text-xs text-foreground">{contract.freelancer.slice(0, 18)}...</p>
                </div>
              )}
              {latestDispute && (
                <div>
                  <p className="text-muted-foreground text-xs mb-2 uppercase tracking-wider font-mono">
                    {t("det_dispute_title")}
                  </p>
                  <div className="p-3 border border-destructive/20 bg-destructive/5 border-l-2 border-l-destructive text-xs text-foreground/80 font-mono leading-relaxed">
                    {latestDispute.reason}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Milestones */}
          <Card className="p-5 bg-card border-border/50">
            <h3 className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-3">
              {t("det_sec_milestones")}
            </h3>
            <div className="space-y-2">
              {contract.milestones.map((m, i) => (
                <div key={i} className="flex items-center justify-between text-xs border border-border/40 p-2">
                  <span className="text-foreground font-medium truncate max-w-[120px]">{m.title}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[#4FC3F7]">{mistToSui(m.amount)} SUI</span>
                    <span className={`font-mono text-[9px] px-1.5 py-0.5 rounded ${m.is_paid ? "bg-emerald-400/10 text-emerald-400" : m.is_completed ? "bg-blue-400/10 text-blue-400" : "bg-border/40 text-muted-foreground"}`}>
                      {m.is_paid ? t("det_ms_paid") : m.is_completed ? t("det_ms_delivered") : t("det_ms_pending")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* ── AI Arbitrator Panel ── */}
          <Card className={`p-5 border ${aiAnalysis.status === "completed" && decisionMeta ? decisionMeta.bg : "bg-card border-border/50"}`}>
            <div className="flex items-center gap-2 mb-4 pb-4 border-b border-border/30">
              <Brain size={16} className="text-[#4FC3F7]" />
              <h3 className="font-bold text-sm uppercase tracking-wider text-[#4FC3F7]">
                {language === "tr" ? "AI Hakem Raporu" : "AI Arbitrator Report"}
              </h3>
              {polling && <Loader2 size={12} className="animate-spin text-muted-foreground ml-auto" />}
            </div>

            {aiAnalysis.status === "not_started" && (
              <div className="text-center py-4">
                <p className="text-xs text-muted-foreground font-mono leading-relaxed">
                  {t("ai_waiting")}
                </p>
              </div>
            )}

            {aiAnalysis.status === "analyzing" && (
              <div className="flex flex-col items-center gap-3 py-4">
                <div className="relative">
                  <div className="w-10 h-10 rounded-full border border-[#4FC3F7]/30 flex items-center justify-center">
                    <Brain size={20} className="text-[#4FC3F7]" />
                  </div>
                  <div className="absolute inset-0 rounded-full border border-[#4FC3F7]/20 animate-ping" />
                </div>
                <p className="font-mono text-xs text-[#4FC3F7] tracking-widest">{t("ai_analyzing")}</p>
                <p className="text-[10px] text-muted-foreground text-center">
                  {t("ai_analyzing_desc")}
                </p>
              </div>
            )}

            {aiAnalysis.status === "completed" && decisionMeta && (
              <div className="space-y-3">
                <div className={`flex items-center gap-2 px-3 py-2 border rounded ${decisionMeta.bg}`}>
                  <DecisionIcon size={14} className={decisionMeta.color} />
                  <span className={`font-mono text-xs font-black tracking-wider ${decisionMeta.color}`}>
                    {language === "tr" ? decisionMeta.labelTr : decisionMeta.label}
                  </span>
                </div>
                <p className="text-xs text-foreground/80 leading-relaxed font-mono border border-border/30 p-3 bg-black/20">
                  {aiAnalysis.reasoning}
                </p>
                {aiAnalysis.txDigest && (
                  <a
                    href={`https://suiexplorer.com/txblock/${aiAnalysis.txDigest}?network=testnet`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 text-[10px] font-mono text-[#4FC3F7] hover:underline"
                  >
                    <ExternalLink size={10} /> {t("view_explorer")}
                  </a>
                )}
                <p className="text-[10px] text-muted-foreground font-mono">
                  {aiAnalysis.analyzedAt ? new Date(aiAnalysis.analyzedAt).toLocaleString() : ""}
                </p>
              </div>
            )}

            {aiAnalysis.status === "error" && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-destructive">
                  <XCircle size={14} />
                  <span className="font-mono text-xs font-bold">{t("ai_failed")}</span>
                </div>
                <p className="text-[10px] text-muted-foreground font-mono">{aiAnalysis.error}</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full text-xs gap-1.5 border-destructive/30"
                  onClick={fetchAiAnalysis}
                >
                  <RefreshCw size={12} /> {t("ai_refresh")}
                </Button>
              </div>
            )}
          </Card>
        </div>

        {/* ── Chat Panel ── */}
        <Card className="lg:col-span-2 flex flex-col h-[680px] bg-card border-border/50 overflow-hidden">
          <div className="p-4 bg-secondary/20 border-b border-border/50 flex items-center justify-between shrink-0">
            <div>
              <h2 className="text-sm font-bold">
                {language === "tr" ? "Grup Sohbeti" : "Group Chat"}
              </h2>
              <p className="text-[10px] text-muted-foreground font-mono mt-0.5">
                {language === "tr" ? "Tüm mesajlar zincir üzerinde saklanır" : "All messages stored on-chain"}
              </p>
            </div>
            {userRole && (
              <span className="font-mono text-[10px] px-2 py-1 bg-[#4FC3F7]/10 text-[#4FC3F7] border border-[#4FC3F7]/20 uppercase tracking-wider">
                {userRole}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {allMessages.length === 0 ? (
              <div className="flex items-center justify-center h-full text-muted-foreground font-mono text-xs">
                {language === "tr" ? "Henüz mesaj bulunmuyor." : "No messages yet."}
              </div>
            ) : (
              allMessages.map((msg, i) => {
                const isMe = msg.sender === account?.address;
                return (
                  <div key={i} className={`flex flex-col max-w-[85%] ${isMe ? "ml-auto" : "mr-auto"}`}>
                    <div className="flex items-center gap-2 mb-1 px-1">
                      <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">
                        {isMe ? t("det_chat_sender_me") : msg.sender.slice(0, 10) + "..."}
                      </span>
                      <span className="text-[10px] text-muted-foreground/60">{formatTimestamp(msg.timestamp)}</span>
                    </div>
                    <div className={`p-3.5 text-sm leading-relaxed rounded-2xl ${
                      isMe
                        ? "bg-[#4FC3F7] text-[#050810] rounded-tr-sm"
                        : "bg-secondary text-foreground rounded-tl-sm border border-border/50"
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="p-4 bg-background border-t border-border/50 shrink-0">
            <div className="relative flex items-center">
              <Button size="icon" variant="ghost" className="absolute left-2 text-muted-foreground h-8 w-8 rounded-full">
                <Paperclip size={16} />
              </Button>
              <Textarea
                placeholder={language === "tr" ? "Bir mesaj yazın..." : "Write a message..."}
                className="min-h-[50px] resize-none pl-12 pr-12 bg-secondary/20 border-border/50 rounded-2xl py-3 text-sm"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!newMessage.trim() || sending}
                className="absolute right-2 bg-[#4FC3F7] hover:bg-[#4FC3F7]/90 text-[#050810] h-8 w-8 rounded-full"
              >
                {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 text-center">
              {language === "tr" ? "Mesajlar kalıcı olarak zincir üzerinde saklanır." : "Messages are stored permanently on-chain."}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
