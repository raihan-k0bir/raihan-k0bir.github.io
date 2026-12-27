import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { withBase } from '@/utils/url';

export const GET: APIRoute = async () => {
  const [blogs, publications, projects, events, milestones, courses] = await Promise.all([
    getCollection('blog', ({ data }) => !data.draft),
    getCollection('publications'),
    getCollection('projects'),
    getCollection('events'),
    getCollection('milestones'),
    getCollection('courses'),
  ]);

  const stripBody = (body?: string) =>
    (body ?? '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/import\s+.*?;/g, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[#*_`\[\]()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 260);

  const items = [
    ...blogs.map((post) => ({
      title: post.data.title,
      subtitle: post.data.description,
      url: withBase(`/blog/${post.id}`),
      type: 'blog' as const,
      date: post.data.date.toISOString(),
      meta: post.data.date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
      keywords: post.data.tags.join(' '),
      excerpt: stripBody(post.body),
    })),
    ...publications.map((pub) => ({
      title: pub.data.title,
      subtitle: `${pub.data.authors.join(', ')} — ${pub.data.venue}`,
      url: withBase('/research'),
      type: 'publication' as const,
      date: String(pub.data.year),
      meta: pub.data.venueShort ?? String(pub.data.year),
      keywords: `${pub.data.status} ${pub.data.tags.join(' ')} ${pub.data.abstract}`,
      excerpt: pub.data.abstract.slice(0, 260),
    })),
    ...projects.map((proj) => ({
      title: proj.data.title,
      subtitle: proj.data.summary,
      url: withBase('/projects'),
      type: 'project' as const,
      date: proj.data.year,
      meta: `${proj.data.category} · ${proj.data.year}`,
      keywords: `${proj.data.stack.join(' ')} ${proj.data.status}`,
      excerpt: stripBody(proj.body),
    })),
    ...courses.map((course) => ({
      title: `${course.data.code}: ${course.data.title}`,
      subtitle: course.data.summary,
      url: withBase(`/~rkr/${course.id}`),
      type: 'course' as const,
      date: course.data.term,
      meta: `~rkr · ${course.data.term}`,
      keywords: `${course.data.code} ${course.data.lectures.map((l) => l.topic).join(' ')} ${course.data.assignments.map((a) => a.title).join(' ')}`,
      excerpt: stripBody(course.body),
    })),
    ...events.map((ev) => ({
      title: ev.data.title,
      subtitle: `${ev.data.location} — ${ev.data.description}`,
      url: withBase('/events'),
      type: 'event' as const,
      date: ev.data.date.toISOString(),
      meta: `${ev.data.category} · ${ev.data.date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}`,
      keywords: `${ev.data.location} ${ev.data.category} ${ev.data.photos.map((p) => p.caption).join(' ')}`,
      excerpt: stripBody(ev.body),
    })),
    ...milestones.map((ms) => ({
      title: ms.data.title,
      subtitle: ms.data.summary,
      url: withBase(ms.data.link ?? '/milestones'),
      type: 'milestone' as const,
      date: ms.data.date.toISOString(),
      meta: `${ms.data.category} · ${ms.data.date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}`,
      keywords: `${ms.data.category} ${ms.data.organization ?? ''}`,
      excerpt: stripBody(ms.body),
    })),
  ];

  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
