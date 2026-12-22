import { tr, intlLocale } from "../shared/i18n";
import { useEffect, useState } from "react";
import { useApi } from "./api";

type Run = (fn: () => Promise<void>) => Promise<void>;
type ProviderStatus = { model: string; designModel: string; reviewModel: string; liveModel: string; phoneModel: string; imageModel: string; ready: boolean; key?: boolean; apiKey?: boolean; project?: boolean };
type AdminStatus = {
  town?: string;
  ai: { provider: "vertex" | "openai"; changedAt?: string; changedBy?: string; vertex: ProviderStatus; openai: ProviderStatus };
};
const at = (value?: string | null) => value ? new Date(value).toLocaleString(intlLocale(), { timeZone: "Asia/Tokyo", year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
const providerName = (provider: "vertex" | "openai") => provider === "vertex" ? "Gemini" : "OpenAI";

export function AdminLogin({ signedIn, search }: { signedIn: boolean; search: string }) {
  const params = new URLSearchParams(search);
  const town = params.get("next") === "town";
  const cancelled = params.get("error") === "cancelled";
  const denied = signedIn || params.get("error") === "forbidden";
  return <section className="panel admin admin-login" aria-labelledby="admin-title">
    <p className="eyebrow">GEMIHUB ADMIN</p>
    <h1 id="admin-title">{town ? tr("街案内の管理") : tr("運営管理")}</h1>
    {cancelled ? <p role="status">{tr("ログインがキャンセルされました。")}</p> :
      denied && <p role="alert">{tr("このアカウントには運営権限がありません。")}</p>}
    <p>{tr("運営者として登録したGoogleアカウントでログインしてください。")}</p>
    <div className="admin-actions">
      <a className="button primary" href={town ? "/auth/google?admin=town" : "/auth/google?admin=site"}>
        {denied ? tr("別のGoogleアカウントを選択") : tr("Googleでログイン")}
      </a>
    </div>
  </section>;
}

export function Admin({ run }: { run: Run }) {
  const api = useApi();
  const [status, setStatus] = useState<AdminStatus>();
  const [test, setTest] = useState<{ provider: string; ok: boolean; milliseconds?: number; error?: string }>();
  const load = async () => setStatus(await api<AdminStatus>("/api/admin/status"));
  useEffect(() => { void run(load); }, []);
  if (!status) return null;
  return <div className="admin">
    <section className="panel" aria-labelledby="admin-title">
      <p className="eyebrow">ADMIN</p>
      <h1 id="admin-title">{tr("運営管理")}</h1>
      {status.town && <p><a href="/admin/town/">{tr("街案内の管理")}</a> · <a href={status.town}>{tr("街案内を開く")}</a></p>}
    </section>

    <section className="panel" aria-labelledby="admin-ai-title">
      <h2 id="admin-ai-title">{tr("AIプロバイダ")}</h2>
      <p>{tr("使用中：{0}", providerName(status.ai.provider))}{status.ai.changedAt && <span className="small muted">{tr("（{0} に {1} が変更）", at(status.ai.changedAt), status.ai.changedBy)}</span>}</p>
      <div className="admin-providers">
        {(["vertex", "openai"] as const).map(provider => {
          const info = status.ai[provider];
          return <div key={provider} className={`admin-provider${status.ai.provider === provider ? " current" : ""}`}>
            <h3>{providerName(provider)}</h3>
            <dl className="admin-facts">
              <div><dt>{tr("モデル")}</dt><dd>{info.model || tr("未設定")}</dd></div>
              {info.designModel && <div><dt>{tr("デザイン生成モデル")}</dt><dd>{info.designModel}</dd></div>}
              {info.reviewModel && <div><dt>{tr("デザイン確認モデル")}</dt><dd>{info.reviewModel}</dd></div>}
              <div><dt>{tr("音声相談モデル")}</dt><dd>{info.liveModel || tr("未設定")}</dd></div>
              <div><dt>{tr("電話受付モデル")}</dt><dd>{info.phoneModel || tr("未設定")}</dd></div>
              <div><dt>{tr("画像モデル")}</dt><dd>{info.imageModel || tr("未設定")}</dd></div>
              {(provider === "openai" || info.apiKey) && <div><dt>{tr("APIキー")}</dt><dd>{info.key || info.apiKey ? tr("設定済み") : tr("未設定")}</dd></div>}
              <div><dt>{tr("状態")}</dt><dd>{info.ready ? tr("利用できます") : <span className="admin-bad">{tr("設定が足りません")}</span>}</dd></div>
            </dl>
            <div className="admin-actions">
              {status.ai.provider !== provider && <button type="button" className="primary" disabled={!info.ready} onClick={() => run(async () => {
                if (!confirm(tr("全店舗のAIを {0} に切り替えますか？ 新しい音声相談と電話受付にも適用され、音声モデルが未設定の機能は利用できなくなります。", providerName(provider)))) return;
                await api("/api/admin/ai-provider", { provider }); await load();
              })}>{tr("このプロバイダに切り替える")}</button>}
              <button type="button" disabled={!info.ready} onClick={() => run(async () => { setTest({ provider, ...await api<{ ok: boolean; milliseconds?: number; error?: string }>("/api/admin/ai-test", { provider }) }); })}>{tr("テキスト接続テスト")}</button>
            </div>
            {test?.provider === provider && <p className={test.ok ? "notice" : "alert"} role="status">{test.ok ? tr("応答しました（{0} ms）", test.milliseconds) : tr("接続できませんでした：{0}", test.error || "")}</p>}
          </div>;
        })}
      </div>
      <p className="small muted">{tr("切り替えはすべてのお店に反映されます。選んだプロバイダが失敗しても、もう一方へ自動で切り替えることはありません。")}</p>
    </section>
  </div>;
}
