// app/users/[username]/[slug]/page.tsx
import { prisma } from "@/app/utils/db";
// import UpvoteButton from "@/components/general/UpvoteButton";
import UpvoteButton from "@/app/components/general/UpvoteButton";
// import CommentSection from "@/components/general/CommentSection";
import CommentSection from "@/app/components/general/CommentSection";

export default async function PublicProjectPage({ params }: { params: { username: string; slug: string } }) {
  const { username, slug } = params;

  const project = await prisma.project.findFirst({
    where: { slug, user: { username }, public: true },
    include: {
      user: { select: { username: true, name: true, picture: true, bio: true, links: true } },
      logs: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!project) {
    return <div className="p-8">Project not found or is private.</div>;
  }

  return (
    <main className="max-w-3xl mx-auto p-8">
      {project.thumbnail ? (
        <img src={project.thumbnail} alt={project.title} className="w-full h-64 object-cover rounded-md mb-4" />
      ) : (
        <div className="w-full h-64 bg-gray-100 rounded-md flex items-center justify-center mb-4">
          <span className="text-2xl font-semibold">{project.slug}</span>
        </div>
      )}

      <h1 className="text-3xl font-bold">{project.title}</h1>
      <p className="text-sm text-gray-500">by @{project.user.username}</p>

      <div className="mt-4 text-gray-700">
        <p>{project.description}</p>
        {project.domain && <p className="mt-2 text-sm text-gray-500">Domain: {project.domain}</p>}
        {project.tags && project.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {project.tags.map((t) => (
              <span key={t} className="text-xs px-2 py-1 bg-gray-100 rounded">{t}</span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center gap-4">
        <UpvoteButton projectId={project.id} currentCount={project.upvotes} />
        <span className="text-sm text-gray-600">{project.upvotes} upvotes</span>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Logs</h2>
        {project.logs.length === 0 ? (
          <p className="text-gray-600">No logs yet.</p>
        ) : (
          <ul className="space-y-4">
            {project.logs.map((log) => (
              <li key={log.id} className="border rounded-md p-3">
                <p className="font-semibold">{log.title}</p>
                <p className="text-sm text-gray-700 mt-1">{log.content}</p>
                <p className="text-xs text-gray-400 mt-2">{new Date(log.createdAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8">
        <CommentSection projectId={project.id} />
      </div>
    </main>
  );
}
