// app/users/[username]/page.tsx
// import ProjectCard from "@/components/general/ProjectCard";
import ProjectCard from "@/app/components/general/ProjectCard";
import { prisma } from "@/app/utils/db";

export default async function UserProfile({ params }: { params: { username: string } }) {
  const username = params.username;

  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, username: true, name: true, picture: true, bio: true, links: true },
  });

  if (!user) {
    return <div className="p-8">User not found.</div>;
  }

  const projects = await prisma.project.findMany({
    where: { userId: user.id, public: true },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { upvoteRecords: true } } },
  });

  return (
    <main className="p-8 max-w-5xl mx-auto">
      <header className="flex items-center gap-6 mb-8">
        {user.picture ? (
          <img src={user.picture} alt={user.username} className="w-24 h-24 rounded-full" />
        ) : (
          <div className="w-24 h-24 rounded-full bg-gray-200 flex items-center justify-center text-2xl font-semibold">
            {user.username?.slice(0, 1).toUpperCase()}
          </div>
        )}

        <div>
          <h1 className="text-2xl font-semibold">{user.name || user.username}</h1>
          <p className="text-sm text-gray-500">@{user.username}</p>
          {user.bio && <p className="mt-2 text-gray-700">{user.bio}</p>}
          {user.links && (
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(user.links as Record<string, string>).map(([k, v]) => (
                <a key={k} href={v as string} target="_blank" rel="noreferrer" className="text-sm px-2 py-1 rounded bg-gray-100">
                  {k}
                </a>
              ))}
            </div>
          )}
        </div>
      </header>

      <section>
        <h2 className="text-xl font-semibold mb-4">Projects</h2>
        {projects.length === 0 ? (
          <p className="text-gray-600">No public projects yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                title={p.title}
                description={p.description}
                slug={p.slug}
                thumbnail={p.thumbnail}
                public={p.public}
                username={user.username}
                upvotes={p._count.upvoteRecords}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
