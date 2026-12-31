import { CheckCheck, FileText } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import type { Dictionary } from "@/i18n";
import type { Preview } from "@/lib/platforms";

interface Props {
  preview: Preview;
  /** Address as it is typed in the message. */
  address: string;
  t: Dictionary["previews"];
}

const Url = ({ children }: { children: string }) => <p className="url clamp-2">{children}</p>;

/** Author line of a post: shapes instead of an invented person. */
const Author = ({ children }: { children?: ReactNode }) => (
  <div className="row mb-3 items-center">
    <span className="face" />
    <div className="grow space-y-1.5">
      <span className="bar w-28" />
      <span className="bar w-16 opacity-60" />
    </div>
    {children}
  </div>
);

function Picture({ preview, className, alt }: { preview: Preview; className: string; alt: string }) {
  return preview.image ? <img src={preview.image.preview} alt={alt} className={className} /> : null;
}

function WhatsApp({ preview: p, address, t }: Props) {
  return (
    <div className="bubble">
      <div className={`card ${p.layout === "small" ? "flex" : ""}`}>
        <Picture
          preview={p}
          alt={t.imageAlt}
          className={p.layout === "large" ? "wide" : "thumb w-20 self-stretch"}
        />
        <div className="copy grow">
          <p className="clamp-2 font-semibold">{p.title}</p>
          <p className="soft clamp-2 text-[13px]">{p.description}</p>
          <p className="soft mt-0.5 text-[12.5px]">{p.domain}</p>
        </div>
      </div>
      <div className="foot">
        <Url>{address}</Url>
        <p className="time soft flex items-center justify-end gap-1">
          9:41 <CheckCheck className="size-4 text-[#53bdeb]" />
        </p>
      </div>
    </div>
  );
}

function IMessage({ preview: p, t }: Props) {
  return (
    <>
      <p className="sent">{t.message}</p>
      <div className="bubble">
        {p.layout === "large" && <Picture preview={p} alt={t.imageAlt} className="wide" />}
        <div className="copy">
          <div className="grow">
            <p className="clamp-2 font-semibold">{p.title}</p>
            <p className="soft">{p.domain}</p>
          </div>
          {p.layout !== "large" && (p.image || p.icon) && (
            <img src={p.image?.preview ?? p.icon} alt="" className="thumb size-10 rounded-[6px]" />
          )}
        </div>
      </div>
    </>
  );
}

function X({ preview: p, address, t }: Props) {
  return (
    <>
      <Author />
      {p.layout === "large" ? (
        <>
          <div className="card">
            <Picture preview={p} alt={t.imageAlt} className="wide" />
            <p className="strip clamp-1">{p.title}</p>
          </div>
          <p className="soft mt-1 text-[13px]">
            {t.from} {p.domain}
          </p>
        </>
      ) : (
        <>
          <Url>{address}</Url>
          <div className="card small mt-2">
            {p.image ? (
              <Picture preview={p} alt={t.imageAlt} className="thumb" />
            ) : (
              <span className="thumb grid place-items-center">
                <FileText className="soft size-7" />
              </span>
            )}
            <div className="grow self-center p-3">
              <p className="soft clamp-1">{p.domain}</p>
              <p className="clamp-2">{p.title}</p>
              <p className="soft clamp-2">{p.description}</p>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function LinkedIn({ preview: p, address, t }: Props) {
  return (
    <>
      <Author />
      <Url>{address}</Url>
      <div className="card mt-2.5">
        <Picture preview={p} alt={t.imageAlt} className="thumb" />
        <div className="grow">
          <p className="clamp-2 font-semibold">{p.title}</p>
          <p className="soft mt-0.5 text-xs">{p.domain}</p>
        </div>
      </div>
    </>
  );
}

function Facebook({ preview: p, address, t }: Props) {
  const large = p.layout === "large";
  return (
    <>
      <Author />
      <Url>{address}</Url>
      <div className={`card mt-3 ${large ? "large" : ""}`}>
        <Picture preview={p} alt={t.imageAlt} className={large ? "wide" : "thumb"} />
        <div className="copy grow">
          <p className="soft domain clamp-1">{p.domain}</p>
          <p className="clamp-2 text-[16px] font-semibold leading-tight">{p.title}</p>
          <p className="soft clamp-1 mt-0.5">{p.description}</p>
        </div>
      </div>
    </>
  );
}

function Slack({ preview: p, address, t }: Props) {
  return (
    <div className="row">
      <span className="face" />
      <div className="grow">
        <span className="bar mt-1 mb-2 w-24" />
        <Url>{address}</Url>
        <div className="card">
          <div className="grow">
            <p className="flex items-center gap-2 font-bold">
              {p.icon && <img src={p.icon} alt="" className="size-4 rounded-[4px]" />}
              <span className="clamp-1">{p.siteName || p.domain}</span>
            </p>
            <p className="url clamp-2 font-bold">{p.title}</p>
            <p className="clamp-3">{p.description}</p>
            {p.layout === "large" && <Picture preview={p} alt={t.imageAlt} className="wide" />}
          </div>
          {p.layout === "small" && <Picture preview={p} alt={t.imageAlt} className="thumb" />}
        </div>
      </div>
    </div>
  );
}

function Discord({ preview: p, address, t }: Props) {
  return (
    <div className="row">
      <span className="face" />
      <div className="grow">
        <span className="bar mt-1 mb-2 w-24" />
        <Url>{address}</Url>
        <div className="card" style={p.accent ? ({ "--accent": p.accent } as CSSProperties) : undefined}>
          <div className="flex gap-4">
            <div className="grow">
              {p.siteName && <p className="soft clamp-1 text-xs">{p.siteName}</p>}
              <p className="url clamp-2 mt-1 text-[16px] font-semibold">{p.title}</p>
              <p className="clamp-3 mt-1">{p.description}</p>
            </div>
            {p.layout === "small" && <Picture preview={p} alt={t.imageAlt} className="thumb" />}
          </div>
          {p.layout === "large" && <Picture preview={p} alt={t.imageAlt} className="wide" />}
        </div>
      </div>
    </div>
  );
}

function Telegram({ preview: p, address, t }: Props) {
  return (
    <div className="bubble">
      <Url>{address}</Url>
      <div className="card">
        <div className="flex gap-2">
          <div className="grow">
            <p className="brand clamp-1 font-semibold">{p.siteName || p.domain}</p>
            <p className="clamp-2 font-semibold">{p.title}</p>
            <p className="clamp-3">{p.description}</p>
          </div>
          {p.layout === "small" && <Picture preview={p} alt={t.imageAlt} className="thumb" />}
        </div>
        {p.layout === "large" && <Picture preview={p} alt={t.imageAlt} className="wide" />}
      </div>
      <p className="time soft mt-1 flex items-center justify-end gap-1">
        9:41 <CheckCheck className="size-4" />
      </p>
    </div>
  );
}

export const MOCKUPS = {
  whatsapp: { name: "WhatsApp", Body: WhatsApp },
  imessage: { name: "iMessage", Body: IMessage },
  x: { name: "X", Body: X },
  linkedin: { name: "LinkedIn", Body: LinkedIn },
  facebook: { name: "Facebook", Body: Facebook },
  slack: { name: "Slack", Body: Slack },
  discord: { name: "Discord", Body: Discord },
  telegram: { name: "Telegram", Body: Telegram },
};
