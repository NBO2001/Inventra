import Icon from "./icon";

export default function Empty({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action: () => void;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name="receipt" size={27} />
      </div>
      <strong>{title}</strong>
      <p>{text}</p>
      <button onClick={action}>
        Adicionar nota <Icon name="arrow" size={15} />
      </button>
    </div>
  );
}
