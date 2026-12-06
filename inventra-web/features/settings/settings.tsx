import Icon from "../../components/icon";
import type { useCatalog } from "../workspace/use-catalog";
type Props = Pick<ReturnType<typeof useCatalog>, "shareMode" | "saveSettings">;

export default function SharingSettings({ shareMode, saveSettings }: Props) {
  return (
    <section className="narrow">
      <div className="eyebrow">SUAS PREFERÊNCIAS</div>
      <h1 className="page-title">Você decide o que compartilha.</h1>
      <p className="lead">
        Esta escolha vale somente para notas futuras. Você pode mudar a decisão
        em uma nota específica depois.
      </p>
      <div className="panel settings-panel">
        <h3>Compartilhamento de preços</h3>
        <p>
          Publicamos apenas produto, preço, supermercado e data aproximada.
          Nunca a nota completa ou os dados do consumidor.
        </p>
        {(
          [
            [
              "ask",
              "Perguntar em cada nota",
              "Escolha ao importar cada nova nota.",
            ],
            [
              "always",
              "Compartilhar notas futuras",
              "Ative expressamente e confira a escolha em cada importação.",
            ],
            [
              "never",
              "Não compartilhar notas futuras",
              "Mantenha seus preços somente no histórico privado.",
            ],
          ] as const
        ).map(([mode, title, description]) => (
          <button
            className={`setting-option ${shareMode === mode ? "selected" : ""}`}
            key={mode}
            onClick={() => saveSettings(mode)}
          >
            <span className="radio">
              <i />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{description}</small>
            </span>
          </button>
        ))}
      </div>
      <div className="privacy-note">
        <Icon name="shield" />
        <p>
          Você pode retirar uma contribuição abrindo a nota no seu histórico.
          Páginas já armazenadas por buscadores podem demorar para desaparecer.
        </p>
      </div>
    </section>
  );
}
