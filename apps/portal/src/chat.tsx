import { MessageCircle, X } from "lucide-react";
import { useRef, useState } from "react";
import { usePortalSettings } from "./portal-settings";
import "./chat.css";

function ChatNotice({ url }: Readonly<{ url: string }>) {
  const { t } = usePortalSettings();
  return (
    <div className="chat-note">
      <span>
        {t(
          "KI-Chat von neuraflow. Bitte keine persönlichen Daten eingeben.",
          "AI chat by neuraflow. Please do not enter personal data.",
        )}
      </span>
      <a href={url} target="_blank" rel="noopener noreferrer">
        {t("Chat in neuem Tab öffnen", "Open chat in new tab")} ↗
      </a>
    </div>
  );
}
export function Chat() {
  const { view, t } = usePortalSettings();
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const chat = view.presentation.neurabot;
  if (!chat) return null;
  const url =
    "https://prod-chat-app.neurabot.neuraflow.de/?neurabot-config-id=" +
    encodeURIComponent(chat.id);
  const title = t("Chat mit ", "Chat with ") + chat.name;
  return (
    <>
      <button
        className="chat-launch"
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <MessageCircle size={20} aria-hidden="true" />
        {t(`${chat.name} fragen`, `Ask ${chat.name}`)}
      </button>
      <dialog
        ref={dialog}
        className="chat-panel"
        aria-labelledby="chat-title"
        onClose={() => setOpen(false)}
      >
        <div className="between">
          <h2 id="chat-title">{title}</h2>
          <button
            type="button"
            className="dismiss"
            aria-label={t("Chat schließen", "Close chat")}
            onClick={() => dialog.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {open && (
          <iframe
            title={title}
            src={url}
            referrerPolicy="no-referrer"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
          />
        )}

        <ChatNotice url={url} />
      </dialog>
    </>
  );
}
