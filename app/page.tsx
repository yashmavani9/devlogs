import Link from "next/link";
import ProjectCard from "./components/general/ProjectCard";
import { prisma } from "@/app/utils/db";

export default async function Home() {
  const featuredIds = (process.env.FEATURED_PROJECT_IDS ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);


  // ✅ Fetch exactly those 3 projects
  const projects = await prisma.project.findMany({
    where: {
      id: { in: featuredIds },
      public: true,
    },
    include: {
      domain: true,
      user: { select: { username: true } },
      _count: { select: { upvoteRecords: true } },
    },
  });

  return (
    <main className="w-full">
      {/* ----------------------------- HERO SECTION ----------------------------- */}
      <section className="pt-32 mt-5 pb-30 text-center bg-gradient-to-b from-white to-blue-50 rounded-3xl">
        <h1 className="text-5xl sm:text-7xl font-semibold tracking-tight mb-6">
          Welcome to <span className="text-blue-600">DevLogs</span>
        </h1>

        <p className="text-gray-600 text-xl max-w-xl mx-auto mb-10">
          Document and manage your entire product journey
        </p>

        <div className="flex gap-4 justify-center">
          <Link
            href="/api/auth/login"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg text-lg font-medium shadow-md hover:bg-blue-700 transition"
          >
            Login
          </Link>

          <Link
            href="/api/auth/register"
            className="bg-gray-200 text-black px-6 py-3 rounded-lg text-lg font-medium shadow-md hover:bg-gray-300 transition"
          >
            Sign Up
          </Link>
        </div>
      </section>


      {/* -------------------------- EXPLORE PREVIEW SECTION -------------------------- */}
      <section className="max-w-6xl mx-auto px-6 py-20 mt-5">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-5xl font-semibold leading-tight">
            Explore projects and creators
            <span className="block text-gray-700">
              from across the globe
            </span>
          </h2>

          <p className="text-gray-600 text-xl mt-6">
            Discover what developers are building.
          </p>
        </div>

        {/* Project cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.length > 0 ? (
            projects.map((p) => (
              <ProjectCard
                key={p.id}
                title={p.title}
                description={p.description || ""}
                slug={p.slug}
                thumbnail={p.thumbnail || ""}
                public={p.public}
                username={p.user?.username}
                createdAt={p.createdAt}
                domain={p.domain?.name}
                tags={p.tags}
                upvotes={p._count?.upvoteRecords || 0}
              />
            ))
          ) : (
            <p className="text-gray-500 col-span-full text-center">
              Loading featured projects...
            </p>
          )}
        </div>

        <div className="text-center mt-12">
          <Link
            href="/explore"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg text-lg font-medium shadow-md hover:bg-blue-700 transition"
          >
            Explore More →
          </Link>
        </div>
      </section>

      {/* -------------------------- DASHBOARD PREVIEW SECTION -------------------------- */}
      <section className="bg-gray-50 py-20 mt-10 rounded-3xl">
        <div className="max-w-6xl mx-auto px-6 text-center">
          <h2 className="text-3xl sm:text-5xl font-semibold leading-tight">
            Full dashboard system for seamless
            <span className="block text-gray-700">
              project management
            </span>
          </h2>

          <p className="text-gray-600 mb-10 max-w-2xl mx-auto text-xl mt-6">
            Customize your profile, manage your projects, track logs, and interact with your
            community - all in one beautifully crafted dashboard.
          </p>

          {/* Dashboard screenshot with hover zoom */}
          <div className="rounded-xl overflow-hidden shadow-xl border max-w-4xl mx-auto transform transition hover:scale-[1.07] hover:shadow-2xl">
            <img
              src="/dashboard-preview.png"
              alt="Dashboard Preview"
              className="w-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* -------------------------- FOOTER -------------------------- */}
      <footer className="py-12 pt-16 text-center text-gray-500">
        <span>
          <a
            href="https://yashmavani.tech"
            target="_blank"
            className="text-gray-700 font-semibold hover:text-blue-600 transition"
          >
            Yash Mavani
          </a>{" "}
          Production
        </span>
      </footer>

    </main>
  );
}
