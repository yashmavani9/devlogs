import { prisma } from "@/app/utils/db";
import UpvoteButton from "@/app/components/general/UpvoteButton";
import CommentSection from "@/app/components/general/CommentSection";
import Link from "next/link";
import DescriptionExpand from "./DescriptionExpand";
import { ExternalLink } from "lucide-react";

export default async function PublicProjectPage({
  params,
}: {
  params: { username: string; slug: string };
}) {
  const { username, slug } = params;

  const project = await prisma.project.findFirst({
    where: { slug, user: { username }, public: true },
    include: {
      user: { select: { username: true, name: true, picture: true } },
      domain: true,
      logs: { orderBy: { createdAt: "desc" } },
      comments: {
        include: { user: true },
        orderBy: { createdAt: "desc" }
      }
    },
  });

  if (!project) {
    return <div className="p-8">Project not found or is private.</div>;
  }

  const projectLinks: Record<string, string> | null =
    project.links && typeof project.links === "object"
      ? (project.links as Record<string, string>)
      : null;

  const createdAtFormatted = new Date(project.createdAt).toLocaleDateString(
    "en-US",
    { month: "short", year: "numeric" }
  );

  return (
    <main className="max-w-3xl mx-auto p-8 space-y-8">

      {/* ✅ Title + Domain Badge */}
      <div className="flex items-start justify-between">
        <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>

        {project.domain && (
          <span className="px-4 py-1 rounded-full border text-md bg-gray-50 font-medium whitespace-nowrap">
            {project.domain.name}
          </span>
        )}
      </div>

      {/* ✅ Thumbnail */}
      {project.thumbnail ? (
        <img
          src={project.thumbnail}
          alt={project.title}
          className="w-full h-64 object-cover rounded-xl shadow-sm"
        />
      ) : (
        <div className="w-full h-64 bg-gray-100 rounded-xl flex items-center justify-center shadow-sm">
          <span className="text-2xl font-semibold">{project.slug}</span>
        </div>
      )}

      {/* ✅ User row under thumbnail */}
      <div className="flex items-center justify-between mt-1">
        <Link
          href={`/users/${project.user.username}`}
          className="flex items-center gap-2 group"
        >
          <img
            src={project.user.picture || "/default-avatar.png"}
            alt={project.user.username}
            className="w-9 h-9 rounded-full object-cover border"
          />
          <span className="text-gray-700 group-hover:text-black transition text-md font-medium">
            @{project.user.username}
          </span>

          {/* External profile link icon */}
          <ExternalLink
            className="w-4 h-4 text-gray-500 group-hover:text-black transition"
          />
        </Link>

        <span className="text-sm text-gray-500 whitespace-nowrap">
          Created {createdAtFormatted}
        </span>
      </div>

      {/* ✅ DESCRIPTION SECTION */}
      <section className="space-y-1">
        <h3 className="font-semibold text-lg">Project Description</h3>
        {project.description ? (
          <DescriptionExpand text={project.description} />
        ) : (
          <p className="text-gray-500 text-sm italic">
            Author has not added a project description yet.
          </p>
        )}
      </section>

      {/* ✅ TAGS */}
      <section className="space-y-1">
        <h3 className="font-semibold text-lg">Tags</h3>

        {project.tags.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {project.tags.map((tag, i) => (
              <span
                key={tag + "-" + i}
                className="text-xs px-2 py-1 bg-gray-100 border border-gray-200 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm italic">
            Author has not added any tags yet.
          </p>
        )}
      </section>

      {/* ✅ LINKS SECTION */}
      <section className="space-y-1">
        <h3 className="font-semibold text-lg">Project Links</h3>

        {projectLinks && Object.keys(projectLinks).length > 0 ? (
          <div className="flex flex-col gap-2">
            {Object.entries(projectLinks).map(([label, url]) => (
              <a
                key={label}
                href={url}
                target="_blank"
                className="flex justify-between items-center px-4 py-2 bg-gray-50 border rounded-lg hover:bg-gray-100 transition text-md"
              >
                <div className="flex flex-col">
                  <span className="font-medium">{label}</span>
                  <span className="text-sm text-blue-600">{url}</span>
                </div>
                <span className="text-blue-600 text-sm">Visit →</span>
              </a>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm italic">
            Author has not added any project links yet.
          </p>
        )}
      </section>

      {/* ✅ UPVOTES */}
      <div className="flex items-center gap-3 pt-2">
        <UpvoteButton projectId={project.id} currentCount={project.upvotes} />

        <span className="text-md text-gray-600">
          {project.upvotes} upvote{project.upvotes !== 1 ? "s" : ""}
        </span>
      </div>

      {/* ✅ LOGS */}
      {/* ✅ LOGS — Styled EXACTLY like dashboard LogCard, no edit/delete */}
      <section className="pt-4">
        <h2 className="text-xl font-semibold mb-3">Logs</h2>

        {project.logs.length === 0 ? (
          <p className="text-gray-500 text-sm italic">
            Author has not added any logs yet.
          </p>
        ) : (
          <div className="space-y-3">
            {project.logs.map((log) => {
              const visibleImages = (log.images || []).slice(0, 3);
              const extraCount = (log.images || []).length - visibleImages.length;

              return (
                <div key={log.id} className="border rounded-md p-4 bg-white">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <h4 className="font-semibold">{log.title}</h4>

                        <span
                          className={`text-xs px-2 py-1 rounded ${log.status === "ONGOING"
                              ? "bg-yellow-100"
                              : "bg-green-100"
                            }`}
                        >
                          {log.status}
                        </span>
                      </div>

                      {/* Content */}
                      <div className="text-sm text-gray-700 mt-2">
                        {log.content.length > 200
                          ? log.content.slice(0, 200) + "..."
                          : log.content}
                      </div>
                    </div>
                  </div>

                  {/* ✅ Images row (same as dashboard) */}
                  {visibleImages.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 overflow-x-auto">
                      {visibleImages.map((u, i) => (
                        <img
                          key={i}
                          src={u}
                          alt={`img-${i}`}
                          className="w-24 h-16 object-cover rounded"
                        />
                      ))}
                      {extraCount > 0 && (
                        <div className="w-24 h-16 flex items-center justify-center bg-gray-100 rounded text-sm">
                          +{extraCount}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Timestamp */}
                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>


      {/* ✅ COMMENTS */}
      <CommentSection projectId={project.id} />
    </main>
  );
}
