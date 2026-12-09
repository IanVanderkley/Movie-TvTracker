
import Image from "next/image";
import {
  type CastMember,
  type CrewMember,
  getImageUrl,
} from "@/app/utils/tmdb";

interface CastAndCrewProps {
  cast: CastMember[];
  crew: CrewMember[];
}

export default function CastAndCrew({
  cast,
  crew,
}: CastAndCrewProps) {
  // Display the first six cast members and selected production roles.
  const featuredCast = cast.slice(0, 6);

  const featuredCrew = crew.filter((member) =>
    [
      "Director",
      "Original Music Composer",
      "Director of Photography",
    ].includes(member.job)
  );

  return (
    <section>
      <div className="mb-6 border-l-4 border-primary pl-4">
        <h2 className="text-2xl font-bold">
          Cast &amp; Crew
        </h2>

        <p className="mt-1 text-sm text-text-muted">
          Meet the cast and creative team.
        </p>
      </div>

      {featuredCast.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {featuredCast.map((member) => {
            const profile = getImageUrl(
              member.profile_path,
              "w185"
            );

            return (
              <article
                key={member.id}
                className="overflow-hidden rounded-xl border border-border bg-surface transition hover:border-primary"
              >
                <div className="relative aspect-[4/5] bg-surface-elevated">
                  {profile ? (
                    <Image
                      src={profile}
                      alt={member.name}
                      fill
                      sizes="(max-width: 640px) 50vw, 185px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <span className="text-4xl font-semibold text-text-muted">
                        {member.name
                          .split(" ")
                          .slice(0, 2)
                          .map((name) => name[0])
                          .join("")}
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-4">
                  <h3 className="font-semibold">
                    {member.name}
                  </h3>

                  <p className="mt-1 text-sm text-text-muted">
                    {member.character}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="text-text-muted">
          No cast information available.
        </p>
      )}

      {featuredCrew.length > 0 && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredCrew.map((member) => (
            <article
              key={`${member.id}-${member.job}`}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                {member.job}
              </p>

              <h3 className="mt-2 font-semibold">
                {member.name}
              </h3>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
