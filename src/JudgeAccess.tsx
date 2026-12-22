import { useCloudFiles } from "./CloudFiles";
import { tr } from "../shared/i18n";
import { useState } from "react";
import { useApi } from "./api";

type Run = (fn: () => Promise<void>) => Promise<void>;
/** The shared invitation page. Judges start without Google; the same browser resumes its account. */
export function JudgeStart({ invite, signedIn, run }: { invite: string; signedIn: boolean; run: Run }) {
  const cloudFiles = useCloudFiles();
  const api = useApi();
  const [starting, setStarting] = useState(false);
  return <section className="panel judge-access" aria-labelledby="judge-start-title">
    <p className="eyebrow">JUDGE ACCESS</p>
    <h1 id="judge-start-title">{tr("審査員アクセス")}</h1>
    <p>{tr("Google アカウントなしで、店主としてお店づくりから予約・PayPal Sandbox の支払いまで試せます。")}</p>
    <ul>
      <li>{tr("この体験ではメールは送信されません。")}</li>
      <li>{(cloudFiles ? tr("データはCloud Storageに審査員ごとに保存し、審査終了後に削除します。") : tr("データは運営者の Google Drive に審査員ごとに保存し、審査終了後に削除します。"))}</li>
      <li>{tr("このブラウザでは同じアカウントを続けて使えます。別のブラウザや端末では新しいアカウントになります。")}</li>
    </ul>
    <div className="judge-actions">
      <button className="primary" type="button" disabled={starting} onClick={() => { setStarting(true); void run(async () => { try { await api("/api/judge/start", { invite }); location.assign("/"); } finally { setStarting(false); } }); }}>
        {signedIn ? tr("続きから試す") : tr("はじめる")}
      </button>
    </div>
  </section>;
}

/** Let existing trial customers return without reopening the retired menu. */
export function ReturnToOwner({ run }: { run: Run }) {
  const api = useApi();
  return <section className="panel judge-access">
    <button type="button" onClick={() => run(async () => { await api("/api/judge/owner", {}); location.assign("/"); })}>{tr("店主に戻る")}</button>
  </section>;
}

/** New owners enter the invitation password before their first shop is created. */
export function AccessPassword({ email, run }: { email: string; run: Run }) {
  const api = useApi();
  const [password, setPassword] = useState("");
  return <section className="panel access-password" aria-labelledby="access-password-title">
    <h1 id="access-password-title">{tr("招待パスワード")}</h1>
    <p>{tr("gemihub は現在招待制で公開しています。案内された招待パスワードを入力してください。")}</p>
    <p className="small muted">{tr("Googleアカウント: {0}", email)}</p>
    <form onSubmit={event => { event.preventDefault(); void run(async () => { await api("/api/access/verify", { password }); location.assign("/"); }); }}>
      <label>{tr("招待パスワード")}<input type="password" autoComplete="off" value={password} onChange={event => setPassword(event.target.value)} required maxLength={256} /></label>
      <button className="primary" type="submit" disabled={!password}>{tr("続ける")}</button>
    </form>
  </section>;
}
