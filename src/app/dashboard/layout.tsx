import ControlBar from "@/components/control_bar";

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-full flex-col max-tablet:flex-col-reverse">
      <ControlBar />
      {/* one narrow column, readable on the phone and on the desktop */}
      <div className="mx-auto box-border w-full max-w-[47.5rem] grow px-400 py-600">
        {children}
      </div>
    </div>
  );
}
