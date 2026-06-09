"use client";

import { useConnectWallet, useWallets, useCurrentAccount, useDisconnectWallet } from "@mysten/dapp-kit";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";
import {
  Briefcase, Wallet, Shield, ChevronRight,
  CheckCircle2, AlertCircle, ExternalLink, Eye, EyeOff,
} from "lucide-react";
import Link from "next/link";

export default function ConnectPage() {
  const { t, language } = useTranslation();
  const wallets = useWallets();
  const { mutate: connectWallet, isPending, isError } = useConnectWallet();
  const { mutate: disconnect } = useDisconnectWallet();
  const account = useCurrentAccount();
  const router = useRouter();
  const [step, setStep] = useState("connect");
  const [identityChoice, setIdentityChoice] = useState("");

  useEffect(() => {
    if (account && step === "connect") {
      setStep("identity");
    }
  }, [account, step]);

  const handleConnect = (wallet: (typeof wallets)[0]) => {
    connectWallet({ wallet });
  };

  const handleContinue = () => {
    if (!identityChoice) return;
    document.cookie = "wallet_connected=true; path=/; max-age=86400";
    router.push("/dashboard");
  };

  const handleDisconnect = () => {
    disconnect();
    setStep("connect");
    setIdentityChoice("");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">

      <nav className="border-b border-border px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Briefcase size={16} className="text-white" />
          </div>
          <span className="font-semibold text-lg text-foreground">WorkSeal</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/explore">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground cursor-pointer">
              {t("nav_explore")}
            </Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground cursor-pointer">
              {language === "tr" ? "Ana Sayfa" : "Home"}
            </Button>
          </Link>
        </div>
      </nav>

      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">

          <div className="flex items-center justify-center gap-3 mb-10">
            <div className="flex items-center gap-2 text-xs font-medium">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step === "identity" ? "bg-green-500 text-white" : "bg-primary text-white"
              }`}>
                {step === "identity" ? <CheckCircle2 size={12} /> : "1"}
              </div>
              <span className={step === "connect" ? "text-foreground" : "text-muted-foreground"}>
                {language === "tr" ? "Cüzdan Bağla" : "Connect Wallet"}
              </span>
            </div>
            <div className={`h-px w-8 ${step === "identity" ? "bg-primary" : "bg-border"}`} />
            <div className="flex items-center gap-2 text-xs font-medium">
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                step === "identity" ? "bg-primary text-white" : "bg-border text-muted-foreground"
              }`}>
                2
              </div>
              <span className={step === "identity" ? "text-foreground" : "text-muted-foreground"}>
                {language === "tr" ? "Kimlik Tercihi" : "Identity Preference"}
              </span>
            </div>
          </div>

          {step === "connect" && (
            <div>
              <div className="text-center mb-8">
                <div className="relative w-20 h-20 mx-auto mb-6">
                  <div className="w-20 h-20 rounded-2xl bg-accent flex items-center justify-center">
                    <Wallet size={36} className="text-primary" />
                  </div>
                  {isPending && (
                    <div className="absolute inset-0 rounded-2xl border-2 border-primary border-t-transparent animate-spin" />
                  )}
                </div>
                <h1 className="text-2xl font-bold mb-2 text-foreground">
                  {isPending 
                    ? (language === "tr" ? "Bağlanıyor..." : "Connecting...") 
                    : (language === "tr" ? "Cüzdanını Bağla" : "Connect Your Wallet")}
                </h1>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {language === "tr" 
                    ? "WorkSeal kullanmak için Slush Wallet gereklidir. Kimliğin blockchain üzerinden doğrulanır, şifre gerekmez."
                    : "Slush Wallet is required to use WorkSeal. Your identity is verified on-chain, no password required."}
                </p>
              </div>

              {wallets.length === 0 && (
                <div className="mb-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5">
                  <div className="flex items-start gap-3">
                    <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-amber-400 mb-1">
                        {language === "tr" ? "Slush Wallet bulunamadı" : "Slush Wallet not found"}
                      </p>
                      <p className="text-xs text-muted-foreground mb-3">
                        {language === "tr" ? "Devam etmek için tarayıcı uzantısını yükle." : "Install the browser extension to continue."}
                      </p>
                      <a
                        href="https://slush.app"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                      >
                        {language === "tr" ? "Slush Wallet İndir" : "Download Slush Wallet"} <ExternalLink size={11} />
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {wallets.length > 0 && (
                <div className="space-y-3 mb-6">
                  {wallets.map((wallet) => (
                    <button
                      key={wallet.name}
                      onClick={() => handleConnect(wallet)}
                      disabled={isPending}
                      className="w-full flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:border-primary/50 transition-all group disabled:opacity-50 cursor-pointer"
                    >
                      {wallet.icon ? (
                        <img src={wallet.icon} alt={wallet.name} className="w-9 h-9 rounded-lg" />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                          <Wallet size={18} className="text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 text-left">
                        <p className="text-sm font-medium text-foreground">{wallet.name}</p>
                        <p className="text-xs text-muted-foreground">{language === "tr" ? "Bağlanmak için tıkla" : "Click to connect"}</p>
                      </div>
                      {isPending ? (
                        <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                      ) : (
                        <ChevronRight size={16} className="text-muted-foreground group-hover:text-primary transition-colors" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {isError && (
                <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                  <AlertCircle size={16} className="text-destructive shrink-0" />
                  <p className="text-sm text-destructive">{language === "tr" ? "Bağlantı kurulamadı. Tekrar dene." : "Failed to connect. Try again."}</p>
                </div>
              )}

              <div className="flex items-start gap-2 p-3 rounded-lg bg-secondary">
                <Shield size={14} className="text-muted-foreground shrink-0 mt-0.5" />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {language === "tr" 
                    ? "Cüzdanın sadece kimlik doğrulama için kullanılır. İzin vermediğin hiçbir işlem gerçekleşmez."
                    : "Your wallet is only used for authentication. No transactions will execute without your approval."}
                </p>
              </div>
            </div>
          )}

          {step === "identity" && account && (
            <div>
              <div className="text-center mb-8">
                <div className="w-20 h-20 rounded-2xl bg-green-500/10 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle2 size={36} className="text-green-500" />
                </div>
                <h2 className="text-2xl font-bold mb-2 text-foreground">{language === "tr" ? "Cüzdan Bağlantısı" : "Wallet Connection"}</h2>
                <p className="text-xs text-muted-foreground font-mono bg-secondary px-3 py-1.5 rounded-full inline-block">
                  {account.address.slice(0, 10)}...{account.address.slice(-8)}
                </p>
              </div>

              <p className="text-sm font-medium text-center mb-4 text-foreground">
                {language === "tr" ? "Platformda nasıl görünmek istersin?" : "How would you like to appear on the platform?"}
              </p>

              <div className="space-y-3 mb-6">
                <button
                  onClick={() => setIdentityChoice("verified")}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                    identityChoice === "verified"
                      ? "border-primary bg-accent"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    identityChoice === "verified" ? "bg-primary" : "bg-secondary"
                  }`}>
                    <Eye size={18} className={identityChoice === "verified" ? "text-white" : "text-muted-foreground"} />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-foreground">{language === "tr" ? "Kimliğimi göster" : "Show my identity"}</p>
                    <p className="text-xs text-muted-foreground">{language === "tr" ? "İsim, bio ve portföy bilgilerini ekle" : "Add your name, bio, and portfolio details"}</p>
                  </div>
                  {identityChoice === "verified" && (
                    <CheckCircle2 size={16} className="text-primary" />
                  )}
                </button>

                <button
                  onClick={() => setIdentityChoice("anonymous")}
                  className={`w-full flex items-center gap-4 p-4 rounded-xl border transition-all cursor-pointer ${
                    identityChoice === "anonymous"
                      ? "border-primary bg-accent"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    identityChoice === "anonymous" ? "bg-primary" : "bg-secondary"
                  }`}>
                    <EyeOff size={18} className={identityChoice === "anonymous" ? "text-white" : "text-muted-foreground"} />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium text-foreground">{language === "tr" ? "Anonim kal" : "Remain anonymous"}</p>
                    <p className="text-xs text-muted-foreground">{language === "tr" ? "Sadece cüzdan adresinle görün" : "Appear only with your wallet address"}</p>
                  </div>
                  {identityChoice === "anonymous" && (
                    <CheckCircle2 size={16} className="text-primary" />
                  )}
                </button>
              </div>

              <Button
                onClick={handleContinue}
                disabled={!identityChoice}
                className="w-full bg-primary hover:bg-primary/90 text-white h-12 text-sm gap-2 disabled:opacity-40 cursor-pointer"
              >
                {language === "tr" ? "Devam Et" : "Continue"} <ChevronRight size={16} />
              </Button>

              <button
                onClick={handleDisconnect}
                className="w-full mt-3 text-xs text-muted-foreground hover:text-destructive transition-colors py-2 cursor-pointer"
              >
                {language === "tr" ? "Farklı cüzdan kullan" : "Use a different wallet"}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}