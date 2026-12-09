import { Spinner } from "./Spinner";

type Props = {
  label?: string;
};

export function LoadingState({ label = "Loading…" }: Props) {
  return (
    <div className="empty-state" role="status" aria-live="polite">
      <Spinner size={24} />
      <span style={{ marginLeft: "var(--space-2)" }}>{label}</span>
    </div>
  );
}
