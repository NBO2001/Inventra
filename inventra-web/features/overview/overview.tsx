"use client";
import { currency, monthLabel } from "../../lib/format";
import type { Dashboard, Receipt } from "../../lib/models";
import Icon from "../../components/icon";
import Empty from "../../components/empty";
import ReceiptList from "../receipts/receipt-list";
import SummaryCards from "./summary-cards";
import MonthlySpending from "./monthly-spending";

type Props = {
  dashboard: Dashboard;
  onImport: () => void;
  onOpenReceipt: (id: number) => void;
  onDeleteReceipt: (receipt: Receipt) => void;
};

export default function Overview({
  dashboard,
  onImport,
  onOpenReceipt,
  onDeleteReceipt,
}: Props) {
  return (
    <section>
      <div className="hero">
        <div>
          <div className="eyebrow light">SEU DINHEIRO, MAIS CLARO</div>
          <h1>
            Entenda suas compras.
            <br />
            <em>Planeje a próxima.</em>
          </h1>
          <p>
            Cada nota vira uma visão melhor dos seus gastos e uma decisão mais
            inteligente para a próxima ida ao mercado.
          </p>
          <button className="button white" onClick={onImport}>
            Adicionar uma nota <Icon name="arrow" size={17} />
          </button>
        </div>
        <div className="hero-art">
          <div className="art-circle one" />
          <div className="art-circle two" />
          <div className="hero-card">
            <span>GASTOS DO MÊS</span>
            <strong>{currency(dashboard.months[0]?.spend ?? 0)}</strong>
            <small>
              em{" "}
              {dashboard.months[0]
                ? monthLabel(dashboard.months[0].month)
                : "suas compras"}
            </small>
            <div className="hero-bars">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
      </div>
      <div className="section-heading">
        <div>
          <div className="eyebrow">VISÃO GERAL</div>
          <h2>Seu resumo</h2>
        </div>
        <span className="subtle">Todas as notas, todos os mercados</span>
      </div>
      <SummaryCards dashboard={dashboard} />
      <div className="content-grid">
        <MonthlySpending months={dashboard.months} onImport={onImport} />
        <div className="panel recent">
          <div className="panel-head">
            <div>
              <h3>Suas notas</h3>
              <p>Seu histórico de compras</p>
            </div>
          </div>
          {dashboard.receipts.length ? (
            <ReceiptList
              receipts={dashboard.receipts}
              onOpen={onOpenReceipt}
              onDelete={onDeleteReceipt}
            />
          ) : (
            <Empty
              title="Tudo começa com uma nota"
              text="Importe uma NFC-e para ver os detalhes aqui."
              action={onImport}
            />
          )}
        </div>
      </div>
    </section>
  );
}
