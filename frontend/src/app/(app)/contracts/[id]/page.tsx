"use client";

import { useState, use, useEffect, useCallback } from "react";
import { useContractDetails } from "@/hooks/useContractDetails";

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Shield, 
  Clock, 
  CheckCircle2, 
  UploadCloud, 
  MessageSquare, 
  FileText, 
  ExternalLink,
  History,
  Link as LinkIcon,
  ChevronDown,
  ChevronUp,
  Loader2,
  XCircle,
  ShieldAlert,
  AlertTriangle,
  Info,
  Scale,
  Gavel,
  UserCheck,
  RotateCcw,
  ShieldCheck,
  User,
  Brain,
  RefreshCw
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { mistToSui } from "@/types";
import { useCurrentAccount } from "@mysten/dapp-kit";
import { useWorkSealTransactions } from "@/hooks/useWorkSealTransactions";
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
    key: "ai_dec_resume" as const,
    color: "text-blue-400",
    bg: "bg-blue-400/10 border-blue-400/20",
    icon: RotateCcw,
  },
  FREELANCER_WINS: {
    key: "ai_dec_freelancer" as const,
    color: "text-emerald-400",
    bg: "bg-emerald-400/10 border-emerald-400/20",
    icon: CheckCircle2,
  },
  CLIENT_WINS: {
    key: "ai_dec_client" as const,
    color: "text-amber-400",
    bg: "bg-amber-400/10 border-amber-400/20",
    icon: XCircle,
  },
};

const formatTimestamp = (ts: number | string, language: string) => {
  const date = new Date(Number(ts));
  const locale = language === "en" ? "en-US" : "tr-TR";
  return date.toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export default function ContractDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { t, language } = useTranslation();
  const resolvedParams = use(params);
  const contractId = resolvedParams.id;

  const { contract, loading, error } = useContractDetails(contractId);

  const account = useCurrentAccount();
  const { submitMilestone, approveAndReleaseFunds, rejectMilestone, takeJob, sendMessage, fundContract, raiseDispute, resolveDispute, sendPrivateMessage, resumeContractArbitrator } = useWorkSealTransactions();

  const [activeTab, setActiveTab] = useState<"details" | "chat">("details");
  const [chatChannel, setChatChannel] = useState<"group" | "client_arb" | "freelancer_arb">("group");
  const [chatInput, setChatInput] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [isProofOpen, setIsProofOpen] = useState(false);
  const [proofForm, setProofForm] = useState({ link: "", notes: "" });
  const [isSubmittingProof, setIsSubmittingProof] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState<number | null>(null);
  const [isDisputeOpen, setIsDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");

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
    if (contract?.status === 3) {
      fetchAiAnalysis();
    }
  }, [contract?.status, fetchAiAnalysis]);

  useEffect(() => {
    if (contract?.status !== 3 || aiAnalysis.status !== "analyzing") return;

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
  }, [contract?.status, aiAnalysis.status, fetchAiAnalysis]);

  const handleResolveDispute = async (winner: "client" | "freelancer") => {
    if (!contract) return;
    const winnerAddr = winner === "client" ? contract.client : contract.freelancer;
    if (!winnerAddr) return;

    try {
      setIsActionLoading(999);
      await resolveDispute({ 
        contract_id: contractId, 
        winner: winnerAddr
      });
      alert(t("room_alert_success"));
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata: " : "Error: ") + e.message);
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleResumeContract = async () => {
    if (!contract) return;
    try {
      setIsActionLoading(888);
      await resumeContractArbitrator({ contract_id: contractId });
      alert(language === "tr" ? "Süreç devam ettiriliyor. Sözleşme tekrar aktif duruma getirildi." : "Process resumed. Contract has been reactivated.");
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata: " : "Error: ") + e.message);
    } finally {
      setIsActionLoading(null);
    }
  };

  const isClient = account?.address && contract?.client && account.address.toLowerCase() === contract.client.toLowerCase();
  const isFreelancer = account?.address && contract?.freelancer && account.address.toLowerCase() === contract.freelancer.toLowerCase();
  const isArbitrator = account?.address && contract?.arbitrator && account.address.toLowerCase() === contract.arbitrator.toLowerCase();

  const handleSubmitProof = async (milestoneIndex: number) => {
    if (!proofForm.link) {
      alert(language === "tr" ? "Lütfen bir çalışma linki ekleyin." : "Please provide a work link.");
      return;
    }

    try {
      setIsSubmittingProof(true);
      await submitMilestone({
        contract_id: contractId,
        milestone_index: milestoneIndex,
        proof_link: proofForm.link,
        proof_notes: proofForm.notes,
      });
      
      setIsProofOpen(false);
      setProofForm({ link: "", notes: "" });
      alert(t("det_alert_deliver_success"));
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata oluştu: " : "An error occurred: ") + e.message);
    } finally {
      setIsSubmittingProof(false);
    }
  };

  const handleApprove = async (index: number) => {
    try {
      setIsActionLoading(index);
      await approveAndReleaseFunds({ contract_id: contractId, milestone_index: index });
      alert(t("det_alert_approve_success"));
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata: " : "Error: ") + e.message);
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleReject = async (index: number) => {
    const reason = prompt(language === "tr" ? "Revize isteme nedeninizi kısaca yazın:" : "Briefly state your reason for requesting revision:");
    if (!reason) return;
    
    try {
      setIsActionLoading(index);
      await rejectMilestone({ contract_id: contractId, milestone_index: index, reason });
      alert(t("det_alert_reject_success"));
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata: " : "Error: ") + e.message);
    } finally {
      setIsActionLoading(null);
    }
  };

  const handleTakeJob = async () => {
    try {
      setIsSubmittingProof(true);
      await takeJob(contractId);
      alert(t("det_alert_take_job_success"));
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata: " : "Error: ") + e.message);
    } finally {
      setIsSubmittingProof(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim()) return;
    
    try {
      setIsSendingMessage(true);
      if (chatChannel === "group") {
        await sendMessage({ contract_id: contractId, content: chatInput });
      } else {
        const target_role = chatChannel === "client_arb" ? 0 : 1;
        await sendPrivateMessage({ contract_id: contractId, content: chatInput, target_role });
      }
      setChatInput("");
      alert(language === "tr" ? "Mesaj gönderildi!" : "Message sent!");
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Mesaj gönderilemedi: " : "Message could not be sent: ") + e.message);
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleFund = async () => {
    if (!contract) return;
    try {
      setIsSubmittingProof(true); 
      await fundContract({ contract_id: contractId, amount: contract.total_budget });
      alert(t("det_alert_fund_success"));
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata: " : "Error: ") + e.message);
    } finally {
      setIsSubmittingProof(false);
    }
  };

  const handleDispute = async () => {
    if (!disputeReason.trim()) return;
    
    try {
      setIsSubmittingProof(true);
      await raiseDispute({ contract_id: contractId, reason: disputeReason });
      alert(t("det_alert_dispute_success"));
      setIsDisputeOpen(false);
      window.location.reload();
    } catch (e: any) {
      alert((language === "tr" ? "Hata: " : "Error: ") + e.message);
    } finally {
      setIsSubmittingProof(false);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4">
      <Loader2 className="animate-spin text-primary" size={32} />
      <span className="font-mono text-xs text-muted-foreground">{t("det_loading")}</span>
    </div>
  );

  if (error || !contract) return (
    <div className="min-h-screen flex flex-col items-center justify-center text-destructive gap-4">
      <p className="font-bold text-xl">{t("det_not_found")}</p>
      <p className="text-sm text-muted-foreground">{t("det_not_found_desc")}</p>
    </div>
  );

  const mappedMilestones = contract.milestones?.map((m: any, i: number, arr: any[]) => {
    let status = 'pending';
    if (m.is_paid) {
      status = 'completed';
    } else if (m.is_completed) {
      status = 'awaiting_approval';
    } else if (i === 0 || arr[i - 1].is_paid) {
      status = 'in_progress';
    }
    return { ...m, status, originalIndex: i };
  });

  const activeMilestone = mappedMilestones?.find((m: any) => m.status === 'in_progress');

  const totalBudget = Number(contract.total_budget) || 0;
  const isCompleted = contract.status === 2;
  const isCancelled = contract.status === 4;

  const releasedAmount = isCompleted
    ? totalBudget
    : (contract.milestones
        ?.filter((m: any) => m.is_paid)
        .reduce((acc: number, m: any) => acc + Number(m.amount), 0) || 0);

  const lockedAmount = (isCompleted || isCancelled) ? 0 : (totalBudget - releasedAmount);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-2 py-10 space-y-0">
      
      {/* ── Page Header ── */}
      <div className="pb-10 border-b border-border flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <p className="font-mono text-[10px] text-muted-foreground tracking-widest uppercase">
              {language === "tr" ? "SÖZLEŞME" : "CONTRACT"}: <span className="text-[#4FC3F7]/60">{contractId.slice(0,14)}...</span>
            </p>
            <Badge className={`font-mono text-[10px] px-2 py-0.5 rounded-sm ${
              contract.status === 0 ? "bg-yellow-500/10 text-yellow-500 border-none" :
              contract.status === 1 ? "bg-[#4FC3F7]/10 text-[#4FC3F7] border-none" :
              contract.status === 2 ? "bg-emerald-400/10 text-emerald-400 border-none" :
              contract.status === 3 ? "bg-destructive/10 text-destructive border-none" :
              "bg-muted text-muted-foreground border-none"
            }`}>
              {contract.status === 0 ? (language === "tr" ? "ÖDEME BEKLİYOR" : "AWAITING FUNDING") : 
               contract.status === 1 ? (language === "tr" ? "ESCROW AKTİF" : "ESCROW ACTIVE") : 
               contract.status === 2 ? (language === "tr" ? "TAMAMLANDI" : "COMPLETED") : 
               contract.status === 3 ? (language === "tr" ? "ANLAŞMAZLIK" : "UNDER DISPUTE") : (language === "tr" ? "İPTAL EDİLDİ" : "CANCELLED")}
            </Badge>
          </div>
          <h1 className="text-5xl font-black tracking-tight leading-none">
            {contract.title}
          </h1>
        </div>
          
          <div className="flex flex-wrap gap-3">
            {isClient && contract.status === 0 && (
              <Button 
                onClick={handleFund}
                disabled={isSubmittingProof}
                className="h-10 px-6 bg-yellow-600 text-[#050810] font-bold text-sm hover:bg-yellow-700 gap-2 rounded-none"
              >
                {isSubmittingProof ? <Loader2 size={16} className="animate-spin" /> : <Shield size={16} />} 
                {language === "tr" ? "Sözleşmeyi Fonla" : "Fund Contract"} ({mistToSui(contract.total_budget.toString())} SUI)
              </Button>
            )}

            <Button 
              className={`h-10 px-6 font-bold text-sm gap-2 rounded-none transition-colors ${activeTab === "chat" ? "bg-[#4FC3F7] text-[#050810] hover:bg-[#4FC3F7]/90" : "bg-card border border-border text-foreground hover:bg-white/5"}`}
              onClick={() => setActiveTab(activeTab === "chat" ? "details" : "chat")}
            >
              <MessageSquare size={16} /> 
              {activeTab === "chat" ? (language === "tr" ? "Sözleşme Detayları" : "Contract Details") : (language === "tr" ? "Mesaj Gönder" : "Send Message")}
              {(contract.messages?.length || 0) > 0 && activeTab !== "chat" && (
                <Badge className="ml-2 bg-[#4FC3F7] text-[#050810] px-1.5 py-0.5 h-auto text-[10px] rounded-sm font-mono border-none">
                  {contract.messages.length}
                </Badge>
              )}
            </Button>

            {!contract.freelancer && !isClient && (
              <Button 
                onClick={handleTakeJob}
                className="h-10 px-6 bg-emerald-400 text-[#050810] font-bold text-sm hover:bg-emerald-500 gap-2 rounded-none"
              >
                <CheckCircle2 size={16} /> {t("det_btn_take_job")}
              </Button>
            )}

            {isFreelancer && contract.status === 1 && activeMilestone && (
              <Button 
                onClick={() => setIsProofOpen(!isProofOpen)}
                className={`h-10 px-6 font-bold text-sm gap-2 rounded-none transition-colors ${!isProofOpen ? "bg-[#4FC3F7] text-[#050810] hover:bg-[#4FC3F7]/90" : "bg-card border border-border text-foreground hover:bg-white/5"}`}
              >
                <UploadCloud size={16} /> 
                {isProofOpen ? (language === "tr" ? "Kanıt Panelini Kapat" : "Close Proof Panel") : (language === "tr" ? "İş Kanıtı Yükle" : "Upload Proof of Work")}
              </Button>
            )}

            {isFreelancer && contract.status === 0 && (
              <div className="flex items-center gap-2 px-4 h-10 bg-yellow-500/10 border border-yellow-500/20 text-yellow-600 text-xs font-mono font-bold animate-pulse">
                <Clock size={14} /> {language === "tr" ? "MÜŞTERİNİN ÖDEME YAPMASI BEKLENİYOR" : "WAITING FOR CLIENT PAYMENT"}
              </div>
            )}

            {isFreelancer && contract.status === 1 && !activeMilestone && (
              <div className="flex items-center gap-2 px-4 h-10 bg-[#4FC3F7]/10 border border-[#4FC3F7]/20 text-[#4FC3F7] text-xs font-mono font-bold">
                <CheckCircle2 size={14} /> {language === "tr" ? "TÜM AŞAMALAR TAMAMLANDI" : "ALL MILESTONES COMPLETED"}
              </div>
            )}

            {(isClient || isFreelancer) && contract.status === 1 && (
              <Button 
                onClick={() => setIsDisputeOpen(true)}
                className="h-10 px-6 bg-transparent border border-destructive/50 text-destructive font-bold text-sm hover:bg-destructive/10 gap-2 rounded-none"
              >
                <ShieldAlert size={16} /> {language === "tr" ? "Sorun Bildir" : "Report Issue"}
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          <div className="lg:col-span-2 space-y-6">
            {activeTab === "chat" ? (
              <div className="flex flex-col h-[600px] border border-border bg-card shadow-2xl">
                <div className="p-4 border-b border-border bg-secondary/5">
                  <div className="flex items-center justify-between mb-4">
                    <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                      <MessageSquare size={14} className="text-[#4FC3F7]" /> {t("det_chat_title").toUpperCase()}
                    </p>
                    {contract.arbitrator && (
                      <Badge className="font-mono text-[10px] bg-[#4FC3F7]/5 text-[#4FC3F7] border border-[#4FC3F7]/20 rounded-sm">
                        {language === "tr" ? "HAKEM MÜDAHALE EDİYOR" : "ARBITER INTERVENING"}
                      </Badge>
                    )}
                  </div>

                  {/* Kanal Seçici (Sadece Hakem Atandığında Aktif) */}
                  {contract.arbitrator && (
                    <div className="flex gap-px bg-border">
                      <button 
                        onClick={() => setChatChannel("group")}
                        className={`flex-1 font-mono text-[10px] py-3 tracking-widest uppercase transition-all ${chatChannel === "group" ? "bg-[#4FC3F7] text-[#050810] font-bold" : "bg-card text-muted-foreground hover:bg-white/5"}`}
                      >
                        {t("det_chat_tab_general")}
                      </button>
                      
                      {(isClient || isArbitrator) && (
                        <button 
                          onClick={() => setChatChannel("client_arb")}
                          className={`flex-1 font-mono text-[10px] py-3 tracking-widest uppercase transition-all ${chatChannel === "client_arb" ? "bg-[#4FC3F7] text-[#050810] font-bold" : "bg-card text-muted-foreground hover:bg-white/5"}`}
                        >
                          {t("det_chat_tab_client_arb")}
                        </button>
                      )}

                      {(isFreelancer || isArbitrator) && (
                        <button 
                          onClick={() => setChatChannel("freelancer_arb")}
                          className={`flex-1 font-mono text-[10px] py-3 tracking-widest uppercase transition-all ${chatChannel === "freelancer_arb" ? "bg-[#4FC3F7] text-[#050810] font-bold" : "bg-card text-muted-foreground hover:bg-white/5"}`}
                        >
                          {t("det_chat_tab_freelancer_arb")}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* Bilgilendirme Bannerı */}
                  {chatChannel !== "group" && (
                    <div className="bg-[#4FC3F7]/5 border border-[#4FC3F7]/20 p-3 text-center mb-4">
                      <p className="font-mono text-[10px] text-[#4FC3F7] uppercase tracking-widest flex items-center justify-center gap-1.5">
                        <ShieldCheck size={12} /> {language === "tr" ? `BU KANAL SADECE HAKEM VE ${chatChannel === "client_arb" ? "MÜŞTERİ" : "FREELANCER"} ARASINDA ÖZELDİR.` : `THIS CHANNEL IS PRIVATE BETWEEN THE ARBITER AND ${chatChannel === "client_arb" ? "CLIENT" : "FREELANCER"}.`}
                      </p>
                    </div>
                  )}

                  {(() => {
                    const currentMessages = chatChannel === "group" 
                      ? contract.messages 
                      : (chatChannel === "client_arb" ? contract.client_arbitrator_messages : contract.freelancer_arbitrator_messages);

                    if (!currentMessages || currentMessages.length === 0) {
                      return (
                        <div className="h-full flex flex-col items-center justify-center text-center opacity-50 space-y-3">
                          <span className="text-8xl font-black text-border mb-2 block">·</span>
                          <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest">{language === "tr" ? "Henüz mesaj yok." : "No messages yet."}</p>
                        </div>
                      );
                    }

                    return currentMessages.map((msg: any, i: number) => {
                      const isMe = account?.address?.toLowerCase() === msg.sender.toLowerCase();
                      const isArb = contract.arbitrator && msg.sender.toLowerCase() === contract.arbitrator.toLowerCase();
                      return (
                        <div key={i} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                          <div className={`max-w-[80%] p-4 text-sm ${
                            isMe ? "bg-[#4FC3F7] text-[#050810] font-medium" : 
                            (isArb ? "bg-destructive/10 border border-destructive/20 text-foreground" : "bg-secondary/50 border border-border text-foreground")
                          }`}>
                            {msg.content}
                          </div>
                          <div className="flex items-center gap-2 mt-1 px-1">
                            {!isMe && <span className="text-[10px] font-mono text-muted-foreground">{isArb ? (language === "tr" ? "HAKEM" : "ARBITER") : msg.sender.slice(0, 6)}...</span>}
                            <span className="text-[10px] text-muted-foreground">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>

                <div className="p-4 border-t border-border bg-card">
                  {isClient || isFreelancer || isArbitrator ? (
                    <>
                      <div className="flex gap-2">
                        <Input 
                          placeholder={chatChannel === "group" ? t("det_chat_placeholder_general") : t("det_chat_placeholder_private")}
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                          disabled={isSendingMessage}
                          className="bg-background border-border h-10 text-sm rounded-none focus-visible:ring-[#4FC3F7]"
                        />
                        <Button 
                          onClick={handleSendMessage}
                          disabled={isSendingMessage || !chatInput.trim()}
                          className="bg-[#4FC3F7] text-[#050810] h-10 px-6 font-bold rounded-none hover:bg-[#4FC3F7]/90 uppercase tracking-wider"
                        >
                          {isSendingMessage ? <Loader2 size={16} className="animate-spin" /> : (language === "tr" ? "Gönder" : "Send")}
                        </Button>
                      </div>
                      <p className="text-[10px] text-muted-foreground mt-3 text-center font-mono uppercase tracking-widest">
                        {chatChannel === "group" 
                          ? (language === "tr" ? "* Bu mesaj tüm taraflar tarafından görülebilir." : "* This message is visible to all parties.")
                          : (language === "tr" ? "* Bu mesaj sadece yetkili taraflara gösterilir." : "* This message is only shown to authorized parties.")}
                      </p>
                    </>
                  ) : (
                    <div className="p-3 bg-destructive/10 border border-destructive/20 text-center">
                      <p className="text-xs text-destructive font-bold font-mono tracking-widest flex items-center justify-center gap-2 uppercase">
                        <XCircle size={14} /> {language === "tr" ? "Mesaj göndermek için yetkiniz yok." : "You do not have permission to send messages."}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* İş Kanıtı Yükleme Paneli */}
                {isProofOpen && (
                  <div className="border border-[#4FC3F7]/50 bg-[#4FC3F7]/5 shadow-[0_0_20px_rgba(79,195,247,0.1)] animate-in slide-in-from-top-4 fade-in duration-300">
                    <div className="px-8 py-5 border-b border-[#4FC3F7]/20 flex items-center gap-3">
                      <UploadCloud size={16} className="text-[#4FC3F7]" />
                      <p className="font-mono text-xs text-[#4FC3F7] uppercase tracking-widest font-bold">
                        {language === "tr" ? "İş Kanıtı (Proof of Work) Sun" : "Submit Proof of Work"}
                      </p>
                    </div>
                    
                    <div className="p-8 space-y-6">
                      <div>
                        <Label className="text-xs font-mono uppercase tracking-widest mb-3 block text-muted-foreground">{t("det_ms_proof")}</Label>
                        <div className="relative">
                          <LinkIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                          <Input 
                            placeholder={t("det_placeholder_proof_url")} 
                            value={proofForm.link}
                            onChange={(e) => setProofForm({...proofForm, link: e.target.value})}
                            className="pl-10 bg-background border-border focus-visible:ring-[#4FC3F7] h-12 rounded-none font-mono text-sm" 
                          />
                        </div>
                        <p className="text-[10px] font-mono text-muted-foreground mt-2 uppercase tracking-wider">
                          {language === "tr" ? "* Müşterinin işi kontrol edebileceği bir URL adresi girin." : "* Enter a URL where the client can verify the work."}
                        </p>
                      </div>
                      <div>
                        <Label className="text-xs font-mono uppercase tracking-widest mb-3 block text-muted-foreground">{language === "tr" ? "Müşteriye Notlar" : "Notes to Client"}</Label>
                        <Textarea 
                          placeholder={t("det_placeholder_proof_notes")} 
                          value={proofForm.notes}
                          onChange={(e) => setProofForm({...proofForm, notes: e.target.value})}
                          className="bg-background border-border focus-visible:ring-[#4FC3F7] min-h-32 resize-none rounded-none text-sm font-mono" 
                        />
                      </div>
                      <div className="pt-4 flex justify-end gap-3 border-t border-[#4FC3F7]/20">
                        <Button variant="ghost" onClick={() => setIsProofOpen(false)} className="hover:bg-white/5 rounded-none font-mono uppercase tracking-wider text-xs">{t("cancel")}</Button>
                        <Button 
                          onClick={() => handleSubmitProof(activeMilestone.originalIndex)}
                          disabled={isSubmittingProof}
                          className="gap-2 bg-[#4FC3F7] text-[#050810] hover:bg-[#4FC3F7]/90 px-8 h-10 font-bold rounded-none uppercase tracking-wider text-xs"
                        >
                          {isSubmittingProof ? (
                            <> <Loader2 size={16} className="animate-spin" /> {language === "tr" ? "İŞLEM YAPILIYOR..." : "PROCESSING..."}</>
                          ) : (
                            <> <CheckCircle2 size={16} /> {language === "tr" ? "KANITI ZİNCİRE İŞLE" : "SUBMIT PROOF ON-CHAIN"}</>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Hakem Paneli (Sadece Anlaşmazlık Durumunda) */}
                {contract.status === 3 && (
                  <div className="border border-destructive/50 bg-destructive/5 relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
                      <Scale size={120} className="text-destructive" />
                    </div>
                    
                    <div className="relative z-10">
                      <div className="flex items-center justify-between px-8 py-5 border-b border-destructive/20">
                        <p className="font-mono text-xs text-destructive uppercase tracking-widest font-bold flex items-center gap-2">
                          <Gavel size={14} /> {language === "tr" ? "HAKEM VE UYUŞMAZLIK YÖNETİMİ" : "ARBITER & DISPUTE MANAGEMENT"}
                        </p>
                        {contract.arbitrator ? (
                          <Badge className="font-mono text-[10px] bg-emerald-500/10 text-emerald-500 border-none rounded-sm px-2 py-0.5">{language === "tr" ? "BAĞIMSIZ HAKEM ATANDI" : "INDEPENDENT ARBITER ASSIGNED"}</Badge>
                        ) : (
                          <Badge className="font-mono text-[10px] bg-destructive/10 text-destructive border-none rounded-sm px-2 py-0.5">{language === "tr" ? "HAKEM ATANIYOR..." : "ASSIGNING ARBITER..."}</Badge>
                        )}
                      </div>

                      {/* AI Arbitrator Analysis Card */}
                      <div className="mx-8 mt-6 p-6 border border-[#4FC3F7]/30 bg-[#4FC3F7]/5 rounded-none relative overflow-hidden text-left">
                        <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[#4FC3F7]/20">
                          <Brain size={16} className="text-[#4FC3F7]" />
                          <h4 className="font-black text-xs uppercase tracking-wider text-[#4FC3F7]">
                            {t("ai_report_title")}
                          </h4>
                          {polling && <Loader2 size={12} className="animate-spin text-[#4FC3F7] ml-auto" />}
                        </div>

                        {aiAnalysis.status === "not_started" && (
                          <p className="text-xs text-muted-foreground font-mono leading-relaxed">
                            {t("ai_waiting")}
                          </p>
                        )}

                        {aiAnalysis.status === "analyzing" && (
                          <div className="flex flex-col items-center gap-3 py-4 text-center">
                            <div className="relative">
                              <div className="w-10 h-10 rounded-full border border-[#4FC3F7]/30 flex items-center justify-center">
                                <Brain size={20} className="text-[#4FC3F7]" />
                              </div>
                              <div className="absolute inset-0 rounded-full border border-[#4FC3F7]/20 animate-ping" />
                            </div>
                            <p className="font-mono text-xs text-[#4FC3F7] tracking-widest font-bold">{t("ai_analyzing")}</p>
                            <p className="text-[10px] text-muted-foreground max-w-sm">
                              {t("ai_analyzing_desc")}
                            </p>
                          </div>
                        )}

                        {aiAnalysis.status === "completed" && (
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-black/40 border border-white/5">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[10px] text-muted-foreground uppercase">{t("ai_rec_label")}</span>
                                {aiAnalysis.decision && DECISION_META[aiAnalysis.decision] && (
                                  <Badge className={`font-mono text-[10px] px-2.5 py-1 rounded-none uppercase tracking-wider border-none ${DECISION_META[aiAnalysis.decision].bg} ${DECISION_META[aiAnalysis.decision].color}`}>
                                    {t(DECISION_META[aiAnalysis.decision].key)}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            
                            <div className="space-y-1.5">
                              <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest">{t("ai_reasoned_report")}</p>
                              <div className="p-4 border border-[#4FC3F7]/10 bg-[#050810]/40 text-xs text-foreground/80 leading-relaxed font-mono whitespace-pre-wrap">
                                {aiAnalysis.reasoning}
                              </div>
                            </div>

                            <div className="flex justify-between items-center text-[9px] text-muted-foreground font-mono">
                              <span>{t("ai_disclaimer")}</span>
                              <span>{aiAnalysis.analyzedAt ? new Date(aiAnalysis.analyzedAt).toLocaleString(language === "en" ? "en-US" : "tr-TR") : ""}</span>
                            </div>
                          </div>
                        )}

                        {aiAnalysis.status === "error" && (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-destructive">
                              <XCircle size={14} />
                              <span className="font-mono text-xs font-bold uppercase tracking-wider">{t("ai_failed")}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground font-mono">{aiAnalysis.error}</p>
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full text-xs gap-1.5 border-destructive/20 hover:bg-destructive/10 rounded-none bg-background font-mono uppercase tracking-wider"
                              onClick={fetchAiAnalysis}
                            >
                              <RefreshCw size={12} /> {t("ai_refresh")}
                            </Button>
                          </div>
                        )}
                      </div>

                      {!contract.arbitrator ? (
                        <div className="p-12 text-center space-y-4">
                          <Loader2 className="animate-spin text-destructive mx-auto" size={32} />
                          <div className="space-y-1">
                            <p className="font-black text-xl text-destructive tracking-tight">{language === "tr" ? "SİSTEM HAKEM ATIYOR" : "SYSTEM ASSIGNING ARBITER"}</p>
                            <p className="font-mono text-[10px] text-muted-foreground max-w-xs mx-auto uppercase tracking-widest">
                              {language === "tr" ? "Manipülasyonu önlemek için bağımsız bir hakem otomatik olarak atanmaktadır." : "An independent arbiter is assigned automatically to prevent manipulation."}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="p-8 space-y-6 text-center">
                           <div>
                             <h3 className="text-3xl font-black text-destructive tracking-tight">{language === "tr" ? "SİSTEM HAKEMİ ATANDI" : "SYSTEM ARBITER ASSIGNED"}</h3>
                             <p className="font-mono text-xs text-foreground mt-2 uppercase tracking-widest">
                               {t("det_label_arbitrator_sys")}
                             </p>
                             <p className="font-mono text-[10px] text-muted-foreground mt-4 uppercase tracking-wider">
                               {language === "tr" ? "* Hakem ücreti (%2) otomatik olarak haksız bulunan tarafın bakiyesinden düşülecektir." : "* Arbiter fee (2%) will be automatically deducted from the losing party's balance."}
                             </p>
                           </div>

                           {account?.address?.toLowerCase() === contract.arbitrator?.toLowerCase() && (
                             <div className="pt-8 border-t border-destructive/20 max-w-xl mx-auto">
                               <p className="font-mono text-xs text-destructive font-bold mb-6 flex items-center justify-center gap-2 uppercase tracking-widest">
                                 <UserCheck size={14} /> {language === "tr" ? "KARAR VERME YETKİNİZ VAR" : "YOU HAVE DECISION AUTHORITY"}
                               </p>
                               <div className="grid grid-cols-2 gap-4">
                                  <Button 
                                    onClick={() => handleResolveDispute("client")}
                                    variant="outline" 
                                    disabled={isActionLoading === 999}
                                    className="flex-col h-auto py-6 gap-2 border-destructive/30 hover:bg-destructive/10 rounded-none bg-background"
                                  >
                                    <span className="text-destructive font-black text-lg tracking-tight">{t("ai_dec_client")}</span>
                                    <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest">{language === "tr" ? "İade Et (%2 Kesintiyle)" : "Refund (with 2% Fee)"}</span>
                                  </Button>
                                  <Button 
                                    onClick={() => handleResolveDispute("freelancer")}
                                    disabled={isActionLoading === 999}
                                    className="flex-col h-auto py-6 gap-2 bg-emerald-500 hover:bg-emerald-600 rounded-none text-[#050810]"
                                  >
                                    <span className="font-black text-lg tracking-tight">{t("ai_dec_freelancer")}</span>
                                    <span className="font-mono text-[10px] uppercase tracking-widest opacity-80">{language === "tr" ? "Öde (%2 Kesintiyle)" : "Pay (with 2% Fee)"}</span>
                                  </Button>
                               </div>
                               <div className="mt-4 pt-4 border-t border-destructive/20">
                                  <Button 
                                    onClick={handleResumeContract}
                                    disabled={isActionLoading === 888}
                                    className="w-full h-12 gap-2 bg-transparent border border-destructive text-destructive hover:bg-destructive/10 rounded-none font-bold uppercase tracking-wider text-xs"
                                  >
                                    {isActionLoading === 888 ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                                    {language === "tr" ? "ANLAŞMAZLIĞI KAPAT, İŞİ DEVAM ETTİR" : "CLOSE DISPUTE, RESUME CONTRACT"}
                                  </Button>
                                  <p className="font-mono text-[10px] text-muted-foreground mt-3 text-center uppercase tracking-widest">
                                    {language === "tr" ? "* Bu seçenek iş henüz teslim edilmediyse veya revize gerekiyorsa kullanılır." : "* This option is used if the work is not yet delivered or revisions are needed."}
                                  </p>
                               </div>
                             </div>
                           )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="border border-border bg-card">
                  <div className="px-8 py-5 border-b border-border">
                    <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                      <FileText size={14} className="text-[#4FC3F7]" /> {language === "tr" ? "İŞ TANIMI" : "SCOPE OF WORK"}
                    </p>
                  </div>
                  <div className="p-8">
                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap font-medium">
                      {contract.description}
                    </p>
                  </div>
                </div>
              </>
            )}

              <div className="border border-border bg-card">
                <div className="flex items-center justify-between px-8 py-5 border-b border-border">
                   <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                     <Clock size={14} className="text-[#4FC3F7]" /> {language === "tr" ? "İŞ AŞAMALARI" : "MILESTONES"}
                   </p>
                   <Badge className="font-mono text-[10px] bg-secondary text-foreground rounded-sm px-2 py-0.5 border-none">
                     {contract.milestones?.length} {language === "tr" ? "AŞAMA" : "MILESTONES"}
                   </Badge>
                </div>
                
                <div className="divide-y divide-border">
                  {mappedMilestones?.map((m: any, i: number) => (
                    <div key={i} className={`p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all relative group ${
                      m.status === 'completed' ? 'bg-emerald-500/5 opacity-80' : 
                      m.status === 'awaiting_approval' ? 'bg-yellow-500/5' :
                      m.status === 'in_progress' ? 'bg-[#4FC3F7]/5' : 
                      'bg-transparent'
                    }`}>
                      {m.status === 'in_progress' && (
                        <>
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#4FC3F7]"></div>
                          <div className="absolute -inset-px bg-gradient-to-r from-[#4FC3F7]/10 to-transparent blur-sm" />
                        </>
                      )}
                      {m.status === 'awaiting_approval' && (
                         <div className="absolute left-0 top-0 bottom-0 w-1 bg-yellow-500"></div>
                      )}
                      
                      <div className="flex items-start gap-4 relative z-10 flex-1">
                        <div className={`w-8 h-8 rounded-none flex items-center justify-center shrink-0 mt-1 font-mono font-bold text-xs ${
                          m.status === 'completed' ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30' :
                          m.status === 'awaiting_approval' ? 'bg-yellow-500/20 text-yellow-500 border border-yellow-500/30' :
                          m.status === 'in_progress' ? 'bg-[#4FC3F7]/20 text-[#4FC3F7] animate-pulse border border-[#4FC3F7]/30' :
                          'bg-secondary text-muted-foreground border border-border'
                        }`}>
                          {m.status === 'completed' ? <CheckCircle2 size={14} /> : <span>{i+1}</span>}
                        </div>
                        <div className="flex-1">
                          <p className={`text-xl font-bold tracking-tight ${m.status === 'completed' ? 'text-emerald-500/80 line-through' : 'text-foreground'}`}>
                            {m.title}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge className="font-mono text-[10px] rounded-sm px-2 py-0.5 border-none bg-background text-muted-foreground uppercase tracking-widest">
                              {m.status === 'completed' ? t("det_ms_paid") : 
                               m.status === 'awaiting_approval' ? (language === "tr" ? "ONAY BEKLENİYOR" : "AWAITING APPROVAL") : 
                               m.status === 'in_progress' ? (language === "tr" ? "AKTİF" : "ACTIVE") : t("det_ms_pending")}
                            </Badge>
                          </div>
                          
                          {m.proof_link && (
                            <div className="mt-6 p-6 bg-background border border-border">
                               <div className="flex items-center justify-between mb-4">
                                 <p className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest flex items-center gap-2"><UploadCloud size={14} className="text-[#4FC3F7]"/> {language === "tr" ? "TESLİM EDİLEN KANIT" : "SUBMITTED PROOF"}</p>
                                 <Badge className="font-mono text-[10px] bg-[#4FC3F7]/10 text-[#4FC3F7] rounded-sm border-none uppercase">{language === "tr" ? "ZİNCİR VERİSİ" : "ON-CHAIN DATA"}</Badge>
                               </div>
                               <a 
                                 href={m.proof_link} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="text-xs text-[#4FC3F7] hover:underline flex items-center gap-2 font-mono break-all bg-[#4FC3F7]/5 p-3 border border-[#4FC3F7]/20"
                               >
                                 <ExternalLink size={14}/> {m.proof_link}
                               </a>
                               {m.proof_notes && (
                                 <div className="mt-4 pt-4 border-t border-border">
                                   <p className="text-sm text-foreground italic leading-relaxed font-medium">"{m.proof_notes}"</p>
                                 </div>
                               )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-4 relative z-10 shrink-0 min-w-fit">
                        <div className="flex flex-col items-end">
                          <span className="font-mono font-black text-3xl tracking-tighter text-foreground">{mistToSui(m.amount)} SUI</span>
                          <span className="font-mono text-[10px] text-muted-foreground uppercase tracking-widest">{language === "tr" ? "Aşama Bütçesi" : "Milestone Budget"}</span>
                        </div>
                        
                        {isClient && m.status === 'awaiting_approval' && (
                          <div className="flex items-center gap-2 mt-2">
                             <Button 
                                onClick={() => handleReject(i)}
                                disabled={isActionLoading === i}
                                className="bg-transparent border border-destructive text-destructive hover:bg-destructive/10 h-10 px-4 text-xs font-bold rounded-none uppercase tracking-wider"
                             >
                               {isActionLoading === i ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} className="mr-2" />}
                               {t("det_btn_reject")}
                             </Button>
                             <Button 
                                onClick={() => handleApprove(i)}
                                disabled={isActionLoading === i}
                                className="bg-emerald-400 text-[#050810] hover:bg-emerald-500 h-10 px-6 text-xs font-bold rounded-none uppercase tracking-wider"
                             >
                               {isActionLoading === i ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} className="mr-2" />}
                               {language === "tr" ? "Onayla" : "Approve"}
                             </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
          </div>

          <div className="space-y-6">
            <div className="border border-[#4FC3F7]/50 bg-[#4FC3F7]/5 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                <Shield size={120} className="text-[#4FC3F7]" />
              </div>
              <div className="px-8 py-5 border-b border-[#4FC3F7]/20 relative z-10">
                <p className="font-mono text-xs text-[#4FC3F7] uppercase tracking-widest flex items-center gap-2 font-bold">
                  <Shield size={14} /> {t("det_escrow")}
                </p>
              </div>
              <div className="p-8 relative z-10">
                <div className="mb-6 flex items-baseline gap-2">
                  <span className="text-6xl font-black tracking-tighter text-foreground">
                    {mistToSui(lockedAmount)}
                  </span>
                  <span className="text-xl text-[#4FC3F7] font-bold">SUI</span>
                </div>
                <div className="space-y-3 font-mono text-xs text-muted-foreground uppercase tracking-widest pt-6 border-t border-[#4FC3F7]/20">
                  <div className="flex justify-between">
                    <span>{language === "tr" ? "Toplam Bütçe:" : "Total Budget:"}</span>
                    <span className="text-foreground">{mistToSui(totalBudget)} SUI</span>
                  </div>
                  <div className="flex justify-between text-emerald-400">
                    <span>{language === "tr" ? "Serbest Bırakılan:" : "Released:"}</span>
                    <span>{mistToSui(releasedAmount)} SUI</span>
                  </div>
                  <div className="flex justify-between text-[#4FC3F7]">
                    <span>{language === "tr" ? "Kilitli Kalan:" : "Locked:"}</span>
                    <span>{mistToSui(lockedAmount)} SUI</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="border border-border bg-card flex-1">
              <div className="px-8 py-5 border-b border-border">
                <p className="font-mono text-xs text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                  <History size={14} className="text-[#4FC3F7]" /> {language === "tr" ? "ZİNCİR AKTİVİTELERİ" : "ON-CHAIN ACTIVITIES"}
                </p>
              </div>
              <div className="p-8 space-y-6 relative before:absolute before:inset-0 before:ml-[51px] before:h-full before:w-px before:bg-border">
                {(() => {
                  const events = [];
                  
                  // 1. Başlangıç
                  events.push({
                    id: 'created',
                    title: language === "tr" ? 'Sözleşme Başlatıldı' : 'Contract Started',
                    desc: language === "tr" ? 'Sözleşme şartları on-chain kaydedildi.' : 'Contract terms recorded on-chain.',
                    time: contract.created_at,
                    icon: <FileText size={14} className="text-[#4FC3F7]" />,
                    status: 'success'
                  });

                  // 2. Fonlama
                  if (contract.status >= 1) {
                    events.push({
                      id: 'funded',
                      title: language === "tr" ? 'Escrow Fonlandı' : 'Escrow Funded',
                      desc: language === "tr" ? `${mistToSui(contract.total_budget)} SUI güvenli kasaya alındı.` : `${mistToSui(contract.total_budget)} SUI secured in escrow vault.`,
                      time: contract.created_at + 1000,
                      icon: <Shield size={14} className="text-[#4FC3F7]" />,
                      status: 'success'
                    });
                  }

                  // 3. Ödemeler ve Teslimatlar
                  contract.milestones.forEach((m, idx) => {
                    if (m.is_paid) {
                      events.push({
                        id: `paid-${idx}`,
                        title: language === "tr" ? 'Ödeme Yapıldı' : 'Payment Released',
                        desc: language === "tr" ? `${m.title} aşaması için fonlar serbest bırakıldı.` : `Funds released for milestone ${m.title}.`,
                        time: contract.created_at + 2000 + idx,
                        icon: <CheckCircle2 size={14} className="text-emerald-400" />,
                        status: 'success'
                      });
                    } else if (m.is_completed) {
                      events.push({
                        id: `delivered-${idx}`,
                        title: language === "tr" ? 'İş Teslim Edildi' : 'Work Delivered',
                        desc: language === "tr" ? `${m.title} aşaması tamamlandı, onay bekleniyor.` : `Milestone ${m.title} delivered, pending approval.`,
                        time: contract.created_at + 1500 + idx,
                        icon: <UploadCloud size={14} className="text-[#4FC3F7]" />,
                        status: 'pending'
                      });
                    }
                  });

                  // 4. Hakem Atandı (Eğer varsa)
                  if (contract.arbitrator) {
                    events.push({
                      id: 'arbitrator-assigned',
                      title: language === "tr" ? 'Bağımsız Hakem Atandı' : 'Independent Arbiter Assigned',
                      desc: language === "tr" ? 'Uyuşmazlık çözümü için sistem tarafından tarafsız bir hakem görevlendirildi.' : 'Neutral arbiter assigned to resolve the dispute.',
                      time: contract.dispute_history[0]?.timestamp || contract.created_at + 5000,
                      icon: <Scale size={14} className="text-destructive" />,
                      status: 'danger'
                    });
                  }

                  // 5. Anlaşmazlıklar
                  contract.dispute_history.forEach((d, idx) => {
                    events.push({
                      id: `dispute-${idx}`,
                      title: language === "tr" ? 'İhtilaf Başlatıldı' : 'Dispute Raised',
                      desc: d.reason,
                      time: d.timestamp,
                      icon: <AlertTriangle size={14} className="text-destructive" />,
                      status: 'error'
                    });
                  });

                  // 6. Hakem Kararları
                  if (contract.status === 1 && contract.dispute_history.length > 0) {
                    events.push({
                      id: 'resumed',
                      title: language === "tr" ? 'Hakem Kararı: İşin Devamı' : 'Arbiter Ruling: Resume Work',
                      desc: language === "tr" ? 'Hakem tarafları dinledi ve işin kaldığı yerden devam etmesine karar verdi.' : 'Arbiter heard both sides and ordered to resume contract execution.',
                      time: Date.now(), // Mevcut durum için yaklaşık
                      icon: <RotateCcw size={14} className="text-[#4FC3F7]" />,
                      status: 'success'
                    });
                  }

                  if (contract.status === 2 && contract.dispute_history.length > 0) {
                    events.push({
                      id: 'dispute-resolved',
                      title: language === "tr" ? 'Hakem Kararı: Uyuşmazlık Çözüldü' : 'Arbiter Ruling: Dispute Resolved',
                      desc: language === "tr" ? 'Hakem nihai kararını verdi ve ödemeyi uygun tarafa aktardı.' : 'Arbiter made a final ruling and released funds to the ruling party.',
                      time: Date.now(), // Mevcut durum için yaklaşık
                      icon: <ShieldCheck size={14} className="text-emerald-400" />,
                      status: 'success'
                    });
                  }

                  // 7. Tamamlanma (Eğer bittiyse)
                  if (contract.status === 2) {
                    events.push({
                      id: 'completed',
                      title: language === "tr" ? 'Sözleşme Tamamlandı' : 'Contract Completed',
                      desc: language === "tr" ? 'Tüm süreç başarıyla sonuçlandırıldı.' : 'All contract processes successfully concluded.',
                      time: Date.now(), // Yaklaşık
                      icon: <CheckCircle2 size={14} className="text-emerald-400" />,
                      status: 'success'
                    });
                  }

                  return events.sort((a, b) => b.time - a.time).map((event) => (
                    <div key={event.id} className="relative flex items-start group">
                      <div className={`flex items-center justify-center w-10 h-10 border ${event.status === 'error' || event.status === 'danger' ? 'border-destructive bg-destructive/10' : 'border-border bg-card'} shrink-0 z-10 mr-6`}>
                        {event.icon}
                      </div>
                      <div className={`flex-1 p-4 border border-border ${event.status === 'error' || event.status === 'danger' ? 'bg-destructive/5 border-destructive/20' : 'bg-background'} transition-colors`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`font-mono text-[10px] tracking-widest uppercase font-bold ${event.status === 'error' || event.status === 'danger' ? 'text-destructive' : 'text-foreground'}`}>{event.title}</span>
                          <span className="font-mono text-[9px] text-muted-foreground uppercase">{formatTimestamp(event.time, language)}</span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                          {event.desc}
                        </p>
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Anlaşmazlık Başlatma Dialogu */}
      <Dialog open={isDisputeOpen} onOpenChange={setIsDisputeOpen}>
        <DialogContent className="sm:max-w-[500px] border border-destructive/50 bg-background rounded-none shadow-2xl p-0 overflow-hidden">
          <div className="bg-destructive/5 px-8 py-6 border-b border-destructive/20 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-none border border-destructive flex items-center justify-center mb-6 bg-background">
              <AlertTriangle className="text-destructive" size={32} />
            </div>
            <DialogTitle className="text-2xl font-black text-destructive tracking-tight uppercase">{language === "tr" ? "İhtilaf Başlat" : "Raise Dispute"}</DialogTitle>
            <DialogDescription className="text-xs font-mono uppercase tracking-widest mt-4">
              {language === "tr" ? "Bu işlemi başlattığınızda sözleşme dondurulur ve platform yöneticileri hakem olarak sürece dahil olur." : "Once raised, the contract is locked and platform arbiters will intervene."}
            </DialogDescription>
          </div>
          
          <div className="p-8 space-y-6">
            <div className="space-y-3">
              <Label htmlFor="reason" className="text-xs font-mono font-bold uppercase tracking-widest text-foreground">{language === "tr" ? "Anlaşmazlık Nedeni" : "Dispute Reason"}</Label>
              <Textarea 
                id="reason"
                placeholder={language === "tr" ? "Örn: İş zamanında teslim edilmedi veya kriterlere uygun değil..." : "e.g. Work not delivered on time or specs not met..."} 
                className="min-h-[140px] bg-secondary/20 border-border focus-visible:ring-destructive rounded-none text-sm font-mono"
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
              />
            </div>
            <div className="flex items-start gap-3 p-4 bg-[#4FC3F7]/5 text-[10px] font-mono text-[#4FC3F7] border border-[#4FC3F7]/20 uppercase tracking-widest leading-relaxed">
               <Info size={16} className="shrink-0 text-[#4FC3F7]" />
               <p>{language === "tr" ? "İhtilaf başlatıldıktan sonra platform hakemleri her iki tarafın sunduğu kanıtları ve iş geçmişini inceleyerek fonların kime aktarılacağına karar verir." : "Arbiters will evaluate all proof and chat logs to make a final decision."}</p>
            </div>
          </div>

          <div className="p-8 pt-0 flex gap-4">
            <Button variant="outline" onClick={() => setIsDisputeOpen(false)} className="flex-1 rounded-none border-border font-mono uppercase tracking-widest text-xs h-12">{t("cancel")}</Button>
            <Button 
              variant="destructive" 
              className="flex-[2] rounded-none gap-2 font-bold uppercase tracking-widest text-xs h-12"
              onClick={handleDispute}
              disabled={isSubmittingProof || !disputeReason.trim()}
            >
              {isSubmittingProof ? <Loader2 size={16} className="animate-spin" /> : <ShieldAlert size={16} />}
              {language === "tr" ? "Resmi İhtilaf Başlat" : "Raise Official Dispute"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}