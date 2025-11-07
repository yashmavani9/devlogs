// app/users/[username]/page.tsx
import ProjectCard from "@/app/components/general/ProjectCard";
import { prisma } from "@/app/utils/db";
import BioView from "./BioView";

export default async function UserProfile({ params }: { params: { username: string } }) {
  const username = params.username;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      name: true,
      picture: true,
      bio: true,
      links: true,
      createdAt: true,
    },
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
    <main className="p-8 max-w-4xl mx-auto">

      {/* TOP SECTION */}
      <div className="flex items-start gap-6 mb-10">

        {/* PROFILE PIC */}
        <div>
          {user.picture ? (
            <img
              src={user.picture}
              alt={user.username}
              className="w-28 h-28 rounded-full object-cover border shadow-sm"
            />
          ) : (
            <div className="w-28 h-28 rounded-full bg-gray-200 flex items-center justify-center text-3xl font-semibold border shadow-sm">
              {user.username?.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>

        {/* USER INFO */}
        <div className="flex-1">
          <h1 className="text-3xl mt-3 font-semibold">
            {user.name || user.username}
          </h1>

          <p className="text-lg text-gray-600">@{user.username}</p>

          {user.createdAt && (
            <p className="text-sm text-gray-500 mt-1">
              Joined {user.createdAt.toLocaleString("en-US", { month: "short", year: "numeric" })}
            </p>
          )}
        </div>
      </div>

      {/* BIO SECTION */}
      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-2">Bio</h2>

        {user.bio ? (
          <BioView bio={user.bio} />
        ) : (
          <p className="text-gray-500">This user has not added a bio yet.</p>
        )}
      </section>



      {/* SOCIAL LINKS SECTION */}
      <section className="mb-12 max-w-2xl">
        <h2 className="text-xl font-semibold mb-3">Socials</h2>

        {user.links && Object.keys(user.links).length > 0 ? (
          <div className="space-y-3">
            {Object.entries(user.links as Record<string, string>).map(([name, url]) => (
              <div
                key={name}
                className="flex flex-col border p-3 rounded-lg bg-gray hover:bg-gray-100 transition"
              >
                <span className="text-md font-medium">{name}</span>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-blue-600 text-md break-all hover:underline"
                >
                  {url}
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No socials added.</p>
        )}
      </section>

      {/* PUBLIC PROFILE — COMMENTED OUT */}
      {/*
      <section className="mb-12">
        <h2 className="text-xl font-semibold mb-2">Public Profile</h2>
        <p className="text-sm text-gray-500">Your public URL</p>
        <a
          href={`https://thedevlogs.vercel.app/users/${user.username}`}
          target="_blank"
          className="text-blue-600 hover:underline text-sm break-all"
        >
          https://thedevlogs.vercel.app/users/{user.username}
        </a>
      </section>
      */}

      {/* PROJECT LIST */}
      <section>
        <h2 className="text-2xl font-semibold mb-4">Projects</h2>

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
