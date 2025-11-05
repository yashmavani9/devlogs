import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-col items-center justify-center h-[80vh] text-center">
      <h1 className="text-4xl font-bold mb-4">Welcome to DevLogs 🚀</h1>
      <p className="text-gray-600 mb-6">
        Log your developer journey, share your projects, and track your progress.
      </p>

      <div className="flex gap-4">
        <Link
          href="/explore"
          className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700"
        >
          Explore Projects
        </Link>

        <Link
          href="/api/auth/register"
          className="bg-gray-200 text-black px-5 py-2 rounded-md hover:bg-gray-300"
        >
          Sign Up
        </Link>
      </div>
    </main>
  );
}
