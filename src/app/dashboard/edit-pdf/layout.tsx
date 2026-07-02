export default function EditPdfLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 top-14 z-30 overflow-hidden bg-white">
      {children}
    </div>
  );
}

