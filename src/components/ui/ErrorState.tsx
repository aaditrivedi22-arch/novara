type Props = {
  message?: string;
};

export function ErrorState({ message = "Something went wrong." }: Props) {
  return <p className="empty-state" role="alert">{message}</p>;
}
