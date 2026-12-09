import { redirect } from "next/navigation";

export default function ReviewsPage() {
  // Personal reviews are managed from the profile journal.
  redirect("/account");
}
