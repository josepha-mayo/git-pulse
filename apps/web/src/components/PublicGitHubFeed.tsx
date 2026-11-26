import type { GitHubEvent } from "@/lib/github";

const username = "josepha-mayo";
const activityLabels: Readonly<Record<string, string | undefined>> = {
  PushEvent: "Pushed commits to",
  PullRequestEvent: "Updated a pull request in",
  IssuesEvent: "Updated an issue in",
  IssueCommentEvent: "Commented on an issue in",
  ReleaseEvent: "Published a release in",
};

async function getPublicActivity(): Promise<GitHubEvent[] | null> {
  try {
    const response = await fetch(
      `https://api.github.com/users/${username}/events/public?per_page=30`,
      {
        headers: { Accept: "application/vnd.github+json" },
        next: { revalidate: 600 },
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) return null;

    const events: unknown = await response.json();
    if (!Array.isArray(events)) return null;

    return (events as GitHubEvent[])
      .filter((event) =>
        event?.actor?.login?.toLowerCase() === username &&
        Object.hasOwn(activityLabels, event.type) &&
        /^[a-z\d-]+\/[\w.-]+$/i.test(event.repo?.name ?? "") &&
        Number.isFinite(Date.parse(event.created_at)),
      )
      .slice(0, 15);
  } catch {
    return null;
  }
}

export default async function PublicGitHubFeed() {
  const events = await getPublicActivity();
  const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

  return (
    <section className="min-w-0 border-git-border xl:border-r">
      <header className="border-b border-git-border px-6 py-5">
        <h1 className="text-xl font-semibold text-git-text">Public GitHub activity</h1>
        <p className="mt-1 text-sm text-git-muted">
          Community posts are temporarily unavailable. Showing recent public GitHub activity from{" "}
          <a className="underline" href={`https://github.com/${username}`}>@{username}</a>.
        </p>
      </header>
      {events?.length ? (
        <ol className="divide-y divide-git-border">
          {events.map((event) => (
            <li key={event.id} className="px-6 py-4">
              <p className="break-words text-sm text-git-text">
                {activityLabels[event.type]}{" "}
                <a className="font-medium underline" href={`https://github.com/${event.repo.name}`}>
                  {event.repo.name}
                </a>
              </p>
              <time className="mt-1 block text-xs text-git-muted" dateTime={event.created_at}>
                {dateFormat.format(new Date(event.created_at))}
              </time>
            </li>
          ))}
        </ol>
      ) : (
        <p className="px-6 py-5 text-sm text-git-muted">
          {events === null ? "GitHub activity is temporarily unavailable." : "No recent public GitHub activity."}
        </p>
      )}
    </section>
  );
}
