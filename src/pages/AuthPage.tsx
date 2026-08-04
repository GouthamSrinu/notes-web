import { AuthForm } from '../components/AuthForm'

export function AuthPage() {
  return (
    <main className="flex h-screen w-screen flex-col items-center justify-center gap-8 bg-white px-4 text-neutral-900 dark:bg-black dark:text-neutral-100">
      <h1 className="text-2xl font-medium">notes-web</h1>
      <AuthForm />
    </main>
  )
}
