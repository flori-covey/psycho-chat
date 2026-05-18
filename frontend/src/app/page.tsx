import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
      <div className="max-w-2xl space-y-6 px-6 text-center">
        <h1 className="text-5xl font-bold">psycho-chat</h1>
        <p className="text-lg text-slate-300">
          一个支持多会话、流式输出、Skill 模式切换与 VRM 虚拟角色的 LLM Web 对话系统。
        </p>
        <div className="flex justify-center gap-4">
          <Link href="/login" className="rounded-lg bg-blue-600 px-5 py-3 font-medium hover:bg-blue-500">
            登录
          </Link>
          <Link href="/register" className="rounded-lg border border-slate-700 px-5 py-3 font-medium hover:bg-slate-900">
            注册
          </Link>
          <Link href="/chat" className="rounded-lg border border-emerald-700 px-5 py-3 font-medium hover:bg-slate-900">
            进入聊天
          </Link>
        </div>
      </div>
    </main>
  );
}
