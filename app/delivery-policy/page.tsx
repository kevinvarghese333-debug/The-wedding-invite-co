import { redirect } from "next/navigation";

// Its own address for the Delivery (shipping) policy, which lives on /terms.
export default function DeliveryPolicy() {
  redirect("/terms#delivery");
}
