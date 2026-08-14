export default function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-stone-100 text-stone-400 mb-4">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-stone-700 mb-1">{title}</h3>
      <p className="text-sm text-stone-400 max-w-xs mb-5">{message}</p>
      {action}
    </div>
  );
}
