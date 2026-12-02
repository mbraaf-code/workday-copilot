import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/lib/use-session";

export function AccountButton() {
  const { user, ready } = useUser();
  const qc = useQueryClient();
  const navigate = useNavigate();
  if (!ready) return null;
  if (!user) return <Button asChild size="sm" variant="outline"><Link to="/auth"><LogIn /> Sign in</Link></Button>;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <span className="hidden truncate text-xs text-muted-foreground sm:inline">{user.email}</span>
      <Button size="sm" variant="outline" onClick={async () => {
        await qc.cancelQueries();
        qc.clear();
        await supabase.auth.signOut();
        navigate({ to: "/auth", replace: true });
      }}><LogOut /> Sign out</Button>
    </div>
  );
}
