'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../utils/supabase/client";

export default function CreateReview({ id }: { id: number }) {
  const [score, setScore] = useState(0);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const router = useRouter();

  async function submitHandler(e: React.FormEvent) {
    e.preventDefault();
    setStatus("saving");
    const supabase = createClient();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { alert("Please sign in first"); setStatus("idle"); return; }

    await supabase.from("TMDBID")
      .upsert({ TMDBID: id }, { onConflict: "TMDBID", ignoreDuplicates: true });

    const { error } = await supabase.from("reviews").insert({
      user_id: user.id,
      TMDBID: id,
      review_score: score,
      review_text: text.trim() || null,
    });

    if (error) { console.error(error); setStatus("error"); return; }
    setStatus("done");
    setText("");
    router.refresh(); // reloads the server page so the new review shows
  }

  if (status === "done") return <p>Thanks, your review was posted.</p>;

  return (
    <form onSubmit={submitHandler} style={{ display: "grid", gap: 8, maxWidth: 400 }}>
      <label>
        <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 28 }}>
            {[1, 2, 3, 4, 5].map((star) => {
            const fill = score >= star ? "★" : score >= star - 0.5 ? "⯪" : "☆";
            return (
                <span key={star} style={{ position: "relative", cursor: "pointer", color: "#f5c518" }}>
                    {fill}
                    <span onClick={() => setScore(star - 0.5)}
                    style={{ position: "absolute", left: 0, top: 0, width: "50%", height: "100%" }} />
                    <span onClick={() => setScore(star)}
                    style={{ position: "absolute", right: 0, top: 0, width: "50%", height: "100%" }} />
                </span>
                );
            })}
            <span style={{ fontSize: 16, marginLeft: 8 }}>{score ? `${score} / 5` : "Pick a rating"}</span>
        </div>
      </label>
      <textarea value={text} onChange={(e) => setText(e.target.value)}
        placeholder="What did you think?" rows={4} />
      <button type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Posting…" : "Post review"}
      </button>
      {status === "error" && <p style={{ color: "crimson" }}>Couldn't post. Try again.</p>}
    </form>
  );
}