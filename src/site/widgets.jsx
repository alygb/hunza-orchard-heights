import { useState } from "react";
import { DEPOSIT, HOTEL, ROADS, WEATHER_PLACE, depositAmount, formatPKR, formatUSD, roadStatus, whatsappLink } from "./data";
import { useHunzaWeather } from "./weather";
import { track } from "./analytics";
import { Icon } from "./ui";

/* =====================================================
   DEPOSIT — how to pay, shown after a booking request
   and on the /pay page.
===================================================== */

function CopyValue({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked — the value is still visible to copy by hand */
    }
  };
  return (
    <div className="copy-row">
      <dt>{label}</dt>
      <dd>
        <span>{value}</span>
        <button type="button" className="copy-btn" onClick={copy} aria-label={`Copy ${label}`}>
          {copied ? <><Icon name="check" size={14} /> Copied</> : <><Icon name="copy" size={14} /> Copy</>}
        </button>
      </dd>
    </div>
  );
}

const filled = (obj) => Object.values(obj).some((v) => v && String(v).trim());

export function DepositBox({ total, reference }) {
  const { bank, jazzcash, easypaisa, cardLink } = DEPOSIT;
  const methods = [
    filled(bank) && {
      id: "bank",
      title: "Bank transfer",
      rows: [
        ["Bank", bank.bank],
        ["Account title", bank.accountTitle],
        ["Account number", bank.accountNumber],
        ["IBAN", bank.iban],
      ],
    },
    filled(jazzcash) && {
      id: "jazzcash",
      title: "JazzCash",
      rows: [["Account title", jazzcash.accountTitle], ["Number", jazzcash.number]],
    },
    filled(easypaisa) && {
      id: "easypaisa",
      title: "Easypaisa",
      rows: [["Account title", easypaisa.accountTitle], ["Number", easypaisa.number]],
    },
  ].filter(Boolean);

  const amount = total ? depositAmount(total) : 0;
  const ref = reference || "your booking reference";
  const proofText = `Hello ${HOTEL.name}, I've paid the deposit${amount ? ` of ${formatPKR(amount)}` : ""} for booking ${reference || "(reference)"}. Here is my payment screenshot.`;

  return (
    <section className="deposit" aria-labelledby="deposit-title">
      <div className="deposit-head">
        <p className="eyebrow">Next: confirm with a deposit</p>
        <h2 id="deposit-title">
          {amount ? <>Deposit: <em>{formatPKR(amount)}</em></> : <>A <em>{DEPOSIT.percent}% deposit</em> confirms your stay.</>}
        </h2>
        {amount > 0 && (
          <p className="muted">{DEPOSIT.percent}% of your estimated total · {formatUSD(amount)}. The balance is paid on arrival.</p>
        )}
      </div>

      <ol className="deposit-steps">
        <li>Wait for our WhatsApp message confirming your room is available.</li>
        <li>Pay the deposit using one of the options below, with <strong>{ref}</strong> as the payment note.</li>
        <li>Send us a screenshot of the payment on WhatsApp — we'll confirm your booking.</li>
      </ol>

      {methods.length > 0 || cardLink ? (
        <div className="deposit-methods">
          {cardLink && (
            <div className="deposit-method is-card">
              <h3><Icon name="card" size={18} /> Pay by card</h3>
              <p className="muted">Visa or Mastercard, through a secure payment page. Best for guests outside Pakistan.</p>
              <a
                href={cardLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                onClick={() => track("Deposit card link", { reference: reference || "" })}
              >
                Pay deposit by card <Icon name="arrow" />
              </a>
            </div>
          )}
          {methods.map((m) => (
            <div className="deposit-method" key={m.id}>
              <h3>{m.title}</h3>
              <dl>
                {m.rows.filter(([, v]) => v).map(([label, value]) => (
                  <CopyValue key={label} label={label} value={value} />
                ))}
              </dl>
            </div>
          ))}
        </div>
      ) : (
        <p className="deposit-empty">
          We'll send you our bank, JazzCash, Easypaisa and card payment details on WhatsApp when we confirm your room.
        </p>
      )}

      <a href={whatsappLink(proofText)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
        Send payment screenshot on WhatsApp <Icon name="arrow" />
      </a>
    </section>
  );
}

/* =====================================================
   LIVE CONDITIONS — weather + road status
===================================================== */

const dayName = (iso, i) =>
  i === 0
    ? "Today"
    : new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });

const STATUS_LABEL = { open: "Open", caution: "Check first", closed: "Closed" };
const USUAL_LABEL = { open: "Usually open", caution: "Weather dependent", closed: "Usually closed" };

export function Conditions() {
  const weather = useHunzaWeather();
  const w = weather.data;

  return (
    <div className="conditions">
      <div className="conditions-weather">
        <p className="eyebrow">Weather now · {WEATHER_PLACE.name}</p>
        {weather.status === "ready" ? (
          <>
            <div className="weather-now">
              <Icon name={w.icon} size={44} stroke={1.2} />
              <strong>{w.temp}°C</strong>
              <span>{w.text}<small>Wind {w.wind} km/h</small></span>
            </div>
            <ul className="weather-days">
              {w.days.map((d, i) => (
                <li key={d.date}>
                  <small>{dayName(d.date, i)}</small>
                  <Icon name={d.icon} size={20} stroke={1.4} />
                  <span>{d.max}° <em>{d.min}°</em></span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted weather-wait">
            {weather.status === "loading" ? "Loading the latest weather…" : "Weather is unavailable right now — please try again later."}
          </p>
        )}
      </div>

      <div className="conditions-roads">
        <p className="eyebrow">Roads & flights</p>
        <ul className="road-list">
          {ROADS.map((road) => {
            const r = roadStatus(road);
            return (
              <li key={road.id}>
                <div className="road-top">
                  <strong>{road.name}</strong>
                  <span className={`road-badge is-${r.status}`}>
                    {r.manual ? STATUS_LABEL[r.status] : USUAL_LABEL[r.status]}
                  </span>
                </div>
                <p>{r.note}</p>
                {r.manual && r.updated && <small>Updated by our team · {r.updated}</small>}
              </li>
            );
          })}
        </ul>
        <a
          className="link"
          href={whatsappLink(`Hello ${HOTEL.name}, what are the road conditions to Hunza today?`)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ask us for today's road report <Icon name="arrow" size={16} />
        </a>
      </div>
    </div>
  );
}
