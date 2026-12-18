import { redirect } from "next/navigation";

// Its own address for the Refund and Cancellation policy, which lives on /terms.
export default function RefundPolicy() {
  redirect("/terms#refunds");
}
