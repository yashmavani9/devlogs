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
  username?: string; // for linking user
  isDashboard?: boolean; // if true, link goes to /dashboard/[slug]
  upvotes?: number; // number of upvotes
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
}: ProjectCardProps) {
  const link = isDashboard ? `/dashboard/${slug}` : `/users/${username}/${slug}`;
  const fallbackImage = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    title
  )}&background=random`;

  return (
    <Link href={link}>
      <Card className="hover:shadow-lg transition-shadow duration-300 rounded-2xl overflow-hidden">
        <div className="relative">
          <img
            src={thumbnail || fallbackImage}
            alt={title}
            className="h-40 w-full object-cover"
          />

          {/* Upvote count overlay — only if not dashboard */}
          {!isDashboard && (
            <div className="absolute top-2 right-2 flex items-center gap-1 bg-white/90 px-2 py-1 rounded-full text-sm shadow-sm">
              <ThumbsUp size={14} className="text-gray-700" />
              <span className="text-gray-800">{upvotes}</span>
            </div>
          )}
        </div>

        <CardHeader className="flex justify-between items-start px-4 py-2">
          <div className="flex flex-col">
            <h3 className="text-lg font-semibold truncate">{title}</h3>
            {/* show username below title, only if not dashboard */}
            {!isDashboard && username && (
              <span className="text-xs text-gray-500 truncate">@{username}</span>
            )}
          </div>

          <Badge variant={isPublic ? "default" : "secondary"}>
            {isPublic ? "Public" : "Private"}
          </Badge>
        </CardHeader>

        <CardContent>
          <p className="text-sm text-gray-600 line-clamp-2">
            {description || "No description provided."}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
