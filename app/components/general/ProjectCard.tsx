"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ThumbsUp } from "lucide-react";

interface ProjectCardProps {
  title: string;
  description?: string;
  slug: string;
  thumbnail?: string;
  public: boolean;
  username?: string;
  isDashboard?: boolean;
  upvotes?: number;

  createdAt?: string;
  domain?: string | null;
  tags?: string[];
}

export default function ProjectCard({
  title,
  description,
  slug,
  thumbnail,
  public: isPublic,
  username,
  isDashboard = false,
  upvotes = 0,
  createdAt,
  domain,
  tags = [],
}: ProjectCardProps) {
  const link = isDashboard ? `/dashboard/${slug}` : `/users/${username}/${slug}`;

  const fallbackImage = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    title
  )}&background=random`;

  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString("en-US", {
      month: "short",
      year: "numeric",
    })
    : null;

  return (
    <Link href={link}>
      <Card className="hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden border border-gray-200 hover:-translate-y-1">
        {/* Thumbnail */}
        <div className="relative group">
          <img
            src={thumbnail || fallbackImage}
            alt={title}
            className="h-44 w-full object-cover group-hover:brightness-[0.85] transition-all duration-300"
          />

          {/* Upvotes */}
          {(
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-white/90 px-2 py-1 rounded-full text-sm shadow-sm">
              <ThumbsUp size={14} className="text-gray-700" />
              <span className="text-gray-800">{upvotes}</span>
            </div>
          )}
        </div>

        <CardHeader className="px-4">
          <div className="flex justify-between items-start gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold leading-tight truncate">
                {title}
              </h3>

              {!isDashboard && username && (
                <span className="text-sm text-gray-500 truncate">
                  @{username}
                </span>
              )}
            </div>

            <Badge
              variant={isPublic ? "default" : "secondary"}
              className="text-xs px-3 py-1"
            >
              {isPublic ? "Public" : "Private"}
            </Badge>
          </div>

          {/* ✅ Domain Badge */}
          <div className="mt-1">
            Domain - <Badge
              variant={"outline"}
              className="px-4 py-1 text-md rounded-full border-gray-300"
            >
              {domain || "Others"}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="px-4 space-y-3">
          {/* ✅ Description */}
          <p className="text-sm text-gray-700 line-clamp-2 leading-snug min-h-[2.5rem]">
            {description || "No description provided."}
          </p>

          {/* ✅ Tags (uniform height, line-clamp, placeholder when empty) */}
          <div className="min-h-[1.25rem]">
            {tags.length > 0 ? (
              <div className="flex flex-wrap gap-2 max-h-[1.75rem] overflow-hidden">
                {tags.slice(0, 3).map((tag, i) => (
                  <span
                    key={tag + "-" + i}
                    className="text-xs bg-gray-100 px-2 py-0.5 rounded-full border border-gray-200 whitespace-nowrap"
                  >
                    {tag}
                  </span>
                ))}

                {/* If more than 3 tags → show "+N" */}
                {tags.length > 3 && (
                  <span className="text-xs text-gray-500 mt-0.5">+{tags.length - 3}</span>
                )}
              </div>
            ) : (
              /* ✅ No tags → render placeholder to keep card height equal */
              <div className="h-4"></div>
            )}
          </div>


          {/* ✅ Date */}
          {formattedDate && (
            <div className="text-xs text-gray-500 pt-3">
              Created {formattedDate}
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  );
}
