"use client";

import { useContext } from "react";
import { ActiveVisit } from "../VisitHistory";

export default function LinkVisits({ disabled }: { disabled: boolean }) {
  const session = useContext(ActiveVisit);
  if (!session) return null;
  return <label className="link-visits" key={session}>
    <input type="checkbox" name="linkVisits" value={session} disabled={disabled} />
    <span>I agree to let Jhon link my name and email to past and future visits and clicks
      from this browser while it uses the same analytics cookie. (Optional)</span>
  </label>;
}
